import * as T from 'three';

// Reuse the main depth buffer for short-range ambient occlusion. The
// architecture is drawn once, even along the many repeated window mouldings.
export function ambientRenderer(renderer,camera) {
  if(!renderer.extensions.has('EXT_color_buffer_float'))return {
    resize(){},draw(scene){renderer.render(scene,camera);}
  };
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:true,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,
    samples:Math.min(4,renderer.capabilities.maxSamples)
  });
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const shading=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false});
  const uniforms={
    image:{value:target.texture},depthMap:{value:target.depthTexture},
    unproject:{value:camera.projectionMatrixInverse},projectionScale:{value:new T.Vector2()},
    shading:{value:shading.texture},pixel:{value:new T.Vector2()},clip:{value:new T.Vector2(camera.near,camera.far)}
  };
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
    vertexShader:[
      'varying vec2 texcoord;',
      'void main(){ texcoord=uv; gl_Position=vec4(position.xy,0.0,1.0); }'
    ].join('\n'),
    fragmentShader:[
      'uniform sampler2D image,depthMap;',
      'uniform mat4 unproject;',
      'uniform vec2 projectionScale;',
      'varying vec2 texcoord;',
      'vec3 positionAt(vec2 uv,float depth){vec4 p=unproject*vec4(uv*2.0-1.0,depth*2.0-1.0,1.0);return p.xyz/p.w;}',
      'void main(){',
      ' vec4 color=texture2D(image,texcoord);',
      ' float depth=texture2D(depthMap,texcoord).r;',
      ' vec3 p=positionAt(texcoord,depth);',
      ' vec3 n=normalize(cross(dFdx(p),dFdy(p)));',
      ' if(dot(n,-p)<0.0)n=-n;',
      ' float occlusion=0.0;',
      ' if(depth<0.99999){',
      '   float start=6.2831853*fract(dot(mod(floor(gl_FragCoord.xy),4.0),vec2(.375,.625)));',
      '   for(int i=0;i<16;i++){',
      '     float k=(float(i)+.60)/16.0;',
      '     float a=start+float(i)*2.3999632;',
      '     float radius=mix(.085,1.48,k*k);',
      '     vec2 sampleUV=texcoord+vec2(cos(a),sin(a))*projectionScale*radius/max(.2,-p.z);',
      '     float d=texture2D(depthMap,sampleUV).r;',
      '     vec3 delta=positionAt(sampleUV,d)-p;',
      '     float lengthD=length(delta);',
      '     float horizon=max(0.0,dot(n,delta)/(lengthD+.0001)-.07);',
      '     occlusion+=horizon*(1.0-smoothstep(radius*.40,radius*3.6,lengthD));',
      '   }',
      ' }',
      ' gl_FragColor=vec4(vec3(clamp(occlusion*.130,0.0,.53)),1.0);',
      '}'
    ].join('\n')
  });
  const composite=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:material.vertexShader,
    fragmentShader:[
      'uniform sampler2D image,depthMap,shading;uniform vec2 pixel,clip;varying vec2 texcoord;',
      'float viewZ(vec2 uv){float d=texture2D(depthMap,uv).r;return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));}',
      'void main(){',
      ' vec4 color=texture2D(image,texcoord);',
      ' if(color.a<.0001){gl_FragColor=vec4(0);return;}',
      ' float z=viewZ(texcoord),sum=0.0,weight=0.0;',
      ' for(int i=-1;i<=1;i++){for(int j=-1;j<=1;j++){',
      '   vec2 uv=texcoord+vec2(float(i),float(j))*pixel;',
      '   float w=(i==0?2.0:1.0)*(j==0?2.0:1.0)*exp(-abs(z-viewZ(uv))/(.065+.002*z));',
      '   sum+=texture2D(shading,uv).r*w;weight+=w;',
      ' }}',
      ' color.rgb=(color.rgb/max(.0001,color.a))*(1.0-sum/max(.001,weight));gl_FragColor=color;',
      ' #include <tonemapping_fragment>',
      ' #include <colorspace_fragment>',
      ' gl_FragColor.rgb*=color.a;',
      '}'
    ].join('\n')
  });
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material),post=new T.Scene(),ortho=new T.Camera();
  quad.frustumCulled=false;post.add(quad);
  return {
    resize(){
      const size=renderer.getDrawingBufferSize(new T.Vector2());
      target.setSize(size.x,size.y);
      shading.setSize(Math.max(1,Math.round(size.x*.54)),Math.max(1,Math.round(size.y*.54)));
      uniforms.pixel.value.set(1/shading.width,1/shading.height);
      uniforms.clip.value.set(camera.near,camera.far);
      uniforms.projectionScale.value.set(camera.projectionMatrix.elements[0]*.5,camera.projectionMatrix.elements[5]*.5);
    },
    draw(scene){
      renderer.setRenderTarget(target);renderer.render(scene,camera);
      quad.material=material;renderer.setRenderTarget(shading);renderer.render(post,ortho);
      quad.material=composite;
      renderer.setRenderTarget(null);renderer.render(post,ortho);
    }
  };
}
