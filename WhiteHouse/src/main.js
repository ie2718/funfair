import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PI, v3 } from './geometry.js';
import { canvasMap } from './materials.js';
import { buildWhiteHouse } from './scene.js';
import { exportScene, writeGLB } from './export-model.js';
import { plinth } from './layout.js';
import { ambientRenderer } from './ambient.js';
import { createWalk } from './walk.js';

const el=id=>document.getElementById(id);
const stage=el('stage'), canvas=el('model'), notes=el('notes');
const presetButtons=[...document.querySelectorAll('.presets button')];
const lightButtons=[...document.querySelectorAll('[data-mode]')];
const detailButtons=[...document.querySelectorAll('[data-detail]')];
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const posters=JSON.parse(el('poster-data').textContent);
const poses={
  north:{az:-.16,el:.34,at:[-2.1,2.9,4.8],width:188,height:71},
  south:{az:PI-.31,el:.33,at:[.5,2.85,-5.5],width:184,height:72},
  east:{az:PI-.46,el:.46,at:[-46.4,3.3,-6.7],width:66,height:34},
  west:{az:PI+.46,el:.43,at:[46.8,3.45,-7.2],width:69,height:35},
  aerial:{az:-.33,el:.90,at:[-1,1.65,6.4],width:191,height:139},
  capital:{az:-.40,el:.105,at:[-3.75,11.40,18.45],width:18.0,height:12.1},
  terrace:{az:PI-.57,el:.22,at:[5.0,6.67,-16.90],width:32.1,height:21.8},
  roof:{az:-.53,el:.48,at:[-11.1,15.2,8.9],width:29.5,height:17.1}
};
const detailToView={capital:'north',terrace:'south',roof:'aerial'};
let selectPose=showPoster, staticView=false, activePose='north';

function markView(id) {
  stage.dataset.view=id;
  for (const b of presetButtons) b.setAttribute('aria-pressed',String(b.dataset.view===id));
}
function showPoster(id) {
  const key=detailToView[id]||id;
  markView(key);
  if(posters[key]) {el('poster').src=posters[key];el('poster').hidden=false;}
}
function staticMode() {
  staticView=true;selectPose=showPoster;
  el('walk').disabled=true;el('walk').title='步行漫游需要 WebGL 2';
  el('walk-hud').hidden=true;delete stage.dataset.walk;
  stage.classList.add('is-static');el('loading').hidden=true;
  el('fallback-status').hidden=false;showPoster('north');
  if(!posters.north)el('fallback-status').textContent='未能启动三维画面，请在支持 WebGL 2 的浏览器中打开。';
  detailButtons.forEach(button=>button.disabled=true);
  stage.dataset.ready='static';
}
for(const b of presetButtons)b.addEventListener('click',()=>selectPose(b.dataset.view));
for(const b of detailButtons)b.addEventListener('click',()=>{notes.close();selectPose(b.dataset.detail);});
el('open-notes').addEventListener('click',()=>notes.showModal());
el('close-notes').addEventListener('click',()=>notes.close());
el('export-glb').addEventListener('click',async event=>{
  if(location.protocol!=='file:'&&event.currentTarget.dataset.baked==='true')return;
  event.preventDefault();
  const link=event.currentTarget,status=el('export-status');
  if(link.getAttribute('aria-busy')==='true')return;
  link.setAttribute('aria-busy','true');status.textContent='正在生成 GLB…';
  try {
    await new Promise(resolve=>setTimeout(resolve,50));
    const bytes=await writeGLB(exportScene());
    const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
    const a=document.createElement('a');a.href=url;a.download='White-House.glb';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='';
  } catch {status.textContent='导出失败，请重试。';}
  finally {link.removeAttribute('aria-busy');}
});
notes.addEventListener('click',event=>{
  if(event.target!==notes)return;
  const r=notes.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)notes.close();
});
const full=el('full');
if(!document.fullscreenEnabled) {full.hidden=true;document.querySelector('.header-divider').hidden=true;}
full.addEventListener('click',async()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {full.hidden=true;document.querySelector('.header-divider').hidden=true;}
});
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'退出全屏':'进入全屏';
  full.setAttribute('aria-label',label);full.title=label;
  full.querySelector('use').setAttribute('href',document.fullscreenElement?'#collapse':'#expand');
});

function contactShadow(scene) {
  const map=canvasMap(512,432,(c,w,h)=>{
    c.filter='blur(15px)';c.fillStyle='rgba(44,41,26,.36)';c.fillRect(65,61,w-130,h-122);
    c.filter='blur(5px)';c.fillStyle='rgba(47,46,34,.25)';c.fillRect(69,65,w-138,h-130);
  });
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(plinth.width*1.34,plinth.depth*1.36),mat);
  mesh.rotation.x=-PI/2;mesh.position.set(.4,-.989,.25);mesh.renderOrder=1;scene.add(mesh);
  const ground=new T.Mesh(new T.PlaneGeometry(430,430),new T.ShadowMaterial({color:0x4d5040,opacity:.23,depthWrite:false}));
  ground.receiveShadow=true;ground.rotation.x=-PI/2;ground.position.y=-1.0;scene.add(ground);
}

function start() {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.26,1900);
  const output=ambientRenderer(renderer,camera);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;controls.dampingFactor=.115;controls.rotateSpeed=.63;
  controls.panSpeed=.66;controls.zoomSpeed=.91;controls.minDistance=3.0;
  controls.minPolarAngle=.062;controls.maxPolarAngle=PI*.474;controls.autoRotateSpeed=.62;
  controls.screenSpacePanning=true;
  const sky=new T.HemisphereLight(0xe8f1ff,0xa6aaa0,1.54);
  const sun=new T.DirectionalLight(0xfff2e2,2.57);
  const bounce=new T.DirectionalLight(0xe2eaf9,.46);
  sun.position.set(67.2,94.4,70.4);bounce.position.set(-31,28,-42);
  sun.castShadow=true;
  const smSize=Math.min(renderer.capabilities.maxTextureSize,window.innerWidth<640?2048:3072);
  sun.shadow.mapSize.set(smSize,smSize);sun.shadow.camera.left=-89;sun.shadow.camera.right=89;
  sun.shadow.camera.top=76;sun.shadow.camera.bottom=-76;sun.shadow.camera.near=1;sun.shadow.camera.far=260;
  sun.shadow.bias=-.00023;sun.shadow.normalBias=.037;
  scene.add(sky,sun,bounce);contactShadow(scene);
  const {root,flag,materials:m,pickable,doors,interiors,roomGroups}=buildWhiteHouse();scene.add(root);
  const roomFill=new T.AmbientLight(0xffe7be,0);
  const lamps=Array.from({length:2},()=>new T.PointLight(0xffdeb0,0,14,2));
  scene.add(roomFill,...lamps);
  const walk=createWalk({camera,canvas,stage,notes,doors,interiors,roomGroups,onMode:walkMode});
  const panMin=v3(-plinth.width/2,.30,-plinth.depth/2),panMax=v3(plinth.width/2,26,plinth.depth/2);
  let w=0,h=0,transition=null,dirty=true,frameId=0,previous=0,lastFlag=0,active=true;
  let rayStart=null;
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  const polar=()=>new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  function distanceFor(p) {
    const mobile=w<600;
    const crop=(p===poses.north||p===poses.south)?.48:p===poses.aerial?1:.72;
    const span=mobile?p.width*crop:p.width;
    const tall=h<410&&w>600?p.height*1.04:p.height;
    return Math.max(tall,span/camera.aspect)/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5)));
  }
  function apply(target,theta,phi,radius) {
    controls.target.copy(target);
    camera.position.copy(target).add(new T.Vector3().setFromSpherical(new T.Spherical(radius,phi,theta)));
    controls.update(0);dirty=true;
  }
  function orbit(on) {
    controls.autoRotate=on;
    const b=el('orbit');b.setAttribute('aria-pressed',String(on));
    const text=on?'暂停环绕':'自动环绕';b.setAttribute('aria-label',text);b.dataset.tip=text;
    b.querySelector('use').setAttribute('href',on?'#pause':'#orbit-icon');
    if(on){transition=null;activePose=null;markView('free');}dirty=true;
  }
  function go(target,desiredTheta,desiredPhi,desiredRadius,immediate=false) {
    orbit(false);
    // Flush residual damping before interpolating to a precise architectural view.
    controls.enableDamping=false;controls.update(0);controls.enableDamping=true;
    const from=polar();
    const difference=Math.atan2(Math.sin(desiredTheta-from.theta),Math.cos(desiredTheta-from.theta));
    const endRadius=T.MathUtils.clamp(desiredRadius,controls.minDistance,controls.maxDistance);
    if(immediate||reduced.matches){transition=null;apply(target,from.theta+difference,desiredPhi,endRadius);return;}
    transition={from,fromTarget:controls.target.clone(),toTarget:target,toTheta:from.theta+difference,toPhi:desiredPhi,toRadius:endRadius,start:performance.now()};
    dirty=true;
  }
  selectPose=(id,immediate=false)=>{
    if(!poses[id])return;
    if(walk.active)walk.exit();
    activePose=id;markView(id);
    const p=poses[id];
    go(v3(...p.at),p.az,PI/2-p.el,distanceFor(p),immediate);
  };
  function resize() {
    const rect=stage.getBoundingClientRect();
    w=Math.max(1,Math.round(rect.width));h=Math.max(1,Math.round(rect.height));
    renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio||1,walk.active?1:1.20),walk.active?1.35:w<640?1.55:1.8,Math.sqrt((walk.active?2100000:3800000)/(w*h))));
    renderer.setSize(w,h,false);camera.aspect=w/h;
    if(walk.active)camera.clearViewOffset();
    else camera.setViewOffset(w,h,w<650?0:w*.018,w<600?-h*.022:-h*.012,w,h);
    camera.updateProjectionMatrix();output.resize();
    controls.maxDistance=Math.max(235,distanceFor(poses.aerial)*1.70);
    if(activePose&&!walk.active)selectPose(activePose,true);
    dirty=true;
  }
  function walkMode(on,view){
    transition=null;orbit(false);rayStart=null;activePose=null;
    controls.enabled=!on;camera.fov=on?67:29;camera.near=on?.065:.26;camera.far=on?380:1900;
    for(const glass of m.glass){
      glass.transparent=on;glass.opacity=on?.20:1;glass.depthWrite=!on;glass.needsUpdate=true;
    }
    roomFill.intensity=on?.43:0;
    for(const light of lamps)light.intensity=0;
    resize();
    if(!on){camera.rotation.order='XYZ';selectPose(poses[view]?view:'north',true);}
    dirty=true;
  }
  function lightRoom(){
    const room=walk.room;
    if(!room){for(const light of lamps)light.intensity=0;return;}
    const lightPositions=interiors.lights.filter(p=>p.room===room.id);
    lamps.forEach((light,i)=>{
      const p=lightPositions[i];
      light.intensity=p?(stage.dataset.light==='dusk'?36:24):0;
      if(p)light.position.set(p.x,p.y,p.z);
    });
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  function zoom(factor) {
    const s=polar();activePose=null;markView('free');
    go(controls.target.clone(),s.theta,s.phi,s.radius*factor);
  }
  el('zoom-in').addEventListener('click',()=>zoom(.76));
  el('zoom-out').addEventListener('click',()=>zoom(1.31));
  el('reset').addEventListener('click',()=>selectPose('north'));
  el('orbit').addEventListener('click',()=>orbit(!controls.autoRotate));
  function setLight(mode) {
    const dusk=mode==='dusk';stage.dataset.light=mode;
    lightButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    sun.position.set(...(dusk?[-47,21,29]:[42,59,44])).multiplyScalar(1.6);sun.color.set(dusk?0xffbc82:0xfff2e2);sun.intensity=dusk?1.36:2.57;
    sky.color.set(dusk?0xa0b2d6:0xe8f1ff);sky.groundColor.set(dusk?0x6e7568:0xa6aaa0);sky.intensity=dusk?.88:1.54;
    bounce.color.set(dusk?0xa3bcdf:0xe2eaf9);bounce.intensity=dusk?.48:.46;
    renderer.toneMappingExposure=dusk?.96:1.02;
    m.glass.forEach((mat,i)=>{
      mat.emissive.set(dusk?[0xeeb36f,0x987553,0xc48e56,0x745f48,0xe4b874,0xb38d60][i]:0x243837);
      mat.emissiveIntensity=dusk?.46:.12;
    });
    m.lampGlass.emissiveIntensity=dusk?1.65:.23;
    renderer.shadowMap.needsUpdate=true;dirty=true;
  }
  lightButtons.forEach(b=>b.addEventListener('click',()=>setLight(b.dataset.mode)));
  function compass(){
    const angle=180+T.MathUtils.radToDeg(controls.getAzimuthalAngle()),needle=el('compass-needle');
    needle.setAttribute('transform','rotate('+angle+' 35 35)');
    needle.querySelector('text').setAttribute('transform','rotate('+(-angle)+' 35 9)');
  }
  function trackGesture(){
    if(rayStart&&(camera.position.distanceTo(rayStart.camera)>.025||controls.target.distanceTo(rayStart.target)>.025)){
      activePose=null;
      if(stage.dataset.view!=='free')markView('free');
    }
  }
  controls.addEventListener('change',()=>{dirty=true;compass();trackGesture();});
  controls.addEventListener('start',()=>{
    orbit(false);transition=null;
    if(!rayStart)rayStart={camera:camera.position.clone(),target:controls.target.clone()};
  });
  controls.addEventListener('end',()=>{
    trackGesture();
    rayStart=null;
  });
  canvas.addEventListener('dblclick',event=>{
    if(walk.active)return;
    const r=canvas.getBoundingClientRect();
    pointer.set((event.clientX-r.left)/w*2-1,1-(event.clientY-r.top)/h*2);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(pickable,true)[0];
    if(!hit)return;
    activePose=null;markView('free');
    const s=polar();go(hit.point.clone(),s.theta,s.phi,Math.min(s.radius*.70,w<600?28:17));
  });
  canvas.addEventListener('keydown',event=>{
    if(walk.active)return;
    const s=polar();
    if(event.key.toLowerCase()==='r'){event.preventDefault();selectPose('north');return;}
    if(['+','=','-','_'].includes(event.key)){event.preventDefault();zoom(['+','='].includes(event.key)?.80:1.25);return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();activePose=null;markView('free');
    const dx=(event.key==='ArrowLeft'?-.13:event.key==='ArrowRight'?.13:0),dy=(event.key==='ArrowUp'?-.095:event.key==='ArrowDown'?.095:0);
    go(controls.target.clone(),s.theta+dx,T.MathUtils.clamp(s.phi+dy,controls.minPolarAngle,controls.maxPolarAngle),s.radius);
  });
  function frame(time) {
    if(!active||staticView)return;
    frameId=requestAnimationFrame(frame);
    if(document.hidden){previous=time;return;}
    const dt=Math.min(.25,Math.max(0,(time-previous)/1000));previous=time;
    if(walk.update(dt))dirty=true;
    if(walk.active){
      if(dirty)lightRoom();
    }else if(transition){
      const a=transition, t=Math.min(1,(time-a.start)/850),e=t*t*(3-2*t);
      apply(a.fromTarget.clone().lerp(a.toTarget,e),T.MathUtils.lerp(a.from.theta,a.toTheta,e),T.MathUtils.lerp(a.from.phi,a.toPhi,e),T.MathUtils.lerp(a.from.radius,a.toRadius,e));
      if(t>=1)transition=null;
    }else{
      const before=controls.target.clone();
      controls.target.clamp(panMin,panMax);
      camera.position.add(controls.target.clone().sub(before));
      controls.update(dt);
    }
    if(!reduced.matches && !notes.open && !walk.room && time-lastFlag>100){
      flag.update(time*.001);lastFlag=time;dirty=true;
    }
    if(dirty) {
      output.draw(scene);dirty=false;
      if(!stage.dataset.ready){
        stage.dataset.ready='interactive';el('loading').hidden=true;el('walk').disabled=false;
        compass();
      }
    }
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();active=false;cancelAnimationFrame(frameId);staticMode();});
  canvas.addEventListener('webglcontextrestored',()=>location.reload(),{once:true});
  frame(performance.now());
}
requestAnimationFrame(()=>setTimeout(()=>{try{start();}catch(error){console.error('White House viewer',error);staticMode();}},0));
