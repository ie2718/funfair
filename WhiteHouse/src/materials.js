import * as T from 'three';
import { rng, PI, TAU } from './geometry.js';

export function canvasMap(width,height,draw) {
  const c=document.createElement('canvas');
  c.width=width; c.height=height;
  const ctx=c.getContext('2d',{willReadFrequently:false});
  draw(ctx,width,height);
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
export function surface(name,color,options={}) {
  const m=new T.MeshStandardMaterial({color,roughness:.83,...options});
  m.name=name;
  return m;
}
function windows(seed) {
  const random=rng(1700+seed);
  return canvasMap(96,160,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,12,h);
    ['#718b96','#9aa5a6','#596d68','#415958'].forEach((color,i)=>sky.addColorStop([0,.42,.68,1][i],color));
    c.fillStyle=sky; c.fillRect(0,0,w,h);
    const horizon=87+random()*33;
    c.fillStyle='rgba(38,65,63,.40)';
    c.beginPath(); c.moveTo(0,h);
    for(let i=-2;i<w+3;i+=2) c.lineTo(i,horizon+8*Math.sin(i*.053+seed)-random()*10);
    c.lineTo(w,h); c.fill();
    const drape=3+random()*11;
    for (let side=0;side<2;side++) {
      c.save(); if(side) {c.translate(w,0);c.scale(-1,1);}
      c.fillStyle='rgba(222,210,180,'+(.28+random()*.23)+')';
      c.beginPath();c.moveTo(0,0);c.lineTo(drape+10,0);c.quadraticCurveTo(drape+8,48,drape*.65,89);c.lineTo(drape*.9,h);c.lineTo(0,h);c.fill();
      for(let j=1;j<drape;j+=3) {
        c.strokeStyle='rgba(234,224,203,.18)'; c.beginPath();c.moveTo(j*1.65,0);c.quadraticCurveTo(j*1.45,55,j*.65,91);c.lineTo(j*.8,h);c.stroke();
      }
      c.restore();
    }
    for(let i=0;i<190;i++){c.fillStyle=random()>.5?'rgba(239,235,204,.06)':'rgba(20,35,38,.05)';c.fillRect(random()*w,random()*h,1+random()*4,1);}
    const reflection=c.createLinearGradient(0,0,w,h*.28);
    reflection.addColorStop(0,'rgba(209,225,224,.15)');reflection.addColorStop(.48,'rgba(196,222,224,.03)');reflection.addColorStop(.51,'rgba(212,229,226,.12)');reflection.addColorStop(.57,'rgba(214,226,220,.02)');
    c.fillStyle=reflection;c.fillRect(0,0,w,h);
  });
}
export function flagMap() {
  return canvasMap(760,400,(c,w,h)=>{
    c.fillStyle='#eeeae0'; c.fillRect(0,0,w,h);
    const stripe=h/13;
    c.fillStyle='#ab4050';
    for(let i=0;i<13;i+=2)c.fillRect(0,i*stripe,w,stripe+.25);
    const cw=w*.4,ch=stripe*7;
    c.fillStyle='#304b68';c.fillRect(0,0,cw,ch);
    c.fillStyle='#f9f6e6';
    for(let row=0;row<9;row++){
      const count=row%2===0?6:5;
      for(let col=0;col<count;col++){
        const x=(col+(row%2===0?.5:1))*cw/6,y=(row+.5)*ch/9;
        c.beginPath();
        for(let k=0;k<10;k++){const a=-PI/2+k*PI/5,r=k%2===0?8.3:3.35;const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(k)c.lineTo(px,py);else c.moveTo(px,py);}
        c.closePath();c.fill();
      }
    }
  });
}
export function materials() {
  const m={};
  const definitions={
    stone:['Aquia sandstone · whitewash','#f3f1e9'], trim:['Carved limestone · highlights','#fffcf3'],
    ledge:['Moulded limestone edges','#e2dfd4'], reveal:['Window and cornice reveals','#bcbeb4'],
    joint:['Ashlar joint','#c5c5b9'], base:['Rusticated plinth','#dcd9ce'],
    sash:['Painted sash bars','#ebede4'], inner:['Interior recess','#38433f'],
    slate:['Standing-seam metal roof','#858e92'], seam:['Raised metal seams','#a0a7a8'],
    flashing:['Aged zinc flashing','#697573'], bronze:['Patinated bronze','#42483e'],
    brass:['Brass hardware','#be9b55'], wood:['Dark green joinery','#394e4a'],
    paving:['Honed stone paving','#d2c6ad'], rail:['Painted ironwork','#414b42'],
    pot:['Garden urn · limestone','#d7cbb3'], soil:['Planting soil','#594d37'],
    foliage:['Topiary and leaves','#ffffff'], bark:['Tree bark','#ffffff'],
    water:['Fountain water','#5a9d9b'], spray:['Water jets','#d5ebe5'],
    flower:['Seasonal flowers','#ffffff'], turfEdge:['Cut turf edge','#678052'],
    earth:['Exposed planting bed','#928166'], board:['Model plinth · walnut','#6a5847'],
    boardEdge:['Plinth inlay','#bfaa79'], lampGlass:['Lantern glass','#d8c99f'],
    skylight:['Skylight glazing','#79979a']
  };
  for (const [k,[name,color]] of Object.entries(definitions)) m[k]=surface(name,color);
  const brickwork=canvasMap(256,256,(c,w,h)=>{
    const r=rng(263),bricks=['#a47762','#ad816a','#bb9077','#a98573','#b9876c','#ad806b'];
    c.fillStyle='#bbab96';c.fillRect(0,0,w,h);
    for(let row=0;row<16;row++)for(let column=-1;column<8;column++){
      const x=column*32+(row%2)*16,y=row*16;
      c.fillStyle=bricks[Math.floor(r()*bricks.length)];c.fillRect(x+.8,y+.8,30.5,14.4);
      for(let n=0;n<26;n++){
        c.fillStyle=r()<.5?'rgba(88,57,45,.14)':'rgba(234,209,175,.19)';
        c.fillRect(x+1+r()*29,y+1+r()*13,1+r()*1.2,.8);
      }
    }
  });
  brickwork.wrapS=brickwork.wrapT=T.RepeatWrapping;
  m.brick=surface('Terrace brick in running bond','#ffffff',{map:brickwork,roughness:.96});
  const roofSheets=canvasMap(192,192,(c,w,h)=>{
    const r=rng(198);c.fillStyle='#a5aba9';c.fillRect(0,0,w,h);
    for(let row=0;row<4;row++){
      c.fillStyle=row%2?'#a5aba9':'#a8adac';c.fillRect(0,row*48,w,48);
      c.fillStyle='#959d9a';c.fillRect(0,row*48,w,1.35);
      c.fillRect(row%2?57:151,row*48,1,48);
    }
    for(let i=0;i<2400;i++){
      c.fillStyle=r()<.5?'rgba(83,84,76,.06)':'rgba(235,234,218,.08)';
      c.fillRect(r()*w,r()*h,1+r()*2,1);
    }
  });
  roofSheets.wrapS=roofSheets.wrapT=T.RepeatWrapping;
  m.roofSheets=surface('Low-slope roof · lapped sheets','#fff',{map:roofSheets,roughness:.83,metalness:.12});
  m.bronze.metalness=.38;m.brass.metalness=.62;m.brass.roughness=.42;
  m.slate.metalness=.18;m.slate.roughness=.59;
  m.seam.userData.cast=false;m.seam.userData.receive=false;
  const patina=canvasMap(192,192,(c,w,h)=>{
    const r=rng(7824),im=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4,v=240+5*Math.sin(x*TAU/w*3)*Math.sin(y*TAU/h)+Math.floor(r()*8);
      im.data.set([v,v+1,v+1,255],i);
    }
    c.putImageData(im,0,0);
  });
  patina.wrapS=patina.wrapT=T.RepeatWrapping;m.slate.map=patina;
  m.water.roughness=.24;m.water.metalness=.18;
  m.spray.roughness=.24;m.spray.userData.cast=false;
  m.lampGlass.emissive.set('#dba36a');m.lampGlass.emissiveIntensity=.23;
  m.glass=Array.from({length:6},(_,i)=>{
    const material=surface('Reflected glazing '+(i+1),'#ffffff',{map:windows(i),metalness:.06,roughness:.43,emissive:0x243837,emissiveIntensity:.12});
    return material;
  });
  const noise=canvasMap(128,128,(c,w,h)=>{
    const random=rng(345),img=c.createImageData(w,h);
    for(let i=0;i<img.data.length;i+=4){const v=100+Math.floor(random()*50);img.data.set([v,v,v,255],i);}
    c.putImageData(img,0,0);
  });
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.repeat.set(3,4);noise.colorSpace=T.NoColorSpace;
  m.stone.bumpMap=noise;m.stone.bumpScale=.011;
  m.base.bumpMap=noise;m.base.bumpScale=.025;
  m.foliage.roughness=.94;m.foliage.side=T.DoubleSide;
  m.flower.roughness=.94;
  return m;
}
