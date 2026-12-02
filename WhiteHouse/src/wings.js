import * as T from 'three';
import { PI, ball, cached, cube, dDeck, ellipticalWall, solid } from './geometry.js';
import { baseMould, capital, chimney, hipRoof, lantern, opening, whiteShaft } from './architecture.js';
import { colonnade, eastWing, westWing } from './layout.js';

function bays(length,count,width,low,height,options={}) {
  return Array.from({length:count},(_,index)=>({
    x:length*((index+.5)/count-.5),width,low,height,variant:index,...options
  }));
}

function windowJoinery(f,m,bay) {
  const {width:w,low:b,height:h,variant=0,door=false,columns=3,rows=4,glass=true}=bay;
  const rim=door?.105:.083;
  if(glass&&!door)f.box(m.glass[variant%m.glass.length],0,b+h/2,-.183,w,h,.065);
  for(const side of [-1,1]){
    f.box(m.ledge,side*(w/2+.042),b+h*.5,.018,.108,h+.19,.168);
    f.box(m.sash,side*(w/2-rim*.5),b+h*.5,-.077,rim,h,.093);
  }
  f.box(m.trim,0,b+h+.056,.04,w+.25,.12,.23);
  f.box(m.trim,0,b-.037,.084,w+.31,.11,.29);
  if(door)return;
  for(const y of [b+rim*.5,b+h-rim*.5])f.box(m.sash,0,y,-.072,w,rim,.09);
  for(let i=1;i<columns;i++)
    f.box(m.sash,w*(i/columns-.5),b+h*.5,-.063,door&&i*2===columns?.072:.034,h,.073);
  for(let j=1;j<rows;j++)
    f.box(m.sash,0,b+h*j/rows,-.057,w,j*2===rows?.068:.034,.079);
}

function wallWithWindows(f,m,length,height,windows) {
  const shape=new T.Shape();
  shape.moveTo(-length/2,0);shape.lineTo(length/2,0);
  shape.lineTo(length/2,height);shape.lineTo(-length/2,height);shape.closePath();
  for(const bay of windows){
    opening(shape,bay.x,bay.width,bay.low,bay.low+bay.height);
    windowJoinery(f.child(bay.x,0,0),m,bay);
  }
  f.add(solid(shape,.38),m.stone,0,0,-.38);
}

function cornice(f,m,w,d,y) {
  for(const [offset,height,overhang,mat] of [
    [-.37,.20,.065,m.ledge],[-.24,.09,.13,m.trim],[-.13,.12,.20,m.ledge],
    [-.02,.13,.32,m.trim],[.075,.06,.37,m.ledge]
  ])f.box(mat,0,y+offset,0,w+2*overhang,height,d+2*overhang);
}

function simpleColumn(f,m,x,base,z,h,r) {
  f.box(m.ledge,x,base+.08,z,r*2.57,.16,r*2.57);
  f.add(baseMould,m.trim,x,base+.16,z,r,.20,r);
  f.add(whiteShaft,m.stone,x,base+.36,z,r,h-.71,r);
  f.add(capital,m.trim,x,base+h-.35,z,r,.22,r);
  f.box(m.trim,x,base+h-.071,z,r*2.55,.15,r*2.55);
}

function brickSlab(f,m,x,y,z,width,depth) {
  const geom=cached(['brick terrace',width,depth].join('/'),()=>{
    const g=new T.BoxGeometry(width,.11,depth);
    const pos=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/2.55,pos.getZ(i)/2.55);
    return g;
  });
  f.add(geom,m.brick,x,y-.055,z);
}

function roofDeck(f,m,width,depth,y) {
  const geo=cached(['roof sheets',width,depth].join('/'),()=>{
    const g=new T.BoxGeometry(width,.045,depth),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/5.20,p.getZ(i)/5.20);
    return g;
  });
  f.add(geo,m.roofSheets,0,y,0);
}

function gallery(f,m,sign) {
  const {start,end,z,depth,floor,cornice:top}=colonnade;
  const length=end-start, mid=sign*(start+end)/2;
  const g=f.child(mid,0,z), south=-depth/2;
  g.box(m.base,0,floor/2-.08,0,length,floor+.16,depth+.14);
  brickSlab(g,m,0,floor+.045,0,length,depth);
  const northWall=g.child(0,0,depth/2);
  const northLights=bays(length,8,1.5,2.38,2.46);
  wallWithWindows(northWall,m,length,top,northLights);
  if(sign<0){
    const southWall=g.child(0,0,south,PI);
    const lights=bays(length,9,2.14,1.77,3.10,{columns:4,rows:5});
    wallWithWindows(southWall,m,length,top,lights);
    for(let i=0;i<=9;i++){
      const x=-length/2+i*length/9;
      southWall.box(m.trim,x,3.43,.10,.28,3.62,.245);
      southWall.box(m.ledge,x,5.14,.13,.43,.17,.32);
    }
  }else{
    const inward=g.child(0,0,depth/2-.38,PI);
    for(const bay of northLights)windowJoinery(inward.child(-bay.x,0,0),m,{...bay,glass:false});
    for(let i=0;i<10;i++){
      const x=-length/2+.28+(length-.56)*i/9;
      simpleColumn(g,m,x,floor+.045,south+.26,top-floor-.24,.224);
    }
    for(let i=0;i<4;i++){
      const h=1.44-i*.23,stepZ=south-.21-i*.37;
      g.box(m.base,0,h/2-.02,stepZ,8.40,h+.04,.42);
      g.box(m.trim,0,h-.025,stepZ-.025,8.49,.075,.44);
    }
    for(const x of [-7,0,7]){
      g.rod(m.bronze,[x,4.78,.10],[x,5.45,.10],.014);
      lantern(g,m,x,4.20,.10,.60);
    }
  }
  cornice(g,m,length+.02,depth+.12,top);
  g.box(m.slate,0,top+.16,0,length+.10,.13,depth+.18);
  for(const side of [-1,1]){
    g.box(m.stone,0,top+.39,side*(depth/2+.035),length+.20,.43,.24);
    g.box(m.trim,0,top+.62,side*(depth/2+.035),length+.32,.075,.36);
  }
}

function rainleader(f,m,x,z,height,low=.95) {
  f.rod(m.seam,[x,height-.1,z-.24],[x,height-.44,z],.045);
  f.rod(m.seam,[x,height-.44,z],[x,low+.14,z],.045);
  f.rod(m.flashing,[x,low+.18,z],[x,low,z+.14],.048);
  for(let y=low+.4;y<height-.6;y+=1.85)f.box(m.flashing,x,y,z,.119,.052,.12);
}

function eastBuilding(f,m) {
  const {x,z,width:w,depth:d,eave}=eastWing;
  const wing=f.child(x,0,z);
  for(const side of [-1,1]){
    const long=wing.child(side*w/2,0,0,side*PI/2);
    const upper=bays(d,9,1.10,5.46,1.98),lower=bays(d,9,1.21,1.78,2.25);
    if(side===-1)lower[4]={...lower[4],width:1.82,low:1.28,height:2.77,columns:4,door:true};
    wallWithWindows(long,m,d,eave,[...upper,...lower]);
    const end=wing.child(0,0,side*d/2,side===1?0:PI);
    wallWithWindows(end,m,w,eave,[...bays(w,5,1.10,5.46,1.98),...bays(w,5,1.17,1.78,2.25)]);
    rainleader(end,m,w/2-.28,.15,eave);rainleader(end,m,-w/2+.28,.15,eave);
  }
  wing.box(m.reveal,0,(eave+4.64)/2,0,w-1.12,eave-4.64,d-1.12);
  wing.box(m.ledge,0,1.23,0,w+.17,.22,d+.17);
  wing.box(m.ledge,0,4.62,0,w+.15,.12,d+.15);
  cornice(wing,m,w,d,eave);
  hipRoof(wing,m,0,eave+.11,0,w+.12,d+.12,w-3.52,d-4.02,1.04);
  roofDeck(wing,m,w-3.55,d-4.07,eave+1.175);
  for(const zz of [-7.32,6.48]){
    wing.box(m.flashing,1.06,eave+1.32,zz,.62,.28,.78);
    wing.box(m.seam,1.06,eave+1.49,zz,.78,.095,.94);
  }
  // The historic east front has a long, flat carriage canopy on square piers.
  const porch=wing.child(-w/2,0,0,-PI/2),span=d-4.5,projection=3.47;
  porch.box(m.paving,0,1.22,projection/2,span+.26,.13,projection+.29);
  for(let i=0;i<7;i++){
    const xx=-span/2+.30+i*(span-.6)/6;
    porch.box(m.ledge,xx,1.42,projection-.25,.70,.33,.70);
    porch.box(m.stone,xx,3.08,projection-.25,.51,3.16,.52);
    porch.box(m.trim,xx,4.58,projection-.25,.66,.18,.68);
  }
  porch.box(m.ledge,0,4.72,projection*.48,span+.26,.29,projection+.25);
  porch.box(m.trim,0,4.94,projection*.48,span+.54,.155,projection+.50);
  porch.box(m.slate,0,5.05,projection*.48,span+.31,.07,projection+.25);
  porch.box(m.stone,0,5.17,projection+.02,span+.37,.29,.245);
  porch.box(m.trim,0,5.335,projection+.02,span+.50,.072,.34);
}

function westGardenBow(wing,m,w,d) {
  const bay=wing.child(-w/2+.03,0,-d/2+4.62,PI/2);
  const rx=4.46,rz=3.28,height=6.67;
  const angles=[-1.12,-.57,0,.57,1.12];
  const windows=angles.map(angle=>({angle,width:1.30,low:1.52,high:4.68}));
  bay.add(ellipticalWall(rx,rz,height,windows,.35),m.stone);
  for(let i=0;i<windows.length;i++){
    const a=angles[i],yaw=Math.atan2(Math.sin(a)/rx,-Math.cos(a)/rz);
    const pane=bay.child(rx*Math.sin(a),0,-rz*Math.cos(a),yaw);
    windowJoinery(pane,m,{width:1.30,low:1.52,height:3.16,variant:i,columns:2,rows:5});
  }
  for(const [y,lip,thickness,mat] of [[1.20,.09,.15,m.ledge],[5.69,.06,.115,m.ledge],
    [6.48,.14,.16,m.ledge],[6.65,.29,.14,m.trim],[6.79,.23,.09,m.slate]]){
    bay.add(dDeck(rx+lip,rz+lip,thickness),mat,0,y,0);
  }
  for(let i=0;i<45;i++){
    const a=-PI/2+(i+.5)*PI/45;
    bay.add(cube,m.trim,(rx+.08)*Math.sin(a),6.44,-(rz+.08)*Math.cos(a),.089,.14,.16,0,Math.atan2(Math.sin(a)/rx,-Math.cos(a)/rz));
  }
}

function westBuilding(f,m) {
  const {x,z,width:w,depth:d,eave}=westWing;
  const wing=f.child(x,0,z);
  function elevation(face,length,count,north=false) {
    const lights=bays(length,count,1.11,1.61,3.19,{columns:2,rows:5});
    if(north)lights[Math.floor(count/2)]={x:0,width:1.89,low:1.38,height:3.42,variant:3,door:true,columns:4,rows:5};
    wallWithWindows(face,m,length,eave,lights);
    for(const light of lights){
      const y=5.71;
      face.box(m.ledge,light.x,y,.023,1.34,.46,.11);
      face.box(m.stone,light.x,y,.090,1.15,.32,.065);
    }
    for(let i=0;i<Math.floor(length/.40);i++)
      face.box(m.trim,-length/2+(i+.5)*length/Math.floor(length/.40),6.90,.168,.14,.14,.19);
  }
  const front=wing.child(0,0,d/2);
  elevation(front,w,9,true);elevation(wing.child(0,0,-d/2,PI),w,8);
  for(const side of [-1,1])elevation(wing.child(side*w/2,0,0,side*PI/2),d,8);
  wing.box(m.reveal,0,(eave+6.22)/2,0,w-1.05,eave-6.22,d-1.05);
  wing.box(m.ledge,0,1.29,0,w+.20,.17,d+.20);cornice(wing,m,w,d,eave);
  for(const sign of [-1,1])rainleader(front,m,sign*(w/2-.29),.18,eave);
  const upperW=w-4.10,upperD=d-4.15,upperY=eave+.10,upperH=1.31;
  const attic=wing.child(0,upperY,0);
  for(const sign of [-1,1]){
    wallWithWindows(attic.child(0,0,sign*upperD/2,sign===1?0:PI),m,upperW,upperH,bays(upperW,7,1.17,.21,.78,{columns:2,rows:2}));
    wallWithWindows(attic.child(sign*upperW/2,0,0,sign*PI/2),m,upperD,upperH,bays(upperD,6,1.12,.21,.78,{columns:2,rows:2}));
  }
  attic.box(m.reveal,0,.64,0,upperW-1.02,upperH,upperD-1.02);
  attic.box(m.trim,0,upperH,0,upperW+.37,.13,upperD+.37);
  hipRoof(wing,m,0,upperY+upperH+.06,0,upperW+.28,upperD+.28,upperW-6.9,upperD-7.1,1.23);
  roofDeck(wing,m,upperW-6.94,upperD-7.14,upperY+upperH+1.30);
  chimney(wing,m,5.8,2.95,9.14,1.10,.67);
  westGardenBow(wing,m,w,d);
  const span=10.66,proj=3.50,floor=1.40;
  front.box(m.base,0,floor/2,proj*.48,span+.45,floor,proj+.42);
  brickSlab(front,m,0,floor+.07,proj*.48,span+.36,proj+.31);
  for(const xx of [-4.70,-1.56,1.56,4.70])simpleColumn(front,m,xx,floor+.07,proj-.27,4.08,.247);
  front.box(m.ledge,0,5.68,proj*.48,span+.16,.31,proj+.31);
  front.box(m.trim,0,5.92,proj*.48,span+.50,.175,proj+.55);
  front.box(m.stone,0,6.19,proj+.04,span+.12,.47,.40);
  front.box(m.ledge,0,6.45,proj+.04,span+.31,.075,.48);
  front.box(m.stone,0,6.52,proj+.04,span*.58,.16,.38);
  front.box(m.trim,0,6.625,proj+.04,span*.60,.055,.44);
  for(const xx of [-span/2,span/2])front.box(m.stone,xx,6.16,proj*.50,.28,.41,proj);
  lantern(front,m,0,4.36,1.85,.72);
}

export function modelWings(model,m) {
  gallery(model.group('East Colonnade · glazed garden gallery'),m,-1);
  eastBuilding(model.group('Historic East Wing · hipped roof and carriage porch'),m);
  gallery(model.group('West Colonnade · brick terrace and Tuscan columns'),m,1);
  westBuilding(model.group('West Wing · north portico and curved garden bay'),m);
}
