import * as THREE from 'three';
import {Assembly,clamp,color,mix,noise,random,vec} from './geometry.js';
import {elevation,toWorld,toRiver} from './landscape.js';

const rng=random(1911),TAU=Math.PI*2;
const choose=a=>a[Math.floor(rng()*a.length)];
const bark=['#c1bba6','#b1ad99','#bbb59f','#d2c4af','#b6ae9d','#cac0a8'];
const canopy=['#d5d7b0','#c9d5a8','#e0dba8','#c9d0a2','#d5ca90','#bfcba6','#c2ccaf'];
const evergreen=['#a5bc9d','#b5c09c','#a2b393','#b5c5a0'];
const shrubColors=['#657a49','#78924f','#5d784b','#859b5c','#526c40','#8d9b58','#6a864c'];

function spray(a,mat,base,tip,width,rotation,tint){
  const dir=tip.clone().sub(base).normalize();
  const lateral=dir.clone().cross(Math.abs(dir.y)>.97?vec(0,0,1):vec(0,1,0)).normalize().applyAxisAngle(dir,rotation).multiplyScalar(width/2);
  const p=base.clone().sub(lateral),q=base.clone().add(lateral),r=tip.clone().add(lateral),s=tip.clone().sub(lateral);
  const normal=vec(dir.x*.48,.82+dir.y*.20,dir.z*.48).normalize();
  a.face(mat,[p,q,r,s],tint,[[0,0],[1,0],[1,1],[0,1]],[normal,normal,normal,normal]);
}
function deciduous(a,m,x,z,height,spread){
  const y=elevation(x,z)-.12, base=vec(x,y,z),tint=choose(bark),leaf=choose(canopy);
  const leanX=(rng()-.5)*height*.12,leanZ=(rng()-.5)*height*.11,radius=height*(.012+.007*rng());
  const stem=f=>vec(x+leanX*f*f+.28*Math.sin(f*7)*f,y+height*f,z+leanZ*f*f+.23*Math.sin(f*5)*f);
  let last=base;
  for(let i=1;i<=6;i++){
    const f=i/6,next=stem(f);
    a.beam(m.bark,last,next,radius*(1-(i-1)/6*.96)*(i===1?1.33:1),radius*(1-f*.96),tint,i<3?9:6);last=next;
  }
  // Flared root buttresses are visible between the rocks at the woodland edge.
  for(let i=0;i<5;i++){
    const ang=i*TAU/5+rng()*.55,px=x+Math.cos(ang)*radius*3.5,pz=z+Math.sin(ang)*radius*3.5;
    a.beam(m.bark,vec(px,elevation(px,pz)-.025,pz),stem(.047),radius*.16,radius*.68,tint,5);
  }
  const ct=18+Math.floor(height*.49),spin=rng()*TAU;
  for(let i=0;i<ct;i++){
    const layer=(i+rng()*.55)/ct,at=.28+.65*layer,theta=spin+i*2.4+rng()*.45;
    const p=stem(at),w=spread*(.60+.48*Math.sin(layer*Math.PI))*(.77+.32*rng())*(1-.34*layer);
    const dx=Math.cos(theta),dz=Math.sin(theta),along=(d,h)=>vec(p.x+d*dx,p.y+h,p.z+d*dz);
    const joint=along(w*.47,height*(.042+rng()*.048)),end=along(w,height*(.10+.045*rng()));
    const thick=radius*(.16+.32*(1-layer));
    a.beam(m.bark,p,joint,thick,thick*.55,tint,6);a.beam(m.bark,joint,end,thick*.56,.024,tint,5);
    for(let j=0;j<3;j++){
      const turn=theta+(j-1)*(.52+.25*rng()), start=joint.clone().lerp(end,.16+.57*rng());
      const ext=spread*(.22+.24*rng()),head=vec(start.x+Math.cos(turn)*ext,start.y+height*(.045+.059*rng()),start.z+Math.sin(turn)*ext);
      a.beam(m.bark,start,head,thick*.27,.011,tint,4);
      for(let k=0;k<5;k++){
        const leafStart=start.clone().lerp(head,.26+.95*rng()),yaw=turn+(rng()-.5)*2.55;
        const length=spread*(.34+.33*rng()),dy=length*(-.12+.99*rng());
        const tip=vec(leafStart.x+Math.cos(yaw)*length,leafStart.y+dy,leafStart.z+Math.sin(yaw)*length);
        const c=color(leaf).multiplyScalar(.84+.10*layer+.18*rng());
        spray(a,m.broadleaf,leafStart,tip,length*(.82+.35*rng()),(rng()-.5)*2.65,c);
      }
    }
  }
}
function hemlock(a,m,x,z,height,spread){
  const y=elevation(x,z)-.1,base=vec(x,y,z),peak=vec(x+.26,y+height,z-.15),wood=choose(bark),c=choose(evergreen),rad=height*.014;
  a.beam(m.bark,base,peak,rad,.032,wood,8);
  const tiers=11+Math.floor(rng()*3),turn=rng()*TAU;
  for(let i=0;i<tiers;i++){
    const f=(i+.8)/(tiers+1),start=base.clone().lerp(peak,.12+.85*f);
    const count=6+Math.floor((1-f)*3);
    for(let j=0;j<count;j++) {
      const angle=turn+i*.88+j*TAU/count+(rng()-.5)*.28,dx=Math.cos(angle),dz=Math.sin(angle),r=spread*(1-f*.89)*(.82+.32*rng());
      const mid=vec(start.x+dx*r*.66,start.y-r*.19,start.z+dz*r*.66),tip=vec(start.x+dx*r,start.y-r*.13,start.z+dz*r);
      a.beam(m.bark,start,mid,rad*.25*(1-f*.65),.016,wood,5);
      for(let k=0;k<5;k++){
        const s=start.clone().lerp(mid,.22+k*.165);
        for(const side of [-1,1]){
          const th=angle+side*(.38+.35*rng()),len=r*(.33+.25*rng())*(1-.05*k);
          const t=vec(s.x+Math.cos(th)*len,s.y-len*(.17+.24*rng()),s.z+Math.sin(th)*len);
          spray(a,m.hemlock,s,t,len*1.07,side*(.45+rng()*.6),color(c).multiplyScalar(.88+.14*rng()));
        }
      }
      spray(a,m.hemlock,mid,tip,r*.37,.2,c);
    }
  }
}
export function outsideBuildings(x,z,margin=0){
  const box=(l,r,b,f)=>x>l-margin&&x<r+margin&&z>b-margin&&z<f+margin;
  return !(box(-9,17.7,-10.3,6.95)||box(-17.2,-7.4,-11.3,-5.4)||
    box(-8.5,2.9,-25.0,-8.3)||box(-9.5,25.7,-36.6,-23.1)||
    box(9.5,22.5,-5.0,-.60)||box(20.4,27.6,-2.4,16.4)||(x>22&&z>12&&z<25));
}
function shrub(a,m,x,z,size){
  const y=elevation(x,z)-.045,base=vec(x,y,z),ct=6+Math.floor(rng()*5),tone=choose(shrubColors),wood=choose(bark);
  for(let i=0;i<ct;i++){
    const theta=i*2.4+rng()*.7,dx=Math.cos(theta),dz=Math.sin(theta),r=size*(.24+.74*rng()),h=size*(.49+.62*rng());
    const start=vec(x+dx*r*.46,y+h*.62,z+dz*r*.46),end=vec(x+dx*r,y+h,z+dz*r);
    a.beam(m.bark,base,start,.017*size,.011*size,wood,4);a.beam(m.bark,start,end,.012*size,.005*size,wood,4);
    for(let j=0;j<3;j++){
      const at=start.clone().lerp(end,.26+.33*j);
      for(let k=0;k<6;k++){
        const t=theta+k*TAU/6+rng()*.45,l=size*(.17+.21*rng()),out=vec(Math.cos(t)*l,l*(.15+.30*rng()),Math.sin(t)*l);
        const side=vec(-Math.sin(t),0,Math.cos(t)).multiplyScalar(l*(.12+.055*rng()));
        const mid=at.clone().addScaledVector(out,.56),left=mid.clone().sub(side),right=mid.clone().add(side),tip=at.clone().add(out);
        tip.y-=l*.18;mid.y+=l*.043;
        const c=color(tone).multiplyScalar(.84+.33*rng());
        a.face(m.herb,[at,left,tip,mid],c);a.face(m.herb,[at,mid,tip,right],c.clone().multiplyScalar(1.10));
      }
    }
  }
}
function fern(a,m,x,z,size){
  const y=elevation(x,z)+.015,n=6+Math.floor(rng()*3);
  const c=choose(['#829848','#94a458','#7e934e','#73874c','#a0a962']);
  for(let j=0;j<n;j++){
    const ang=j*TAU/n+rng()*.47,dx=Math.cos(ang),dz=Math.sin(ang),l=size*(.65+.42*rng());
    const p=t=>vec(x+dx*l*t,y+l*(1.03*Math.sin(Math.PI*.77*t)+.10*t),z+dz*l*t);
    let prev=p(0);
    for(let k=1;k<=9;k++){
      const f=k/10,at=p(f);
      a.face(m.herb,[prev.clone().add(vec(-dz*.006,0,dx*.006)),at,p(f+.05),prev.clone().add(vec(dz*.006,0,-dx*.006))],c);
      for(const s of [-1,1]){
        const w=(.13*Math.sin(f*Math.PI)+.025)*l;
        const tip=at.clone().add(vec(-dz*w*s+dx*w*.55,w*.11,dx*w*s+dz*w*.55));
        a.face(m.herb,[at,tip,p(f+.074)],color(c).multiplyScalar(.8+.36*f));
      }
      prev=at;
    }
  }
}
function lowCanopy(a,m,x,z,size){
  const y=elevation(x,z)-.10,tone=choose(['#a0bc8a','#87aa7d','#98ae79','#91b17d']);
  for(let j=0;j<10;j++){
    const t=j*2.40+rng()*.64,r=size*(.47+.55*rng()),dx=Math.cos(t),dz=Math.sin(t);
    const at=vec(x+dx*r*.53,y+size*(.29+.24*rng()),z+dz*r*.53);
    const tip=vec(x+dx*r,y+size*(.58+.33*rng()),z+dz*r);
    a.beam(m.bark,vec(x,y,z),at,.019*size,.011*size,'#927e5f',4);
    a.beam(m.bark,at,tip,.013*size,.006*size,'#9d8a6d',4);
    for(let k=0;k<6;k++){
      const origin=at.clone().lerp(tip,k*.16),yaw=t+(k%2?1:-1)*(.54+rng()*.58),length=size*(.45+.28*rng());
      const end=vec(origin.x+length*Math.cos(yaw),origin.y+length*(.22+.39*rng()),origin.z+length*Math.sin(yaw));
      spray(a,m.broadleaf,origin,end,length*1.35,(rng()-.5)*1.95,tone);
    }
  }
}
// Group dense vegetation spatially so a close-up of the house does not submit
// the complete valley to the GPU. All foliage remains available when orbiting.
function patches(label,parent,width=18){
  const group=new THREE.Group(),cells=new Map();group.name=label;parent.add(group);
  return {
    at(x,z){
      const key=Math.floor(x/width)+' / '+Math.floor(z/width);
      if(!cells.has(key))cells.set(key,new Assembly(key,group));
      return cells.get(key);
    },
    finish(){for(const tile of cells.values())tile.finish();}
  };
}
function distantWoods(woods,m){
  const placements=Array.from({length:4},()=>[]);
  for(let i=0;i<2050;i++){
    const x=-111+rng()*230,z=-106+rng()*190;
    if(x>-47&&x<38&&z>-43&&z<47)continue;
    if(Math.hypot(x,z)>122)continue;
    const [s,v]=toRiver(x,z);if(Math.abs(v)<7.2)continue;
    if(noise(x*.083,z*.083)<.27)continue;
    placements[i%4].push([x,elevation(x,z)-.08,z,11+rng()*8.5,rng()*TAU]);
  }
  const group=new THREE.Group();group.name='Distant woodland on the enclosing ridges';woods.add(group);
  for(let k=0;k<4;k++){
    const a=new Assembly('Distant tree',null),conifer=k===3,wo=choose(bark),foliage=conifer?m.hemlock:m.broadleaf;
    a.beam(m.bark,vec(0,0,0),vec(.021,1,.011),.016,.0025,wo,6);
    for(let j=0;j<43;j++){
      const f=(j+.5)/43,theta=j*2.3992+k*.79,r=conifer?.30*(1-f*.84):.28*(.57+.54*Math.sin(f*Math.PI));
      const start=vec(.013*f,.29+.66*f,.01*f),end=vec(r*Math.cos(theta),start.y+.055*(1-f),r*Math.sin(theta));
      if(j%3===0)a.beam(m.bark,start,end,.0055,.0014,wo,4);
      for(let h=0;h<4;h++){
        const at=start.clone().lerp(end,.22+.25*h),yaw=theta+(h%2?1:-1)*(.24+.46*rng()),len=r*(.64+.40*rng());
        const tip=vec(at.x+len*Math.cos(yaw),at.y+len*(conifer?-.18:.65),at.z+len*Math.sin(yaw));
        spray(a,foliage,at,tip,len*(conifer?1.24:1.36),(rng()-.5)*2.45,choose(conifer?evergreen:canopy));
      }
    }
    const proto=a.finish(),cells=new Map(),obj=new THREE.Object3D();
    for(const item of placements[k]){
      const key=Math.floor(item[0]/45)+' / '+Math.floor(item[2]/45);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(item);
    }
    for(const source of proto.children){
      for(const list of cells.values()){
        const inst=new THREE.InstancedMesh(source.geometry,source.material,list.length);inst.name=source.name+' · distant';
        for(let j=0;j<list.length;j++){
          const [x,y,z,h,ang]=list[j];obj.position.set(x,y,z);obj.scale.setScalar(h);obj.rotation.y=ang;obj.updateMatrix();inst.setMatrixAt(j,obj.matrix);
        }
        inst.computeBoundingSphere();inst.castShadow=false;inst.receiveShadow=false;group.add(inst);
      }
    }
  }
}
export function buildWoodland(m) {
  const woods=new THREE.Group();woods.name='Woodland | hemlocks, hardwoods and understory';
  const trees=patches('11 · Riparian and hillside canopy',woods), placed=[];
  function plant(x,z,h,r,conifer){
    if(!outsideBuildings(x,z,1.35))return;
    if(x>4&&x<24&&z<-16.2&&z>-29.8)return;
    const [s,v]=toRiver(x,z);
    if(Math.abs(v)<6.9||placed.some(p=>Math.hypot(p[0]-x,p[1]-z)<3.4))return;
    placed.push([x,z]);(conifer?hemlock:deciduous)(trees.at(x,z),m,x,z,h,r);
  }
  // Reserve the historic downstream prospect and the east approach to the stair.
  for(const [x,z,h,r,type] of [
    [-18,-1,13,3.4,0],[-20,-8,15,3.6,1],[-15,-13,13.6,3.1,0],[-11,-17,13.9,3.3,0],
    [7,-15,16,3.5,0],[13,-14,14.5,3.7,1],[17,-9,14.8,3.8,0],
    [27,-5,13,3.8,0],[30,1,13.1,3.55,1],[-27,1,15,3.4,0],
    [15.8,18.8,11.5,3.35,0],[18.5,21.2,11.5,3.4,1],[-32,8,16.1,4.0,0],
    [-21,-20,14.6,3.4,0],[21,-16.7,13.9,4.1,0],[30,-12,15,3.7,1],[-23,-32,16,4,1]
  ])plant(x,z,h,r,type);
  for(let i=0;i<125;i++){
    const x=-32+rng()*74,z=-15.7-rng()*27.5;
    const h=5.6+rng()*7.5;plant(x,z,h,h*(.22+.14*rng()),rng()<.24);
  }
  for(let i=0;i<920&&placed.length<158;i++){
    const x=-55+rng()*114,z=-55+rng()*98;
    if(x>-39&&x<15&&z>-1&&z<39)continue;
    if(x>7&&x<30&&z>3&&z<17)continue;
    if(x>-16&&x<26&&z>-20&&z<9)continue;
    const h=9.4+rng()*9.1;
    plant(x,z,h,h*(.17+.093*rng()),rng()<.29);
  }
  trees.finish();
  const low=patches('12 · Rhododendron thickets, ferns and bank vegetation',woods,15);
  for(let i=0;i<410;i++){
    const s=-37+rng()*80,side=rng()>.48?1:-1,v=side*(5.95+rng()**1.45*17),[x,z]=toWorld(s,v);
    if(!outsideBuildings(x,z,.25))continue;
    const r=.33+rng()**1.35*.95;
    if(rng()<.45)fern(low.at(x,z),m,x,z,r*.80);else shrub(low.at(x,z),m,x,z,r);
  }
  for(const [x,z,r] of [[-10.9,-2,1.3],[-11.6,-3.4,.95],[11.9,-6.8,1.45],[12.9,-6.4,1.12],[-13,-12,1.33],[9.0,12.0,.95],[7.7,12.6,1.0],[-10.2,1.3,.9],[-12.2,1.2,1.1]])
    shrub(low.at(x,z),m,x,z,r);
  for(const [cx,cz,r] of [[-12.7,-2.6,1.7],[-15,2.1,1.4],[11.75,13.6,1.35],[15.6,12.9,1.25],[12.5,-8.9,1.58],[-15,-10.4,1.75],[7.8,-14.0,1.55],[-26,1.7,1.65]]){
    for(let j=0;j<13;j++){
      const t=rng()*TAU,rad=rng()*2.9,x=cx+Math.cos(t)*rad,z=cz+Math.sin(t)*rad;
      if(outsideBuildings(x,z,.15))shrub(low.at(x,z),m,x,z,r*(.70+.63*rng()));
    }
  }
  for(let i=0;i<175;i++){
    const s=-31+rng()*62,v=(rng()>.5?1:-1)*(5.9+rng()*3.3),[x,z]=toWorld(s,v);
    if(!outsideBuildings(x,z,.1))continue;
    const y=elevation(x,z),tone=choose(['#859251','#969858','#7d864a','#a29d60']);
    for(let k=0;k<11;k++){
      const ang=rng()*TAU,r=.08+rng()*.26,w=.009+rng()*.015,dx=Math.cos(ang),dz=Math.sin(ang);
      const p=vec(x+dx*r*.39,y-.025,z+dz*r*.39),q=vec(x+dx*r*.73,y+r*.92,z+dz*r*.73);
      low.at(x,z).face(m.herb,[p.clone().add(vec(-dz*w,0,dx*w)),q,vec(x+dx*r,y+r*(1.05+rng()*.59),z+dz*r),p.clone().add(vec(dz*w,0,-dx*w))],tone);
    }
  }
  // Low evergreen masses root the fractured stream banks without masking the falls.
  for(const [cx,cz,spread,height] of [[-2.7,19.7,3.4,1.06],[1.9,17.5,3.1,1.27],[5.7,16.2,2.7,.93],[-14.4,3.1,3.3,1.28],
    [-12.8,-.15,2.8,1.15],[-16.9,1.3,3.2,1.19],[11.7,-8.2,2.7,1.24],[17.4,-10.5,3.8,1.38],[29.1,4.7,3.3,1.28]]){
    for(let j=0;j<13;j++){
      const t=rng()*TAU,d=Math.sqrt(rng())*spread,x=cx+Math.cos(t)*d,z=cz+Math.sin(t)*d*.63;
      if(outsideBuildings(x,z))lowCanopy(low.at(x,z),m,x,z,height*(.68+.57*rng()));
    }
  }
  low.finish();distantWoods(woods,m);return woods;
}
