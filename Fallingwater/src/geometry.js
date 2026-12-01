import * as THREE from 'three';

// Geometry is authored in metres. Positive X runs along the south elevation,
// positive Z points out across Bear Run, and positive Y is up.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a, b, t) => a + (b - a) * t;
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export function random(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x, z) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export const vec = (x, y, z) => new THREE.Vector3(x, y, z);
export const color = value => value?.isColor ? value : new THREE.Color(value);
const white = new THREE.Color(0xffffff);
const uvSquare = [[0, 0], [1, 0], [1, 1], [0, 1]];

// Batch by material within each named architectural assembly. This retains a
// navigable glTF hierarchy without issuing a draw call for every individual stone.
export class Assembly {
  constructor(name, parent) {
    this.group = new THREE.Group();
    this.group.name = name;
    parent?.add(this.group);
    this.parts = new Map();
  }
  face(mat, pts, tint = white, uv = null, vertexNormals = null) {
    let data = this.parts.get(mat);
    if (!data) {
      data = { p: [], n: [], c: [], uv: [], ix: [] };
      this.parts.set(mat, data);
    }
    const o = data.p.length / 3;
    const normal = new THREE.Vector3().subVectors(pts[1], pts[0])
      .cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], n = vertexNormals?.[i] || normal;
      const c = color(Array.isArray(tint) ? tint[i] : tint);
      data.p.push(p.x, p.y, p.z);
      data.n.push(n.x, n.y, n.z);
      data.c.push(c.r, c.g, c.b);
      if (uv) data.uv.push(uv[i][0], uv[i][1]);
      else if (Math.abs(normal.y) > .58) data.uv.push(p.x / 3, -p.z / 3);
      else if (Math.abs(normal.x) > Math.abs(normal.z)) data.uv.push(p.z / 3, p.y / 3);
      else data.uv.push(p.x / 3, p.y / 3);
    }
    for (let i = 1; i < pts.length - 1; i++) data.ix.push(o, o + i, o + i + 1);
  }
  box(mat, x0, x1, z0, z1, y0, y1, tint = white) {
    const p = [vec(x0,y0,z0),vec(x1,y0,z0),vec(x1,y0,z1),vec(x0,y0,z1)];
    const q = p.map(v => vec(v.x, y1, v.z));
    this.face(mat, [q[3],q[2],q[1],q[0]], tint);
    this.face(mat, p, tint);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.face(mat,[p[i],q[i],q[j],p[j]],tint);
    }
  }
  beam(mat, a, b, r0, r1 = r0, tint = white, sides = 8) {
    const axis = new THREE.Vector3().subVectors(b, a).normalize();
    const right = axis.clone().cross(Math.abs(axis.y) < .94 ? vec(0,1,0) : vec(1,0,0)).normalize();
    const front = axis.clone().cross(right);
    const rad = Array.from({length:sides},(_,i) => {
      const k = 2*Math.PI*i/sides;
      return right.clone().multiplyScalar(Math.cos(k)).addScaledVector(front,Math.sin(k));
    });
    const lo = rad.map(v=>a.clone().addScaledVector(v,r0));
    const hi = rad.map(v=>b.clone().addScaledVector(v,r1));
    const len = a.distanceTo(b);
    for (let i=0;i<sides;i++) {
      const j=(i+1)%sides;
      this.face(mat,[lo[i],lo[j],hi[j],hi[i]],tint,[[i/sides,0],[(i+1)/sides,0],[(i+1)/sides,len/2],[i/sides,len/2]],[rad[i],rad[j],rad[j],rad[i]]);
    }
    this.face(mat,hi,tint);
    this.face(mat,[...lo].reverse(),tint);
  }
  // Horizontal profile with tangent corners. Separate side and top materials
  // permit rough roofing, stone paving, and continuous painted fascia.
  prism(mat, outline, y0, y1, radius = 0, tint = white, topMat = mat, bevel = 0, holes = []) {
    let poly = outline.map(p=>new THREE.Vector2(p[0],p[1]));
    if (THREE.ShapeUtils.area(poly) < 0) poly.reverse();
    if (radius) {
      const path = [];
      for (let i=0;i<poly.length;i++) {
        const p=poly[i], prev=poly[(i+poly.length-1)%poly.length], next=poly[(i+1)%poly.length];
        const len=Math.min(radius,p.distanceTo(prev)*.34,p.distanceTo(next)*.34);
        const a=p.clone().addScaledVector(prev.clone().sub(p).normalize(),len);
        const b=p.clone().addScaledVector(next.clone().sub(p).normalize(),len);
        for(let j=0;j<=4;j++) {
          const t=j/4, k=1-t;
          path.push(new THREE.Vector2(k*k*a.x+2*k*t*p.x+t*t*b.x,k*k*a.y+2*k*t*p.y+t*t*b.y));
        }
      }
      poly=path;
    }
    const at=(p,y)=>vec(p.x,y,p.y);
    const cutouts=holes.map(ring=>{
      const r=ring.map(p=>new THREE.Vector2(...p));
      return THREE.ShapeUtils.area(r)>0?r.reverse():r;
    });
    const tri=THREE.ShapeUtils.triangulateShape(poly,cutouts);
    const points=[...poly,...cutouts.flat()];
    for(const [a,b,c] of tri) {
      this.face(topMat,[at(points[c],y1),at(points[b],y1),at(points[a],y1)],tint);
      this.face(mat,[at(points[a],y0),at(points[b],y0),at(points[c],y0)],tint);
    }
    for(const ring of cutouts) for(let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length];
      this.face(mat,[at(a,y0),at(a,y1),at(b,y1),at(b,y0)],tint);
    }
    // A slight convex lip catches grazing light on Wright's poured edges.
    const profile=poly.map((p,i)=>{
      const prev=poly[(i+poly.length-1)%poly.length], next=poly[(i+1)%poly.length];
      const a=p.clone().sub(prev).normalize(), b=next.clone().sub(p).normalize();
      return p.clone().addScaledVector(new THREE.Vector2(a.y+b.y,-a.x-b.x).normalize(),bevel);
    });
    for(let i=0;i<poly.length;i++) {
      const j=(i+1)%poly.length, p=poly[i], q=poly[j], a=profile[i], b=profile[j];
      if(bevel>0) {
        this.face(mat,[at(p,y0),at(a,y0+bevel),at(b,y0+bevel),at(q,y0)],tint);
        this.face(mat,[at(a,y0+bevel),at(a,y1-bevel),at(b,y1-bevel),at(b,y0+bevel)],tint);
        this.face(mat,[at(a,y1-bevel),at(p,y1),at(q,y1),at(b,y1-bevel)],tint);
      } else this.face(mat,[at(p,y0),at(p,y1),at(q,y1),at(q,y0)],tint);
    }
  }
  card(mat, a, b, c, d, tint = white) {
    this.face(mat,[a,b,c,d],tint,uvSquare);
  }
  finish() {
    for(const [mat,d] of this.parts) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(d.p,3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(d.n,3));
      const rgba=new Uint8Array((d.c.length/3)*4);
      for(let i=0,j=0;i<d.c.length;i+=3,j+=4){
        rgba[j]=Math.round(clamp(d.c[i])*255);rgba[j+1]=Math.round(clamp(d.c[i+1])*255);
        rgba[j+2]=Math.round(clamp(d.c[i+2])*255);rgba[j+3]=255;
      }
      g.setAttribute('color', new THREE.Uint8BufferAttribute(rgba,4,true));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv,2));
      g.setIndex(d.ix);
      g.computeBoundingSphere();
      const mesh=new THREE.Mesh(g,mat);
      mesh.name=mat.name;
      mesh.castShadow=mat.userData.castShadow!==false;
      mesh.receiveShadow=mat.userData.receiveShadow!==false;
      mesh.renderOrder=mat.userData.order || 0;
      this.group.add(mesh);
    }
    this.parts.clear();
    return this.group;
  }
}
export const rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
