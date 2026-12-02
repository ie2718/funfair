import * as T from 'three';
import { Model, ball, PI } from './geometry.js';
import { portals } from './exhibit-layout.js';
import { surface } from './materials.js';

const swing=PI*.495;
const ease=t=>t*t*(3-2*t);
export function createDoors(root,m) {
  const paint=surface('Doors · warm white lacquer','#ece0c5',{roughness:.37});
  const bevel=surface('Doors · ivory raised moulding','#f8efdb',{roughness:.37});
  const gold=surface('Doors · satin brass','#b18a46',{metalness:.55,roughness:.30});
  const glass=surface('Doors · clear bevelled glass','#b1c7c1',{transparent:true,opacity:.24,roughness:.22,depthWrite:false});
  glass.userData.cast=false;
  const doors=[];
  for(const spec of portals){
    const assembly=new T.Group();
    assembly.name='Portal_'+spec.id;
    assembly.position.set(spec.x,spec.floor,spec.z);assembly.rotation.y=spec.yaw;root.add(assembly);
    const leaves=[],tracks=[],half=spec.width/2,h=spec.height;
    for(const sign of [-1,1]){
      const model=new Model(),leaf=model.group('Panel and hardware');
      const x=-sign*half/2;
      const lacquer=spec.id==='north'?m.wood:paint;
      const relief=spec.id==='north'?m.ledge:bevel;
      const rail=.106;
      for(const offset of [-1,1])leaf.box(lacquer,x+offset*(half/2-rail/2-.006),h/2,0,rail,h-.014,.088);
      const panels=spec.outside?[[.055*h,.34*h,false],[.40*h,.945*h,true]]:
        [[.055*h,.30*h,false],[.36*h,.52*h,false],[.58*h,.95*h,false]];
      let bottom=.004;
      for(const [low,high,glazed] of panels){
        leaf.box(lacquer,x,(bottom+low)/2,0,half-.045,low-bottom,.088);
        const pw=half-rail*2,ph=high-low,cy=(high+low)/2;
        leaf.box(glazed?glass:lacquer,x,cy,0,pw,ph,glazed?.020:.060);
        for(const face of [-1,1]){
          const depth=face*.045;
          for(const edge of [-1,1]){
            leaf.box(relief,x+edge*(pw/2-.021),cy,depth,.046,ph,.037);
            leaf.box(relief,x,cy+edge*(ph/2-.021),depth,pw,.046,.037);
          }
          if(glazed){
            leaf.box(lacquer,x,cy,depth,.025,ph,.025);
            for(const frac of [1/3,2/3])leaf.box(lacquer,x,low+ph*frac,depth,pw,.033,.026);
          }else{
            leaf.box(relief,x,cy,face*.037,pw-.12,ph-.12,.022);
          }
        }
        bottom=high;
      }
      leaf.box(lacquer,x,(h+bottom)/2,0,half-.045,h-bottom,.088);
      for(const face of [-1,1]){
        const hx=-sign*(half-.145);
        leaf.box(gold,hx,1.09,face*.058,.072,.25,.024);
        leaf.add(ball,gold,hx,1.12,face*.104,.049,.047,.060);
        leaf.rod(gold,[hx,1.12,face*.139],[hx+sign*.092,1.115,face*.139],.018);
        leaf.add(ball,m.bronze,hx,1.035,face*.074,.012,.021,.007);
      }
      for(const y of [.24,h*.53,h-.25])leaf.cyl(gold,0,y,-.03,.026,.145);
      const hinge=model.finish();
      hinge.name='Door_'+spec.id+(sign<0?'_L':'_R');
      hinge.position.x=sign*half;assembly.add(hinge);
      leaves.push({sign,hinge});
      const times=[0,.175,.35,.525,.70];
      const values=times.flatMap(time=>{
        const angle=-sign*swing*ease(time/.70);
        return [0,Math.sin(angle/2),0,Math.cos(angle/2)];
      });
      tracks.push(new T.QuaternionKeyframeTrack(hinge.name+'.quaternion',times,values));
    }
    root.animations.push(new T.AnimationClip('Open '+spec.id,.70,tracks));
    doors.push({...spec,assembly,leaves,progress:0,target:0,swingSide:1});
  }
  return doors;
}

export function doorSegments(door,progress=door.progress){
  const half=door.width/2,theta=door.swingSide*swing*ease(progress);
  const cx=Math.cos(door.yaw),cz=-Math.sin(door.yaw),nx=-cz,nz=cx;
  return door.leaves.map(({sign})=>{
    const x=door.x+sign*half*cx,z=door.z+sign*half*cz;
    const along=-sign*half*Math.cos(theta),normal=-half*Math.sin(theta);
    return [x,z,x+cx*along+nx*normal,z+cz*along+nz*normal];
  });
}
export function distanceToSegment(x,z,[ax,az,bx,bz]){
  const dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-ax-t*dx,z-az-t*dz);
}
export function advanceDoors(doors,dt,visitor) {
  let changed=false;
  for(const door of doors){
    if(door.progress===door.target)continue;
    const direction=Math.sign(door.target-door.progress);
    const next=T.MathUtils.clamp(door.progress+direction*dt/.70,0,1);
    if(visitor&&Math.abs(visitor.y-door.floor-1.63)<1&&doorSegments(door,next).some(s=>distanceToSegment(visitor.x,visitor.z,s)<.275)){
      if(direction<0){door.target=1;changed=true;}
      continue;
    }
    door.progress=next;
    for(const {hinge,sign} of door.leaves)hinge.rotation.y=-sign*door.swingSide*swing*ease(next);
    changed=true;
  }
  return changed;
}
