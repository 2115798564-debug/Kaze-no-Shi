import * as T from 'three'
import type { World } from '../engine/World'

// A distant, camera-relative inclined plane maintains its angular size from
// both shores. Dust and ion tails have separate curves, widths and advection.
export function comet(w: World) {
  const m = new T.ShaderMaterial({
    uniforms:{ clock:{value:0}, strength:{value:1} },
    vertexShader:`
      varying vec2 coord;
      void main() {
        coord = uv;
        vec3 offset = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * offset,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float clock, strength;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      vec3 streak(vec2 p, vec3 tint, float slope, float scale){
        float r=length(p)/scale;
        float t=-p.x;
        float y=(p.y-t*(slope+.12*t))/scale;
        float width=.0037+.018*max(0.,t);
        float n=y/width;
        float wisps=.64+.24*sin(n*4.6+t*11.+clock)+.12*cos(16.*n+18.*t-clock*2.);
        vec3 core=vec3(5.,4.,3.)*exp(-r*241.)+tint*2.36*exp(-r*62.);
        float tail=exp(-max(t,0.)*2.91)*smoothstep(-.003,.003,t);
        float dust=exp(-abs(n)*.41)*.41*wisps;
        float ion=exp(-abs(n)*1.83)*1.65;
        float flare=exp(-abs(p.y)*545.-abs(p.x)*23.)*.67;
        return core+tint*(tail*(ion+dust)+flare);
      }
      void main(){
        vec2 p=(coord-vec2(.659,.258))*vec2(1.9,1.);
        float phase=clock*.05;
        p+=vec2(.067*sin(phase),-.027*sin(phase));
        float split=.22+.78*(.5-.5*cos(clock*.24));
        vec3 c=streak(p,vec3(.11,.56,1.55),.275,1.);
        c+=streak(p+vec2(.022,.075)*split,vec3(1.4,.22,.45),.362,.59);
        c+=streak(p+vec2(.087,.047)*split,vec3(.69,.26,1.6),.31,.35)*.74;
        vec2 grid=(p+vec2(clock*.031,-clock*.013))*52.;
        float seed=hash(floor(grid));
        float d=length(fract(grid)-.5);
        float fade=1.-smoothstep(-.044,.024,p.x);
        float wake=exp(-abs(p.y+.331*p.x)*16.+min(0.,p.x)*3.);
        c+=vec3(.53,.83,1.)*step(.67,seed)*(1.-smoothstep(.0,.125,d))*wake*fade;
        vec2 dustGrid=(p+vec2(clock*.013,-clock*.0035))*vec2(127.,171.);
        float amber=hash(floor(dustGrid));
        float spark=pow(max(0.,1.-length(fract(dustGrid)-.5)*2.6),3.);
        float diffuse=exp(-abs(p.y+.29*p.x)*13.+min(p.x,0.)*2.);
        c+=vec3(1.4,.78,.53)*diffuse*spark*step(.7,amber)*fade*(.55+.4*sin(clock*3.4+amber*58.));
        float jet=exp(-abs(p.y+.35*p.x+.008*sin(p.x*8.+phase))*110.+min(p.x,0.)*1.82);
        c+=vec3(.097,.347,.619)*jet*(1.-smoothstep(-.045,-.012,p.x));
        c+=vec3(.29,.426,.82)*smoothstep(-.93,-.12,p.x)*diffuse*fade*.27;
        vec2 border=smoothstep(vec2(0.),vec2(.083),min(coord,1.-coord));
        gl_FragColor=vec4(c*strength*border.x*border.y,1.);
      }`,
    blending:T.AdditiveBlending, transparent:true, depthWrite:false, toneMapped:false
  })
  const obj=new T.Mesh(new T.PlaneGeometry(237.5,125),m)
  obj.position.set(-24,156,-184)
  obj.rotation.x=.49
  obj.frustumCulled=false
  obj.renderOrder=-1
  w.scene.add(obj)
  w.tick(t=>{
    m.uniforms.clock.value=t
    m.uniforms.strength.value=(.22+1.09*T.MathUtils.smoothstep(.36-w.sun.y,0,.31))*(1-.89*w.weather.rain-.36*w.weather.snow)
  })
}

export function driftingEmbers(w: World) {
  const positions = new Float32Array(3*1024)
  for(let i=0;i<positions.length;i+=3) {
    const a=w.rng()*Math.PI*2, r=44+w.rng()*37
    const x=Math.sin(a)*r,z=-30+Math.cos(a)*r
    positions.set([x,w.height(x,z)+.17+w.rng()**2*5,z],i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(positions,3))
  const m=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},
    vertexShader:`
      uniform float clock;
      varying float glimmer;
      void main(){
        float a=clock*.66+position.z;
        vec3 p=position+vec3(sin(a)*.75,.31*sin(a*1.45),.48*cos(a));
        vec4 local=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*local;
        gl_PointSize=clamp(66./max(1.,-local.z),1.4,13.);
        glimmer=(.5+.5*sin(a*1.25+position.x))*(1.-smoothstep(28.,87.,-local.z));
      }`,
    fragmentShader:`
      varying float glimmer;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(2.9,1.6,.66)*glimmer*exp(-d*6.),1.);
      }`,
    transparent:true, depthWrite:false, blending:T.AdditiveBlending
  })
  w.scene.add(new T.Points(g,m))
  w.tick(t=>{m.uniforms.clock.value=t})
}
