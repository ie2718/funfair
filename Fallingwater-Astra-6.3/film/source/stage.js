import {T,scene,V,C,house,land,forest,glass,flush,clamp,reseed} from './core.js'
import {shots,length,compose} from './shots.js'
import {observer} from './land.js'
import {architecture} from './house.js'
import {terrain,woods} from './land.js'
import {time,creek} from './water.js'
import {ambient} from './ao.js'

let renderer
try{renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true})}
catch(e){console.error('无法启动 WebGL 2，请在 Chrome 或 Edge 中启用硬件加速后重试。');throw e}
document.body.appendChild(renderer.domElement)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
const camera=new T.PerspectiveCamera(35,1,.16,155);
const sun=new T.DirectionalLight(0xffe5bc,4.21)
sun.position.set(-27,32,16);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-24,right:24,top:23,bottom:-21,near:1,far:86})
sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.018;sun.shadow.bias=-.00012
scene.add(sun,new T.HemisphereLight(0xe6f0ff,0xb39981,1.10))
for(const [x,z,power,radius] of [[-2.2,-1.58,6,4],[.25,-3.12,4,4],[.8,4,3,3.8]]){
 const bounce=new T.SpotLight(0xffdcac,power*1.63,radius+2,1.29,.86,1.58);bounce.position.set(x,2.093,z);bounce.target.position.set(x-.41,.42,z-.29);scene.add(bounce,bounce.target)
}
const fill=new T.DirectionalLight(0xfff1cf,.41);fill.position.set(15,9,-12);scene.add(fill)
const fog=new T.Fog(0xb2c6bb,44,86)
scene.background=C(0xd9e5df);scene.fog=fog
architecture();flush();reseed(258);terrain();flush();reseed(44);woods();flush();creek()
const draw=renderer.extensions.has('EXT_color_buffer_float')?ambient(renderer,camera,scene):()=>renderer.render(scene,camera)
const cube=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const env=new T.CubeCamera(.2,74,cube)
env.position.set(0,3.1,6)
house.visible=false;env.update(renderer,scene);house.visible=true
glass.envMap=cube.texture;glass.envMapIntensity=2.32;glass.metalness=.33;glass.opacity=.68
renderer.shadowMap.needsUpdate=true

const gl=renderer.getContext()
console.log(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL))
function shoot(t,w,h){
 if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h)
 const [i,x,y,z,tx,ty,tz,f,focus,blur,roll]=compose(t)
 camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.rotateZ(roll*Math.PI/180)
 camera.fov=f;camera.aspect=w/h;camera.updateProjectionMatrix()
 if(w===1920){
  const v=t*30%1<.5?-1:1;
  camera.projectionMatrix.elements[8]+=v*.5/w;camera.projectionMatrix.elements[9]-=v*.36/h
 }
 const m=shots[i][2][1]
 observer.value.set(m[0],m[1],m[2])
 if(i===13)observer.value.set(-32,3,25)
 if(i===12)observer.value.set(-11,36,19)
 time.value=t*.89
 sun.color.set(0xffe5bc).lerp(new T.Color(0xffb879),clamp((t-47)/11)*.76)
 sun.intensity=i===0?3.11:(i===5||i===10?4.15:3.93)
 draw(t,focus,blur,i)
 return renderer.domElement
}
import {titles} from './titles.js'
window.film={shoot,shots,length,titles}
