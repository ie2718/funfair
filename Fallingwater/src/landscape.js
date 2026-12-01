import * as THREE from 'three';
import {Assembly,clamp,color,mix,noise,random,smooth,vec} from './geometry.js';

const rng=random(381),TAU=Math.PI*2;
const cz=s=>6.65+.105*s+.224*(s+Math.sqrt(s*s+10))+.64*Math.sin(s*.126);
const skew=(s,v)=>.41*v+.36*Math.sin(v*1.33+.3)*Math.exp(-s*s/96);
export const toWorld=(s,v)=>[-3.15-s+skew(s,v),cz(s)+v];
export function toRiver(x,z){
  let s=-3.15-x;
  for(let i=0;i<8;i++)s=-3.15-x+skew(s,z-cz(s));
  return [s,z-cz(s)];
}
const lip=v=>.28*Math.sin(v*1.21)+.16*Math.sin(v*2.7+.9)+.095*v;
const fallRun=v=>1.30+.28*Math.sin(v*.82+.5);
const breadth=(s,side)=>5.18+.84*smooth(-1,6,s)+.40*Math.sin(s*.24+side*.9)+.26*Math.sin(s*.61+side*1.2);
function volume(v){return clamp(.63+.34*Math.sin(v*2.35+.24)+.21*Math.sin(v*5.2)+.22*Math.cos(v*.91));}
function drop(s,v) {
  const t=clamp((s-lip(v))/fallRun(v));
  return t*t*(1.08-.08*t);
}
export function waterHeight(s,v) {
  const main=drop(s,v), lower=smooth(9.3+.4*Math.sin(v),10.75+.4*Math.sin(v),s);
  return .10-.013*s-4.13*main-.48*lower+.032*Math.sin(v*1.84+s*.79)+.026*Math.sin(v*3.12-s*1.37);
}
const boxDistance=(x,z,x0,x1,z0,z1)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
export function ground(s,v) {
  const [x,z]=toWorld(s,v), edge=Math.abs(v)-breadth(s,Math.sign(v));
  const wet=waterHeight(s,v);
  const n=noise(x*.22+3,z*.22+7),d=noise(x*.61,z*.61);
  const bottom=wet-.37-.53*smooth(-3.3,-.35,-edge)-.19*n;
  let bank;
  if(v<0){
    const rise=Math.max(0,-z+1.4);
    bank=.92+Math.min(rise,37)*.43+Math.max(0,rise-37)*.036+.031*x
      +2.4*(noise(x*.066,z*.07)-.47)+.95*(n-.42);
    bank+=smooth(31,56,rise)*5.4*(noise(x*.042,z*.037)-.49);
    // A bedrock bench under the house, and a second bench for the uphill wing.
    const guest=1-smooth(.05,4.3,boxDistance(x,z,-9,25,-35.9,-24.05));
    bank=mix(bank,13.27+.06*n,guest);
    const walk=1-smooth(0,2,boxDistance(x,z,9.8,24.5,-4.70,-.75));
    bank=mix(bank,3.06+.06*n,walk);
  } else {
    bank=2.02-4.05*smooth(-1,6,s)+Math.max(0,edge)*.16+1.74*(noise(x*.078,z*.087)-.5)+.64*(n-.5);
    const drive=1-smooth(0,2.9,boxDistance(x,z,19.55,28.2,10,16.6));
    bank=mix(bank,3.06+.04*n,drive);
  }
  return mix(bottom,bank,smooth(-.8,2.6,edge))+.19*(d-.52);
}
export function elevation(x,z){const [s,v]=toRiver(x,z);return ground(s,v);}

function indexedGrid(name,material,us,vs,vertex) {
  const g=new THREE.BufferGeometry(),pos=[],col=[],uv=[],indices=[];
  for(let i=0;i<us.length;i++)for(let j=0;j<vs.length;j++){
    const v=vertex(us[i],vs[j]);pos.push(...v.p);col.push(v.c.r,v.c.g,v.c.b);uv.push(...v.uv);
    if(i<us.length-1&&j<vs.length-1){
      const a=i*vs.length+j,b=a+vs.length;
      // s runs west and v south; this winding points toward the sky.
      indices.push(a,b,b+1,a,b+1,a+1);
    }
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);
  g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,material);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=false;return mesh;
}
function sequence(start,end,step){const a=[];for(let x=start;x<end-.0001;x+=step)a.push(x);return a;}
function terrain(m) {
  const ss=[...sequence(-195,-70,4.5),...sequence(-70,-34,2),...sequence(-34,30,.48),...sequence(30,76,1.8),...sequence(76,195,4.5),195];
  const vv=[...sequence(-145,-65,4.5),...sequence(-65,-27,1.9),...sequence(-27,23,.48),...sequence(23,57,1.6),...sequence(57,126,4.2),126];
  const earth0=color('#bdc095'),earth1=color('#cad0ae'),wet=color('#747563');
  return indexedGrid('Undulating forest floor and stream bed',m.ground,ss,vv,(s,v)=>{
    const [x,z]=toWorld(s,v),n=noise(x*.17,z*.17),edge=Math.abs(v)-breadth(s,Math.sign(v));
    const c=earth0.clone().lerp(earth1,noise(x*.24+1,z*.24)).multiplyScalar(.64+.58*n);
    c.lerp(wet,.69*(1-smooth(-1,1.8,edge)));
    return {p:[x,ground(s,v),z],c,uv:[x/2.65,z/2.65]};
  });
}

const rockPalette=['#beb8a8','#c5bfad','#c4bbbb','#c8bca5','#bab9ab','#c7bfb0','#b0afa6'];
// Broken, horizontally bedded Pottsville ledges: each band shifts independently.
function outcrop(a,m,x,z,rx,rz,top,height,angle,moss=.20,seed=rng) {
  const n=10+Math.floor(seed()*4),rot=Math.cos(angle),sin=Math.sin(angle),poly=[];
  const tiltX=(seed()-.5)*.154,tiltZ=(seed()-.5)*.18;
  for(let j=0;j<n;j++){
    const t=(j+(seed()-.5)*.58)*TAU/n,u=Math.cos(t),v=Math.sin(t),r=.78+.29*seed();
    poly.push([Math.sign(u)*Math.abs(u)**.65*rx*r,Math.sign(v)*Math.abs(v)**.66*rz*r,seed()]);
  }
  const layers=clamp(Math.round(height/.36),2,11);
  const side=color(rockPalette[Math.floor(seed()*rockPalette.length)]);
  function ring(at,radius,dx=0,dz=0){
    return poly.map(([u,v,h],j)=>{
      const rr=radius+.035*Math.sin(j*3.1+at*2)+.02*(h-.5);
      const px=u*rr+dx,pz=v*rr+dz;
      return vec(x+px*rot-pz*sin,top-height+at+px*tiltX+pz*tiltZ+(h-.5)*Math.min(.13,height*.13),z+px*sin+pz*rot);
    });
  }
  let last=ring(0,.93);
  for(const p of last)p.y=Math.min(p.y,elevation(p.x,p.z)-.16);
  for(let k=0;k<layers;k++) {
    const f=k/layers,g=(k+1)/layers,step=height/layers;
    const rad=.94+.036*Math.sin(f*3.7)+.043*(seed()-.5)-(g>.94?.064:0);
    const dx=(seed()-.5)*rx*.035,dz=(seed()-.5)*rz*.046;
    const bevel=ring(height*g-step*(.17+.25*seed()),rad+.016,dx,dz), hi=ring(height*g,rad-.003,dx,dz);
    for(let j=0;j<n;j++){
      const nj=(j+1)%n, tone=side.clone().multiplyScalar(.66+.18*seed()+.17*g);
      a.face(m.rock,[last[j],bevel[j],bevel[nj],last[nj]],tone);
      a.face(m.rock,[bevel[j],hi[j],hi[nj],bevel[nj]],tone.clone().multiplyScalar(.93));
    }
    last=hi;
  }
  const center=vec(x,top+.12*Math.min(height,1.6),z), lichen=color('#c4c5ab'),green=color('#aab48e');
  const middle=last.map((p,j)=>p.clone().lerp(center,.38+.30*poly[j][2]).add(vec(0,.12*poly[j][2],0)));
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    const tint=side.clone().lerp(lichen,.12+.31*seed()).lerp(green,moss*(.3+.6*poly[j][2]));
    a.face(m.rockTop,[last[j],middle[j],middle[k],last[k]],tint);
    a.face(m.rockTop,[middle[j],center,middle[k]],tint.clone().multiplyScalar(.98+.065*seed()));
  }
}
function rockField(root,m) {
  const a=new Assembly('08 · Stratified ledges and stream boulders',root);
  // Bedrock under the cascade is set back behind its free-falling tongues.
  for(let i=0;i<9;i++){
    const v=-5.9+i*1.47,s=lip(v)-.94+.24*Math.sin(i*3),[x,z]=toWorld(s,v);
    outcrop(a,m,x,z,1.0+rng()*.45,1.32+rng()*.40,.07+.11*Math.sin(i*2.5),4.62+rng()*.4,-.35,.16);
  }
  for(const [s,v,rx,rz,top,h] of [
    [1.6,-5.8,3.1,2.24,.57,4.86],[3.8,-5.9,2.6,2.0,-1.25,3.4],
    [-1.1,-5.35,2.0,2.8,.69,2.35],[5.1,5.75,3.08,1.95,-2.64,2.32],
    [.8,5.20,2.85,2.00,.12,4.26],[-3.5,6.43,3.35,2.34,.77,2.15],
    [7.3,-3.8,1.75,1.1,-3.82,1.03],[10.5,2.67,2.35,1.24,-4.21,1.02],
    [12.4,-4.29,2.48,1.7,-3.86,1.04],[18,4.7,2.70,1.71,-4.17,1.05],
    [1.30,1.96,.67,.74,-2.29,2.69],[1.95,-2.33,.99,.80,-3.08,1.96],
    [-2.15,-2.75,1.42,.56,.138,.32],[-3.7,3.78,1.59,.82,.19,.36]
  ]){
    const [x,z]=toWorld(s,v);outcrop(a,m,x,z,rx,rz,top,h,-.34+rng()*.30,.32);
  }
  for(let i=0;i<68;i++) {
    const s=-44+rng()*90,sg=rng()>.5?1:-1,edge=breadth(s,sg),v=sg*(edge-.9+rng()**1.4*5);
    const [x,z]=toWorld(s,v),y=ground(s,v);
    if(x>-9&&x<26&&z<-1&&z>-12)continue;
    const r=.34+rng()**1.4*1.90;
    const exposure=Math.abs(v)>edge+1.45?.07+r*.12:.18+r*.27;
    outcrop(a,m,x,z,r*(1.05+rng()*.5),r*(.48+rng()*.38),y+exposure,.38+r*.68,rng()*.8-.56,.58);
  }
  // Gravel bars break the waterline at the river margins.
  for(let i=0;i<105;i++) {
    const s=-31+rng()*68,sg=rng()>.5?1:-1,v=sg*(breadth(s,sg)-.25+rng()*1.35);
    const [x,z]=toWorld(s,v),r=.08+rng()**2*.25,y=ground(s,v);
    outcrop(a,m,x,z,r*1.48,r*.87,y+r*.42,r*.68+.025,rng()*3,.15);
  }
  for(const [x,z,r,h] of [[-11,-6,3.7,2.3],[-12,-2,2,1.2],[8,-11.6,3,2.2],[14,-12,2.1,1.8],[-14,-14.5,2.7,1.9],[10,-14.2,2.8,2.1]]){
    outcrop(a,m,x,z,r,r*.69,elevation(x,z)+h*.4,h,-.25,.60);
  }
  return a.finish();
}
function waterSurface(m){
  const ss=[...sequence(-195,-68,4.1),...sequence(-68,-12,1.05),...sequence(-12,-2,.46),...sequence(-2,3,.10),...sequence(3,15,.32),...sequence(15,74,.85),...sequence(74,195,4.1),195];
  const vv=[...sequence(-1.10,1.101,.032)];
  const deep=color('#2f4543'),shallow=color('#556353'),av=color('#c2cecc');
  return indexedGrid('Bear Run, continuous upper stream, fall and plunge pool',m.water,ss,vv,(s,f)=>{
    const v=f*breadth(s,Math.sign(f)),[x,z]=toWorld(s,v),y=waterHeight(s,v);
    const h=s-lip(v), rapid=smooth(-.55,.18,h)*(1-smooth(1.35,3.6,h));
    const c=deep.clone().lerp(shallow,Math.min(1,Math.abs(f)**2*.82+noise(s*.35,v*.52)*.24));
    c.lerp(av,rapid*(.095+.78*volume(v))).multiplyScalar(.87+.24*noise(s*.44+9,v*.71));
    return {p:[x,y,z],c,uv:[s/3.6+.19*Math.sin(v*.83+s*.22),v/2.35+.18*Math.sin(s*.53+v*.29)]};
  });
}
function waterDetails(root,m) {
  const a=new Assembly('09 · Waterfall veils, broken foam and spray',root);
  const position=(s,v,offset=0)=>{const [x,z]=toWorld(s,v);return vec(x,waterHeight(s,v)+offset,z);};
  const laceColors=['#ebf5ee','#d2e5df','#d7e9e3','#e7efe5'];
  for(let i=0;i<86;i++){
    const start=-5.25+i*.124+(rng()-.5)*.16, flow=volume(start);
    if(rng()>.25+flow*.80)continue;
    const w=(.075+rng()**1.2*.38)*(.32+flow*.79),tint=laceColors[Math.floor(rng()*4)];
    const lead=-.38-rng()*.71,tail=1.31+rng()*.84,phase=rng()*TAU,sec=22;
    const row=(t)=>{
      const d=mix(lead,tail,t),bend=.055*Math.sin(t*8+phase)+.046*Math.sin(t*17+phase);
      const pt=k=>{
        const v=start+bend+k*w*(.65+.4*t);
        const s=lip(v)+d*fallRun(v);
        const p=position(s,v,.022+.046*Math.sin(Math.PI*t));
        p.x-=.075*clamp(d);return p;
      };
      return [pt(-.5),pt(.5)];
    };
    let prev=row(0); const u0=rng(),tile=.22+w;
    for(let j=1;j<=sec;j++){
      const t=j/sec,next=row(t);
      a.face(m.lace,[prev[0],next[0],next[1],prev[1]],tint,[[u0,1-(j-1)/sec*2.2],[u0,1-t*2.2],[u0+tile,1-t*2.2],[u0+tile,1-(j-1)/sec*2.2]]);
      prev=next;
    }
  }
  // Tapered, discontinuous surface filaments follow the current and curl at the foot.
  for(let i=0;i<730;i++) {
    const choose=rng();
    let s,v,len,wide;
    if(choose<.48){s=1.6+rng()**1.25*2.9;v=-4.85+rng()*9.5;len=.10+rng()**1.4*.92;wide=.011+rng()*.048;}
    else if(choose<.73){s=-1.8+rng()*1.9;v=-4.67+rng()*9.34;len=.12+rng()*.60;wide=.008+rng()*.028;}
    else{s=-23+rng()*52;v=(rng()-.5)*9.9;len=.13+rng()**1.6*1.08;wide=.008+rng()*.026;}
    if(s>-1.9&&s<2&&volume(v)<.29)continue;
    const angle=rng()*TAU,curv=(rng()-.5)*.30;
    let prev=null;
    for(let j=0;j<=5;j++){
      const f=j/5, u=s+len*f,w=v+Math.sin(f*3+angle)*curv;
      const k=wide*(.09+.91*Math.sin(f*Math.PI));
      const pair=[position(u,w-k,.028),position(u,w+k,.028)];
      if(prev)a.face(m.foam,[prev[0],pair[0],pair[1],prev[1]],choose<.5?'#e3ede0':'#9eb8a7');
      prev=pair;
    }
  }
  // Elliptical wake fragments at the impact points.
  for(let i=0;i<100;i++){
    const s=2.4+rng()*2.65,v=(rng()-.5)*9,r=.15+rng()*.56,theta=rng()*TAU,arc=.5+rng()*1.4;
    let prev=null;
    for(let j=0;j<=8;j++){
      const f=j/8,t=theta+f*arc,ww=.020*Math.sin(f*Math.PI);
      const pair=[-ww,ww].map(d=>position(s+Math.cos(t)*(r+d),v+Math.sin(t)*(r+d)*.57,.035));
      if(prev)a.face(m.foam,[prev[0],pair[0],pair[1],prev[1]],'#b5c9b9');prev=pair;
    }
  }
  for(let i=0;i<26;i++){
    const v=(rng()-.5)*9.75,s=1.8+rng()**2*1.4,p=position(s,v,.02),r=.32+rng()*.80,h=r*(.37+rng()*.54);
    const dx=.50*r,dz=.86*r;
    a.card(m.mist,vec(p.x-dx,p.y-.16,p.z-dz),vec(p.x+dx,p.y-.16,p.z+dz),vec(p.x+dx,p.y+h,p.z+dz),vec(p.x-dx,p.y+h,p.z-dz),'#d9e6db');
  }
  for(let i=0;i<80;i++){
    const s=1.69+rng()**1.5*2.9,v=(rng()-.5)*9.6,r=.21+rng()*.74;
    a.card(m.mist,position(s-r*.74,v-r,.041),position(s+r*.74,v-r,.041),position(s+r*.74,v+r,.041),position(s-r*.74,v+r,.041),'#d9e7df');
  }
  return a.finish();
}
function driveway(root,m){
  const a=new Assembly('10 · Flagged approach and woodland paths',root);
  const curve=new THREE.CatmullRomCurve3([vec(23.5,3.12,10.5),vec(24.0,3.18,15.2),vec(28.3,3.10,20.0),vec(36,3.15,22.6),vec(48,3.2,20.7)]);
  let prev=null;
  for(let i=0;i<=45;i++){
    const t=i/45,p=curve.getPointAt(t),d=curve.getTangentAt(t),w=1.64+.23*t;
    const pair=[-1,1].map(k=>{
      const x=p.x-d.z*w*k,z=p.z+d.x*w*k;
      return vec(x,mix(3.185,elevation(x,z)+.065,smooth(.035,.26,t)),z);
    });
    if(prev)a.face(m.slate,[prev[1],pair[1],pair[0],prev[0]],'#b7aa93');
    prev=pair;
  }
  return a.finish();
}
export function buildLandscape(m) {
  const land=new THREE.Group();land.name='Bear Run | topography and flowing water';
  land.add(terrain(m));rockField(land,m);land.add(waterSurface(m));waterDetails(land,m);driveway(land,m);
  return land;
}
