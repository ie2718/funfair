import {T,scene,V,C,house,land,forest,glass,flush,clamp,reseed} from './core.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {architecture} from './house.js'
import {terrain,woods} from './land.js'
import {time,creek} from './water.js'
import {ambient} from './ao.js'
const $=s=>document.querySelector(s),buttons=[...document.querySelectorAll('nav button')]
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})}
catch(e){$('#status').textContent='无法启动 WebGL 2，请在 Chrome 或 Edge 中启用硬件加速后重试。';throw e}
renderer.domElement.setAttribute("aria-label", "流水别墅三维模型。拖动旋转，滚轮缩放，右键平移。")
document.body.appendChild(renderer.domElement)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
const camera=new T.PerspectiveCamera(35,1,.16,155),controls=new OrbitControls(camera,renderer.domElement)
controls.enableDamping=true;controls.dampingFactor=.103;controls.maxDistance=67;controls.minDistance=1.2;controls.maxPolarAngle=1.9
controls.zoomToCursor=true;controls.autoRotateSpeed=.59
const sun=new T.DirectionalLight(0xffedcf,3.68)
sun.position.set(-27,32,16);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-24,right:24,top:23,bottom:-21,near:1,far:86})
sun.shadow.mapSize.set(3072,3072);sun.shadow.normalBias=.018;sun.shadow.bias=-.00012
scene.add(sun,new T.HemisphereLight(0xe6f0ff,0xb39981,.91))
for(const [x,z,power,radius] of [[-2.2,-1.58,6,4],[.25,-3.12,4,4],[.8,4,3,3.8]]){
 const bounce=new T.SpotLight(0xffdcac,power*1.63,radius+2,1.29,.86,1.58);bounce.position.set(x,2.093,z);bounce.target.position.set(x-.41,.42,z-.29);scene.add(bounce,bounce.target)
}
const fill=new T.DirectionalLight(0xfff1cf,.41);fill.position.set(15,9,-12);scene.add(fill)
const fog=new T.Fog(0x96afa2,47,105)
scene.background=C(0xd9e5df);scene.fog=fog
architecture();flush();reseed(258);terrain();flush();reseed(44);woods();flush();creek()
const draw=renderer.extensions.has('EXT_color_buffer_float')?ambient(renderer,camera,scene):()=>renderer.render(scene,camera)
const cube=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const env=new T.CubeCamera(.2,74,cube)
env.position.set(0,3.1,6)
house.visible=false;env.update(renderer,scene);house.visible=true
glass.envMap=cube.texture;glass.envMapIntensity=2.32;glass.metalness=.33;glass.opacity=.68
renderer.shadowMap.needsUpdate=true
const views=[
 [[-34,1.55,26],[-1.43,.56,1.92],33.3],
 [[0,3.25,40],[0,1.1,0],33],
 [[-13,7.75,19],[-1.4,3.42,2.1],39],
 [[-14,34,30],[.7,1,-1.8],42],[[20.66,1.04,8.38],[6.45,1.5,.26],55],[[1.63,1.25,1.2],[-3.2,1.01,-2.92],56]]
let movement,view=0,isolated=false
function move(i,instant=false){
 view=i;const [pos,aim,fov]=views[i]
 buttons.forEach((button,j)=>{
  button.classList.toggle('active',i===j)
  button.setAttribute('aria-pressed',String(i===j))
 })
 const p1=V(...pos),q1=V(...aim)
 if(isolated&&i<4&&i!==2){q1.y+=1.8;p1.y+=2.2;if(i===1){p1.x=q1.x=1.1;p1.z+=6}}
 const p0=camera.position.clone(),q0=controls.target.clone()
 const v0=p0.sub(q0),v1=p1.sub(q1)
 const start=performance.now(),prev=camera.fov,ang=new T.Spherical().setFromVector3(v0),end=new T.Spherical().setFromVector3(v1)
 end.theta=ang.theta+Math.atan2(Math.sin(end.theta-ang.theta),Math.cos(end.theta-ang.theta))
 movement=t=>{
 const u=instant?1:clamp((t-start)/1240),s=u*u*(3-2*u)
 controls.target.lerpVectors(q0,q1,s)
 const a=ang.clone()
 for(let k of ['radius','phi','theta'])a[k]+=(end[k]-a[k])*s
 camera.position.setFromSpherical(a).add(controls.target)
 camera.fov=prev+(fov-prev)*s;camera.updateProjectionMatrix()
 if(u===1)movement=null
 }
 if(instant){movement(start);controls.update()}
}
function size(){
 camera.aspect=innerWidth/innerHeight
 camera.zoom=Math.min(1,camera.aspect/1.18)
 camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(3200000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight)
}
size();window.addEventListener('resize',size);move(0,true)
function auto(v){controls.autoRotate=v;$('#rotate').classList.toggle('active',v)}
controls.addEventListener('start',()=>{movement=null;auto(false)})
buttons.forEach((b,i)=>b.onclick=()=>{auto(false);move(i)})
$('#rotate').onclick=()=>auto(!controls.autoRotate)
$('#isolate').onclick=()=>{
 isolated=!isolated
 land.visible=forest.visible=!isolated;scene.background=C(isolated?0xc3beb3:0xd9e5df);scene.fog=isolated?null:fog
 controls.maxPolarAngle=isolated?Math.PI:1.9
 if(camera.position.distanceTo(controls.target)>30&&!controls.autoRotate)move(view)
 renderer.shadowMap.needsUpdate=true
 $('#isolate').classList.toggle('active',isolated)
}
$('#screen').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
$('#shot').onclick=()=>{let a=document.createElement('a');a.download='Fallingwater.png';a.href=renderer.domElement.toDataURL();a.click()}
addEventListener('keydown',e=>{if(e.key==='h'||e.key==='H')document.body.classList.toggle('clean');if(e.key==='Home')move(0)})
function render(t){
 time.value=t*.001;movement?.(t);controls.update()
 draw()
}
let paused=false
let then=0
function frame(t){if(!paused){
 if(t-then>16){render(t);then=t}
 requestAnimationFrame(frame)
}}
render(0);$('#status').hidden=true
if(new URLSearchParams(location.search).has('test'))window.viewer={renderer,scene,house,go(i){move(i,true);render(1300)},render}
else requestAnimationFrame(frame)
