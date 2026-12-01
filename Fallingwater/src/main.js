import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {buildHouse} from './house.js';
import {buildLandscape} from './landscape.js';
import {buildWoodland} from './woodland.js';
import {loadSurfaces,materials} from './materials.js';
import {addScans} from './scans.js';

const $=id=>document.getElementById(id);
const views={
  classic:{eye:[-28.7,8.15,34.3],look:[-.25,3.15,2.35]},
  terrace:{eye:[-14.85,9.89,17.32],look:[-.83,7.16,1.10]},
  stair:{eye:[14.25,2.36,8.13],look:[4.57,1.67,3.56]},
  site:{eye:[7.0,67.0,50.0],look:[4,6.2,-10.5]}
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const capture=new URLSearchParams(location.search).has('capture');
const keys=Object.keys(views);
const asVec=v=>new THREE.Vector3(...v);
async function modelViewer(){
  const canvas=$('view'),stage=$('stage');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.99;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const maps=await loadSurfaces(),scene=new THREE.Scene(),sky=maps.woodlandLight;
  scene.background=sky;scene.backgroundBlurriness=.075;scene.backgroundIntensity=.83;
  scene.fog=new THREE.FogExp2(0xa6b7a5,.0068);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const filtered=pmrem.fromEquirectangular(sky);scene.environment=filtered.texture;scene.environmentIntensity=.46;
  pmrem.dispose();
  const camera=new THREE.PerspectiveCamera(35,1,.085,270);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;controls.dampingFactor=.10;controls.rotateSpeed=.70;controls.panSpeed=.82;
  controls.minDistance=1.35;controls.maxDistance=108;controls.maxPolarAngle=Math.PI*.545;
  controls.zoomToCursor=true;
  const sun=new THREE.DirectionalLight(0xffe6c7,2.73);
  sun.position.set(-16,37,13);sun.target.position.set(1,2,-4);sun.castShadow=true;
  const shadow=sun.shadow.camera;
  shadow.left=-35;shadow.right=35;shadow.top=32;shadow.bottom=-29;shadow.near=1;shadow.far=111;
  sun.shadow.mapSize.set(3072,3072);sun.shadow.normalBias=.022;sun.shadow.bias=-.00013;
  scene.add(sun,sun.target,new THREE.HemisphereLight(0xcfdfed,0x89876d,.86));
  const fill=new THREE.DirectionalLight(0xdfe8df,.25);fill.position.set(15,10,-21);scene.add(fill);
  const mat=materials(maps),world=new THREE.Group();world.name='Fallingwater at Bear Run';
  world.userData={architect:'Frank Lloyd Wright',designYear:1935,units:'metres',reference:'Historic American Buildings Survey PA-5346',description:'Interpretive architectural reconstruction with approximated terrain, furnishings and planting.'};
  const house=buildHouse(mat),land=buildLandscape(mat),woods=buildWoodland(mat);
  await addScans(land,woods);
  world.add(house,land,woods);scene.add(world);
  let tween=null,flowing=!reduced,seconds=0,dirty=true,last=0,lastDraw=0;
  let ratio=Math.min(window.devicePixelRatio||1,1.7);
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    camera.aspect=w/h;
    // Retain a usable horizontal field of view on a portrait screen.
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(32)/2)*Math.max(1,1.48/camera.aspect)));
    camera.updateProjectionMatrix();renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);dirty=true;
  }
  function markView(name){document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));}
  function setView(name,instant=false) {
    const v=views[name];if(!v)return;
    // Flush the previous gesture's damping before assigning the new target.
    controls.enableDamping=false;controls.update();controls.enableDamping=true;
    const eye=asVec(v.eye),look=asVec(v.look);markView(name);
    if(instant||reduced){tween=null;camera.position.copy(eye);controls.target.copy(look);controls.update();dirty=true;return;}
    tween={start:performance.now(),eye0:camera.position.clone(),look0:controls.target.clone(),eye,look};
    dirty=true;
  }
  controls.addEventListener('start',()=>{tween=null;});
  controls.addEventListener('change',()=>{dirty=true;});
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
  function forest(on) {
    woods.visible=on;const s=on?'隐藏林木':'显示林木';
    $('woods').setAttribute('aria-pressed',String(on));$('woods').title=s;$('woods').setAttribute('aria-label',s);
    renderer.shadowMap.needsUpdate=true;dirty=true;
  }
  $('woods').addEventListener('click',()=>forest(!woods.visible));
  function water(on){
    flowing=on;const s=on?'暂停水流':'播放水流';
    $('flow').setAttribute('aria-pressed',String(on));$('flow').title=s;$('flow').setAttribute('aria-label',s);
    $('flow').querySelector('use').setAttribute('href',on?'#i-pause':'#i-play');dirty=true;
  }
  $('flow').addEventListener('click',()=>water(!flowing));water(flowing);
  function info(open){
    $('notes').hidden=!open;$('info').setAttribute('aria-expanded',String(open));
    if(open)$('close-info').focus();else $('info').focus();
  }
  $('info').addEventListener('click',()=>info($('notes').hidden));$('close-info').addEventListener('click',()=>info(false));
  document.addEventListener('pointerdown',e=>{if(!$('notes').hidden&&!$('notes').contains(e.target)&&!$('info').contains(e.target))info(false);});
  if(!document.fullscreenEnabled)$('full').hidden=true;
  $('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{ /* The browser retains control of fullscreen permissions. */ }});
  document.addEventListener('fullscreenchange',()=>{const on=Boolean(document.fullscreenElement);$('full').setAttribute('aria-pressed',String(on));$('full').title=on?'退出全屏':'全屏';$('full').setAttribute('aria-label',$('full').title);resize();});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Escape'&&!$('notes').hidden)info(false);
    if(keys[Number(e.key)-1]&&$('notes').hidden)setView(keys[Number(e.key)-1]);
    if(e.key===' '&&document.activeElement===canvas){e.preventDefault();water(!flowing);}
  });
  new ResizeObserver(resize).observe(stage);resize();setView('classic',true);
  function animate(t) {
    requestAnimationFrame(animate);
    if(document.hidden)return;
    const delta=Math.max(0,Math.min((t-last)*.001,.09));last=t;
    if(tween){
      const u=Math.min(1,(t-tween.start)/850),f=u*u*(3-2*u);
      camera.position.lerpVectors(tween.eye0,tween.eye,f);
      controls.target.lerpVectors(tween.look0,tween.look,f);
      if(u>=1)tween=null;dirty=true;
    }
    controls.update();
    if(flowing){
      seconds+=delta;
      mat.water.normalMap.offset.set(-seconds*.055,seconds*.017);
      mat.lace.map.offset.y=seconds*.57;
      mat.mist.opacity=.35+.050*Math.sin(seconds*1.9);
    }
    if(!dirty&&(!flowing||t-lastDraw<32))return;
    renderer.render(scene,camera);lastDraw=t;dirty=false;
  }
  renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);$('startup').hidden=true;
  requestAnimationFrame(animate);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();const s=$('startup');s.textContent='图形上下文已中断，正在等待浏览器恢复…';s.hidden=false;});
  canvas.addEventListener('webglcontextrestored',()=>location.reload());
  if(capture) {
    // Used by the project capture script to produce the distributable model and
    // the two previews from exactly the geometry displayed in the viewer.
    window.fallingwater={
      setView:(key)=>{setView(key,true);renderer.render(scene,camera);},
      water,forest,
      render:()=>renderer.render(scene,camera),
      state:()=>({eye:camera.position.toArray(),look:controls.target.toArray(),transitioning:Boolean(tween),meshes:renderer.info.render.calls,triangles:renderer.info.render.triangles,flowing,forest:woods.visible}),
      async binary(kind='site'){
        const prev=woods.visible;woods.visible=true;
        try{
          const exportRoot=(kind==='architecture'?house:world).clone(true),instanced=[];
          exportRoot.userData={...world.userData,scope:kind};
          for(const [key,view] of Object.entries(views)){
            const shot=new THREE.PerspectiveCamera(32,1.76,.085,270);
            shot.name={classic:'Southwest prospect',terrace:'Cantilevered terraces',stair:'Stream stair',site:'Overall site'}[key];
            shot.position.copy(asVec(view.eye));shot.lookAt(asVec(view.look));exportRoot.add(shot);
          }
          exportRoot.traverse(o=>{if(o.isInstancedMesh)instanced.push(o);});
          for(const item of instanced){
            const group=new THREE.Group();group.name=item.name;item.parent.add(group);
            for(let i=0;i<item.count;i++){
              const one=new THREE.Mesh(item.geometry,item.material);one.name=item.name+' '+(i+1);
              item.getMatrixAt(i,one.matrix);one.matrix.decompose(one.position,one.quaternion,one.scale);group.add(one);
            }
            item.removeFromParent();
          }
          // Supply an explicit tangent basis for normal maps in external editors.
          // A stable perpendicular covers the few collapsed UVs at tube ends.
          const n=new THREE.Vector3(),tangent=new THREE.Vector3(),axis=new THREE.Vector3();
          exportRoot.traverse(o=>{
            if(!o.isMesh||!o.material.normalMap||o.geometry.hasAttribute('tangent'))return;
            const g=o.geometry;g.computeTangents();
            const ts=g.attributes.tangent,ns=g.attributes.normal;
            for(let i=0;i<ts.count;i++){
              n.fromBufferAttribute(ns,i).normalize();
              if(n.lengthSq()<.001){n.set(0,1,0);ns.setXYZ(i,n.x,n.y,n.z);}
              tangent.set(ts.getX(i),ts.getY(i),ts.getZ(i));
              tangent.addScaledVector(n,-n.dot(tangent));
              if(tangent.lengthSq()<1e-8){
                axis.set(Math.abs(n.x)<.85?1:0,Math.abs(n.x)<.85?0:1,0);tangent.crossVectors(n,axis);
              }
              tangent.normalize();ts.setXYZW(i,tangent.x,tangent.y,tangent.z,ts.getW(i)<0?-1:1);
            }
          });
          const data=await new GLTFExporter().parseAsync(exportRoot,{binary:true,onlyVisible:true,trs:false,maxTextureSize:1024});
          return new Uint8Array(data);
        } finally {woods.visible=prev;}
      }
    };
  }
}
requestAnimationFrame(()=>setTimeout(async()=>{
  try{await modelViewer();}catch(error){
    console.error(error);const s=$('startup');s.textContent='三维视图未能加载。可使用支持 WebGL 2 的浏览器，或打开模型文件。';
    const a=document.createElement('a');a.href='Fallingwater.glb';a.textContent='打开 GLB 模型';s.appendChild(a);
  }
},0));
