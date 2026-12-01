import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import boulders from '../assets/boulders.glb';
import ferns from '../assets/ferns.glb';
import shrubs from '../assets/shrubs.glb';
import {elevation,toWorld} from './landscape.js';
import {outsideBuildings} from './woodland.js';
import {random} from './geometry.js';

const rng=random(8276),tau=2*Math.PI;
async function prototypes(data) {
  const model=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const meshes=[];model.scene.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();meshes.push(o);}});
  return meshes;
}
function scatter(group,types,placements,name) {
  const layer=new THREE.Group();layer.name=name;group.add(layer);
  for(let n=0;n<types.length;n++){
    const proto=types[n],cells=new Map();
    for(let i=n;i<placements.length;i+=types.length){
      const p=placements[i],key=Math.floor(p[0]/19)+'/'+Math.floor(p[2]/19);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(p);
    }
    proto.material.roughness=.88;proto.material.envMapIntensity=.65;
    if(proto.material.alphaTest>0){proto.material.side=THREE.DoubleSide;proto.material.alphaTest=.41;}
    const box=proto.geometry.boundingBox,size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const obj=new THREE.Object3D();
    for(const items of cells.values()){
      const mesh=new THREE.InstancedMesh(proto.geometry,proto.material,items.length);
      mesh.name=proto.name;mesh.castShadow=mesh.receiveShadow=true;
      for(let i=0;i<items.length;i++){
        const [x,y,z,w,h,d,angle]=items[i];
        obj.scale.set(w/size.x,h/size.y,d/size.z);obj.rotation.set(0,angle,0);
        const offset=new THREE.Vector3(center.x,box.min.y,center.z).multiply(obj.scale).applyQuaternion(obj.quaternion);
        obj.position.set(x,y,z).sub(offset);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
      }
      mesh.computeBoundingSphere();layer.add(mesh);
    }
  }
}
export async function addScans(land,woods){
  const [rocks,fernsSet,shrubsSet]=await Promise.all([boulders,ferns,shrubs].map(prototypes));
  const rockPoints=[];
  function rock(s,v,w,h,d,top){
    const [x,z]=toWorld(s,v);
    rockPoints.push([x,top-h,z,w,h,d,(-.42+rng()*.94)+(rng()>.5?Math.PI:0)]);
  }
  // Scanned, lichen-covered blocks interrupt the exposed edges of the rock beds.
  for(const spec of [[2.4,-5.5,3.95,2.75,3.2,-.77],[4.15,-4.73,2.48,1.71,2.42,-2.58],
    [1.3,5.48,4.13,2.42,2.86,.04],[3.82,4.75,2.84,1.87,2.45,-2.78],
    [1.74,-2.20,1.41,1.53,1.14,-2.70],[1.43,1.72,1.16,1.34,1.05,-1.87],
    [-2.74,3.43,3.04,.81,1.99,.16],[-2.67,-3.21,2.11,.63,1.72,.25],[7.62,-3.33,2.77,.98,1.84,-3.61],
    [9.41,1.57,2.75,.94,1.70,-4.01],[12.6,-4.11,4.21,1.39,2.57,-3.88],[17.73,.19,2.18,.83,1.44,-4.58]])rock(...spec);
  for(let i=0;i<60;i++) {
    const s=-35+rng()*72,v=(rng()>.5?1:-1)*(4.7+rng()*3.85),[x,z]=toWorld(s,v);
    if(!outsideBuildings(x,z,0))continue;
    const w=.46+rng()**1.2*2.95,h=w*(.30+.26*rng()),depth=w*(.59+.37*rng());
    const low=Math.min(elevation(x-w*.38,z),elevation(x+w*.38,z),elevation(x,z-depth*.38),elevation(x,z+depth*.38));
    rock(s,v,w,h,depth,Math.min(elevation(x,z)+h*.51,low+h*.91));
  }
  scatter(land,rocks,rockPoints,'13 · Lichen-covered boulders');
  const fernPoints=[],shrubPoints=[];
  for(let i=0;i<150;i++){
    const s=-32+rng()*67,v=(rng()>.5?1:-1)*(6.25+rng()**1.4*8.3),[x,z]=toWorld(s,v);
    if(!outsideBuildings(x,z,.25))continue;
    const w=.43+rng()**1.4*1.38;
    fernPoints.push([x,elevation(x,z)-.07,z,w,w*(.38+.20*rng()),w*(.76+.26*rng()),rng()*tau]);
  }
  for(const [cx,cz,r] of [[-13.4,-2.7,3.4],[-17.5,1.8,4.0],[14.3,14.9,3.4],[13.9,-9.1,3.9],[-14.3,-13.4,4.6],
    [-22,1.0,3.8],[5.9,-16,3.9],[17,-15.1,3.6],[18.5,14.6,3.4],[4.3,13.8,2.8],[-25,-6,4.5],[26.5,-8.8,3.7],[-12,-18,3.75],[7.7,-20,3.1]]){
    for(let j=0;j<19;j++) {
      const t=rng()*tau,d=Math.sqrt(rng())*r,x=cx+Math.cos(t)*d,z=cz+Math.sin(t)*d*.69;
      if(!outsideBuildings(x,z,.2))continue;
      const h=.66+.86*(1-d/r)+rng()*.96,w=h*(.64+.47*rng());
      shrubPoints.push([x,elevation(x,z)-.046,z,w,h,w*.81,rng()*tau]);
    }
  }
  scatter(woods,fernsSet,fernPoints,'14 · Fern colonies');
  scatter(woods,shrubsSet,shrubPoints,'15 · Woodland edge saplings');
}
