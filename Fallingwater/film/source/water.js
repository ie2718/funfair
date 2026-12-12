import {T,V,r,pi,TAU,cos,sin,clamp,land} from './core.js'
import {high,low,stream} from './land.js'
export const time={value:0}
const noise=`
uniform float time;
varying vec2 st;
varying vec3 world;
float hash(vec2 p){
vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 f=fract(p),a=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
`
function sheet(N,M,fn,fragment,transparent=false){
 let g=new T.PlaneGeometry(1,1,N,M),att=g.attributes;
 for(let i=0;i<att.position.count;i++){
 let p=fn(att.uv.getX(i),att.uv.getY(i));att.position.setXYZ(i,p.x,p.y,p.z)}
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time},transparent,depthWrite:!transparent,
 vertexShader:`varying vec2 st;varying vec3 world;void main(){st=uv;world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}`,
 fragmentShader:noise+fragment})
 let obj=new T.Mesh(g,m);land.add(obj);obj.name='Bear Run'
}
export function creek(){
 const rim=(v)=>.22*Math.sin(v*1.42)+.14*Math.cos(v*3.2)+.089*Math.sin(8*v)
 const lip=(u,v)=>u+(Math.max(0,1-Math.abs(u)/2)+Math.max(0,1-Math.abs(u-10)/2))*rim(v)
 for(let [a,b,h] of [[-40,.14,high],[0,10.1,low],[10,43,-9.58]]){
 sheet(168,122,(x,z)=>stream(lip(a+x*(b-a),(z-.5)*11.35),(z-.5)*11.35,h+.012*sin(x*87+z*44)+.011*cos(z*68)),`
 void main(){
 float t=time*.49;
 vec2 q=world.xz;
 vec2 p=vec2(q.x*.8-q.y*.6+t,q.x*.6+q.y*.8);
 float f=noise(p*vec2(2.,11.))*.5+noise(p*vec2(4.,23.)+t)*.3+noise(p*vec2(12.,57.)-t)*.2;
 vec3 col=mix(vec3(.016,.022,.018),vec3(.115,.17,.132),noise(q*.54+f*.4));
 vec3 view=normalize(cameraPosition-world);
 float refl=pow(1.-abs(view.y),3.);
 float canopy=noise(vec2(q.x*1.4+f*.89,q.y*.82+f));
 col=mix(col,mix(vec3(.041,.066,.036),vec3(.52,.667,.7),smoothstep(.29,.75,canopy)),refl*.57);
 col+=vec3(.56,.68,.69)*pow(f,6.)+smoothstep(.71,.87,f)*.38;
 float edge=1.-smoothstep(.0,.05,1.-st.x);
 float splash=world.y< -6.?1.-smoothstep(.08,.32,st.x):0.;
 col=mix(col,vec3(.64,.8,.78),smoothstep(.36,.87,f)*(splash+edge));
 if(world.y> -5.)col*=mix(.143+.49*smoothstep(5.,10.,q.y)+.36*smoothstep(10.,17.,q.x),.98,edge);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`)
 }
 for(let [u,y,h] of [[0,high,high-low],[10,low,1.76]]){
 // Opaque interior of aerated water, also provides a continuous surface for depth sampling
 sheet(135,22,(x,t)=>{
 let v=(x-.5)*9.18
 return stream(u+rim(v)-.018+t*(.97+.27*sin(v*3)+.12*sin(v*13)+.13*sin(v*27))+.065*sin(v*17),v,y+.015-t*t*h)
 },`
 void main(){
 float n=noise(vec2(st.x*35.,st.y*2.-time));
 float f=noise(vec2(st.x*8.,0.));
 gl_FragColor=vec4(mix(vec3(.022,.043,.036),vec3(.38,.56,.58),n*f*.48),1.);
 #include <colorspace_fragment>
 }`)
 for(let k=0;k<3;k++)sheet(280,24,(x,t)=>{
 let v=(x-.5)*9.32,fall=t*t*h
 return stream(u+rim(v)+.036+t*(1.22+.27*sin(v*3)+.15*sin(v*13)+.15*sin(v*27)+.087*k)+.051*k+sin(v*17)*.045,v+(.071*sin(v*8)+.077*k*sin(4*v))*t,y+.022-fall-.022*k)
 },`
 void main(){
 float x=st.x*10.,y=st.y,v=time*.85-y*1.03;
 x+=.033*sin(8.*y+x*5.+v*4.)*y+.056*noise(vec2(x*5.,v*2.));
 float closeup=1.-step(4.,time);x+=closeup*y*(.184*noise(vec2(x*4.,v*7.))+.052*noise(vec2(x*16.,v*15.)));float coherence=1.-smoothstep(.12,.64,y);
 float arc=noise(vec2(x*1.24,2.))*.56+noise(vec2(x*6.,3.))*.26+noise(vec2(x*26.,1.))*.18;
 float f=noise(vec2(x*12.,v*4.))*.4+noise(vec2(x*38.+y*.6,v*8.))*.31+noise(vec2(x*85.,v*13.))*.29;
 float density=smoothstep(.31,.82,arc*.78+f*.47+closeup*(.52*noise(vec2(2.3*x,3.*v))-.32)-.016*${k}.);
 float mask=smoothstep(.0,.074,st.x)*smoothstep(.0,.093,1.-st.x);
 float foam=pow(y,3.)*.146;
 mask*=.055+.945*smoothstep(.15,.51,noise(vec2(x*1.27,7.))+.15*f);
 mask*=1.-.85*exp(-pow(abs(x-4.15)*4.7,2.))*coherence;
 mask*=1.-.77*exp(-pow(abs(x-7.87)*3.9,2.))*coherence;
 vec3 rgb=mix(vec3(.041,.072,.069),vec3(.84,.94,.96),(density*.57+f*.46+foam)*(.47+.53*smoothstep(.0,.49,y)));
 gl_FragColor=vec4(rgb,(density* .66+foam)*mask);
 #include <colorspace_fragment>
 }`,true)
 }
 const ps=[],sizes=[]
 for(let i=0;i<4200;i++){
 let pos=stream(r(.83,2.08),r(-4.3,4.34),low+r(.02,.28));ps.push(...pos.toArray());sizes.push(r(0,1))}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('seed',new T.Float32BufferAttribute(sizes,1))
 let spray=new T.Points(geo,new T.ShaderMaterial({uniforms:{time},transparent:true,depthWrite:false,
 vertexShader:`uniform float time;attribute float seed;varying float fade;void main(){float f=fract(seed*62.+time*(.77+seed));vec3 p=position+vec3(-.75*f,seed*3.56*f*(1.-f),.58*f);vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;gl_PointSize=(36.+seed*148.)/(-mv.z);fade=1.-f;}`,
 fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(.79,.92,.95,.34*fade*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));
 #include <colorspace_fragment>
 }`}))
 land.add(spray)
}
