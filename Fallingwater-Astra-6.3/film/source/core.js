import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {T}
export const scene=new T.Scene(), house=new T.Group(), land=new T.Group(), forest=new T.Group();
scene.add(house,land,forest)
house.name="Fallingwater"; land.name="Bear Run"; forest.name="Woodland"
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), C=c=>new T.Color(c)
export const pi=Math.PI, TAU=2*pi, sin=Math.sin, cos=Math.cos, clamp=(a,l=0,h=1)=>Math.max(l,Math.min(h,a));
let seed=1936
export function reseed(n){seed=n}
export const r=(lo=0,hi=1)=>lo+(hi-lo)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(r(0,a.length))]
export function noiseTexture(strength){
 const n=512, data=new Uint8Array(n*n*4),f=new Float32Array(n*n)
 for(let k=4;k<=512;k*=2){
 const rnd=Float32Array.from({length:k*k},()=>r(-1,1)),w=k/n
 for(let i=0;i<n*n;i++){
 let x=(i%n)*w,y=(i>>9)*w,X=x|0,Y=y|0,X2=(X+1)%k,Y2=(Y+1)%k; x-=X;y-=Y;
 f[i]+=((rnd[Y*k+X]*(1-x)+rnd[Y*k+X2]*x)*(1-y)+(rnd[Y2*k+X]*(1-x)+rnd[Y2*k+X2]*x)*y)*(k<16?.5:1)
 }}
 for(let i=0;i<n*n;i++){
 const val=clamp(231+f[i]*strength,40,255)
 data[i*4]=data[i*4+1]=data[i*4+2]=val;data[i*4+3]=255}
 let t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t
}
export const rough=noiseTexture(37), grain=noiseTexture(12)
export function mat(name,props={}){let m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,...props});m.name=name;return m}
export const plaster=mat('Ochre render',{map:grain,bumpMap:grain,bumpScale:.017}),stone=mat('Sandstone',{map:rough,bumpMap:rough,bumpScale:.17}), wood=mat('Walnut',{map:grain}),metal=mat('Cherokee red',{roughness:.43}),glass=mat('Corner glazing',{transparent:true,opacity:.48,roughness:.065,depthWrite:false,side:T.DoubleSide}),glow=mat('Lighting',{emissive:0xffbd63,emissiveIntensity:.9})
export const batches=new Map()
export class Batch{
 constructor(parent,m){
 this.parent=parent;this.m=m;this.p=[];this.n=[];this.c=[];this.u=[];this.i=[]
 }
 vertex(p,n,c,u,v){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);this.u.push(u,v)}
 quad(a,b,c,d,color,tint=1,uv=null,normal=null){
 let i=this.p.length/3,n=normal||V().subVectors(b,a).cross(V().subVectors(d,a)).normalize(),col=C(color),btm=col.clone().multiplyScalar(tint)
 let p=[a,b,c,d],ax=Math.abs(n.x)>.7?'z':'x',ay=Math.abs(n.y)>.7?'z':'y'
 for(let k=0;k<4;k++)this.vertex(p[k],n,k<2?btm:col,uv?uv[k*2]:p[k][ax]*.4,uv?uv[k*2+1]:p[k][ay]*.4)
 this.i.push(i,i+1,i+2,i,i+2,i+3)
 }
 mesh(g,m,color,uvScale=1){
 const A=g.attributes, j=this.p.length/3, p=V(), n=V(),nm=new T.Matrix3().getNormalMatrix(m),col=C(color)
 for(let k=0;k<A.position.count;k++){
 p.fromBufferAttribute(A.position,k).applyMatrix4(m);n.fromBufferAttribute(A.normal,k).applyMatrix3(nm).normalize()
 this.vertex(p,n,col,(Math.abs(n.x)>.7?p.z:p.x)*uvScale,(Math.abs(n.y)>.7?p.z:p.y)*uvScale)
 }
 if(g.index){for(let i of g.index.array)this.i.push(j+i)}
 else for(let i=0;i<A.position.count;i++)this.i.push(j+i)
 }
 flush(){
 if(!this.p.length)return;
 let g=new T.BufferGeometry()
 for(const [attr,a,d] of [['position',this.p,3],['color',this.c,3],['normal',this.n,3],['uv',this.u,2]])g.setAttribute(attr,new T.Float32BufferAttribute(a,d))
 g.setIndex(this.i)
 let o=new T.Mesh(g,this.m);o.name=this.m.name;o.castShadow=!this.m.transparent;o.receiveShadow=true;this.parent.add(o)
 this.p=this.n=this.c=this.u=this.i=null
 return o
 }
}
export function batch(parent,m){let k=parent.id+'_'+m.id;if(!batches.has(k))batches.set(k,new Batch(parent,m));return batches.get(k)}
export function flush(){for(let b of batches.values())b.flush();batches.clear()}
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),up=V(0,1,0)
export function box(x,y,z,w,h,d,color,m=plaster,radius=0,angle=0,parent=house){
 let g=radius?new RoundedBoxGeometry(w,h,d,1,radius):cube,mat=new T.Matrix4().makeRotationY(angle)
 if(!radius)mat.scale(V(w,h,d));mat.setPosition(x,y,z)
 batch(parent,m).mesh(g,mat,color,.48)
}
export function rod(a,b,rad,col,m=metal,parent=house,geo=tube,depth=rad){
 let dir=b.clone().sub(a)
 const mat=new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize()),V(rad,dir.length(),depth))
 batch(parent,m).mesh(geo,mat,col,.33)
}
export function group(parent,name){let o=new T.Group();o.name=name;parent.add(o);return o}
