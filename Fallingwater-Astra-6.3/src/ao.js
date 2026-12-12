import {T} from './core.js'
export function ambient(renderer,camera,scene){
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const uniforms={colorMap:{value:target.texture},depth:{value:target.depthTexture},res:{value:new T.Vector2()},projection:{value:1},strength:{value:1}}
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;
 uniform sampler2D colorMap,depth;
 uniform vec2 res;
 uniform float projection,strength;
 float D(vec2 xy){return (.16*155.)/(155.-texture2D(depth,xy).r*(155.-.16));}
 float sampleSide(vec2 p,float z,float l){
 float dz=z-D(p);
 float slope=dz*inversesqrt(l*l+dz*dz);
 return slope*(1.-smoothstep(1.2,3.8,abs(dz)));}
 void main(){
 float z=D(st),meter=2.*z/(res.y*projection);
 float jitter=.5+.46*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 float ao=0.;
 for(int i=0;i<12;i++){
 float u=(float(i)+.3+jitter)/12.5,a=float(i)*2.4+jitter*1.6;
 float l=.019+u*u*1.27;
 vec2 shift=vec2(cos(a),sin(a))*(l/meter)/res;
 float k=sampleSide(st+shift,z,l)+sampleSide(st-shift,z,l);
 ao+=max(0.,k-.058)*(1.-.38*u);
 }
 vec3 c=texture2D(colorMap,st).rgb;
 c*=exp(-ao*.093*strength);
 c=max(c-.006,vec3(.0));
 c=pow(c,vec3(1.05)) * vec3(1.06,1.07,1.08);
 c=c/(1.+max(c-.72,vec3(0.))*.58);
 c*=1.-strength*.20*dot(st-.5,st-.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 const cam=new T.OrthographicCamera(-1,1,1,-1,.01,2);cam.position.z=1
 return ()=>{
 let sz=renderer.getDrawingBufferSize(uniforms.res.value)
 target.setSize(sz.x,sz.y);uniforms.projection.value=camera.projectionMatrix.elements[5]
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null)
 renderer.render(plane,cam)
 }
}
