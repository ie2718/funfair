import * as T from 'three';

export const PI = Math.PI, TAU = 2 * PI;
export const cube = new T.BoxGeometry(1, 1, 1);
export const drum = new T.CylinderGeometry(1, 1, 1, 32);
export const twig = new T.CylinderGeometry(.67, 1, 1, 8);
export const ball = new T.SphereGeometry(1, 12, 8);
const up = new T.Vector3(0, 1, 0);
const identity = new T.Matrix4();
const cache = new Map();

export function cached(key, create) {
  if (!cache.has(key)) cache.set(key, create());
  return cache.get(key);
}
export function rng(seed) {
  return () => {
    seed |= 0;
    seed = seed + 0x6d2b79f5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
export const v3 = (x,y,z) => new T.Vector3(x,y,z);
export function solid(shape, depth) {
  return new T.ExtrudeGeometry(shape, {depth, bevelEnabled:false, curveSegments:24, steps:1});
}
export function polygon(points, depth) {
  const s = new T.Shape();
  s.moveTo(...points[0]);
  for (const p of points.slice(1)) s.lineTo(...p);
  s.closePath();
  return solid(s,depth);
}
export function turn(profile, n=32) {
  return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n);
}
export function tube(points, radius, sides=6) {
  const curve = new T.CatmullRomCurve3(points.map(p=>v3(...p)), false, 'centripetal');
  return new T.TubeGeometry(curve, Math.max(8,points.length*2), radius, sides, false);
}
export function dDeck(rx,rz,thickness) {
  return cached(['half ellipse',rx,rz,thickness].join('/'),()=>{
    const shape = new T.Shape();
    shape.absellipse(0,0,rx,rz,PI,0,true,0);
    shape.closePath();
    return solid(shape,thickness).rotateX(-PI/2);
  });
}
export function circleRing(radius, thickness, n=72) {
  return cached(['torus',radius,thickness,n].join('/'),()=>new T.TorusGeometry(radius,thickness,7,n).rotateX(PI/2));
}
// A curved masonry wall with through-openings and jambs. The regular arc
// subdivisions keep the long bands above the windows round at close range.
export function ellipticalWall(rx,rz,height,openings,thickness=.42) {
  const angles = new Set(Array.from({length:73},(_,i)=>-PI/2+i*PI/72));
  const levels = new Set([0,height]);
  const holes = openings.map(({angle,width,low,high})=>{
    const speed = Math.hypot(rx*Math.cos(angle),rz*Math.sin(angle));
    const halfAngle = Math.asin(width/(2*speed));
    const left = angle-halfAngle, right = angle+halfAngle;
    angles.add(left); angles.add(right); levels.add(low); levels.add(high);
    return {left,right,low,high};
  });
  const ts = [...angles].sort((a,b)=>a-b), ys = [...levels].sort((a,b)=>a-b);
  const cells = ys.slice(1).map((upper,j)=>ts.slice(1).map((end,i)=>{
    const t=(ts[i]+end)/2, y=(ys[j]+upper)/2;
    return !holes.some(h=>t>h.left&&t<h.right&&y>h.low&&y<h.high);
  }));
  const positions=[],uvs=[],indices=[];
  function point(t,y,outer) {
    const inset=outer?0:thickness;
    return [(rx-inset)*Math.sin(t),y,-(rz-inset)*Math.cos(t)];
  }
  function quad(a,b,c,d){
    const n=positions.length/3;
    for(const p of [a,b,c,d]){positions.push(...p);uvs.push((p[0]-.45*p[2])*.35,p[1]*.35);}
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  for(let j=0;j<cells.length;j++)for(let i=0;i<cells[j].length;i++){
    if(!cells[j][i])continue;
    const a=ts[i],b=ts[i+1],lo=ys[j],hi=ys[j+1];
    const p=point(a,lo,true),q=point(a,hi,true),r=point(b,hi,true),s=point(b,lo,true);
    const u=point(a,lo,false),v=point(a,hi,false),w=point(b,hi,false),x=point(b,lo,false);
    quad(p,q,r,s);quad(u,x,w,v);
    if(!cells[j][i-1])quad(p,u,v,q);
    if(!cells[j][i+1])quad(s,r,w,x);
    if(!cells[j-1]?.[i])quad(p,s,x,u);
    if(!cells[j+1]?.[i])quad(q,v,w,r);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
  return g;
}
function placement(x,y,z,sx,sy,sz,rx,ry,rz) {
  const q = new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
  return new T.Matrix4().compose(v3(x,y,z),q,v3(sx,sy,sz));
}

// Parts share local coordinates and instances within one named architectural group.
export class Frame {
  constructor(parts, matrix=identity) { this.parts=parts; this.matrix=matrix; }
  child(x=0,y=0,z=0,yaw=0) {
    return new Frame(this.parts, this.matrix.clone().multiply(placement(x,y,z,1,1,1,0,yaw,0)));
  }
  add(geometry, material, x=0,y=0,z=0, sx=1,sy=1,sz=1, rx=0,ry=0,rz=0, tint=null) {
    this.put(geometry,material,placement(x,y,z,sx,sy,sz,rx,ry,rz),tint);
  }
  put(geometry,material,matrix,tint=null) {
    const key=geometry.id+'/'+material.id;
    let part=this.parts.get(key);
    if (!part) { part={geometry,material,matrices:[],colors:[],tinted:false}; this.parts.set(key,part); }
    part.matrices.push(this.matrix.clone().multiply(matrix));
    part.colors.push(tint);
    if (tint!==null) part.tinted=true;
  }
  box(mat,x,y,z,w,h,d,tint=null) { this.add(cube,mat,x,y,z,w,h,d,0,0,0,tint); }
  cyl(mat,x,y,z,r,h,rz=r) { this.add(drum,mat,x,y,z,r,h,rz); }
  align(geometry,mat,a,b,sx,sz,tint=null) {
    const p=v3(...a), q=v3(...b), delta=q.clone().sub(p);
    const height=delta.length();
    if (height<1e-6) return;
    const rot=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
    this.put(geometry,mat,new T.Matrix4().compose(p.lerp(q,.5),rot,v3(sx,height,sz)),tint);
  }
  rod(mat,a,b,r,geometry=drum,tint=null) { this.align(geometry,mat,a,b,r,r,tint); }
  beam(mat,a,b,width,depth) { this.align(cube,mat,a,b,width,depth); }
}
export class Model {
  constructor() { this.root=new T.Group(); this.root.name='The White House'; this.groups=[]; }
  group(name) {
    const parts=new Map();
    this.groups.push({name,parts});
    return new Frame(parts);
  }
  finish() {
    const color=new T.Color();
    for (const {name,parts} of this.groups) {
      const group=new T.Group(); group.name=name;
      for (const {geometry,material,matrices,colors,tinted} of parts.values()) {
        let mesh;
        if (matrices.length===1 && !tinted) {
          mesh=new T.Mesh(geometry,material);
          mesh.matrix.copy(matrices[0]); mesh.matrixAutoUpdate=false;
        } else {
          mesh=new T.InstancedMesh(geometry,material,matrices.length);
          matrices.forEach((m,i)=>{
            mesh.setMatrixAt(i,m);
            if (tinted) mesh.setColorAt(i,color.set(colors[i] ?? 0xffffff));
          });
          mesh.computeBoundingSphere();
        }
        mesh.name=material.name;
        mesh.castShadow=material.userData.cast!==false;
        mesh.receiveShadow=material.userData.receive!==false;
        group.add(mesh);
      }
      parts.clear(); this.root.add(group);
    }
    return this.root;
  }
}
