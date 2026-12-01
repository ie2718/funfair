import * as THREE from 'three';
import { random, clamp, mix } from './geometry.js';
import rockColor from '../assets/sandstone-color.jpg';
import rockNormal from '../assets/sandstone-normal.jpg';
import mossColor from '../assets/lichen-color.jpg';
import mossNormal from '../assets/lichen-normal.jpg';
import leavesColor from '../assets/floor-color.jpg';
import leavesNormal from '../assets/floor-normal.jpg';
import groundCover from '../assets/understory-color.jpg';
import groundNormal from '../assets/understory-normal.jpg';
import barkColor from '../assets/bark-color.jpg';
import barkNormal from '../assets/bark-normal.jpg';
import woodlandLight from '../assets/woodland-light.jpg';

export async function loadSurfaces(){
  const loader=new THREE.TextureLoader(), maps={};
  const sources={rockColor,rockNormal,mossColor,mossNormal,leavesColor,leavesNormal,groundCover,groundNormal,barkColor,barkNormal,woodlandLight};
  await Promise.all(Object.entries(sources).map(async([name,url])=>{
    const map=await loader.loadAsync(url);map.name=name;map.anisotropy=8;map.userData.mimeType='image/jpeg';
    if(!name.endsWith('Normal'))map.colorSpace=THREE.SRGBColorSpace;
    if(name==='woodlandLight')map.mapping=THREE.EquirectangularReflectionMapping;
    else map.wrapS=map.wrapT=THREE.RepeatWrapping;
    maps[name]=map;
  }));
  return maps;
}

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c.getContext('2d');
}
function texture(ctx, name, repeat = true, srgb = true) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.name = name;
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  if (srgb) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function grain(name, mode) {
  const size = 384, ctx = canvas(size), image = ctx.createImageData(size,size);
  const rng = random(143 + mode);
  // Periodic channels run continuously across UV seams.
  const bands = Array.from({length:6},(_,k)=>[k+1,Math.floor(rng()*4)+1,2*Math.PI*rng(),rng()]);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=2*Math.PI*x/size, v=2*Math.PI*y/size;
    let n=0;
    for(const [i,j,p,amp] of bands) n+=Math.sin(u*i+v*j+p)*amp;
    let value = 237 + n*2.8 + (rng()-.5)*12;
    if(mode===1) value=208+n*5+8*Math.sin(v*43+n*.95)+5*Math.sin(v*107+1.4*Math.sin(u))+(rng()-.5)*20;
    if(mode===2) value=207+n*7+11*Math.sin(u*28+1.9*Math.sin(v+u*2))+7*Math.sin(u*72+n*.8)+(rng()-.5)*26;
    if(mode===3) value=210+n*1.8+(rng()-.5)*62;
    if(mode===4) value=204+n*11+9*Math.sin(u*33+Math.sin(v))+(rng()-.5)*28;
    const i=(y*size+x)*4;
    image.data[i]=value; image.data[i+1]=value; image.data[i+2]=value; image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  return texture(ctx,name);
}
function paving(source) {
  const w=768, ctx=canvas(w), rng=random(4056), side=4;
  ctx.fillStyle='#655e50';ctx.fillRect(0,0,w,w);
  const seeds=[];
  for(let j=0;j<side;j++) for(let i=0;i<side;i++)
    seeds.push({x:(i+.12+.76*rng())*w/side,y:(j+.09+.82*rng())*w/side,t:rng()});
  const sites=[];
  for(let y=-1;y<=1;y++) for(let x=-1;x<=1;x++) for(const p of seeds)
    sites.push({x:p.x+x*w,y:p.y+y*w,t:p.t});
  for(const p of sites) {
    if(p.x < -w*.25 || p.x>w*1.25 || p.y < -w*.25 || p.y>w*1.25) continue;
    let poly=[[p.x-w,p.y-w],[p.x+w,p.y-w],[p.x+w,p.y+w],[p.x-w,p.y+w]];
    for(const q of sites) {
      if(p===q || Math.hypot(p.x-q.x,p.y-q.y)>w*.86) continue;
      const nx=q.x-p.x,ny=q.y-p.y, mid=(q.x*q.x+q.y*q.y-p.x*p.x-p.y*p.y)*.5;
      const next=[];
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],da=nx*a[0]+ny*a[1]-mid,db=nx*b[0]+ny*b[1]-mid;
        if(da<=0) next.push(a);
        if((da<0)!==(db<0)) {const t=da/(da-db);next.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);}
      }
      poly=next;
    }
    if(poly.length<3)continue;
    const grey=Math.round(105+p.t*46);
    ctx.fillStyle='rgb('+[grey+7,grey+3,grey-6].join(',')+')';
    ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
    ctx.strokeStyle='#524d44';ctx.lineWidth=2.5;ctx.stroke();
    ctx.save();ctx.clip();ctx.strokeStyle='rgba(242,226,200,.13)';ctx.lineWidth=6;ctx.translate(1,1);ctx.stroke();ctx.restore();
  }
  const stone=canvas(w);stone.drawImage(source,0,0,w,w);
  const pat=stone.getImageData(0,0,w,w).data,img=ctx.getImageData(0,0,w,w);
  for(let i=0;i<img.data.length;i+=4){const n=(rng()-.5)*8+(pat[i+1]-105)*.60;for(let k=0;k<3;k++)img.data[i+k]+=n;}
  ctx.putImageData(img,0,0);
  return texture(ctx,'Waxed and weathered irregular flagstones');
}
function rippleNormals() {
  const n=256,ctx=canvas(n),d=ctx.createImageData(n,n),rng=random(820);
  const waves=Array.from({length:15},(_,k)=>[(1+Math.round(rng()*9))*(rng()<.5?-1:1),2+Math.round(rng()*17),rng()*6.28,.70/(1+k*.15)]);
  function height(u,v){let h=0;for(const [a,b,p,w] of waves)h+=Math.sin(a*u+b*v+p+Math.sin(u*3-v*2)*.6)*w;return h;}
  const step=2*Math.PI/n;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*step,v=y*step,h=height(u,v);
    const normal=new THREE.Vector3((h-height(u+step,v))*1.05,(h-height(u,v+step))*.86,1).normalize();
    const i=(y*n+x)*4;d.data[i]=128+normal.x*127;d.data[i+1]=128+normal.y*127;d.data[i+2]=128+normal.z*127;d.data[i+3]=255;
  }
  ctx.putImageData(d,0,0);
  return texture(ctx,'Stream micro-ripples',true,false);
}
function fallingLace() {
  const ctx=canvas(512),rng=random(273);
  const d=ctx.createImageData(512,512),grids=[[22,5],[64,13],[151,31]].map(([w,h])=>({w,h,p:Float32Array.from({length:w*h},()=>rng())}));
  const sample=(g,u,v)=>{
    const x=u*g.w,y=v*g.h,ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const at=(a,b)=>g.p[((b%g.h+g.h)%g.h)*g.w+(a%g.w+g.w)%g.w];
    return mix(mix(at(ix,iy),at(ix+1,iy),fx),mix(at(ix,iy+1),at(ix+1,iy+1),fx),fy);
  };
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const v=y/512,u=x/512+.008*Math.sin(v*Math.PI*4+2*Math.sin(x*Math.PI/256));
    const density=sample(grids[0],u,v)*.53+sample(grids[1],u,v)*.30+sample(grids[2],u,v)*.17;
    const a=clamp((density-.33)*1.48)**1.08,k=(y*512+x)*4;
    d.data[k]=229+density*16;d.data[k+1]=240+density*10;d.data[k+2]=239+density*11;d.data[k+3]=a*227;
  }
  ctx.putImageData(d,0,0);
  for(let i=0;i<1500;i++){
    const x=rng()*512,y=rng()*512,len=15+rng()**2*178,phase=rng()*6.28;
    const a=.055+.34*rng()**2, w=.5+3.3*rng()**3;
    for(const dy of [-512,0,512]){
      const g=ctx.createLinearGradient(0,y+dy,0,y+dy+len);
      g.addColorStop(0,'rgba(235,247,242,0)');g.addColorStop(.42,'rgba(237,247,245,'+a+')');g.addColorStop(1,'rgba(218,237,233,0)');
      ctx.strokeStyle=g;ctx.lineWidth=w;ctx.beginPath();
      for(let j=0;j<=6;j++){const f=j/6;const px=x+Math.sin(phase+f*3.3)*2.4+f*2.2;const py=y+dy+f*len;j?ctx.lineTo(px,py):ctx.moveTo(px,py);}
      ctx.stroke();
    }
  }
  return texture(ctx,'Aerated falling water');
}
function leaves(kind) {
  const ctx=canvas(512),rng=random(kind==='hemlock'?339:128), evergreen=kind==='hemlock';
  const palette=evergreen?['#49654e','#68815b','#385341','#8d995f','#9aa270']:['#577941','#749448','#49663e','#9eaf68','#7e954a','#a8b170','#708f52'];
  function leaf(x,y,angle,l,w) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-w,-l*.50,0,-l);ctx.quadraticCurveTo(w,-l*.53,0,0);ctx.fillStyle=palette[Math.floor(rng()*palette.length)];ctx.fill();
    if(!evergreen&&l>12){ctx.strokeStyle='rgba(211,213,135,.54)';ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.5,-l*.89);ctx.stroke();}
    ctx.restore();
  }
  function sprig(x,y,angle,len,depth){
    const ex=x+Math.sin(angle)*len,ey=y-Math.cos(angle)*len;
    ctx.strokeStyle=evergreen?'#686950':'#655b45';ctx.lineWidth=depth*1.12+.7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
    if(depth>0){
      const count=depth===3?5:4;
      for(let i=0;i<count;i++) {
        const f=.18+.78*(i+.3*rng())/count;
        const side=i%2===0?1:-1;
        sprig(mix(x,ex,f),mix(y,ey,f),angle+side*(.47+.55*rng()),len*(.62+.16*rng())*(1-.20*f),depth-1);
      }
      if(depth===3)sprig(ex,ey,angle+.16,len*.54,2);
    } else {
      const count=evergreen?12:4;
      for(let i=0;i<count;i++){
        const f=(i+.2)/count;
        for(const sign of [-1,1]) leaf(mix(x,ex,f),mix(y,ey,f),angle+sign*(.55+.7*rng()),evergreen?7+rng()*10:10+rng()*14,evergreen?1.55:4.2+rng()*2.8);
      }
      leaf(ex,ey,angle,evergreen?10:18,evergreen?1.6:5.2);
    }
  }
  sprig(253,488,-.05,227,3);
  return texture(ctx,evergreen?'Hemlock sprays':'Deciduous branchlets',false);
}
function sprayTexture() {
  const ctx=canvas(128),rng=random(554);
  for(let i=0;i<2500;i++) {
    const x=rng()*128,y=rng()*128, r=Math.hypot((x-64)/62,(y-64)/57);
    if(r>1)continue;
    ctx.fillStyle='rgba(230,242,234,'+((1-r)**1.5*(.04+.22*rng()))+')';
    ctx.beginPath();ctx.arc(x,y,.8+rng()**2*6,0,Math.PI*2);ctx.fill();
  }
  return texture(ctx,'Drifting water droplets',false);
}
function mixedForest(a,b,normal=false) {
  const w=1024,ctx=canvas(w);ctx.drawImage(a.image,0,0,w,w);const field=ctx.getImageData(0,0,w,w);
  ctx.drawImage(b.image,0,0,w,w);const cover=ctx.getImageData(0,0,w,w);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const u=x/w*2*Math.PI,v=y/w*2*Math.PI,k=(y*w+x)*4;
    const f=.68+.16*Math.sin(u+1.25*Math.sin(v))+.13*Math.sin(2*v-u);
    for(let c=0;c<3;c++)field.data[k+c]=mix(field.data[k+c],cover.data[k+c],f)*(normal?1:[.80,.94,.91][c]);
  }
  ctx.putImageData(field,0,0);
  return texture(ctx,normal?'Woodland floor normal':'Moss, leaf litter and soil',true,!normal);
}
export function materials(maps) {
  const plaster=grain('Fine sand plaster',0),grit=grain('Roof aggregate',3),wood=grain('Walnut grain',4);
  const neutral=canvas(512);neutral.drawImage(maps.rockColor.image,0,0,512,512);
  const pixels=neutral.getImageData(0,0,512,512);
  for(let i=0;i<pixels.data.length;i+=4){
    const v=clamp(197+(pixels.data[i+1]-104)*.67,125,250);
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;
  }
  neutral.putImageData(pixels,0,0);
  const mineral=texture(neutral,'Split sandstone grain');
  const slate=paving(maps.rockColor.image),normal=rippleNormals(),lace=fallingLace();
  const standard=(name,properties={})=>{const m=new THREE.MeshStandardMaterial({name,vertexColors:true,roughness:.85,...properties});return m;};
  const m={};
  m.plaster=standard('Ochre limewash on reinforced concrete',{color:0xebceb0,map:plaster,roughness:.87});
  m.soffit=standard('Sheltered soffit',{color:0xcbb69a,map:plaster});
  m.mortar=standard('Recessed mortar',{color:0x746c5e,map:mineral});
  m.stone=standard('Hand-laid Pottsville sandstone',{map:mineral,normalMap:maps.rockNormal,normalScale:new THREE.Vector2(.32,.32)});
  m.rock=standard('Bear Run sandstone outcrops',{map:maps.rockColor,normalMap:maps.rockNormal,normalScale:new THREE.Vector2(1.18,1.18)});
  m.rockTop=standard('Moss and lichen on sandstone',{map:maps.mossColor,normalMap:maps.mossNormal});
  m.slate=standard('Flagstone paving',{map:slate,normalMap:maps.rockNormal,normalScale:new THREE.Vector2(.25,.25),roughness:.72});
  m.roof=standard('Fine roof ballast',{color:0xa39980,map:grit});
  m.steel=standard('Cherokee-red steel sash',{color:0x83392c,metalness:.32,roughness:.44});
  m.gasket=standard('Steel glazing rebates',{color:0x362b26,roughness:.68});
  m.dark=standard('Shadowed metalwork',{color:0x40382f,roughness:.72});
  m.glass=standard('Clear warm-tinted glazing',{color:0x71857b,roughness:.088,metalness:.56,transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.35});
  m.glass.userData={castShadow:false,order:3};
  m.walnut=standard('Oiled black walnut',{color:0x956441,map:wood,roughness:.50});
  m.brass=standard('Patinated brass',{color:0xaf8750,metalness:.65,roughness:.37});
  m.copper=standard('Copper and red enamel',{color:0xaf4b32,metalness:.5,roughness:.33});
  m.fabric=standard('Woven upholstery',{map:plaster,roughness:.94});
  m.paper=standard('Bookcloth and objects',{roughness:.84});
  m.linen=standard('Lamp parchment',{color:0xf2c998,emissive:0xffb871,emissiveIntensity:.28,roughness:.91});
  m.ground=standard('Forest floor',{map:mixedForest(maps.leavesColor,maps.groundCover),normalMap:mixedForest(maps.leavesNormal,maps.groundNormal,true),normalScale:new THREE.Vector2(.87,.87)});
  m.bark=standard('Tree bark',{map:maps.barkColor,normalMap:maps.barkNormal,normalScale:new THREE.Vector2(.79,.79)});
  m.broadleaf=standard('Broadleaf canopy',{map:leaves('deciduous'),side:THREE.DoubleSide,alphaTest:.38,roughness:.98});
  m.hemlock=standard('Eastern hemlock',{map:leaves('hemlock'),side:THREE.DoubleSide,alphaTest:.34,roughness:.98});
  m.herb=standard('Rhododendron, fern and sedge',{side:THREE.DoubleSide,roughness:.85});
  m.water=standard('Moving stream surface',{normalMap:normal,normalScale:new THREE.Vector2(.24,.22),roughness:.31,metalness:.27,side:THREE.DoubleSide,envMapIntensity:.83});
  m.water.userData.castShadow=false;
  m.lace=standard('Waterfall filaments',{map:lace,roughness:.55,metalness:.025,transparent:true,opacity:.92,depthWrite:false,side:THREE.DoubleSide,emissive:0xd2e5e3,emissiveIntensity:.30});
  m.lace.userData={castShadow:false,order:2};
  m.foam=standard('Surface foam',{color:0xe6f3e6,roughness:.7,side:THREE.DoubleSide,transparent:true,opacity:.66,depthWrite:false});
  m.foam.userData={castShadow:false,order:3};
  m.mist=new THREE.MeshBasicMaterial({name:'Fine spray',vertexColors:true,map:sprayTexture(),transparent:true,opacity:.39,depthWrite:false,side:THREE.DoubleSide});
  m.mist.userData={castShadow:false,receiveShadow:false,order:4};
  m.pool=standard('Spring-fed pool',{color:0x53867d,normalMap:normal,normalScale:new THREE.Vector2(.16,.16),metalness:.36,roughness:.19});
  for(const map of [mineral,slate,plaster,grit,wood,normal,m.ground.map,m.ground.normalMap])map.userData.mimeType='image/jpeg';
  return m;
}
