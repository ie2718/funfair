import * as T from 'three';
import { PI, TAU, ball, cached, circleRing, dDeck, solid, turn } from './geometry.js';
import { surface } from './materials.js';
import { interiorArt } from './interior-art.js';
import { furnishings } from './furniture.js';
import { rooms, roomWalls, wallOpenings, portals } from './exhibit-layout.js';

const ovalLeaf=ball;
function frameBorder(f,mat,x,y,z,w,h,t,d) {
  for(const sign of [-1,1]){
    f.box(mat,x+sign*(w-t)/2,y,z,t,h,d);
    f.box(mat,x,y+sign*(h-t)/2,z,w-2*t,t,d);
  }
}
function interiorsPalette(a) {
  return {
    plaster:surface('Plaster · warm white lime','#eee3cb'),
    cream:surface('Panelling · ivory satin enamel','#e3d4b5',{roughness:.56}),
    raised:surface('Panelling · carved highlights','#f6ebd3',{roughness:.49}),
    shade:surface('Panelling · shadow bole','#bcaa86'),
    gilt:surface('Ornaments · rubbed gold','#ba9051',{roughness:.40,metalness:.46}),
    dark:surface('Frames · dark bole','#5d3e28',{roughness:.44}),
    ebony:surface('Piano · polished ebony','#201f24',{roughness:.24}),
    spruce:surface('Piano · soundboard','#a37645'),
    keys:surface('Piano · ivory keys','#f4ebd3',{roughness:.30}),
    ivory:surface('Walls · warm limestone','#ddd0b4'),
    red:a.silkRed,blue:a.silkBlue,green:a.silkGreen,
    gold:surface('Walls · ochre silk','#c3a66c',{roughness:.75}),
    ceiling:surface('Ceiling · pale plaster','#f2e6cc'),ceilingInset:surface('Ceiling · recessed field','#e5d6ba')
  };
}
function wallFacing(f,mat,x,y,w,h) {
  const cols=mat.map?Math.max(1,Math.round(w/2.3)):1;
  const rows=mat.map?Math.max(1,Math.round(h/2.6)):1;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
    f.box(mat,x+w*((i+.5)/cols-.5),y+h*((j+.5)/rows-.5),.034,w/cols,h/rows,.067);
}
function wallSection(f,p,finish,a,b,h) {
  const w=b-a;if(w<.012)return;
  const x=(a+b)/2;
  wallFacing(f,finish,x,h/2,w,h);
  const dado=Math.min(1.05,h*.245),cap=h-.27;
  f.box(p.cream,x,dado/2,.081,w,dado,.074);
  for(const [y,ht,z,d,mat] of [
    [.10,.20,.10,.145,p.cream],[.205,.055,.129,.113,p.raised],
    [dado-.045,.065,.111,.105,p.shade],[dado+.033,.088,.132,.14,p.raised],
    [dado+.105,.028,.129,.092,p.gilt],[h-.235,.07,.09,.12,p.cream],
    [h-.158,.092,.117,.154,p.raised],[h-.083,.07,.151,.205,p.cream],
    [h-.033,.05,.180,.24,p.raised]
  ])f.box(mat,x,y,z,w,ht,d);
  if(w<.6)return;
  const n=Math.max(1,Math.round(w/2.25)),step=w/n;
  for(let i=0;i<n;i++){
    const xx=a+(i+.5)*step,pw=step-.24;
    frameBorder(f,p.raised,xx,(dado+.20)/2,.142,pw,dado-.35,.046,.038);
    frameBorder(f,p.shade,xx,(dado+.20)/2,.143,pw-.12,dado-.47,.019,.021);
    const low=dado+.31, high=cap-.18;
    frameBorder(f,p.cream,xx,(low+high)/2,.092,pw,high-low,.057,.065);
    frameBorder(f,p.gilt,xx,(low+high)/2,.108,pw-.13,high-low-.13,.018,.022);
  }
}
function overdoor(f,p,x,h,w,ceiling) {
  const y=h+.17;
  for(const [off,size,depth,mat] of [[0,.12,.27,p.cream],[.081,.045,.32,p.gilt],[.135,.072,.37,p.raised]])
    f.box(mat,x,y+off,.12,w+.57,size,depth);
  if(ceiling-h<.85)return;
  f.add(ovalLeaf,p.gilt,x,y+.35,.145,.125,.105,.055);
  for(const side of [-1,1])for(let i=0;i<9;i++){
    const t=i/8;
    f.add(ovalLeaf,p.gilt,x+side*(.12+t*.48),y+.33-.105*Math.sin(t*PI)+.015*t,.145,.088,.038,.027,0,0,side*(.20+t*.48));
  }
}
function wall(f,r,s,p,art,furniture) {
  const w=f.child(s.x,r.floor,s.z,s.yaw),cuts=wallOpenings(r,s),finish=p[r.tone],h=r.height;
  let previous=-s.length/2;
  for(const cut of cuts){
    const {center:x,width,low,height,type}=cut,top=low+height;
    wallSection(w,p,finish,previous,x-width/2,h);
    if(low>0)wallFacing(w,p.cream,x,low*.5,width,low);
    if(top<h)wallFacing(w,finish,x,(h+top)/2,width,h-top);
    for(const sign of [-1,1]){
      w.box(p.cream,x+sign*(width/2+.086),low+height/2,.09,.172,height+.05,.235);
      w.box(p.raised,x+sign*(width/2+.162),low+height/2,.145,.049,height+.17,.127);
      w.box(p.gilt,x+sign*(width/2+.051),low+height/2,.205,.019,height+.04,.019);
    }
    w.box(p.raised,x,top+.06,.13,width+.39,.145,.256);
    if(type==='door'){
      overdoor(w,p,x,top,width,h);
    }else{
      w.box(p.raised,x,low-.014,.115,width+.42,.11,.36);
      for(const sign of [-1,1])w.box(p.cream,x+sign*(width/2+.016),low+height/2,-.18,.041,height,.45);
      w.box(p.cream,x,top+.002,-.18,width,.035,.45);
      w.box(p.raised,x,low-.012,-.18,width,.035,.45);
      for(const frac of [-1/6,1/6])w.box(p.raised,x+width*frac,low+height/2,-.288,.038,height,.045);
      for(const frac of [.25,.5,.75])w.box(p.raised,x,low+height*frac,-.278,width,frac===.5?.070:.037,.048);
      furniture.drapes(w.child(x,Math.max(.20,low-.15),.27),width+.29,Math.min(height+.26,h-low-.26),r.tone==='ivory'?'gold':r.tone);
    }
    previous=x+width/2;
  }
  wallSection(w,p,finish,previous,s.length/2,h);
}
function floorAndCeiling(f,r,a,p) {
  const width=r.right-r.left,depth=r.front-r.back,y=r.floor,h=r.height;
  f.box(r.id==='foyer'||r.id==='east'?a.marble:a.parquet,r.x,y-.045,r.z,width,.09,depth);
  f.box(p.ceiling,r.x,y+h+.07,r.z,width+.06,.14,depth+.06);
  for(const [inset,t,drop,mat] of [[.29,.13,.060,p.cream],[.49,.038,.064,p.gilt],[.64,.070,.048,p.raised],[.76,.026,.048,p.shade]]){
    for(const sign of [-1,1]){
      f.box(mat,r.x,y+h-drop/2,r.z+sign*(depth/2-inset),width-2*inset+t,drop,t);
      f.box(mat,r.x+sign*(width/2-inset),y+h-drop/2,r.z,t,drop,depth-2*inset-t);
    }
  }
  for(const sign of [-1,1]){
    const x=r.x+sign*(width/2-1.26);
    for(const zSign of [-1,1]){
      const zz=r.z+zSign*(depth/2-1.26);
      f.add(circleRing(.38,.024,36),p.gilt,x,y+h-.047,zz);
      for(let k=0;k<8;k++){
        const ang=k*TAU/8;
        f.add(ovalLeaf,p.cream,x+.21*Math.sin(ang),y+h-.055,zz+.21*Math.cos(ang),.068,.036,.155,0,ang);
      }
    }
  }
}
function ceilingLight(f,p,furniture,x,y,z,scale) {
  const s=f.child(x,y,z);
  s.cyl(p.cream,0,-.022,0,1.02*scale,.060);
  for(const [radius,t] of [[.98,.025],[.84,.04],[.70,.018],[.34,.031]])s.add(circleRing(radius*scale,t*scale,48),p.gilt,0,-.063,0);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    s.add(ovalLeaf,p.raised,.53*scale*Math.sin(a),-.068,.53*scale*Math.cos(a),.084*scale,.066*scale,.219*scale,0,a);
  }
  furniture.chandelier(s,scale);
}
function framedPicture(f,p,mat,w,h) {
  f.box(p.dark,0,0,.096,w+.28,h+.28,.145);
  f.box(mat,0,0,.189,w,h,.025);
  for(const [offset,t,z,depth,m] of [[.25,.066,.187,.098,p.gilt],[.15,.036,.211,.053,p.cream],[.087,.041,.214,.059,p.gilt],[.022,.017,.216,.038,p.dark]])
    frameBorder(f,m,0,0,z,w+offset,h+offset,t,depth);
  for(const side of [-1,1])for(const v of [-1,1])
    for(let k=0;k<3;k++)f.add(ovalLeaf,p.gilt,side*(w/2+.032-k*.044),v*(h/2+.036-k*.018),.245,.06,.028,.022,0,0,side*v*.52);
}
function grandPiano(f,p) {
  const shape=new T.Shape();
  shape.moveTo(-.82,-.48);shape.lineTo(.82,-.48);shape.lineTo(.82,.02);
  shape.bezierCurveTo(.82,.60,.30,.58,.24,1.18);shape.bezierCurveTo(.14,1.72,-.55,1.77,-.82,1.53);shape.closePath();
  function body(depth){return cached('exhibit grand piano '+depth,()=>solid(shape,depth).rotateX(-PI/2));}
  f.add(body(.18),p.ebony,0,.76,0);f.add(body(.026),p.spruce,0,.943,0);
  const lid=body(.047).clone().translate(.82,0,0).rotateZ(.36).translate(-.82,0,0);
  f.add(lid,p.ebony,0,1.01,0);
  f.rod(p.spruce,[.55,.958,-.17],[.55,1.51,-.17],.022);
  for(let i=0;i<36;i++)f.rod(p.gilt,[-.70+i*.038,.980,.30],[-.71+i*.024,.980,-1.42+i*.020],.004);
  f.box(p.ebony,0,.78,.59,1.74,.20,.30);
  for(let i=0;i<52;i++){
    const x=(i-25.5)*.0302;
    f.box(p.keys,x,.891,.585,.0289,.045,.233);
    if(![1,4].includes(i%7)&&i<51)f.box(p.ebony,x+.015,.919,.540,.016,.040,.138);
  }
  for(const [x,z] of [[-.70,.34],[.70,.34],[-.45,-1.31]]){
    f.add(cached('turned piano leg',()=>turn([[.085,0],[.086,.08],[.057,.15],[.048,.30],[.074,.69],[.104,.82],[.088,1]],16)),p.ebony,x,.07,z,1,.73,1);
    f.add(ball,p.gilt,x,.067,z,.078,.067,.057);
  }
  f.box(p.ebony,0,.39,.07,.22,.57,.10);f.box(p.ebony,0,.14,.09,.38,.10,.17);
  for(const x of [-.095,0,.095])f.add(ball,p.gilt,x,.09,.168,.027,.028,.085);
  f.box(p.ebony,0,.47,1.13,.95,.15,.42);
  for(const x of [-.38,.38])for(const z of [.99,1.27])f.box(p.ebony,x,.22,z,.059,.44,.060);
}

export function buildInteriors(model) {
  const art=interiorArt(),palette=interiorsPalette(art),furniture=furnishings(art);
  const obstacles=[],lights=[];
  const picture=(f,mat,w=2.08,h=w*.65)=>framedPicture(f,palette,mat,w,h);
  for(const r of rooms){
    const f=model.group('Exhibit_'+r.id),y=r.floor,w=r.right-r.left,d=r.front-r.back;
    const at=(x,z,angle=0,elev=0)=>f.child(r.x+x,y+elev,r.z+z,angle);
    function place(kind,x,z,angle,width,depth,tone,fromWall=false){
      const s=at(x,z,angle);
      furniture[kind](s,tone);
      const shift=fromWall?depth*.5:0;
      obstacles.push({x:r.x+x+shift*Math.sin(angle),z:r.z+z+shift*Math.cos(angle),width,depth,angle,suite:r.suite});
    }
    const sofa=(x,z,angle,tone=r.tone)=>place('sofa',x,z,angle,2.66,.98,tone);
    const chair=(x,z,angle,tone=r.tone)=>place('chair',x,z,angle,.80,.80,tone);
    const round=(x,z)=>place('table',x,z,0,1.05,1.05,'round');
    const urn=(x,z)=>place('urn',x,z,0,.51,.51);
    const stove=(x,z,ang)=>place('fireplace',x,z,ang,3.14,.80,undefined,true);
    const shelf=(x,z,ang)=>place('bookcase',x,z,ang,2.85,.66,undefined,true);
    const consoleTable=(x,z,ang)=>place('table',x,z,ang,2.74,.82,'console');
    const paint=(x,z,yaw,elev,mat,width)=>picture(at(x,z,yaw,elev),art[mat],width);
    const lamps=(x,z,angle,interval,elev=2.40)=>{
      for(const sign of [-1,1])furniture.sconce(at(x+sign*Math.cos(angle)*interval,z-sign*Math.sin(angle)*interval,angle,elev));
    };
    const rug=(x,z,rw,rd,mat)=>f.box(art[mat],r.x+x,y+.012,r.z+z,rw,.024,rd);
    if(r.suite==='garden'){
      const gardenFloor=cached('Garden exhibition marble floor',()=>{
        const g=dDeck(5.96,3.93,.076).clone(),pos=g.attributes.position,uv=g.attributes.uv;
        for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/11.92+.5,-pos.getZ(i)/3.93);
        return g;
      });
      f.add(gardenFloor,art.marble,0,y-.076,-12.70);
      f.add(dDeck(6.04,4.00,.12),palette.plaster,0,y+r.height,-12.70);
      const back={x:0,z:-12.79,yaw:PI,length:11.25,dx:-1,dz:0};
      wall(f,r,back,palette,art,furniture);
      paint(0,-12.98-r.z,PI,1.88,'paintingFlowers',1.84);
      consoleTable(0,-13.56-r.z,PI);urn(-3.05,-13.62-r.z);urn(3.05,-13.62-r.z);
      lamps(0,-12.98-r.z,PI,1.83,2.15);
      ceilingLight(f,palette,furniture,0,y+r.height,-14.65,.60);
      lights.push({x:0,y:y+r.height-.85,z:-14.65,room:r.id});
      continue;
    }
    floorAndCeiling(f,r,art,palette);
    for(const side of roomWalls(r))wall(f,r,side,palette,art,furniture);
    const wide=w>16,scale=r.suite==='east'?.63:r.suite==='west'?.90:1;
    for(const offset of wide?[-w*.245,w*.245]:[0]){
      ceilingLight(f,palette,furniture,r.x+offset,y+r.height,r.z,scale);
      lights.push({x:r.x+offset,y:y+r.height-scale*1.20,z:r.z,room:r.id});
    }
    if(r.id==='foyer'){
      rug(0,.05,3.8,8.35,'rugRed');
      for(const sign of [-1,1]){
        const x=sign*3.62,back=-d/2+.19;
        paint(x,back,0,2.72,sign<0?'paintingRiver':'paintingCoast',2.31);
        consoleTable(x,back+.59,0);
        furniture.sconce(at(sign*(w/2-.23),3.20,-sign*PI/2,2.55));
        urn(sign*(w/2-1.14),d/2-.86);
      }
    }else if(r.id==='music'){
      rug(.0,.05,8.35,8.40,'rugBlue');
      const px=-1.9,pz=-1.75,angle=.37;
      grandPiano(at(px,pz,angle),palette);
      obstacles.push({x:r.x+px,z:r.z+pz,width:1.83,depth:3.14,angle,suite:r.suite});
      sofa(2.75,-3.25,-.59,'blue');round(3.85,-1.54);chair(4.07,2.38,-PI/2,'blue');
      paint(-w/2+.20,3.27,PI/2,2.64,'paintingRiver',2.40);
      paint(w/2-.20,3.29,-PI/2,2.64,'paintingFlowers',1.95);
      urn(-4.73,-4.62);urn(4.75,4.94);
    }else if(r.id==='salon'){
      rug(-1.8,-.1,9.7,6.64,'rugRed');
      stove(-4.60,-d/2+.22,0);
      sofa(-6.48,-.45,PI/2,'red');sofa(-.79,-.45,-PI/2,'red');
      round(-3.65,.07);chair(-4.66,2.48,PI,'gold');chair(-2.85,2.53,PI,'red');
      consoleTable(5.91,-d/2+.79,0);paint(5.92,-d/2+.22,0,2.71,'paintingFlowers',2.83);
      lamps(5.92,-d/2+.22,0,1.86);urn(7.72,3.75);
    }else if(r.id==='library'){
      rug(-.52,.0,10.5,6.48,'rugGreen');
      for(const x of [3.48,6.83,-6.00])shelf(x,-d/2+.23,0);
      sofa(.0,2.50,PI,'green');chair(-3.0,-.7,.74,'green');chair(2.5,-1.56,-.53,'green');
      round(-.13,-.12);consoleTable(5.01,2.84,PI);
      paint(-w/2+.20,-3.21,PI/2,2.53,'paintingRiver',2.27);urn(7.87,-3.86);
    }else if(r.id==='dining'){
      rug(0,-.16,11.86,6.18,'rugRed');
      place('table',0,-.17,0,6.90,3.16,'dining');
      stove(5.4,d/2-.20,PI);consoleTable(-5.30,d/2-.79,PI);
      paint(-5.32,d/2-.22,PI,2.73,'paintingCoast',3.0);lamps(-5.32,d/2-.22,PI,2.02);
      urn(7.71,-4.66);urn(-7.58,-4.66);
    }else if(r.id==='gallery'){
      rug(.32,-.28,11.82,5.2,'rugBlue');
      for(const [x,mat] of [[-5.18,'paintingCoast'],[5.13,'paintingRiver']]){
        paint(x,d/2-.23,PI,2.58,mat,3.28);lamps(x,d/2-.20,PI,2.19);
      }
      sofa(.6,-.50,0,'gold');sofa(.6,-1.65,PI,'gold');
      consoleTable(-w/2+.80,-3.64,PI/2);
      paint(-w/2+.23,-3.61,PI/2,2.64,'paintingFlowers',2.32);
      urn(7.91,4.58);urn(-7.48,4.48);
    }else if(r.id==='east'){
      rug(.26,0,6.85,9.15,'rugGreen');
      paint(w/2-.23,0,-PI/2,1.96,'paintingFlowers',2.96);
      consoleTable(w/2-.80,0,-PI/2);lamps(w/2-.23,0,-PI/2,2.13,2.08);
      for(const z of [-4.38,4.38]){urn(2.69,z);urn(-2.40,z);}
      sofa(-.02,4.80,PI,'green');chair(.84,-4.71,.22,'gold');
      paint(.0,-d/2+.22,0,1.92,'paintingRiver',2.38);
    }else{
      rug(0,-.12,9.95,7.46,'rugBlue');
      stove(0,-d/2+.22,0);shelf(-4.41,-d/2+.22,0);shelf(4.41,-d/2+.22,0);
      sofa(-2.63,-.33,PI/2,'blue');chair(2.63,-1.09,-PI/2,'gold');round(1.05,-.46);
      paint(w/2-.22,.61,-PI/2,2.43,'paintingCoast',3.03);
      consoleTable(w/2-.78,.60,-PI/2);urn(-5.54,4.49);urn(5.54,4.49);
    }
  }
  const thresholds=model.group('Exhibit thresholds');
  for(const d of portals.filter(d=>d.outside)){
    const sill=thresholds.child(d.x,d.floor,d.z,d.yaw);
    sill.box(palette.cream,0,-.030,-.10,d.width+.05,.060,1.08);
  }
  return {obstacles,lights};
}
