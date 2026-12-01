import * as THREE from 'three';
import { Assembly, color, mix, random, rect, vec } from './geometry.js';

// Tracing grid shared by the HABS first-, second- and third-floor plans.
const scale=.0565, X=p=>(p-330)*scale, Z=p=>(p-345)*scale;
const P=outline=>outline.map(([x,z])=>[X(x),Z(z)]);
const L1=3.18,L2=6.03,L3=8.72,ROOF=11.24;
const rng=random(1935), pick=a=>a[Math.floor(rng()*a.length)];
const sandstone=['#ae9c84','#baae96','#c0afa0','#a19986','#c6b79a','#b2aa97','#a59988','#a29889','#c0ab94','#b0a18b'];
const bookcloth=['#864736','#485644','#9e8a59','#605948','#b5a78a','#544645','#735338'];
const tinted=(hex,amount)=>color(hex).multiplyScalar(amount);

// Four individually laid, projecting faces around a recessed mortar core.
// Heights continue through the corners, while joint positions vary by face.
function masonry(a,m,x0,x1,z0,z1,y0,y1) {
  if(y1<=y0)return;
  a.box(m.mortar,x0+.012,x1-.012,z0+.012,z1-.012,y0,y1);
  const faces=[[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]];
  let y=y0,course=0;
  while(y<y1-.012){
    const h=Math.min(y1-y,(course%8===4?.068:.096)+rng()*.072), ridge=course%7===2?.054:0;
    for(const [sx,sz,ex,ez] of faces){
      const length=Math.hypot(ex-sx,ez-sz),dx=(ex-sx)/length,dz=(ez-sz)/length,nx=dz,nz=-dx;
      const vertex=(u,yy,d)=>vec(sx+dx*u+nx*d,yy,sz+dz*u+nz*d);
      let t=0;
      while(t<length-.009) {
        const end=Math.min(length,t+(t===0?.16:.36)+rng()**1.4*1.03);
        const left=t+.007,right=end-.008;
        if(right<=left)break;
        const depth=.009+ridge+rng()**1.7*.089, other=depth+(rng()-.5)*.035;
        const lo=y+.008,hi=y+h-.005, chip=Math.min(.032,(hi-lo)*.18);
        const c=pick(sandstone);
        const p=vertex(left,lo+.004,depth-.010),q=vertex(right,lo,other-.009);
        const r=vertex(right,hi-chip,other),s=vertex(left,hi-chip*.7,depth);
        const u=vertex(left,hi,depth-chip*1.12),v=vertex(right,hi-.003,other-chip);
        a.face(m.stone,[p,s,r,q],c);
        a.face(m.stone,[s,u,v,r],c);
        a.face(m.stone,[u,vertex(left,hi,-.013),vertex(right,hi,-.013),v],tinted(c,1.04));
        a.face(m.stone,[p,vertex(left,lo,-.012),vertex(left,hi,-.012),u,s],tinted(c,.86));
        a.face(m.stone,[q,r,v,vertex(right,hi,-.012),vertex(right,lo,-.012)],tinted(c,.93));
        t=end;
      }
    }
    y+=h;course++;
  }
  a.box(m.stone,x0-.025,x1+.025,z0-.025,z1+.025,y1,y1+.035,'#b5a48b');
}
const wall=(a,m,x0,x1,z0,z1,lo,hi)=>masonry(a,m,X(x0),X(x1),Z(z0),Z(z1),lo,hi);
function slab(a,m,outline,bottom,top,topMat=m.slate,holes=[]) {
  a.prism(m.plaster,P(outline),bottom,top,.105,0xffffff,topMat,.021,holes.map(P));
}
function rail(a,m,outline,y,h=.84,r=.105) {
  const pts=P(outline).map(([x,z])=>new THREE.Vector2(x,z));
  if(THREE.ShapeUtils.area(pts)<0)pts.reverse();
  const expanded=pts.map((p,i)=>{
    const d0=p.clone().sub(pts[(i+pts.length-1)%pts.length]).normalize();
    const d1=pts[(i+1)%pts.length].clone().sub(p).normalize();
    const n0=new THREE.Vector2(d0.y,-d0.x),n1=new THREE.Vector2(d1.y,-d1.x);
    const v=n0.clone().add(n1).multiplyScalar(.043/(1+n0.dot(n1)));
    return [p.x+v.x,p.y+v.y];
  });
  const thickness=y===L1?.364:y===L2?.269:.104;
  a.prism(m.plaster,expanded,y-thickness,y+h,r,0xffffff,m.plaster,.021);
}
function plate(a,m,x0,x1,z0,z1,bot,top,topMat=m.roof) {
  slab(a,m,rect(x0,x1,z0,z1),bot,top,topMat);
}
// Steel casements with glazing stops, narrow hinges, and a few open lights.
function glazing(a,m,x0,z0,x1,z1,bottom,top,count,{bands=[.30,.72],opens=[],door=false}={}) {
  const start=vec(X(x0),bottom,Z(z0)),end=vec(X(x1),bottom,Z(z1));
  const horizontal=end.clone().sub(start),length=horizontal.length(),t=horizontal.normalize();
  const n=vec(-t.z,0,t.x),height=top-bottom;
  const vp=(u,v,d=0)=>start.clone().addScaledVector(t,u).addScaledVector(n,d).add(vec(0,v,0));
  const bar=(u0,u1,v0,v1,depth=.062,offset=0,material=m.steel)=>{
    const p=vp(u0,v0,offset-depth*.5),q=vp(u1,v1,offset+depth*.5);
    a.box(material,Math.min(p.x,q.x),Math.max(p.x,q.x),Math.min(p.z,q.z),Math.max(p.z,q.z),p.y,q.y);
  };
  bar(-.035,length+.035,0,.063,.102);
  bar(-.04,length+.04,height-.061,height,.092);
  const levels=[0,...bands,1];
  for(const f of bands)bar(0,length,height*f-.021,height*f+.021,.071);
  for(let i=0;i<=count;i++){
    const pos=length*i/count,w=(i%3===0?.034:.023);
    bar(pos-w,pos+w,.05,height-.05,i%3===0?.105:.069);
  }
  for(let i=0;i<count;i++) {
    const l=length*i/count+.029,r=length*(i+1)/count-.029;
    for(let j=0;j<levels.length-1;j++){
      const b=levels[j]*height+.024,h=levels[j+1]*height-.024,open=opens.includes(i)&&j===levels.length-2;
      const shift=open?.24:0, f=r-(open?.055:0);
      const p=vp(l,b),q=vp(f,b,shift),s=vp(l,h),u=vp(f,h,shift);
      a.face(m.glass,[p,q,u,s],0xffffff);
      if(open){
        for(const pair of [[p,q],[q,u],[u,s]])a.beam(m.steel,pair[0],pair[1],.018,.018,0xffffff,4);
        a.beam(m.brass,vp(r-.08,b+.08),vp(f-.08,b+.08,shift),.009);
      }
    }
    if(door || opens.includes(i)){
      const h=door?.93:height*.68, u=r-.095;
      bar(u-.018,u+.018,h-.045,h+.045,.08,.043,m.brass);
      a.beam(m.brass,vp(u,h,.081),vp(u-.095,h,.081),.012);
    }
  }
}
function chair(a,m,x,z,y,angle=0,upholstery='#b5714e') {
  const co=Math.cos(angle),si=Math.sin(angle),p=(u,v,h)=>vec(x+u*co-v*si,y+h,z+u*si+v*co);
  const board=(w,d,v,h,thick,mat,tint)=>{
    const pts=[[-w/2,v-d/2],[w/2,v-d/2],[w/2,v+d/2],[-w/2,v+d/2]].map(([u,s])=>{const t=p(u,s,0);return[t.x,t.z];});
    a.prism(mat,pts,y+h,y+h+thick,.028,tint);
  };
  for(const u of [-.23,.23])for(const v of [-.21,.21])a.beam(m.walnut,p(u*1.10,v*1.1,.02),p(u,v,.47),.034,.030,0xffffff,6);
  board(.59,.53,0,.40,.074,m.walnut,0xffffff);board(.54,.47,-.012,.474,.062,m.fabric,upholstery);
  for(const u of [-.235,.235])a.beam(m.walnut,p(u,.20,.46),p(u,.265,.89),.028);
  board(.57,.11,.26,.65,.22,m.walnut,0xffffff);
}
function table(a,m,x,z,y,r=.56,h=.52){
  a.beam(m.walnut,vec(x,y+h-.073,z),vec(x,y+h,z),r,r,0xffffff,32);
  a.beam(m.walnut,vec(x,y+.05,z),vec(x,y+h-.06,z),r*.20,r*.16,0xffffff,8);
  a.beam(m.walnut,vec(x,y+.015,z),vec(x,y+.062,z),r*.55,r*.55,0xffffff,12);
}
function sofa(a,m,x,z,y,width,angle=0){
  const p=(u,v)=>[x+Math.cos(angle)*u-Math.sin(angle)*v,z+Math.sin(angle)*u+Math.cos(angle)*v];
  const part=(mat,u0,u1,v0,v1,b,h,r,col)=>a.prism(mat,[p(u0,v0),p(u1,v0),p(u1,v1),p(u0,v1)],y+b,y+h,r,col);
  part(m.walnut,0,width,0,.82,.10,.31,.018,0xffffff);
  for(let i=0;i<Math.ceil(width/.82);i++){
    const n=Math.ceil(width/.82),l=i*width/n+.012,r=(i+1)*width/n-.012;
    part(m.fabric,l,r,.04,.72,.31,.46,.036,'#b98d64');
    part(m.fabric,l,r,.62,.79,.46,.75,.038,'#b18763');
  }
  part(m.walnut,-.045,.025,-.015,.85,.20,.57,.016,0xffffff);
  part(m.walnut,width-.025,width+.045,-.015,.85,.20,.57,.016,0xffffff);
}
function shelves(a,m,x,z,y,w) {
  for(let i=0;i<4;i++){
    const base=y+.27+i*.385;
    a.box(m.walnut,x,x+w,z,z+.30,base,base+.045);
    for(let u=x+.07;u<x+w-.15;){
      if(rng()<.16){u+=.15;continue;}
      const bw=.025+rng()*.055,h=.19+rng()*.12;
      a.box(m.paper,u,u+bw,z+.03,z+.23+rng()*.045,base+.046,base+.046+h,pick(bookcloth));u+=bw+.008;
    }
  }
}
function lamp(a,m,x,z,y,h=1.15) {
  a.beam(m.brass,vec(x,y,z),vec(x,y+.04,z),.19,.18);
  a.beam(m.brass,vec(x,y+.04,z),vec(x,y+h,z),.021);
  a.beam(m.linen,vec(x,y+h-.24,z),vec(x,y+h+.045,z),.24,.17,0xffffff,20);
}

function foundations(root,m) {
  const a=new Assembly('01 · Bedrock anchors, bolsters and stream stair',root);
  wall(a,m,183,257,163,263,-.78,L1-.20);
  wall(a,m,241,263,252,383,-1.45,L1-.15);
  wall(a,m,449,508,235,321,-.80,L1-.16);
  wall(a,m,514,612,247,291,-.48,L1-.1);
  for(const x of [257,322,385]) {
    const x0=X(x),w=.44,zb=Z(391),ze=Z(427),yn=L1-.31;
    wall(a,m,x-1,x+9,327,393,-1.48,.34);
    const side=(xx)=>[vec(xx,.30,zb-2.35),vec(xx,.30,zb),vec(xx,yn,ze),vec(xx,yn,zb-2.35)];
    const p=side(x0),q=side(x0+w);
    a.face(m.soffit,p);a.face(m.soffit,[...q].reverse());
    for(let i=0;i<4;i++)a.face(m.soffit,[p[i],q[i],q[(i+1)%4],p[(i+1)%4]]);
  }
  const x0=X(386),step=.289,z0=Z(390),z1=Z(421),n=15,drop=(L1-.37)/n;
  for(let i=0;i<n;i++){
    const y=L1-(i+1)*drop,x=x0+i*step;
    a.prism(m.soffit,rect(x-.018,x+step+.025,z0,z1),y-.095,y,.02);
    if(i%2===1)for(const z of [z0+.044,z1-.044]) {
      a.beam(m.steel,vec(x+.13,y-.015,z),vec(x+.13,L1-.20,z),.018,.018,0xffffff,6);
    }
  }
  for(const z of [z0+.074,z1-.074]){
    a.beam(m.steel,vec(x0,L1-.145,z),vec(x0+n*step,.20,z),.047);
    a.beam(m.steel,vec(x0,L1+.69,z),vec(x0+n*step,1.06,z),.026);
  }
  const lx=x0+step*n;
  a.prism(m.soffit,rect(lx-.09,lx+1.12,z0-.055,z1+.055),.20,.365,.055);
  for(const x of [lx+.12,lx+.94])for(const z of [z0+.04,z1-.04])
    a.beam(m.steel,vec(x,.25,z),vec(x,L1-.18,z),.021);
  return a.finish();
}

function living(root,m){
  const a=new Assembly('02 · Living level and east and west terraces',root);
  const foot=[[180,381],[240,381],[240,305],[250,305],[250,260],[182,260],[182,216],[125,216],[125,176],[183,176],[183,149],[267,149],[267,191],[328,191],[328,212],[455,212],[455,232],[520,232],[520,270],[615,270],[615,306],[517,306],[517,466],[180,466]];
  slab(a,m,foot,L1-.36,L1,m.slate,[rect(388,459,386,425)]);
  rail(a,m,[[180,381],[244,381],[244,386],[185,386],[185,461],[512,461],[512,307],[517,307],[517,466],[180,466]],L1,.83,.13);
  // Slim horizontal steel outriggers underneath the south window seat.
  for (let x=269;x<382;x+=16)a.box(m.dark,X(x),X(x)+.085,Z(466)-.035,Z(466)+.025,L1+.66,L1+.70);
  wall(a,m,183,201,164,262,L1,L3+.36);
  wall(a,m,126,135,177,215,L1,L2-.21);
  wall(a,m,134,186,169,177,L1,L2-.23);
  wall(a,m,214,267,152,163,L1,L2);
  wall(a,m,259,269,163,206,L1,L2-.20);
  wall(a,m,267,324,194,203,L1,L2-.20);
  wall(a,m,318,328,203,220,L1,L2-.20);
  wall(a,m,326,427,213,223,L1,L2-.15);
  wall(a,m,426,454,213,242,L1,L2-.18);
  wall(a,m,376,387,243,274,L1,L2-.25);
  wall(a,m,432,453,275,341,L1,L2-.15);
  wall(a,m,241,257,312,377,L1,L1+.64);
  wall(a,m,247,263,377,391,L1,L2-.12);
  wall(a,m,376,391,377,389,L1,L2-.12);
  wall(a,m,245,270,259,271,L1,L2);
  wall(a,m,245,270,302,312,L1,L2);
  wall(a,m,245,251,271,302,L1,L1+1.21);
  wall(a,m,245,270,271,302,L1+1.20,L2+.08);
  a.box(m.dark,X(246),X(248),Z(269),Z(305),L1+.08,L1+1.25);
  a.prism(m.rock,P([[246,264],[261,265],[276,273],[279,286],[271,299],[252,304],[245,301]]),L1,L1+.21,.14,'#897c66');
  // The spherical kettle swings into the living-room hearth on a metal arm.
  a.beam(m.dark,vec(X(270),L1+1.1,Z(265)),vec(X(270),L1+1.1,Z(279)),.027);
  const kettle=new THREE.Mesh(new THREE.SphereGeometry(.285,20,14),m.copper.clone());
  kettle.material.vertexColors=false;kettle.name='Swinging enamel fireplace kettle';kettle.position.set(X(270),L1+.79,Z(280));kettle.castShadow=true;a.group.add(kettle);
  a.beam(m.dark,vec(X(270),L1+1.10,Z(279)),vec(X(270),L1+.96,Z(280)),.018);
  glazing(a,m,264,452,379,452,L1+.69,L2-.24,8,{bands:[.70],opens:[1,6]});
  glazing(a,m,257,387,257,452,L1+.045,L2-.24,5,{bands:[.32,.71],door:true,opens:[2]});
  glazing(a,m,247,312,247,377,L1+.68,L2-.25,5,{bands:[.68],opens:[1]});
  glazing(a,m,386,426,386,457,L1+.04,L2-.25,2,{bands:[.33,.72],door:true});
  glazing(a,m,391,379,445,379,L1+.045,L2-.24,4,{bands:[.32,.72],door:true});
  glazing(a,m,446,344,446,379,L1+.07,L2-.25,3,{bands:[.71]});
  glazing(a,m,201,259,246,259,L1+.47,L2-.24,4,{bands:[.30,.70]});
  glazing(a,m,136,214,183,214,L1+.7,L2-.26,4,{bands:[.68]});
  glazing(a,m,129,176,129,210,L1+.77,L2-.26,3,{bands:[.65]});
  glazing(a,m,392,239,425,239,L1+.05,L2-.24,2,{bands:[.78],door:true});
  a.box(m.plaster,X(276),X(318),Z(204),Z(208),L1,L2-.20);
  a.box(m.walnut,X(266),X(312),Z(209),Z(217),L1+.19,L1+.83);
  a.box(m.plaster,X(331),X(375),Z(224),Z(228),L1,L2-.20);
  a.box(m.walnut,X(266),X(375),Z(446),Z(452),L1+.13,L1+.67);
  a.box(m.walnut,X(266),X(375),Z(445),Z(452),L1+.67,L1+.73);
  const hatch=new Assembly('Retractable glass hatch and curved east return',a.group);
  for(const z of [386,425]) {
    glazing(hatch,m,388,z,452,z,L1+.015,L1+.86,5,{bands:[]});
    hatch.beam(m.steel,vec(X(388),L1+.89,Z(z)),vec(X(452),L1+.89,Z(z)),.039);
  }
  for(let i=0;i<3;i++) {
    const xx=X(426+i*9),w=.59-.05*i,y=L1+.89+.025*i;
    hatch.box(m.glass,xx,xx+w,Z(387),Z(424),y-.012,y);
    hatch.box(m.steel,xx,xx+.041,Z(386),Z(425),y-.026,y+.024);
  }
  for(let i=0;i<10;i++){
    const angle=j=>-Math.PI/2+Math.PI*j/10;
    const pt=(j,y)=>vec(X(451)+.91*Math.cos(angle(j)),y,Z(405.5)+1.08*Math.sin(angle(j)));
    const p=pt(i,L1+.88),q=pt(i+1,L1+.88);
    hatch.face(m.glass,[pt(i,L1+.03),pt(i+1,L1+.03),q,p]);hatch.beam(m.steel,p,q,.024);
    if(i%3===0)hatch.beam(m.steel,pt(i,L1+.02),p,.018);
  }
  hatch.finish();
  // The walnut built-ins follow the low sill line around the living room.
  sofa(a,m,X(267),Z(448),L1,5.82);
  sofa(a,m,X(264),Z(316),L1,2.86,Math.PI/2);
  table(a,m,X(314),Z(406),L1,.65,.42);chair(a,m,X(344),Z(394),L1,-.6);
  lamp(a,m,X(278),Z(427),L1,1.05);shelves(a,m,X(330),Z(224),L1,2.53);
  const dx=X(354),dz=Z(260);a.box(m.walnut,dx-1.34,dx+1.34,dz-.54,dz+.54,L1+.71,L1+.80);
  for(const s of [-1,1]) {
    a.box(m.walnut,dx+s*.82-.085,dx+s*.82+.085,dz-.32,dz+.32,L1+.04,L1+.71);
    for(let j=0;j<3;j++)chair(a,m,dx+(j-1)*.83,dz+s*.90,L1,s>0?0:Math.PI);
  }
  a.box(m.walnut,X(204),X(253),Z(165),Z(179),L1+.07,L1+.89);
  a.box(m.slate,X(203),X(254),Z(164),Z(180),L1+.89,L1+.96);
  for(let j=0;j<11;j++) {
    const y=L1+j*(L2-L1)/11;
    a.box(m.walnut,X(292),X(311),Z(248-j*3),Z(252-j*3),y-.11,y+.08);
  }
  return a.finish();
}

function bedrooms(root,m){
  const a=new Assembly('03 · Bedroom level, master terrace and trellis',root);
  const foot=[[31,149],[190,149],[190,144],[267,144],[267,167],[323,167],[323,192],[390,192],[390,177],[452,177],[452,225],[542,225],[542,278],[613,278],[613,348],[391,348],[391,500],[255,500],[255,344],[242,344],[242,265],[186,265],[186,242],[31,242]];
  slab(a,m,foot,L2-.265,L2);
  rail(a,m,[[255,342],[260,342],[260,495],[386,495],[386,345],[391,345],[391,500],[255,500]],L2,.89,.16);
  rail(a,m,[[31,149],[187,149],[187,154],[36,154],[36,237],[186,237],[186,242],[31,242]],L2,.85,.20);
  rail(a,m,[[469,343],[608,343],[608,284],[544,284],[544,278],[613,278],[613,348],[469,348]],L2,.84,.15);
  // Open comb along the east edge of the master terrace.
  for(let z=350;z<499;z+=18.1)plate(a,m,390,456,z,z+4.7,L2-.226,L2+.035,m.plaster);
  plate(a,m,451.5,456,344,499.8,L2-.23,L2+.046,m.plaster);
  for(let i=0;i<6;i++)a.box(m.dark,X(267+i*22),X(267+i*22)+.095,Z(500)-.015,Z(500)+.026,L2+.114,L2+.155);
  wall(a,m,185,201,148,239,L3+.36,ROOF+.27);
  wall(a,m,201,264,148,160,L2,L3+.20);
  wall(a,m,258,270,160,211,L2,L3+.08);
  wall(a,m,243,265,205,247,L2,L3+.09);
  wall(a,m,248,268,247,311,L2+.08,ROOF+1.73);
  wall(a,m,322,335,180,212,L2,L3-.17);
  wall(a,m,316,383,190,201,L2,L3-.14);
  wall(a,m,381,395,191,230,L2,L3-.18);
  wall(a,m,448,464,227,266,L2,L3-.16);
  wall(a,m,456,473,265,341,L2,L3-.16);
  wall(a,m,477,532,236,245,L2,L3-.19);
  wall(a,m,535,548,229,285,L2,L3-.17);
  wall(a,m,264,276,304,334,L2,L2+.48);
  // Inner partitions are kept separate from the outer sandstone shell.
  a.box(m.plaster,X(345),X(349),Z(246),Z(338),L2,L3-.23);
  a.box(m.plaster,X(389),X(393),Z(250),Z(341),L2,L3-.23);
  glazing(a,m,260,339,345,339,L2+.07,L3-.19,6,{bands:[.70],door:true,opens:[2]});
  glazing(a,m,349,337,389,337,L2+.64,L3-.19,3,{bands:[.48]});
  glazing(a,m,394,342,457,342,L2+.08,L3-.19,5,{bands:[.69],opens:[1]});
  glazing(a,m,245,311,245,339,L2+.14,L3-.22,2,{bands:[.30,.70],opens:[0]});
  glazing(a,m,245,339,260,339,L2+.14,L3-.22,1,{bands:[.30,.70]});
  glazing(a,m,202,244,246,244,L2+.07,L3-.20,4,{bands:[.28,.63]});
  glazing(a,m,190,159,190,229,L2+.06,L3-.19,5,{bands:[.70],door:true});
  glazing(a,m,469,283,469,339,L2+.06,L3-.20,3,{bands:[.70],door:true});
  glazing(a,m,397,233,445,233,L2+.6,L3-.22,4,{bands:[.68]});
  a.box(m.plaster,X(268),X(347),Z(241),Z(245),L2,L3-.20);
  a.box(m.walnut,X(278),X(340),Z(246),Z(251),L2+.04,L2+1.06);
  a.box(m.fabric,X(355),X(386),Z(271),Z(274),L2+.13,L3-.23,'#c4ad89');
  a.box(m.walnut,X(396),X(443),Z(251),Z(260),L2+.18,L2+.88);
  slab(a,m,[[236,310],[256,310],[256,457],[250,457],[250,389],[236,389]],L2-.245,L2-.08,m.roof);
  // Bedrooms have low walnut bedsteads and continuous window desks.
  for(const [x,z,w] of [[296,282,1.60],[420,286,1.05]]){
    const px=X(x),pz=Z(z);
    a.prism(m.walnut,rect(px,px+w,pz,pz+2.05),L2+.12,L2+.32,.045);
    a.prism(m.fabric,rect(px+.035,px+w-.035,pz+.035,pz+2.02),L2+.32,L2+.52,.07,'#d2bca0');
    a.prism(m.fabric,rect(px+.09,px+w-.09,pz+.10,pz+.54),L2+.51,L2+.61,.07,'#e7dbbb');
    a.box(m.walnut,px-.08,px+w+.08,pz-.09,pz+.035,L2+.15,L2+.94);
    lamp(a,m,px-.38,pz+.33,L2,.78);
  }
  table(a,m,X(328),Z(389),L2,.51,.46);chair(a,m,X(308),Z(389),L2,1.15,'#ad8759');
  chair(a,m,X(335),Z(407),L2,-.6,'#ad8759');
  // A parapet planter and the circular approach stair are visible from above.
  a.prism(m.soffit,rect(X(559),X(593),Z(284),Z(294)),L2,L2+.38,.08,0xffffff,m.rock);
  return a.finish();
}

function study(root,m){
  const a=new Assembly('04 · Third-floor study, gallery, tower and roof',root);
  // Lower roof extends east over the bedroom windows as a thin horizontal blade.
  slab(a,m,[[182,153],[264,153],[264,177],[404,177],[404,225],[540,225],[540,266],[634,266],[634,356],[243,356],[243,263],[182,263]],L3-.225,L3,m.roof);
  slab(a,m,[[247,241],[405,241],[405,220],[453,220],[453,315],[247,315]],L3+.006,L3+.10,m.slate);
  rail(a,m,[[248,309],[447,309],[447,223],[453,223],[453,315],[248,315]],L3+.10,.83,.12);
  wall(a,m,185,202,167,223,L3+.36,ROOF+.35);
  wall(a,m,200,259,161,172,L3+.06,ROOF+.33);
  wall(a,m,249,263,173,204,L3+.05,ROOF+.33);
  wall(a,m,249,266,215,246,L3+.04,ROOF+1.73);
  wall(a,m,399,411,199,243,L3+.06,ROOF-.15);
  wall(a,m,270,347,184,193,L3+.05,ROOF-.16);
  wall(a,m,337,348,155,193,L3+.05,ROOF-.18);
  glazing(a,m,202,240,246,240,L3+.06,ROOF-.13,4,{bands:[.28,.62]});
  // A slender unbroken three-storey window against the west masonry spine.
  glazing(a,m,201,250,245,250,L1+.34,ROOF-.14,3,{bands:[.105,.215,.33,.45,.57,.69,.81,.91]});
  glazing(a,m,265,242,396,242,L3+.17,ROOF-.15,8,{bands:[.77],door:true,opens:[1,6]});
  glazing(a,m,395,204,395,241,L3+.23,ROOF-.16,3,{bands:[.70]});
  glazing(a,m,267,193,335,193,L3+.78,ROOF-.15,5,{bands:[.65]});
  plate(a,m,175,267,152,258,ROOF-.145,ROOF+.055);
  slab(a,m,[[252,171],[349,171],[349,185],[413,185],[413,253],[252,253]],ROOF-.158,ROOF+.064,m.roof);
  // Thin parapet flashing and three dark flue openings break the crown.
  const flueY=ROOF+1.765;
  for(const z of [254,274,293]){
    const x0=X(252),x1=X(264),z0=Z(z),z1=Z(z+10);
    a.box(m.dark,x0,x1,z0,z1,flueY,flueY+.021);
    for(const p of [rect(x0-.022,x0+.027,z0-.03,z1+.03),rect(x1-.027,x1+.022,z0-.03,z1+.03),rect(x0,x1,z0-.026,z0+.024),rect(x0,x1,z1-.024,z1+.026)])
      a.prism(m.stone,p,flueY+.002,flueY+.064,0,'#95856d');
  }
  for(let j=0;j<10;j++)a.box(m.walnut,X(359),X(383),Z(265-j*3.0),Z(268.5-j*3.0),L2+(j+1)*.24-.10,L2+(j+1)*.24);
  a.box(m.walnut,X(270),X(325),Z(197),Z(207),L3+.80,L3+.88);
  shelves(a,m,X(273),Z(193),L3,2.80);chair(a,m,X(301),Z(219),L3,0);
  table(a,m,X(386),Z(271),L3+.10,.40,.44);chair(a,m,X(367),Z(268),L3+.10,.72);
  return a.finish();
}

function entry(root,m){
  const a=new Assembly('05 · Bridge, entry loggia and concrete trellis',root);
  // The vehicle bridge is separated from the house by a flagged approach.
  slab(a,m,[[513,278],[609,278],[609,300],[681,300],[681,318],[707,318],[707,343],[675,343],[675,331],[606,331],[606,309],[515,309]],L1-.36,L1,m.slate);
  wall(a,m,512,609,274,281,L1,L1+.51);
  wall(a,m,605,616,277,315,.08,L1+.35);
  wall(a,m,612,679,310,318,.34,L1+.38);
  wall(a,m,674,685,310,339,.36,L1+.36);
  wall(a,m,678,708,333,341,.45,L1+.37);
  slab(a,m,rect(704,789,315,531),L1-.53,L1,m.slate);
  for(const x of [704,782]){
    wall(a,m,x,x+7,318,515,L1,L1+.50);
    wall(a,m,x-2,x+9,317,336,-.28,L1-.52);
    wall(a,m,x-2,x+9,490,523,-.28,L1-.52);
  }
  slab(a,m,rect(674,816,511,536),L1-.32,L1+.012,m.slate);
  // East entrance is compressed below a low canopy tied into the cliff.
  plate(a,m,373,487,214,245,L2-.30,L2-.12);
  for(const [x,zEnd] of [[394,161],[417,170],[440,177],[471,200],[502,218],[535,223],[563,244],[590,256]]) {
    const end=zEnd+67;
    plate(a,m,x,x+5.4,zEnd,end,L2-.34,L2-.11,m.plaster);
  }
  wall(a,m,472,523,233,243,L1,L1+.98);
  a.box(m.walnut,X(399),X(425),Z(236),Z(237),L1+.02,L1+2.10);
  a.beam(m.brass,vec(X(420),L1+.93,Z(238)),vec(X(423),L1+.93,Z(238)),.022);
  return a.finish();
}

function guestHouse(root,m){
  const a=new Assembly('06 · Covered hillside walk and guest house',root);
  const path=new THREE.CatmullRomCurve3([
    vec(X(359),L3+.06,Z(193)),vec(1.65,9.03,-11.8),vec(1.55,9.53,-14.4),
    vec(-1.4,10.42,-15.4),vec(-5.8,11.36,-16.6),vec(-7.3,12.28,-19.1),
    vec(-6.75,12.96,-22.55),vec(-4.75,13.40,-25.50)
  ]);
  const count=34,width=1.54;
  function edge(t,side,y){
    const p=path.getPointAt(t),n=path.getTangentAt(t);
    return [p.x-n.z*side*width*.5,y,p.z+n.x*side*width*.5];
  }
  for(let i=0;i<count;i++) {
    const f=i/count,g=(i+1)/count, y=path.getPointAt(g).y,roof=y+2.30;
    const corners=[edge(f,-1,y),edge(g,-1,y),edge(g,1,y),edge(f,1,y)].map(p=>[p[0],p[2]]);
    a.prism(m.soffit,corners,y-.20,y,.012,0xffffff,m.slate);
    const front=edge(f,-1,y),back=edge(g,-1,y);
    a.beam(m.steel,vec(front[0],y+.78,front[2]),vec(back[0],y+.78,back[2]),.027);
    if(i%3===0) a.beam(m.steel,vec(front[0],y-.04,front[2]),vec(front[0],y+.80,front[2]),.023);
    if(i%2===0) {
      const last=Math.min(1,(i+2)/count),canopy=[edge(f,-1.30,roof),edge(last,-1.30,roof),edge(last,1.30,roof),edge(f,1.30,roof)].map(p=>[p[0],p[2]]);
      a.prism(m.plaster,canopy,roof-.145,roof+.05,.035,0xffffff,m.roof,.016);
      if(i%6===0){
        const p=edge(f,1,0);a.beam(m.steel,vec(p[0],y,p[2]),vec(p[0],roof-.12,p[2]),.047);
      }
    }
  }
  const F=13.42,H=F+2.64;
  a.prism(m.plaster,[[-9,-33.3],[17.4,-33.3],[17.4,-30.9],[25.6,-30.9],[25.6,-24.2],[11.9,-24.2],[11.9,-25.0],[-9,-25]],F-.32,F,.15,0xffffff,m.slate,.028);
  masonry(a,m,-8.9,17.3,-33.25,-32.84,F,H);
  masonry(a,m,-8.9,-8.42,-33.2,-25.1,F,H);
  for(const x of [-3.9,.15,4.75])masonry(a,m,x,x+.35,-32.9,-27.2,F,H);
  for(const x of [-8.35,-4.06,.04,4.5])a.beam(m.steel,vec(x,F,-25.33),vec(x,H,-25.33),.076);
  masonry(a,m,5.02,5.49,-32.9,-25.7,F,H);
  masonry(a,m,12.1,12.55,-32.9,-26.4,F,H+.83);
  masonry(a,m,20.4,20.84,-30.5,-26.9,F,H);
  const asX=v=>v/scale+330,asZ=v=>v/scale+345;
  glazing(a,m,asX(5.50),asZ(-26.3),asX(12.09),asZ(-26.3),F+.25,H-.11,7,{bands:[.68],door:true});
  glazing(a,m,asX(12.55),asZ(-26.84),asX(20.4),asZ(-26.84),F+.10,H-.10,8,{bands:[.68],door:true});
  glazing(a,m,asX(20.70),asZ(-30.36),asX(20.70),asZ(-27.02),F+.28,H-.10,3,{bands:[.69]});
  a.prism(m.plaster,[[-9.3,-33.5],[17.6,-33.5],[17.6,-31.05],[21.5,-31.05],[21.5,-26.30],[13,-26.30],[13,-25.57],[5,-25.57],[5,-24.77],[-9.3,-24.77]],H-.11,H+.16,.17,0xffffff,m.roof,.02);
  a.prism(m.plaster,rect(-9.0,-2.4,-36.1,-29.75),H+.16,H+.37,.095,0xffffff,m.roof);
  for(const x of [-8.7,-2.78])masonry(a,m,x,x+.32,-35.9,-30,H+.37,H+2.13);
  masonry(a,m,-8.69,-2.52,-35.94,-35.57,H+.37,H+2.13);
  glazing(a,m,asX(-8.38),asZ(-30.05),asX(-2.77),asZ(-30.05),H+.56,H+2.13,6,{bands:[.68]});
  a.prism(m.plaster,rect(-9.27,-2.08,-36.34,-29.34),H+2.13,H+2.33,.07,0xffffff,m.roof,.019);
  // Spring-fed guest pool with a rounded downstream end.
  a.prism(m.plaster,rect(15.1,25.15,-26.45,-23.40),F+.014,F+.28,.63,0xffffff,m.plaster);
  a.prism(m.pool,rect(15.31,24.93,-26.24,-23.63),F+.282,F+.294,.49);
  for(let i=0;i<5;i++)a.prism(m.soffit,rect(9.15+i*.51,9.68+i*.51,-26.12,-24.88),F+.015,F+.09,.04,0xffffff,m.slate);
  sofa(a,m,6.2,-31.98,F,3.10);table(a,m,8.3,-28.9,F);
  return a.finish();
}
export function buildHouse(m) {
  const house=new THREE.Group();house.name='Fallingwater | Kaufmann residence';
  foundations(house,m);living(house,m);bedrooms(house,m);study(house,m);entry(house,m);guestHouse(house,m);
  // Static sky occlusion beneath the interlocking slabs is also carried to glTF.
  // Volumes are the vertical projections of the covered portions of the plans.
  const shade=[[X(255),X(391),Z(341),Z(500),L2],[X(181),X(470),Z(159),Z(342),L2],
    [X(243),X(634),Z(244),Z(356),L3],[X(181),X(454),Z(154),Z(246),L3],
    [X(181),X(410),Z(158),Z(250),ROOF],[X(180),X(517),Z(318),Z(467),L1],
    [-9.25,21.55,-33.6,-25.2,16.06]];
  house.traverse(node=>{
    if(!node.isMesh||node.material===m.glass)return;
    const g=node.geometry,c=g.attributes.color,p=g.attributes.position,n=g.attributes.normal;
    if(!c)return;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ny=n.getY(i);
      let vis=ny<-.65?.56:1;
      for(const [x0,x1,z0,z1,top] of shade){
        const gap=top-y,edge=Math.min(x-x0,x1-x,z-z0,z1-z);
        if(gap<.055||gap>3.55||edge<=-.20)continue;
        const inset=Math.min(1,Math.max(0,(edge+.20)/1.50));
        vis=Math.min(vis,1-inset*(ny<-.60?.56:ny>.63?.39:.49));
      }
      c.setXYZ(i,c.getX(i)*vis,c.getY(i)*vis,c.getZ(i)*vis);
    }
  });
  return house;
}
