import {T} from './core.js'
export function ambient(renderer,camera,scene){
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const uniforms={focal:{value:6},iris:{value:1},sec:{value:0},colorMap:{value:target.texture},depth:{value:target.depthTexture},res:{value:new T.Vector2()},projection:{value:1},strength:{value:1}}
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;
 uniform sampler2D colorMap,depth;
 uniform vec2 res;
 uniform float projection,strength,focal,iris,sec;
 float D(vec2 xy){return (.16*155.)/(155.-texture2D(depth,xy).r*(155.-.16));}
 float sampleSide(vec2 p,float z,float l){
 float dz=z-D(p);
 float slope=dz*inversesqrt(l*l+dz*dz);
 return slope*(1.-smoothstep(1.2,3.8,abs(dz)));}
float rand(vec2 xy){return fract(52.982*fract(dot(xy,vec2(.06711,.005837))));}
vec3 lens(vec2 p,float z,vec3 base){
 float coc=clamp(abs(1.-focal/max(z,.08))*.90,0.,1.)*iris*5.9;
 float J=rand(gl_FragCoord.xy);
 vec3 blur=base;
 float mass=1.;
 vec3 haze=vec3(0.);
 for(int i=0;i<24;i++){
 float a=2.4*float(i)+J*6.28;
 vec2 s=vec2(cos(a),sin(a))*sqrt((float(i)+J)/24.)/res*(res.x/1920.);
 vec2 t=p+s*coc;
 float d=D(t);
 float w=1.-.985*smoothstep(.13,.85,(z-d)/max(.1,z));
 vec3 c=texture2D(colorMap,t).rgb;
 w*=1.+min(1.35,dot(c,vec3(.3,.6,.1)));
 blur+=c*w;mass+=w;
 vec3 b=texture2D(colorMap,p+s*23.).rgb;
 haze+=min(vec3(1.68),max(b-.34,vec3(0.)))*.041667;
 }
 vec3 rgb=mix(base,blur/mass,smoothstep(.38,1.72,coc));
 return rgb+haze*vec3(.21,.16,.125);
}
vec3 grade(vec3 x){
 float y=dot(x,vec3(.2126,.7152,.0722));
 x=mix(vec3(y),x,.90);
 x=pow(max(vec3(0.),x),vec3(1.058,1.037,1.02))*vec3(1.074,1.064,1.025);
 x+=vec3(.005,.012,.016)*exp(-9.*y);
 x=mix(x,x/(.76+x*.40),smoothstep(.31,.99,y));
 float dusk=smoothstep(49.,57.,sec);
 x*=mix(vec3(1.),vec3(1.15,.96,.77),dusk);
 x+=dusk*vec3(.028,.011,.0)*pow(st.x,2.);
 vec2 v=st-.5;
 x*=1.-.44*dot(v,v);
 return x;
}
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
 c=grade(lens(st,z,c)*exp(-ao*.111*strength));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 const cam=new T.OrthographicCamera(-1,1,1,-1,.01,2);cam.position.z=1
 return (t,focus,blur)=>{
 uniforms.focal.value=focus; uniforms.iris.value=blur; uniforms.sec.value=t;
 let sz=renderer.getDrawingBufferSize(uniforms.res.value)
 target.setSize(sz.x,sz.y);uniforms.projection.value=camera.projectionMatrix.elements[5]
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null)
 renderer.render(plane,cam)
 }
}
