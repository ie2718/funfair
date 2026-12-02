import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PI, TAU, ball, cached, circleRing, rng, tube, turn, twig } from './geometry.js';
import { canvasMap, surface } from './materials.js';
import { lantern } from './architecture.js';
import { plinth } from './layout.js';

const {width:WIDTH,depth:DEPTH}=plinth, HALF=WIDTH/2, END=DEPTH/2, CORNER=4.1;
const trees=[
  [-70,-29,9.8,2],[-57,-34,8.6,1],[-30,-33,8.5,0],
  [69,-28,10.3,0],[44,-34,8.5,2],[23,-35,6.8,1],
  [-73,13,8.1,0],[-58,28,7.3,1],[-34,29,6.6,2],
  [71,24,7.9,2],[50,29,7.2,0],[33.4,28.6,6.9,1]
];
const smooth=(lo,hi,t)=>T.MathUtils.smoothstep(t,lo,hi);
export function grade(x,z) {
  const north=.045+2.605*smooth(-13.2,12.5,z);
  const wingGrade=smooth(27,49,Math.abs(x))*(1-smooth(15,28,Math.abs(z+1.5)));
  const lawn=T.MathUtils.lerp(north,1.18,wingGrade);
  const taper=(1-.8*smooth(HALF-9,HALF,Math.abs(x)))*(1-.79*smooth(END-6,END,Math.abs(z)));
  return .045+(lawn-.045)*taper;
}
function groundTexture() {
  const size=2560, random=rng(80871);
  return canvasMap(size,Math.round(size*DEPTH/WIDTH),(c,w,h)=>{
    const field=c.createImageData(w,h),pixels=field.data,unit=w/WIDTH;
    for(let j=0;j<h;j++){
      const z=j/unit-END;
      for(let i=0;i<w;i++){
        const x=i/unit-HALF,idx=(j*w+i)*4;
        const stripe=Math.tanh(3*Math.sin((x*.93+z*.22)*.87))*.85;
        const m=2.0*Math.sin(x*.30+z*.41)+1.9*Math.sin(x*.14-z*.28)+1.0*Math.cos(z*1.25+x*.38);
        const n=(random()-.5)*10, val=m+n+stripe*5.70;
        pixels[idx]=98+val; pixels[idx+1]=128+val; pixels[idx+2]=82+val*.82; pixels[idx+3]=255;
      }
    }
    c.putImageData(field,0,0);
    c.save();c.setTransform(unit,0,0,unit,w/2,h/2);c.lineCap='round';c.lineJoin='round';
    function path(make,width,fill='#cbbf9f'){
      c.beginPath();make();c.strokeStyle='#9e9e7e';c.lineWidth=width+.34;c.stroke();
      c.strokeStyle='#e0d6bc';c.lineWidth=width+.19;c.stroke();
      c.strokeStyle=fill;c.lineWidth=width;c.stroke();
    }
    path(()=>{
      c.ellipse(0,25.10,29.35,8.45,0,0,TAU);
      c.moveTo(-29,23.7);c.bezierCurveTo(-39,17,-42,20,-54,18.6);
      c.bezierCurveTo(-69,18.1,-70,15,-68.3,6.4);c.lineTo(-68.3,-10.8);
      c.bezierCurveTo(-68.3,-20,-72,-19.1,-80,-19.1);
      c.moveTo(29,23.7);c.bezierCurveTo(42,16.9,46,17.7,52.4,17.2);
      c.bezierCurveTo(59.2,17.1,62.5,13.2,68.1,14.3);c.bezierCurveTo(73.4,15.1,76,15.5,80,16.9);
      c.moveTo(52.4,17.2);c.bezierCurveTo(57.3,22.2,65.9,21.5,68.1,14.3);
    },2.67,'#bfb8a6');
    c.fillStyle='#bfb8a6';c.fillRect(-9.0,12.3,18.0,8.65);
    c.fillStyle='#bdb7a6';c.beginPath();c.ellipse(0,-15.6,10.7,7.0,0,0,TAU);c.fill();
    c.strokeStyle='rgba(110,107,92,.31)';c.lineWidth=.037;
    for(let zz=-22.2;zz<-13;zz+=.76){const span=10.7*Math.sqrt(Math.max(0,1-((zz+15.6)/7)**2));c.beginPath();c.moveTo(-span,zz);c.lineTo(span,zz);c.stroke();}
    path(()=>{c.moveTo(-80,-22.4);c.bezierCurveTo(-58,-23.3,-46.5,-29.8,-26,-24.4);c.bezierCurveTo(-15.8,-21.1,-7.5,-22.65,0,-22.65);c.bezierCurveTo(16,-22.65,20.3,-21.6,28,-24.2);c.bezierCurveTo(52,-31.7,65,-18.9,80,-20.8);},2.18);
    path(()=>{c.moveTo(-59,-44);c.bezierCurveTo(-49,-32,-33,-29,-23.5,-23.8);c.moveTo(61,-44);c.bezierCurveTo(49,-34,37,-29.6,24.6,-23.8);},1.14);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const border=side>0?'#b7967b':'#cfbfa6';
      path(()=>{c.moveTo(26.8,-22.8);c.lineTo(26.8,-6.7);c.lineTo(48.2,-6.7);c.lineTo(48.2,-20.2);c.lineTo(26.8,-20.2);},1.04,border);
      for(const zz of [-9.12,-17.94]){
        c.fillStyle='#a18c69';c.fillRect(27.6,zz-1.11,19.7,2.22);
        c.fillStyle='#625e40';c.fillRect(27.75,zz-.98,19.40,1.96);
      }
      if(side<0)path(()=>{c.moveTo(44.8,-9.8);c.lineTo(44.8,-17.0);},1.14,border);
      else{c.fillStyle=border;c.fillRect(33.15,-7.9,8.8,2.04);}
      path(()=>{c.moveTo(37.7,.05);c.bezierCurveTo(37.7,5.8,39.7,9.8,43.6,12.4);c.bezierCurveTo(46.7,14.8,48.2,16.9,51.4,17.6);},.88);
      c.beginPath();c.ellipse(17.6,13.82,7.64,1.08,0,0,TAU);c.fillStyle='#665f44';c.fill();
      c.beginPath();c.ellipse(17.2,-14.08,7.98,1.16,0,0,TAU);c.fill();
      c.restore();
    }
    c.beginPath();c.arc(0,26.55,4.84,0,TAU);c.fillStyle='#cfc3a3';c.fill();
    c.beginPath();c.arc(0,26.55,4.55,0,TAU);c.fillStyle='#6d6347';c.fill();
    // Painted ambient contact at the roots keeps the canopy grounded at every sun angle.
    function shadow(x,z,rx,rz,alpha){
      c.save();c.translate(x,z);c.scale(rx,rz);
      const sh=c.createRadialGradient(0,0,.03,0,0,1);
      sh.addColorStop(0,'rgba(39,51,37,'+alpha+')');sh.addColorStop(.55,'rgba(43,48,33,'+(alpha*.48)+')');sh.addColorStop(1,'rgba(35,45,33,0)');
      c.fillStyle=sh;c.fillRect(-1,-1,2,2);c.restore();
    }
    for(const [x,z,h] of trees) shadow(x,z,h*.53,h*.43,.41);
    for(const s of [-1,1]){
      shadow(s*16.6,13.6,11.5,2.4,.46);shadow(s*16.6,-13.7,11.5,2.30,.45);
      shadow(s*31.5,-4.1,8.3,4.3,.38);shadow(s*6.05,13.6,2.4,2.0,.35);
    }
    shadow(0,-17.2,13.8,6.4,.29);shadow(0,17.9,11.5,4.0,.25);
    c.restore();
    c.fillStyle='rgba(255,248,219,.09)';
    for(let i=0;i<215000;i++){const x=random()*w,y=random()*h;c.fillRect(x,y,.5+random()*1.45,.65);}
    c.fillStyle='rgba(49,61,40,.09)';
    for(let i=0;i<140000;i++)c.fillRect(random()*w,random()*h,.8,.8+random());
  });
}
function landscapeSurface(f,m) {
  const nx=150,nz=96,pos=[],uv=[],idx=[];
  for(let j=0;j<=nz;j++){
    const z=j/nz*DEPTH-END, edge=Math.max(0,Math.abs(z)-END+CORNER);
    const hw=HALF-CORNER+Math.sqrt(Math.max(0,CORNER*CORNER-edge*edge));
    for(let i=0;i<=nx;i++){
      const x=(i/nx*2-1)*hw;
      pos.push(x,grade(x,z),z);uv.push(x/WIDTH+.5,.5-z/DEPTH);
      if(i<nx&&j<nz){const k=j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}
    }
  }
  const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const grass=surface('Lawns and gravel carriage drives','#fff',{map:groundTexture(),roughness:.98});
  grass.userData.cast=false;f.add(g,grass);
  const rim=[];
  function edge(i,j){const k=(j*(nx+1)+i)*3;rim.push([pos[k],pos[k+2]]);}
  for(let j=0;j<=nz;j++)edge(nx,j);
  for(let i=nx-1;i>=0;i--)edge(i,nz);
  for(let j=nz-1;j>=0;j--)edge(0,j);
  for(let i=1;i<nx;i++)edge(i,0);
  function skirt(bottom,top,lowSpread,highSpread,material) {
    const positions=[],indices=[];
    for(let i=0;i<rim.length;i++){
      const [x,z]=rim[i],y0=bottom(x,z),y1=top(x,z);
      const k=i*2,next=(k+2)%(rim.length*2);
      positions.push(x*(1+lowSpread/HALF),y0,z*(1+lowSpread/END),x*(1+highSpread/HALF),y1,z*(1+highSpread/END));
      indices.push(k,k+1,next,k+1,next+1,next);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
    material.side=T.DoubleSide;f.add(geo,material);
  }
  skirt(()=>-.29,(x,z)=>grade(x,z)-.085,0,0,m.earth);
  skirt((x,z)=>grade(x,z)-.085,grade,0,0,m.turfEdge);
  skirt(()=>-.748,()=>-.29,.035,0,m.board);
  skirt(()=>-.80,()=>-.748,.035,.035,m.boardEdge);
  skirt(()=>-.96,()=>-.80,.014,.035,m.board);
  const under=[0,-.96,0],fan=[];
  rim.forEach(([x,z],i)=>{
    under.push(x*(1+.014/HALF),-.96,z*(1+.014/END));
    fan.push(0,i+1,(i+1)%rim.length+1);
  });
  const bottom=new T.BufferGeometry();
  bottom.setAttribute('position',new T.Float32BufferAttribute(under,3));bottom.setIndex(fan);bottom.computeVertexNormals();f.add(bottom,m.board);
}

const hedgeGeo=new RoundedBoxGeometry(1,1,1,2,.24);
const bud=new T.IcosahedronGeometry(1,0);
const coreGeo=new T.IcosahedronGeometry(1,3);
const corePos=coreGeo.attributes.position,coreColors=[];
for(let i=0;i<corePos.count;i++){
  const x=corePos.getX(i),y=corePos.getY(i),z=corePos.getZ(i);
  const grain=Math.sin(7*x+3*z)*Math.sin(6*z-4*y)+.48*Math.sin(12*y-3*x+4*z);
  const r=1+.119*grain;
  corePos.setXYZ(i,x*r,y*r,z*r);
  const brightness=.82+.15*y+.065*grain;
  coreColors.push(brightness,brightness*.99,brightness*.94);
}
coreGeo.setAttribute('color',new T.Float32BufferAttribute(coreColors,3));

function leafSpray() {
  const random=rng(1258),positions=[],colors=[];
  function triangle(a,b,c,brightness){
    positions.push(...a,...b,...c);
    colors.push(.72*brightness,.79*brightness,.73*brightness,brightness,brightness,brightness*.87,.88*brightness,.95*brightness,.85*brightness);
  }
  for(let j=0;j<19;j++){
    const a=random()*TAU,r=.12+random()*.67;
    const x=r*Math.cos(a),z=r*Math.sin(a),y=(random()-.5)*.64+r*.18;
    const len=.15+random()*.23,w=.075+random()*.075, tilt=(random()-.20)*.62;
    const dx=Math.cos(a)*len,dz=Math.sin(a)*len,wx=-Math.sin(a)*w,wz=Math.cos(a)*w;
    const root=[x-dx,y+tilt*len,z-dz],tip=[x+dx,y-tilt*len,z+dz];
    const mid=[x,y+.068,z],l=[x+wx,y,z+wz],right=[x-wx,y-.012,z-wz];
    const v=.88+random()*.12;
    triangle(root,l,mid,v);triangle(l,tip,mid,v);triangle(root,mid,right,v*.92);triangle(mid,tip,right,v*.92);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
}
const sprays=leafSpray();
const palettes=[
  [0x435e40,0x56724a,0x66834e,0x738c57,0x84985d],
  [0x526940,0x627948,0x7d8e4f,0x8e9b5d,0x99a66a],
  [0x3f5c42,0x507149,0x62824f,0x779158,0x879c62]
];
function makeTree(f,m,x,z,h,species,seed) {
  const r=rng(seed), s=f.child(x,grade(x,z)-.01,z);
  const bark=species===1?0x7c6e52:0x75654e, colors=palettes[species], lean=(r()-.5)*h*.11;
  const trunk1=[lean*.55,h*.27,h*(r()-.5)*.03],trunk2=[lean,h*.58,h*.032];
  s.rod(m.bark,[0,0,0],trunk1,h*.030,twig,bark);s.rod(m.bark,trunk1,trunk2,h*.022,twig,bark);
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    s.rod(m.bark,[Math.cos(a)*h*.047,.035,Math.sin(a)*h*.047],[0,h*.125,0],h*.014,twig,bark);
  }
  function crown(cx,cy,cz,size){
    const sy=size*(.81+r()*.27), sz=size*(.83+r()*.22), angle=r()*TAU;
    s.add(coreGeo,m.crown,cx,cy,cz,size*.87,sy*.86,sz*.87,0,angle,0,colors[r()<.50?2:3]);
    for(let k=0;k<25;k++){
      const dy=1-2*(k+.5)/25, theta=k*2.39996323+r()*.63,horiz=Math.sqrt(1-dy*dy);
      const dx=Math.cos(theta)*horiz,dz=Math.sin(theta)*horiz;
      const shade=Math.max(0,Math.min(4,Math.floor(2.5+dy*1.45+(r()-.5)*1.7)));
      const scale=size*(.32+r()*.21);
      s.add(sprays,m.leaves,cx+dx*size*.84,cy+dy*sy*.86,cz+dz*sz*.83,scale,scale,scale,r()*2,theta,r()*2,colors[shade]);
    }
  }
  for(let j=0;j<10;j++){
    const a=j*2.39996+r()*.52,t=j/10;
    const branchRad=h*((species===1?.235:.278)+r()*.075)*(1-.18*t);
    const baseY=h*(.20+.38*t), endY=h*(.51+.30*t+.075*r());
    const fork=[Math.cos(a)*branchRad*.52+lean*.4,baseY+(endY-baseY)*.58,Math.sin(a)*branchRad*.47];
    s.rod(m.bark,[lean*t,baseY,h*.02*t],fork,h*(.015-.004*t),twig,bark);
    for(const sign of [-1,1]){
      const a2=a+sign*(.20+r()*.26),ex=lean*.63+Math.cos(a2)*branchRad,ez=Math.sin(a2)*branchRad;
      const ey=endY+(r()-.4)*h*.085;
      const knuckle=[fork[0]+(ex-fork[0])*.53+.05*h*Math.sin(a2),fork[1]+(ey-fork[1])*.40,fork[2]+(ez-fork[2])*.52];
      s.rod(m.bark,fork,knuckle,h*.010,twig,bark);
      s.rod(m.bark,knuckle,[ex,ey,ez],h*.0068,twig,bark);
      const size=h*(.125+.042*r());
      crown(ex,ey,ez,size);
    }
  }
  for(let j=0;j<5;j++){
    const a=j*2.4; crown(lean+Math.cos(a)*h*.10,h*(.82+.04*r()),Math.sin(a)*h*.107,h*(.12+.03*r()));
  }
  crown(lean,h*.935,0,h*.102);
}

function hedge(f,m,x,z,length,depth,h,seed,yaw=0) {
  const r=rng(seed), y=grade(x,z),s=f.child(x,y,z,yaw);
  s.add(hedgeGeo,m.foliage,0,h*.52,0,length,h,depth,0,0,0,0x52693f);
  const n=Math.floor(length/.29);
  for(let i=0;i<n;i++){
    const xx=(i+r())/n*length-length/2;
    for(const sign of [-1,1]){
      const scale=.18+r()*.17;
      s.add(sprays,m.leaves,xx,h*(.56+.39*r()),sign*depth*(.29+.18*r()),scale,scale,scale,r(),r()*TAU,r(),palettes[0][1+Math.floor(r()*3)]);
    }
  }
}
const conical=turn([[.19,0],[.68,.05],[.79,.12],[.84,.24],[.77,.38],[.62,.58],[.42,.74],[.225,.89],[.047,.99],[0,1]],18);
const urn=turn([[.55,0],[.58,.10],[.40,.18],[.30,.25],[.32,.36],[.53,.45],[.73,.63],[.84,.81],[.82,.89],[.91,.95],[.91,1]],24);
function topiary(f,m,x,z,y,h,seed,potted=false) {
  const r=rng(seed);
  if(potted){
    f.box(m.ledge,x,y+.07,z,.83,.14,.83);
    f.add(urn,m.pot,x,y+.13,z,.52,.73,.52);
    y+=.83;
  }
  f.cyl(m.bark,x,y+.18,z,.074,.36);
  const width=h*.245;
  f.add(conical,m.foliage,x,y+.25,z,width,h,width,0,r()*PI,0,0x4c6642);
  for(let i=0;i<52;i++){
    const t=r(),a=r()*TAU,rad=(1-t)*width*.85;
    const scale=.115+.08*r();
    f.add(sprays,m.leaves,x+Math.cos(a)*rad,y+.30+t*h*.92,z+Math.sin(a)*rad,scale,scale,scale,r(),a,r(),palettes[0][1+Math.floor(r()*3)]);
  }
}
function flower(f,m,x,y,z,size,tint,theta=0) {
  f.add(bud,m.foliage,x,y+.085*size,z,.148*size,.125*size,.14*size,0,theta,0,0x536f47);
  for(let i=0;i<3;i++){
    const a=theta+i*TAU/3;
    f.add(bud,m.flower,x+Math.cos(a)*.061*size,y+(.18+.028*i)*size,z+Math.sin(a)*.061*size,.073*size,.066*size,.069*size,0,a,0,tint);
  }
}
function plantBeds(f,m) {
  const r=rng(34016),summer=[0xc68c82,0xb36366,0xd1a392,0xe2d6ae,0x995758];
  for(const side of [-1,1]){
    hedge(f,m,side*17.45,13.65,14.35,1.05,.87,784+side);
    hedge(f,m,side*18.46,-13.78,12.94,1.15,.96,884+side);
    for(let j=0;j<3;j++)for(let i=0;i<55;i++){
      const x=side*(10.28+i*.259+r()*.19),z=14.29+j*.168+r()*.12;
      flower(f,m,x,grade(x,z),z,.85+r()*.27,summer[Math.floor(r()*5)],r()*TAU);
    }
    topiary(f,m,side*5.8,14.10,4.10,2.10,567+side,true);
    for(const xx of [10.9,23.97])topiary(f,m,side*xx,13.66,grade(side*xx,13.66),2.32,121+xx+side);
    topiary(f,m,side*23.96,-13.83,grade(side*23.96,-13.83),2.58,948+side);
    topiary(f,m,side*10.1,-15.60,grade(side*10.1,-15.60),2.49,658+side);
    const islands=[[22.8,14.1,3.1],[12.2,14.0,2.1],[23.6,-14.2,3.3],[20.3,-14.9,2.0],[11.15,-16.0,1.7],[31.0,1.4,2.7],[44.6,1.4,2.5],[53.8,12.1,2.5],[67.8,11.5,2.2]];
    for(const [xx,zz,span] of islands){
      for(let i=0;i<11;i++){
        const a=r()*TAU,dist=Math.sqrt(r()),x=side*(xx+Math.cos(a)*dist*span*.65),z=zz+Math.sin(a)*dist*span*.33;
        const radius=.30+r()*.44, yy=grade(x,z)+radius*.51;
        f.add(coreGeo,m.crown,x,yy,z,radius,radius*(.70+r()*.36),radius*.90,0,r()*PI,0,palettes[0][1+Math.floor(r()*3)]);
        for(let j=0;j<4;j++){
          const k=r()*TAU,scale=radius*.46;
          f.add(sprays,m.leaves,x+Math.cos(k)*radius*.67,yy+radius*.44,z+Math.sin(k)*radius*.67,scale,scale,scale,r(),k,r(),palettes[0][2+Math.floor(r()*3)]);
        }
      }
    }
  }
  const centerZ=26.55;
  for(let ring=0;ring<3;ring++){
    const radius=3.52+ring*.325,count=Math.floor(TAU*radius/.215);
    for(let i=0;i<count;i++){
      const a=(i+r()*.52)*TAU/count,rr=radius+(r()-.5)*.21;
      const x=Math.cos(a)*rr,z=centerZ+Math.sin(a)*rr;
      const tints=ring===0?[0xe0d7bb,0xf0e2bd]:ring===1?[0xb67572,0xc3867a]:[0x967c94,0xb19baf];
      flower(f,m,x,grade(x,z),z,.86+r()*.43,tints[i%2],a);
    }
  }
}

function roseGeometry() {
  const positions=[],colors=[];
  function tri(a,b,c,shade){
    positions.push(...a,...b,...c);
    colors.push(shade,shade*.95,shade*.88,1,.99,.94,.86,.82,.79);
  }
  for(const [ring,count,radius] of [[0,6,1],[1,5,.65],[2,3,.32]]){
    for(let i=0;i<count;i++){
      const a=i*TAU/count+ring*.58;
      const petal=(r,t,y)=>[Math.cos(a+t)*r*radius,y,Math.sin(a+t)*r*radius];
      const root=petal(.19,0,ring*.16),tip=petal(1,0,.57+ring*.20);
      const left=petal(.86,-.48,.69+ring*.18),right=petal(.86,.48,.69+ring*.18);
      const fold=petal(.62,0,.28+ring*.17);
      tri(root,left,fold,.69);tri(left,tip,fold,.94);tri(tip,right,fold,.94);tri(right,root,fold,.75);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();return g;
}
const rosette=roseGeometry();
function roseBush(f,m,x,z,seed,tint) {
  const r=rng(seed),s=f.child(x,grade(x,z),z),size=.37+r()*.12;
  s.add(coreGeo,m.crown,0,.34,0,size,.31,size*.90,0,r()*PI,0,0x526e49);
  for(let j=0;j<8;j++){
    const a=j*2.39996,rr=size*(.34+r()*.72),xx=Math.cos(a)*rr,zz=Math.sin(a)*rr,yy=.45+.20*r();
    s.rod(m.bark,[0,.13,0],[xx,yy,zz],.012,twig,0x536146);
    s.add(sprays,m.leaves,xx*.9,yy-.10,zz*.9,.22,.22,.22,r(),a,r(),0x6a8256);
    const petal=.104+r()*.043;
    s.add(rosette,m.petals,xx,yy,zz,petal,petal,petal,(r()-.5)*.88,a,(r()-.5)*.88,tint);
  }
}
function floweringTree(f,m,x,z,h,seed) {
  const r=rng(seed),s=f.child(x,grade(x,z),z),fork=[.06,h*.43,-.035];
  s.rod(m.bark,[0,0,0],fork,.087,twig,0x796952);
  for(let j=0;j<7;j++){
    const a=j*2.4+r()*.2,rad=h*(.16+.13*r()),xx=Math.cos(a)*rad,zz=Math.sin(a)*rad;
    const y=h*(.7+.23*r()),spread=.39+.17*r(),knee=[xx*.46,y*.78,zz*.47];
    s.rod(m.bark,fork,knee,.045,twig,0x7e6d55);s.rod(m.bark,knee,[xx,y,zz],.025,twig,0x806b51);
    s.add(coreGeo,m.crown,xx,y,zz,spread*1.14,spread*.77,spread,0,a,0,0x788955);
    for(let k=0;k<19;k++){
      const b=k*2.4,dy=1-2*(k+.5)/19,radius=Math.sqrt(1-dy*dy)*spread*(.91+r()*.19);
      const px=xx+radius*Math.cos(b),pz=zz+radius*Math.sin(b),py=y+dy*spread*.72;
      s.add(sprays,m.leaves,px,py,pz,.36,.31,.36,r(),b,r(),k%3?0x82935c:0x718953);
      if(k%2===0)s.add(bud,m.flower,px,py+.04,pz,.049,.033,.052,0,b,0,k%3?0xe4cfbc:0xcda8a3);
    }
  }
}
function eastPergola(f,m) {
  const base=1.20,s=f.child(-46.18,base,-13.58,PI/2),span=10.80,depth=2.18;
  s.box(m.base,0,-.55,0,span+.55,1.08,depth+.58);
  s.box(m.paving,0,-.025,0,span+.57,.084,depth+.60);
  for(const side of [-1,1]){
    const z=side*depth/2;
    for(let j=0;j<6;j++){
      const x=(j/5-.5)*span;
      s.box(m.ledge,x,.11,z,.34,.22,.34);s.box(m.sash,x,1.42,z,.215,2.60,.215);
      s.box(m.trim,x,2.69,z,.34,.15,.33);
      if(side<0&&j<5){
        const next=x+span/5;
        s.box(m.sash,(x+next)*.5,.62,z,span/5-.18,.09,.089);
        s.box(m.sash,(x+next)*.5,2.43,z,span/5-.18,.09,.089);
        for(let t=-1;t<=3;t++){
          const offset=t*.52;
          for(const dir of [-1,1]){
            const lo=Math.max(0,-offset),hi=Math.min(1.81,1.94-offset);
            if(hi<=lo)continue;
            const xx=v=>dir===1?x+.10+offset+v:next-.10-offset-v;
            s.beam(m.sash,[xx(lo),.62+lo,z],[xx(hi),.62+hi,z],.040,.049);
          }
        }
      }
    }
    s.box(m.sash,0,2.85,z,span+.70,.24,.15);
  }
  for(let j=0;j<21;j++){
    const x=(j/20-.5)*(span+.36);
    s.box(m.trim,x,3.035,0,.105,.16,depth+.84);
    for(const sign of [-1,1])s.box(m.sash,x,2.979,sign*(depth/2+.31),.105,.22,.18);
  }
  for(const z of [-.74,-.25,.25,.74])s.box(m.sash,0,3.145,z,span+.52,.065,.083);
  const r=rng(299);
  for(let i=0;i<105;i++){
    const x=(r()-.5)*span,z=-depth/2+r()*.65;
    if(Math.cos(x*1.09)+r()*.95<.10)continue;
    s.add(sprays,m.leaves,x,3.17+r()*.13,z,.36,.29,.38,r(),r()*TAU,r(),0x718459);
  }
}
function formalGardens(model,m) {
  m.petals=surface('Garden roses · layered petals','#fff',{vertexColors:true,side:T.DoubleSide,roughness:.94});
  const rose=model.group('Rose Garden · flowering crabapples and rose borders');
  const east=model.group('Jacqueline Kennedy Garden · trellised pergola and mixed borders');
  eastPergola(east,m);
  const pastel=[0xeddfc4,0xc39798,0xb3a0b9,0xd3bd97],roses=[0xd49c91,0xd6b5a9,0xac6263,0xede2bc];
  const random=rng(72804);
  for(const [row,z] of [-9.12,-17.94].entries()){
    for(const side of [-1,1]){
      const f=side===1?rose:east,innerZ=z+(row===0?-.90:.90);
      // Short hedge segments follow the east–west grade without hovering above the soil.
      for(let j=0;j<5;j++)hedge(f,m,side*(29.65+j*3.9),innerZ,3.92,.25,.26,811+j);
      for(const edge of [-1,1]){
        for(let j=0;j<26;j++){
          const xx=side*(28.12+j*.738),zz=z+edge*.58+(random()-.5)*.26;
          if(side<0&&Math.abs(xx+46.18)<1.25)continue;
          const y=grade(xx,zz),scale=.25+.11*random(),green=j%3?0x687c50:0x849263;
          f.add(sprays,m.leaves,xx,y+.15,zz,scale*1.4,scale,scale*1.4,random(),random()*TAU,0,green);
          flower(f,m,xx+.16,y,zz,1.0+.25*random(),(side>0?roses:pastel)[Math.floor(j/4+row)%4],random()*TAU);
        }
      }
      for(let j=0;j<20;j++){
        const x=side*(28.36+j*.94);
        if(side<0&&Math.abs(x+46.18)<1.43)continue;
        const zz=z+(j%2-.5)*.40;
        if(side===1)roseBush(f,m,x,zz,1915+row*179+j,roses[(row+Math.floor(j/3))%4]);
        else{
          for(let k=0;k<6;k++){
            const xx=x+Math.cos(k*2.4)*.30,z2=zz+Math.sin(k*2.4)*.39;
            flower(f,m,xx,grade(xx,z2),z2,1.35+(j%3)*.12,pastel[(row+Math.floor(j/3))%4],k);
          }
        }
      }
    }
    for(const [j,x] of [30.3,35.0,39.9,44.5].entries())floweringTree(rose,m,x,z+(row===0?.67:-.67),2.92+(j%2)*.29,700+j+row*140);
    for(const x of [-29.8,-34.7,-39.8])topiary(east,m,x,z,grade(x,z),1.57,483+row*120+x);
  }
}

function fountain(f,m) {
  const cz=26.55, y=grade(0,cz), s=f.child(0,y,cz);
  const basin=turn([[0,.0],[3.28,.0],[3.30,.10],[3.25,.16],[3.26,.25],[3.33,.28],[3.33,.36],[3.26,.405],[3.03,.405],[2.96,.34],[2.92,.22],[0,.22]],96);
  s.add(basin,m.ledge);
  const waterTexture=canvasMap(256,256,(c,w,h)=>{
    const r=rng(475),im=c.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=(j*w+i)*4,dist=Math.hypot(i-w/2,j-h/2);
      const d=4.6*Math.sin(dist*.68+Math.sin(j*.17)) +3.8*Math.sin(i*.25+j*.16)+r()*9;
      im.data.set([96+d,150+d,143+d,255],k);
    }
    c.putImageData(im,0,0);
  });
  const water=surface('Fountain · rippling water','#ffffff',{map:waterTexture,roughness:.28,metalness:.10});
  s.cyl(water,0,.288,0,3.02,.036);
  const lip=surface('Fountain · ripple highlights','#a1c5b3',{roughness:.32});lip.userData.cast=false;
  for(const r of [.52,.82,1.14,1.63,2.36,2.57])s.add(circleRing(r,.010),lip,0,.313,0);
  const plume=turn([[.13,0],[.19,.07],[.15,.18],[.109,.4],[.081,.63],[.066,.78],[.036,.91],[.007,1]],18);
  s.add(plume,m.spray,0,.31,0,1,1.92,1);
  const jet=cached('fountain arc',()=>tube(Array.from({length:15},(_,i)=>{
    const t=i/14;return [.15+t*.99,.33+.95*Math.sin(PI*t)-.015*t,0];
  }),.024,6));
  for(let i=0;i<9;i++){const a=i*TAU/9;s.add(jet,m.spray,0,0,0,1,1+(i%3)*.045,1,0,a,0);}
  const r=rng(445);
  for(let i=0;i<106;i++){
    const t=r(),a=r()*TAU,rad=(.075+.28*t)*Math.sqrt(r());
    s.add(bud,m.spray,rad*Math.cos(a),.39+t*1.74,rad*Math.sin(a),.012+r()*.015,.018+r()*.033,.015);
  }
}
export function gardens(model,m) {
  const leavesTexture=canvasMap(256,256,(c,w,h)=>{
    const r=rng(780);c.fillStyle='#dadfd4';c.fillRect(0,0,w,h);
    for(let i=0;i<4800;i++){
      const shade=Math.floor(167+r()*88);
      c.fillStyle='rgb('+shade+','+(shade+1)+','+Math.max(0,shade-4)+')';
      c.beginPath();c.ellipse(r()*w,r()*h,1.1+r()*4.1,.7+r()*2.1,r()*PI,0,TAU);c.fill();
    }
  });
  m.crown=surface('Tree crowns · inner foliage','#ffffff',{map:leavesTexture,vertexColors:true,roughness:1});
  m.leaves=surface('Individual leaf sprays','#ffffff',{vertexColors:true,roughness:.95,side:T.DoubleSide});
  landscapeSurface(model.group('Landscape · graded lawns and display plinth'),m);
  const canopy=model.group('Specimen trees');
  trees.forEach(([x,z,h,species],i)=>makeTree(canopy,m,x,z,h,species,3202+i*997));
  const planting=model.group('Formal gardens · boxwood, urns and flower borders');
  plantBeds(planting,m);
  formalGardens(model,m);
  fountain(model.group('North Lawn · fountain'),m);
  const lighting=model.group('Garden lanterns');
  for(const sign of [-1,1])for(const [x,z] of [[10.62,18.25],[6.2,-22.3]]){
    const xx=sign*x,y=grade(xx,z);
    lighting.cyl(m.bronze,xx,y+.08,z,.23,.16);
    lighting.add(turnLamp,m.bronze,xx,y+.15,z);
    lantern(lighting,m,xx,y+2.11,z,.68);
  }
}
const turnLamp=turn([[.16,0],[.16,.09],[.12,.19],[.101,.27],[.085,.30],[.072,1.57],[.105,1.67],[.10,1.76],[.065,1.81],[.09,1.97]],16);
