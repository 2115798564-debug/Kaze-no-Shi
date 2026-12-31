import * as T from 'three'
import type { Height,World } from '../engine/World'

const wave=/* glsl */`
uniform float clock,scale;
vec3 wave(vec2 x,vec2 dir,float k,float speed,float amplitude){
  float phase=dot(x,dir)*k+clock*speed;
  return vec3(dir.x*cos(phase)*.72,sin(phase),dir.y*cos(phase)*.72)*amplitude;
}
vec3 swell(vec2 x){
  return scale*(wave(x,vec2(.91,.42),.86,1.12,.112)+wave(x,vec2(.46,-.89),1.53,1.63,.058)
   +wave(x,vec2(-.68,.74),2.86,2.32,.024)+wave(x,vec2(.96,.26),4.26,2.9,.017));
}
varying vec3 pos;
varying float depthM;
`
const vertexShader=wave+`
attribute float shore;
void main(){
 depthM=shore;
 pos=(modelMatrix*vec4(position,1.)).xyz;
 pos+=swell(pos.xz)*smoothstep(.0,.5,shore);
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
const fragmentShader=wave+`
uniform vec3 sun,sky;
uniform float night,anime,rain,snow;
uniform sampler2D mirrorMap;
uniform float withMirror;
uniform mat4 reflectedView;
uniform vec4 rings[12];
float hash(vec2 p){vec3 g=fract(vec3(p.xyx)*.1031);g+=dot(g,g.yzx+33.33);return fract((g.x+g.y)*g.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 return .57*noise(p+clock*.48)+.27*noise(p*2.03-clock*.64)+.16*noise(p*4.3+clock*.7);
}
void main(){
 vec3 v=normalize(cameraPosition-pos);
 float d=length(cameraPosition-pos);
 vec2 p=pos.xz;
 float fine=fbm(p*vec2(3.,5.));
 float k=max(.022,d*.00055);
 vec2 slope=(vec2(swell(p+vec2(k,0)).y,swell(p+vec2(0,k)).y)-swell(p).y)/k;
 slope+=vec2(fine-.5,fbm(p.yx*vec2(4.,6.))-.5)*(.2+.32*scale)/(1.+d*.015);
 float ring=0.;
 if(rain>.01 && d<45.){
   // Two staggered, jittered drop fields keep the large ripple pool free for footsteps and petals.
   for(int i=0;i<2;++i){
     vec2 q=p*(1.55+float(i)*.7)+float(i)*.54;
     vec2 cell=floor(q);
     float cycle=clock*1.34+hash(cell)*11.;
     vec2 id=cell+floor(cycle);
     vec2 r=fract(q)-.26-.48*vec2(hash(id),hash(id+13.7));
     float age=fract(cycle),rad=length(r);
     float delta=rad-age*.32;
     float pulse=sin(delta*91.)*exp(-abs(delta)*41.)*(1.-age)*rain*(1.-smoothstep(14.,45.,d));
     slope+=r/max(.01,rad)*pulse*.34;
     ring+=abs(pulse)*1.8;
   }
 }
 for(int i=0;i<12;i++){
  float age=clock-rings[i].z;
  if(age<2.5&&age>=0.){
   vec2 offset=p-rings[i].xy;
   float r=length(offset)-age*.88;
   float pulse=sin(42.*r)*exp(-abs(r)*11.)*max(0.,1.-age*.4);
   slope+=offset/(.01+length(offset))*pulse*.32;ring+=abs(pulse);
  }
 }
 vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
 float f=.04+.89*pow(1.-max(0.,dot(n,v)),4.);
 vec3 r=reflect(-v,n);
 vec3 body=mix(vec3(.032,.52,.413),vec3(.006,.084,.211),1.-exp(-max(depthM,0.)*.32));
 float caustic=abs(fbm(p*.96+clock*.03)-.49);
 body+=vec3(.18,.32,.28)*exp(-caustic*69.)*(1.-smoothstep(.41,3.6,depthM));
 body*=1.-night*.78;
 float spec=max(0.,dot(r,sun));
 float glitter=pow(spec,270.)*3.7+pow(spec,38.)*.39+pow(spec,1250.)*10.;
 glitter=mix(glitter,smoothstep(.65,1.1,glitter)*3.,.28*anime);
 glitter*=1.-.982*rain-.14*snow;
 body=mix(body,body*vec3(.74,.68,.89)+sky*.065,rain);
 vec3 refl=sky*(.73+.55*max(0.,r.y))+vec3(.95,.42,.19)*pow(spec,7.)*(1.-night)*(1.-rain);
 if(withMirror>.5){
   vec4 q=reflectedView*vec4(pos,1.);
   vec2 uv=q.xy/q.w*.5+.5+vec2(slope.x*.11,slope.y*.19);
   vec2 safe=min(uv,1.-uv);
   float blend=smoothstep(.0,.055,min(safe.x,safe.y))*step(0.,q.w);
   vec3 detail=texture2D(mirrorMap,clamp(uv,.0,1.)).rgb;
   refl=mix(refl,detail,blend*.83);
   f+=.19*blend;
 }
 vec3 color=mix(body,refl,clamp(f,0.,.97))+glitter*vec3(1.,.77,.46)*(1.-.92*night);
 float foam=(1.-smoothstep(.02,.55+fine*.25,depthM))*
  smoothstep(.34,.6,fine+.19*sin(depthM*16.-clock*2.8+fine*8.));
 if(scale>.6){
   float surf=depthM+.19*sin(p.y*.57+clock*.6)+.16*fine;
   float crest=sin(surf*2.79+clock*1.13+fine*.67);
   float breakers=smoothstep(.88,.99,crest)*smoothstep(.15,1.,surf)*(1.-smoothstep(1.1,4.9,surf));
   foam+=breakers*smoothstep(.31,.73,fine);
   color+=vec3(.025,.17,.16)*exp(-abs(surf-1.85)*.67)*(1.-night);
 }
 color+=vec3(.86,.96,1.)*(foam*.73+ring*.32)*(1.-night*.65);
 color=mix(color,sky,smoothstep(85.,360.,d)*.82);
 float absorption=scale<.15?min(depthM*.095,.23):depthM*.29;
 gl_FragColor=vec4(color,clamp(.25+absorption+f*.61+foam*.45+ring*.3,.28,.99));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function makeWater(w:World,sky:T.Color,x:number,z:number,y:number,width:number,depth:number,kind:'sea'|'lake'|'river',shore?:Height){
  const geometry=new T.PlaneGeometry(width,depth,Math.min(Math.ceil(width*2),260),Math.min(Math.ceil(depth*2),260)).rotateX(-Math.PI/2)
  const position=geometry.attributes.position, depths=new Float32Array(position.count)
  const sample:Height=shore??((a,b)=>y-w.height(a,b))
  for(let i=0;i<position.count;i++)depths[i]=sample(x+position.getX(i),z+position.getZ(i))
  geometry.setAttribute('shore',new T.BufferAttribute(depths,1))
  const rings=Array.from({length:12},()=>new T.Vector4(0,0,-5,0))
  let cursor=0
  const uniforms={clock:{value:0},sun:{value:w.sun},sky:{value:sky},rings:{value:rings},night:{value:0},rain:{value:0},snow:{value:0},anime:{value:0},scale:{value:kind==='sea'?1:kind==='river'?.11:.28}}
  const mirrorMap={value:null as T.Texture|null},withMirror={value:0},reflectedView={value:new T.Matrix4()}
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...uniforms,mirrorMap,withMirror,reflectedView},transparent:true,side:T.DoubleSide,forceSinglePass:true}))
  mesh.position.set(x,y,z);mesh.renderOrder=1;w.scene.add(mesh)
  w.tick(time=>{
    uniforms.clock.value=time;uniforms.night.value=w.night;uniforms.anime.value=w.scene.userData.anime?1:0
    uniforms.rain.value=w.weather.rain;uniforms.snow.value=w.weather.snow
  })
  // A reflected camera and an oblique clipping plane keep submerged geometry out of the reflection.
  let target:T.WebGLRenderTarget|undefined,previous=-10
  const reflection=new T.PerspectiveCamera(),lastCamera=new T.Vector3(),lastRotation=new T.Quaternion()
  const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4(),dir=new T.Vector3()
  function reflect(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,quality:number,forced=false){
    const distance=Math.hypot(Math.max(0,Math.abs(camera.position.x-x)-width/2),Math.max(0,Math.abs(camera.position.z-z)-depth/2))
    if(kind==='sea'||quality<2||distance>38||camera.position.y<y+.01||w.time<.02){
      withMirror.value=0
      return
    }
    const delay=quality===3?.092:.18
    if(!forced&&withMirror.value&&w.time-previous<delay&&lastCamera.distanceToSquared(camera.position)<.45&&lastRotation.angleTo(camera.quaternion)<.19)return
    if(!target){
      const hdr=renderer.extensions.has('EXT_color_buffer_float')
      target=new T.WebGLRenderTarget(512,320,{type:hdr?T.HalfFloatType:T.UnsignedByteType})
      mirrorMap.value=target.texture
    }
    lastCamera.copy(camera.position);lastRotation.copy(camera.quaternion);previous=w.time
    reflection.position.copy(lastCamera);reflection.position.y=2*y-lastCamera.y
    reflection.up.set(0,1,0).applyQuaternion(camera.quaternion);reflection.up.y*=-1
    camera.getWorldDirection(dir);dir.y*=-1;reflection.lookAt(dir.add(reflection.position))
    reflection.updateMatrixWorld()
    reflection.projectionMatrix.copy(camera.projectionMatrix)
    const p=reflection.projectionMatrix.elements
    plane.normal.set(0,1,0);plane.constant=-y-.012;plane.applyMatrix4(reflection.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14])
    clip.multiplyScalar(2/clip.dot(q))
    p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
    reflection.projectionMatrixInverse.copy(reflection.projectionMatrix).invert()
    reflectedView.value.multiplyMatrices(reflection.projectionMatrix,reflection.matrixWorldInverse)
    const current=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate=false;mesh.visible=false
    try{
      renderer.setRenderTarget(target);renderer.clear();renderer.render(w.scene,reflection)
      withMirror.value=1
    }finally{
      renderer.setRenderTarget(current);renderer.shadowMap.autoUpdate=shadow;mesh.visible=true
    }
  }
  mesh.material.addEventListener('dispose',()=>{target?.dispose();target=undefined})
  return {
    reflect,
    y, at:(a:number,b:number)=>Math.abs(a-x)<width/2&&Math.abs(b-z)<depth/2&&sample(a,b)>0,
    ripple:(a:number,b:number)=>rings[cursor++%rings.length].set(a,b,w.time,1)
  }
}
