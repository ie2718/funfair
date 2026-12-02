import * as T from 'three';
import { PI, TAU, ball, cached, dDeck, drum, ellipticalWall, polygon, solid, tube, turn } from './geometry.js';
import { flagMap, surface } from './materials.js';

const W=51.6, D=25.4, Z=D/2, X=W/2;
const whiteShaft=turn([[.97,0],[.995,.022],[1,.12],[.995,.26],[.976,.43],[.947,.6],[.90,.79],[.85,.975],[.84,1]],48);
const baseMould=turn([[1.23,0],[1.24,.09],[1.25,.16],[1.17,.23],[1.06,.29],[1.05,.39],[1.12,.49],[1.13,.57],[1.07,.65],[.98,.72],[.97,.84],[1.035,.89],[1.035,.96],[1,1]],48);
const capital=turn([[.85,0],[.9,.06],[.93,.14],[.88,.23],[.89,.34],[1.01,.42],[1.10,.62],[1.14,.76],[1.12,.89],[1.17,1]],40);
const baluster=turn([[.87,0],[.87,.09],[.60,.13],[.53,.21],[.70,.34],[.79,.44],[.78,.51],[.63,.62],[.40,.73],[.36,.82],[.52,.89],[.75,.93],[.78,1]],12);
const volute=tube(Array.from({length:38},(_,i)=>{
  const t=i/37,a=PI*.53+t*PI*3.5,r=.405*(1-t)+.042;
  return [Math.cos(a)*r,Math.sin(a)*r,.015*t];
}),.063,7);
const cushionLip=tube([[-1.14,-.48,.84],[-1.03,-.20,.96],[-.79,-.10,1.02],[-.49,-.15,1.10],[0,-.23,1.14],[.49,-.15,1.10],[.79,-.10,1.02],[1.03,-.20,.96],[1.14,-.48,.84]],.052,7);

function ionic(f,m,x,y,z,h,r) {
  const foot=h*.087, base=r*.66, cap=r*.98;
  f.box(m.ledge,x,y+foot*.49,z,r*2.66,foot*.98,r*2.66);
  f.box(m.trim,x,y+foot-.048,z,r*2.76,.12,r*2.76);
  f.add(baseMould,m.trim,x,y+foot,z,r,base,r);
  const shaftH=h-foot-base-cap;
  f.add(whiteShaft,m.stone,x,y+foot+base,z,r,shaftH,r);
  const top=y+h;
  f.add(capital,m.trim,x,top-cap,z,r,cap*.72,r);
  for (let i=0;i<16;i++){
    const a=i*TAU/16;
    f.add(ball,m.ledge,x+Math.sin(a)*r*.99,top-cap*.49,z+Math.cos(a)*r*.99,r*.095,r*.14,r*.09);
  }
  for(const sign of [-1,1]){
    f.add(drum,m.ledge,x+sign*r*.89,top-r*.42,z,r*.36,r*1.6,r*.36,PI/2);
    for(const face of [-1,1]){
      f.add(volute,m.trim,x+sign*r*.89,top-r*.43,z+face*r*.84,r,r,r,0,sign*face<0?PI:0);
      f.add(ball,m.trim,x+sign*r*.89,top-r*.43,z+face*r*.847,r*.089,r*.089,r*.055);
    }
  }
  for(const face of [-1,1]){
    const ornament=f.child(x,top,z,face<0?PI:0);
    ornament.add(cushionLip,m.trim,0,0,0,r,r,r);
    for(let k=0;k<8;k++){
      const a=k*TAU/8;
      ornament.add(ball,m.trim,.17*r*Math.cos(a),-.44*r+.17*r*Math.sin(a),1.125*r,r*.151,r*.097,r*.087,0,0,a);
    }
    for(let k=0;k<5;k++){
      const a=.28+k*TAU/5;
      ornament.add(ball,m.trim,.09*r*Math.cos(a),-.44*r+.09*r*Math.sin(a),1.186*r,r*.096,r*.076,r*.057,0,0,a);
    }
    ornament.add(ball,m.ledge,0,-.44*r,1.24*r,r*.07,r*.07,r*.047);
  }
  f.cyl(m.trim,x,top-cap*.93,z,r*.90,r*.072);
  f.box(m.trim,x,top-r*.095,z,r*2.8,r*.19,r*2.41);
}

function hoodShape(w,h,arched) {
  const n=arched?24:2;
  return Array.from({length:n+1},(_,i)=>{
    const t=2*i/n-1;
    return [t*w/2,h*(arched?1-t*t:1-Math.abs(t))];
  });
}
function pediment(f,m,x,y,z,w,h,arched=false,large=false) {
  const outline=hoodShape(w,h,arched);
  const face=cached(['pediment',w,h,arched].join('/'),()=>polygon([...outline,[w*.5,-.035],[-w*.5,-.035]],1));
  const d=large?.78:.28;
  f.add(face,large?m.stone:m.ledge,x,y,z,1,1,d);
  const section=large?.15:.062, lip=large?.22:.095;
  const band=cached(['raking moulding',w,h,arched,large].join('/'),()=>{
    const outer=hoodShape(w+lip*2,h+section*.4,arched).map(([a,b])=>[a,b+section]);
    const inner=hoodShape(w+lip*2,h,arched).reverse();
    return polygon([...outer,...inner],1);
  });
  f.add(band,m.trim,x,y,z-.035,1,1,d+lip+.035);
  const inner=cached(['pediment bead',w,h,arched,large].join('/'),()=>{
    const top=outline.map(([a,b])=>[a*.96,b*.90-.045]);
    return polygon([...top,...top.map(([a,b])=>[a,b-section*.43]).reverse()],1);
  });
  f.add(inner,m.trim,x,y,z+d-.03,1,1,large?.105:.065);
  f.box(m.trim,x,y-.035,z+d*.57,w+lip*2,large?.17:.105,d+lip);
  if(large) {
    for(let i=1;i<42;i++){
      const t=i/42,xx=(t-.5)*w;
      f.add(cached('raking dentil',()=>new T.BoxGeometry(1,1,1)),m.ledge,x+xx,y+h*(1-Math.abs(t*2-1))-.125,z+d+.012,.136,.16,.17,0,0,t<.5?Math.atan2(h,w/2):-Math.atan2(h,w/2));
    }
  }
}

function casing(f,m,w,b,h,hood) {
  const t=.146, cap=b+h;
  for(const s of [-1,1]){
    f.box(m.ledge,s*(w/2+t*.42),b+h*.5,.015,t*1.48,h+.29,.22);
    f.box(m.trim,s*(w/2+t*.84),b+h*.5,.105,t*.63,h+.30,.15);
    f.box(m.sash,s*(w/2-.045),b+h*.5,-.087,.09,h,.11);
  }
  f.box(m.ledge,0,cap+.074,.03,w+.34,.20,.26);
  f.box(m.trim,0,cap+.16,.11,w+.43,.082,.22);
  f.box(m.trim,0,b-.03,.13,w+.49,.145,.49);
  f.box(m.ledge,0,b-.14,.065,w+.31,.10,.28);
  for(const s of [-1,1]){
    f.box(m.ledge,s*(w*.45),b-.233,.06,.17,.22,.23);
    if(hood){
      f.box(m.ledge,s*(w/2+.095),cap+.31,.05,.145,.27,.27);
      f.add(ball,m.trim,s*(w/2+.095),cap+.385,.19,.081,.092,.068);
    }
  }
  if(hood) pediment(f,m,0,cap+.49,.055,w+.59,.48,hood==='segment');
}
function sashWindow(f,m,w,b,h,variation,hood=null,rows=4) {
  casing(f,m,w,b,h,hood);
  const glass=m.glass[Math.abs(variation)%m.glass.length];
  f.box(glass,0,b+h/2,-.193,w,h,.06);
  const z=-.084;
  f.box(m.sash,0,b+.042,z,w,.085,.115);
  f.box(m.sash,0,b+h-.042,z,w,.085,.115);
  for(let i=1;i<3;i++) f.box(m.sash,(i/3-.5)*w,b+h/2,z,.039,h,.075);
  for(let i=1;i<rows;i++) f.box(m.sash,0,b+i*h/rows,z+.013,w,i*2===rows?.077:.04,.083);
}

function fanlight(f,m,y,r) {
  const geo=cached('half round fanlight',()=>{
    const s=new T.Shape();s.moveTo(-1,0);s.absarc(0,0,1,PI,0,true);s.closePath();return solid(s,.04);
  });
  f.add(geo,m.glass[3],0,y,-.12,r,r,1);
  const border=cached('fanlight carved border',()=>{
    const s=new T.Shape();s.moveTo(-1.19,0);s.absarc(0,0,1.19,PI,0,true);s.lineTo(1,0);s.absarc(0,0,1,0,PI,false);s.closePath();return solid(s,.19);
  });
  f.add(border,m.trim,0,y,-.015,r,r,1);
  for(let i=1;i<8;i++){
    const a=PI*i/8;
    f.rod(m.sash,[Math.cos(a)*.1,y+Math.sin(a)*.1,-.032],[Math.cos(a)*r,y+Math.sin(a)*r,-.032],.023);
  }
  f.box(m.trim,0,y-.015,.045,r*2.46,.114,.282);
  f.box(m.trim,0,y+r*1.13,.092,.22,.23,.27);
}
function entrance(f,m,w,b,h) {
  casing(f,m,w,b,h,null);
  fanlight(f,m,b+h+.22,w*.48);
  for(const side of [-1,1]){
    for(let i=0;i<15;i++){
      const t=i/14;
      f.add(ball,i%3===0?m.trim:m.ledge,side*(.20+t*1.42),b+h+1.72-.50*Math.sin(PI*t)-.26*t,.14,.075,.11,.055,0,0,side*(.4-t));
    }
  }
}
function opening(wall,x,w,b,top,radius=0) {
  const s=new T.Path();
  s.moveTo(x-w/2,b);s.lineTo(x-w/2,top);
  if(radius>0){
    s.lineTo(x-radius,top);s.absarc(x,top,radius,PI,0,true);
  }
  s.lineTo(x+w/2,top);s.lineTo(x+w/2,b);s.closePath();
  wall.holes.push(s);
}
function rustication(f,m,bay,w,b,h) {
  const bands=7,height=3.84/bands;
  for(let row=0;row<bands;row++){
    const mid=(row+.5)*height;
    const ranges=mid+height/2>b && mid-height/2<b+h?[[-bay/2,-w/2],[w/2,bay/2]]:[[-bay/2,bay/2]];
    for(const [a,z] of ranges){
      const count=Math.max(1,Math.round((z-a)/1.65));
      for(let i=0;i<count;i++){
        const bw=(z-a)/count;
        f.box(m.base,a+(i+.5)*bw,mid,.008,bw-.018,height-.027,.078);
      }
    }
  }
}
function pilaster(f,m,x) {
  f.box(m.ledge,x,4.04,.112,1.05,.42,.40);
  f.box(m.trim,x,4.26,.155,.97,.14,.37);
  f.box(m.stone,x,9.11,.065,.78,9.60,.28);
  f.box(m.ledge,x,13.82,.14,.91,.20,.34);
  f.box(m.trim,x,13.99,.16,1.15,.17,.43);
  for(const side of [-1,1]) f.add(volute,m.trim,x+side*.39,13.80,.32,.47,.47,.47,0,side>0?0:PI);
}
function facade(f,m,width,n,side) {
  const bay=width/n;
  const wall=new T.Shape();
  wall.moveTo(-width/2,0);wall.lineTo(width/2,0);wall.lineTo(width/2,14.20);wall.lineTo(-width/2,14.20);wall.closePath();
  for(let i=0;i<n;i++){
    const x=(i+.5)*bay-width/2, s=f.child(x,0,0);
    const door=i===(n-1)/2 && side==='north';
    const sideFan=i===(n-1)/2 && side==='end';
    const w=door?2.05:1.67, b=door?4.04:4.72, h=door?2.81:3.16;
    const lowerW=1.45, lowerB=.60, lowerH=1.96;
    opening(wall,x,lowerW,lowerB,lowerB+lowerH);
    rustication(s,m,bay,lowerW,lowerB,lowerH);
    sashWindow(s,m,lowerW,lowerB,lowerH,i+2,null,3);
    opening(wall,x,w,b,b+h+(door?.22:0),door?w*.48:0);
    if(door) entrance(s,m,w,b,h);
    else sashWindow(s,m,w,b,h,i+(side==='north'?0:2),i%2===0?'triangle':'segment');
    const upperB=10.23,upperH=2.78;
    opening(wall,x,1.61,upperB,upperB+upperH+(sideFan?.12:0),sideFan?.79:0);
    sashWindow(s,m,1.61,upperB,upperH,i*5+1);
    if(sideFan) {
      fanlight(s,m,upperB+upperH+.12,.79);
    }
    if(side!=='north' && i<n-1) pilaster(f,m,x+bay/2);
  }
  f.add(solid(wall,.62),m.stone,0,0,-.62);
  for(const sign of [-1,1]) if(side!=='north') pilaster(f,m,sign*(width/2-.47));
  for(let i=0;i<Math.floor(width/.43);i++){
    f.box(m.trim,-width/2+(i+.50)*width/Math.floor(width/.43),14.60,.30,.153,.173,.27);
  }
}

function lineRail(f,m,x1,z1,x2,z2,y,h,spaces) {
  const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz), a=Math.atan2(-dz,dx);
  const s=f.child((x1+x2)/2,y,(z1+z2)/2,a);
  s.box(m.ledge,0,h*.105,0,len+.06,h*.21,.45);
  s.box(m.trim,0,h*.90,0,len+.10,h*.18,.49);
  s.box(m.ledge,0,h*.789,0,len+.04,h*.059,.394);
  const postW=.45,span=len/spaces;
  for(let i=0;i<=spaces;i++){
    const x=-len/2+i*span;
    s.box(m.stone,x,h*.52,0,postW,h*.72,.42);
    s.box(m.trim,x,h*.94,0,postW+.115,h*.17,.52);
  }
  for(let j=0;j<spaces;j++){
    const inside=span-postW,count=Math.max(1,Math.floor(inside/.335));
    for(let k=0;k<count;k++){
      const x=-len/2+j*span+postW*.5+(k+.5)*inside/count;
      s.add(baluster,m.trim,x,h*.19,0,.127,h*.62,.127);
    }
  }
}
function straightEntablature(f,m) {
  const moulds=[[3.81,.16,.16,m.ledge],[3.95,.115,.225,m.trim],[14.10,.23,.17,m.ledge],
    [14.27,.105,.235,m.trim],[14.415,.19,.185,m.stone],[14.73,.135,.35,m.ledge],
    [14.86,.14,.49,m.trim],[15.01,.16,.56,m.ledge],[15.12,.085,.59,m.trim]];
  for(const [y,h,d,mat] of moulds) f.box(mat,0,y,0,W+2*d,h,D+2*d);
  for(const z of [-Z,Z]) {
    f.box(m.stone,0,15.34,z,W+.18,.43,.41);
    lineRail(f,m,-X,z,X,z,15.49,.78,13);
  }
  for(const x of [-X,X]){
    f.box(m.stone,x,15.34,0,.41,.43,D-.15);
    lineRail(f,m,x,-Z,x,Z,15.49,.78,6);
  }
}
function lantern(f,m,x,y,z,size=1) {
  const s=f.child(x,y,z);
  const body=cached('lantern bell',()=>turn([[.10,0],[.26,.11],[.36,.18],[.35,.22],[.29,.30],[.13,.41],[.075,.49]],8));
  const cover=cached('octagonal lantern glass',()=>new T.CylinderGeometry(.295,.245,.68,8));
  s.add(body,m.bronze,0,.53*size,0,size,size,size);
  s.add(cover,m.lampGlass,0,.373*size,0,size,size,size);
  s.cyl(m.bronze,0,.035*size,0,.28*size,.085*size);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    s.rod(m.bronze,[Math.sin(a)*.25*size,.04*size,Math.cos(a)*.25*size],[Math.sin(a)*.30*size,.70*size,Math.cos(a)*.30*size],.018*size);
  }
  s.add(ball,m.brass,0,-.065*size,0,.052*size,.105*size,.052*size);
}
function northPortico(f,m) {
  const half=8.82,front=21.02,back=Z-.07,mid=(front+back)/2,length=front-back, floor=2.69;
  f.box(m.paving,0,floor-.09,mid,half*2+.16,.20,length+.14);
  for(let i=0;i<8;i++){
    const d=3.27-i*.35, h=(i+1)*.168;
    f.box(m.ledge,0,floor+h/2,Z+d/2,13.95,h,d);
    f.box(m.trim,0,floor+h-.025,Z+d-.045,14.02,.058,.12);
  }
  for(const x of [-7.91,-2.69,2.69,7.91]) ionic(f,m,x,floor,front-.73,13.9-floor,.596);
  for(const sign of [-1,1]){
    for(const z of [14.13,17.32]) ionic(f,m,sign*7.91,floor,z,13.9-floor,.596);
    f.box(m.ledge,sign*5.32,floor+.31,front-.73,3.76,.62,.85);
    f.box(m.trim,sign*5.32,floor+.64,front-.73,3.94,.11,.97);
    f.box(m.soil,sign*5.32,floor+.704,front-.73,3.59,.036,.64);
    for(let k=0;k<17;k++){
      const xx=sign*5.32+(k-8)*.205;
      f.add(ball,m.foliage,xx,floor+.795,front-.73,.145,.118,.21,0,0,0,0x53704b);
      f.add(ball,m.flower,xx,floor+.893,front-.73+Math.sin(k)*.10,.083,.065,.09,0,0,0,[0xb65e54,0xd4b69e,0xa55c5c][k%3]);
    }
  }
  for(const [y,h,d,mat] of [[13.99,.19,.03,m.trim],[14.20,.25,.00,m.ledge],[14.44,.21,.12,m.stone],
    [14.61,.10,.19,m.trim],[14.81,.13,.32,m.ledge],[14.94,.15,.40,m.trim]]){
    f.box(mat,0,y,mid,half*2+d*2,h,length+2*d);
  }
  for(let x=-half+.16;x<half;x+=.405) f.box(m.trim,x,14.71,front+.18,.15,.155,.20);
  for(const sign of [-1,1])for(let z=back;z<front;z+=.405)f.box(m.trim,sign*(half+.15),14.71,z,.20,.155,.15);
  const gableW=half*2+.52, gableH=3.55;
  const roof=cached('north portico gable',()=>polygon([[-gableW/2,0],[gableW/2,0],[0,gableH]],1));
  f.add(roof,m.slate,0,15.00,.60,1,1,front-.48);
  pediment(f,m,0,15.015,front-.38,gableW,gableH,false,true);
  for(const sign of [-1,1]){
    for(let i=0;i<10;i++){
      const xx=sign*(i+.4)*gableW*.05, yy=15.02+gableH*(1-Math.abs(xx)/(gableW/2));
      f.rod(m.seam,[xx,yy+.034,.65],[xx,yy+.034,front-.20],.035);
    }
  }
  f.rod(m.bronze,[0,8.75,17.08],[0,13.86,17.08],.028);
  lantern(f,m,0,7.28,17.08,1.46);
}

function arcPoint(t,rx,rz,z0=-Z) {return [rx*Math.sin(t),z0-rz*Math.cos(t)];}
function arcMould(f,m,rx,rz,y,h,mat) { f.add(dDeck(rx,rz,h),mat,0,y,-Z+.015); }
function arcBalconyRail(f,m,rx,rz,y,h,stone) {
  const n=64;
  for(let i=0;i<n;i++){
    const a=-PI/2+i*PI/n,b=a+PI/n;
    const [x1,z1]=arcPoint(a,rx,rz),[x2,z2]=arcPoint(b,rx,rz);
    for(const elev of stone?[.11,.88]:[.18,.92]){
      const y0=y+h*elev;
      const mid=f.child((x1+x2)/2,y0,(z1+z2)/2,Math.atan2(-(z2-z1),x2-x1));
      mid.box(stone?m.trim:m.rail,0,0,0,Math.hypot(x2-x1,z2-z1)+.018,stone?.145:.052,stone?.42:.064);
    }
  }
  const count=stone?74:96;
  for(let i=0;i<=count;i++){
    const a=-PI/2+i*PI/count,[x,z]=arcPoint(a,rx,rz);
    if(stone && (i%12===0 || i===count)) {
      const p=f.child(x,y,z,Math.atan2(Math.sin(a)/rx,-Math.cos(a)/rz));
      p.box(m.stone,0,h*.51,0,.42,h*.77,.39);
      p.box(m.trim,0,h*.94,0,.50,h*.14,.48);
    } else if(stone) f.add(baluster,m.trim,x,y+h*.16,z,.127,h*.65,.127);
    else f.cyl(m.rail,x,y+h*.53,z,i%12===0?.043:.020,h*.84);
  }
}
function podiumArch(width,height) {
  const k='arcade/'+width.toFixed(3);
  return cached(k,()=>{
    const s=new T.Shape(), a=width*.322, spring=height*.43;
    s.moveTo(-width/2,0);s.lineTo(-a,0);s.lineTo(-a,spring);
    s.absellipse(0,spring,a,height*.29,PI,0,true);
    s.lineTo(a,0);s.lineTo(width/2,0);s.lineTo(width/2,height);s.lineTo(-width/2,height);s.closePath();
    return solid(s,.57);
  });
}
function southStairs(f,m,side) {
  const steps=23, width=2.08;
  function point(t,offset=0) {
    const x=9.32+8.1*t, z=-15.38-1.2*t-4.9*t*t;
    const dx=8.1,dz=-1.2-9.8*t,len=Math.hypot(dx,dz);
    return [side*(x-offset*dz/len),z+offset*dx/len];
  }
  for(let i=0;i<steps;i++){
    const a=i/steps,b=(i+1)/steps, [x1,z1]=point(a),[x2,z2]=point(b), h=3.93*(1-a)+.055;
    const mid=f.child((x1+x2)/2,0,(z1+z2)/2,Math.atan2(-(z2-z1),x2-x1));
    const d=Math.hypot(x2-x1,z2-z1)+.035;
    mid.box(m.base,0,h/2,0,d,h,width);
    mid.box(m.trim,0,h-.035,0,d+.035,.075,width+.08);
    for(const sign of [-1,1]){
      const p=point(a,sign*(width*.5+.03)),q=point(b,sign*(width*.5+.03));
      const midY=.75;
      mid.box(m.ledge,0,h+.2,sign*(width/2+.025),d+.03,.405,.22);
      f.rod(m.trim,[p[0],h+midY,p[1]],[q[0],h+midY-3.93/steps,q[1]],.089);
      if(i%2===0) f.add(baluster,m.trim,p[0],h+.33,p[1],.082,.40,.082);
    }
  }
}
function southPortico(f,m) {
  const rx=10.14,rz=8.08;
  const angles=[-1.20,-.62,0,.62,1.20];
  const openings=angles.flatMap(angle=>[
    {angle,width:1.55,low:4.40,high:7.79},
    {angle,width:1.50,low:10.18,high:13.01}
  ]);
  openings.push({angle:0,width:1.55,low:.04,high:2.79});
  f.add(ellipticalWall(6.20,4.05,14.08,openings),m.stone,0,0,-Z);
  f.add(dDeck(6.20,4.05,.16),m.ledge,0,13.92,-Z);
  for(const [y,h,d,mat] of [[3.75,.18,.16,m.ledge],[3.92,.12,.22,m.trim],[13.98,.17,.18,m.trim]]){
    arcMould(f,m,6.20+d,4.05+d,y,h,mat);
  }
  for(const a of angles){
    const [x,z]=arcPoint(a,6.20,4.05), yaw=Math.atan2(Math.sin(a)/6.2,-Math.cos(a)/4.05);
    const bay=f.child(x,0,z,yaw);
    sashWindow(bay,m,1.55,4.40,3.39,Math.round(10+a*3),null);
    sashWindow(bay,m,1.50,10.18,2.83,Math.round(10+a*5),null);
  }
  const gardenDoor=f.child(0,0,-Z-4.05,PI);
  for(const sign of [-1,1])gardenDoor.box(m.trim,sign*.81,1.42,-.045,.09,2.77,.18);
  gardenDoor.box(m.trim,0,2.79,-.045,1.72,.12,.18);
  const count=7;
  for(let k=0;k<count;k++){
    const a=-PI/2+k*PI/count,b=a+PI/count;
    const [x1,z1]=arcPoint(a,rx-.24,rz-.22),[x2,z2]=arcPoint(b,rx-.24,rz-.22);
    const len=Math.hypot(x2-x1,z2-z1), rotation=Math.atan2(z2-z1,-(x2-x1));
    const s=f.child((x1+x2)/2,0,(z1+z2)/2,rotation);
    s.add(podiumArch(len+.12,3.80),m.base,0,.04,-.40);
    const span=len*.322, spring=3.8*.43;
    for(let j=0;j<11;j++){
      const t=(j+.5)*PI/11;
      s.add(cached('voussoir block',()=>new T.BoxGeometry(1,1,1)),m.ledge,(span+.095)*Math.cos(t),spring+(3.8*.29+.092)*Math.sin(t),.185,.21,.17,.095,0,0,t-PI/2);
    }
  }
  for(const [y,h,d,mat] of [[3.65,.17,.0,m.ledge],[3.82,.15,.20,m.trim],[3.97,.095,.05,m.paving],
    [9.41,.19,-.62,m.stone],[9.61,.085,-.56,m.trim],[13.89,.22,.02,m.ledge],
    [14.12,.14,.11,m.trim],[14.27,.36,.12,m.stone],[14.64,.16,.29,m.ledge],[14.81,.18,.45,m.trim],
    [14.99,.17,.35,m.ledge],[15.15,.32,.15,m.stone]]){
    arcMould(f,m,rx+d,rz+d,y,h,mat);
  }
  for(const a of [-1.46,-.89,-.30,.30,.89,1.46]){
    const [x,z]=arcPoint(a,rx-.58,rz-.54);
    const yaw=Math.atan2(Math.sin(a)/rx,-Math.cos(a)/rz);
    ionic(f.child(x,0,z,yaw),m,0,4.06,0,9.84,.55);
  }
  arcBalconyRail(f,m,rx-.72,rz-.72,9.695,.83,false);
  arcBalconyRail(f,m,rx-.27,rz-.30,4.06,.79,false);
  arcBalconyRail(f,m,rx+.05,rz+.08,15.46,.81,true);
  for(let i=0;i<65;i++){
    const a=-PI/2+(i+.5)*PI/65,[x,z]=arcPoint(a,rx+.16,rz+.17);
    f.add(cached('curved dentil',()=>new T.BoxGeometry(1,1,1)),m.trim,x,14.62,z,.14,.17,.22,0,Math.atan2(Math.sin(a)/rx,-Math.cos(a)/rz));
  }
  for(const side of [-1,1]) southStairs(f,m,side);
}

function hipRoof(f,m,x,y,z,w,d,topW,topD,rise,seams=true) {
  const lower=[[-w/2,0,d/2],[w/2,0,d/2],[w/2,0,-d/2],[-w/2,0,-d/2]];
  const upper=lower.map(([a,_,b])=>[Math.sign(a)*topW/2,rise,Math.sign(b)*topD/2]);
  const geo=cached(['hip roof',w,d,topW,topD,rise].join('/'),()=>{
    const pos=[];
    function quad(a,b,c,d){pos.push(...a,...b,...d,...b,...c,...d);}
    for(let i=0;i<4;i++)quad(lower[i],lower[(i+1)%4],upper[(i+1)%4],upper[i]);
    quad(...upper);
    const uv=[];
    for(let k=0;k<pos.length;k+=3)uv.push(pos[k]/6,pos[k+2]/6);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
  });
  const s=f.child(x,y,z);s.add(geo,m.slate);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,a=lower[i],b=lower[j],c=upper[i],e=upper[j];
    s.rod(m.seam,[a[0],.018,a[2]],[c[0],rise+.02,c[2]],.044);
    if(!seams)continue;
    const n=Math.floor(Math.hypot(b[0]-a[0],b[2]-a[2])/.93);
    for(let k=1;k<n;k++){
      const t=k/n;
      s.rod(m.seam,[T.MathUtils.lerp(a[0],b[0],t),.037,T.MathUtils.lerp(a[2],b[2],t)],
        [T.MathUtils.lerp(c[0],e[0],t),rise+.038,T.MathUtils.lerp(c[2],e[2],t)],.032);
    }
  }
}
function chimney(f,m,x,z,base,h,w=1.08) {
  f.box(m.flashing,x,base+.07,z,w+.34,.14,.98);
  f.box(m.stone,x,base+h*.51,z,w,h,.79);
  f.box(m.ledge,x,base+h-.21,z,w+.11,.14,.91);
  f.box(m.trim,x,base+h+.015,z,w+.29,.17,1.075);
  f.box(m.reveal,x,base+h+.112,z,w-.14,.055,.65);
  for(const sign of [-1,1]){
    f.cyl(m.flashing,x+sign*w*.235,base+h+.22,z,.135,.23);
    f.cyl(m.ledge,x+sign*w*.235,base+h+.35,z,.167,.052);
  }
}
function skylight(f,m,x,y,z,w,d) {
  f.box(m.flashing,x,y,z,w+.13,.14,d+.13);
  for(const side of [-1,1]){
    const angle=.22;
    const panel=cached('skylight panel',()=>new T.BoxGeometry(1,1,1));
    f.add(panel,m.skylight,x,y+.20,z+side*d*.25,w,.06,d*.51,side*angle,0,0);
    for(let j=0;j<5;j++)f.rod(m.seam,[x-w/2+j*w*.25,y+.21-d*.25*Math.sin(angle),z+side*d*.5],[x-w/2+j*w*.25,y+.21+d*.25*Math.sin(angle),z],.032);
  }
}
function roof(f,m) {
  hipRoof(f,m,0,15.14,0,50.55,24.21,40.65,14.68,1.08);
  f.box(m.ledge,0,16.63,0,40.55,.91,14.61);
  for(const sign of [-1,1]){
    const s=f.child(0,0,sign*7.31,sign===1?0:PI);
    for(let i=-6;i<=6;i++){
      const x=i*3.02;
      s.box(m.trim,x,16.66,.015,1.46,.85,.15);
      s.box(m.glass[Math.abs(i)%6],x,16.66,.11,1.22,.64,.06);
      s.box(m.sash,x,16.66,.152,.044,.68,.035);
    }
    for(const x of [-20.3,20.3]){
      f.box(m.reveal,x,16.62,sign*3.3,.08,.58,1.2);
      f.box(m.trim,x,16.62,sign*3.3,.13,.61,.055);
    }
  }
  hipRoof(f,m,0,17.10,0,41.07,15.22,31.7,2.45,1.03);
  f.box(m.seam,0,18.16,0,31.81,.09,2.53);
  for(const x of [-18.7,-8.2,7.9,18.3]){
    for(const s of [-1,1])chimney(f,m,x+(s<0?.5:0),s*7.3,16.08,2.14+(Math.abs(x)>10?.38:0));
  }
  for(const sign of [-1,1]){
    skylight(f,m,sign*10.1,18.09,.15,3.47,1.62);
    f.box(m.flashing,sign*19.2,16.55,sign*9.68,1.55,.51,.92);
    f.box(m.seam,sign*19.2,16.83,sign*9.68,1.65,.10,1.02);
  }
  // Shallow glazed bow above the curved south front.
  f.add(dDeck(5.60,3.10,.18),m.ledge,0,15.67,-Z+.52);
  f.add(dDeck(5.47,2.99,1.13),m.glass[3],0,15.84,-Z+.52);
  for(let i=0;i<10;i++){
    const a=-PI/2+i*PI/9,[x,z]=arcPoint(a,5.49,3.02,-Z+.52);
    f.box(m.sash,x,16.40,z,.105,1.18,.113);
  }
  f.add(dDeck(5.72,3.24,.18),m.seam,0,16.95,-Z+.52);
  f.cyl(m.trim,0,18.39,0,.30,.48);
  f.cyl(m.seam,0,21.65,0,.075,6.54);
  f.add(ball,m.brass,0,24.99,0,.137,.16,.137);
}
export function architecture(model,m) {
  const walls=model.group('Executive Residence · facades and sash windows');
  walls.box(m.reveal,0,1.92,0,W-1.42,3.84,D-1.42);
  walls.box(m.reveal,0,11.87,0,W-1.42,4.66,D-1.42);
  facade(walls.child(0,0,Z),m,W,11,'north');
  facade(walls.child(0,0,-Z,PI),m,W,11,'south');
  for(const s of [-1,1]) facade(walls.child(s*X,0,0,s*PI/2),m,D,5,'end');
  straightEntablature(walls,m);
  northPortico(model.group('North Portico · pediment, Ionic order and lantern'),m);
  southPortico(model.group('South Portico · arcade, curved stairs and balconies'),m);
  roof(model.group('Roof · parapet, attic and standing seams'),m);
}
export function makeFlag() {
  const w=3.43,h=w/1.9,g=new T.PlaneGeometry(w,h,26,12),coords=g.attributes.position;
  const base=coords.array.slice();
  const mat=surface('United States flag · woven fabric','#ffffff',{map:flagMap(),side:T.DoubleSide,roughness:.97});
  const mesh=new T.Mesh(g,mat);mesh.name='United States flag';
  mesh.position.set(.07,24.68,.015);mesh.castShadow=true;
  function update(time) {
    for(let i=0;i<coords.count;i++){
      const x=base[i*3]+w/2,y=base[i*3+1]-h/2,t=x/w;
      const wave=Math.sin(t*7.4-time*2.3+y*.44);
      coords.setXYZ(i,x*(1-.082*t)+.072*t*wave,y-.37*t*t+.22*t*Math.sin(t*6.8-time*1.7),t*(.52*wave+.19*Math.sin(t*13-time*2.7))+.13*x);
    }
    coords.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  }
  update(.8);return {mesh,update};
}
export { baseMould, capital, chimney, hipRoof, lantern, opening, whiteShaft };
