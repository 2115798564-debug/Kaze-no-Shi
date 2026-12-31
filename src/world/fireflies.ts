import * as T from 'three'
import type { World } from '../engine/World'
import { gust } from '../shaders/foliageWindShader'

// Flight follows a slowly moving home position. Each firefly banks away
// from footsteps, then coasts back into the group without popping.
export function fireflies(w:World,x:number,y:number,z:number,radius:number) {
  const n=Math.round(T.MathUtils.clamp(radius*6.3,14,128))
  const positions=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
  const phases=new T.BufferAttribute(new Float32Array(n*2),2)
  const fliers=Array.from({length:n},(_,i)=>{
    const angle=i*2.39997,d=radius*Math.sqrt(w.rng())
    const u=x+d*Math.sin(angle),v=z+d*Math.cos(angle)
    const ground=w.height(u,v)
    const h=Math.max(ground,y-.65)+.26+1.83*w.rng()**1.7
    const phase=w.rng()*6.283
    phases.setXY(i,phase,1.1+w.rng()*1.45)
    positions.setXYZ(i,u,h,v)
    return {home:new T.Vector3(u,h,v),location:new T.Vector3(u,h,v),
      velocity:new T.Vector3(),phase}
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',positions)
  geo.setAttribute('phase',phases)
  const m=new T.ShaderMaterial({
    uniforms:{clock:{value:0},light:{value:1}},
    vertexShader:`
      uniform float clock;
      attribute vec2 phase;
      varying float pulse;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float cycle=sin(clock*phase.y+phase.x+.33*sin(clock*.74+phase.x));
        pulse=(.056+.944*smoothstep(-.43,.97,cycle))*(1.-smoothstep(36.,71.,-p.z));
        gl_PointSize=clamp((88.+78.*pulse)/max(1.,-p.z),3.,48.);
      }
    `,
    fragmentShader:`
      varying float pulse;
      uniform float light;
      void main(){
        float r=length(gl_PointCoord-.5);
        float center=1.-smoothstep(.035,.087,r);
        vec3 c=center*vec3(3.7,4.8,1.52)+exp(-9.6*r)*vec3(.75,1.95,.29);
        gl_FragColor=vec4(c*light*pulse,1.);
      }
    `,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false
  })
  const swarm=new T.Points(geo,m)
  swarm.name='源氏蛍'
  w.scene.add(swarm)
  const aim=new T.Vector3(),away=new T.Vector3()
  w.tick((t,dt)=>{
    swarm.visible=w.night>.08
    if(!swarm.visible) return
    m.uniforms.clock.value=t
    m.uniforms.light.value=T.MathUtils.smoothstep(w.night,.08,.78)*(1-.82*w.weather.rain-.97*w.weather.snow)
    const h=Math.min(dt,.064)
    const breeze=gust(x,z,t)
    fliers.forEach(({home,location,velocity,phase},i)=>{
      const a=phase+t*(.6+.045*phase)
      aim.set(.75*Math.sin(a)+breeze*.41,.37*Math.sin(1.45*a),.68*Math.sin(a*1.71))
        .add(home).sub(location)
      away.subVectors(location,w.player)
      const distance=away.length()
      if(distance<3.38) {
        away.y=.38
        const strength=1-T.MathUtils.smoothstep(distance,.44,3.38)
        aim.addScaledVector(away.normalize(),strength*(w.running?5.43:3.58))
      }
      velocity.addScaledVector(aim,4.1*h).multiplyScalar(Math.exp(-3.43*h))
      location.addScaledVector(velocity,h)
      positions.setXYZ(i,location.x,location.y,location.z)
    })
    positions.needsUpdate=true
  })
}
