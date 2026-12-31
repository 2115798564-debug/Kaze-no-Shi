import * as T from 'three'
import type {World} from '../engine/World'
import {illustrated} from './railKit'

type Shore=(z:number)=>number
const {PI,cos,sin,hypot,abs}=Math

function reach(z:number,t:number){
  return 1.355+.83*sin(t*1.082+.264*sin(z*.632))+.274*cos(z*.465-t*.69)+.166*sin(z*1.55+t*.93)
}

/** The last few metres of each breaker run up the sand. Distances are measured
 * from the same shoreline as the terrain, the wet band and the footprints. */
export function seaWash(w:World,shore:Shore){
  const g=new T.PlaneGeometry(4.2,218,18,435).rotateX(-PI/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),x=shore(z)+p.getX(i)-1.218
    // Resample the sand mesh's actual triangle, avoiding halos at the water's edge.
    const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b
    const y=u+v<1?w.height(a,b)*(1-u-v)+w.height(a+1,b)*u+w.height(a,b+1)*v:
      w.height(a+1,b+1)*(u+v-1)+w.height(a+1,b)*(1-v)+w.height(a,b+1)*(1-u)
    p.setXYZ(i,x,Math.max(.014,y+.029),z)
  }
  const uniforms={time:{value:0},night:{value:0},fog:{value:new T.Color()}}
  const wash=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      varying vec2 vLine;
      void main(){
        vLine=vec2(3.318-uv.x*4.2,position.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vLine;
      uniform float time,night;
      uniform vec3 fog;
      float hash(vec2 p){vec3 g=fract(vec3(p.xyx)*.1031);g+=dot(g,g.yzx+33.33);return fract((g.x+g.y)*g.z);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float z=vLine.y;
        float reach=1.355+.83*sin(time*1.082+.264*sin(z*.632))+.274*cos(z*.465-time*.69)+.166*sin(z*1.55+time*.93);
        vec2 q=vec2(vLine.x-reach*.78,z)*vec2(6.4,3.1);
        float n=.57*noise(q)+.284*noise(q*2.23-.396*time)+.146*noise(q*6.381+time*.35);
        float edge=reach-vLine.x+.498*(n-.47);
        if(edge<0.)discard;
        float foam=(1.-smoothstep(.0,.394,edge))*smoothstep(.12,.418,n)+.73*smoothstep(.61,.789,n);
        float a=smoothstep(.0,.086,edge)*smoothstep(-.83,-.023,vLine.x);
        float depth=1.-smoothstep(-.07,1.836,vLine.x);
        vec3 sea=mix(vec3(.026,.49,.439),fog,.263);
        vec3 color=mix(sea,vec3(.886,.975,.982),foam)*(1.-night*.73);
        gl_FragColor=vec4(color,a*min(.97,.235+.412*depth+.693*foam));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  wash.renderOrder=4;w.scene.add(wash)

  const sole=illustrated(128,256,d=>{
    d.fillStyle='#8f653e';d.beginPath();d.ellipse(66,146,33,78,-.017,0,2*PI);d.fill()
    for(let j=0;j<5;j++){
      d.beginPath();d.ellipse(37+j*15,58-sin(j*.813)*8,6+j*.58,8+j*1.45,0,0,PI*2);d.fill()
    }
    d.fillStyle='#c09060';d.beginPath();d.ellipse(67,151,29,71,-.017,0,2*PI);d.fill()
  })
  sole.alphaTest=.46;sole.polygonOffset=true;sole.polygonOffsetFactor=-1;sole.polygonOffsetUnits=-1
  const count=126
  const trail=new T.InstancedMesh(new T.PlaneGeometry(.163,.296).rotateX(-PI/2),sole,count)
  trail.frustumCulled=false;trail.receiveShadow=true;w.scene.add(trail)
  const blank=new T.Matrix4().makeScale(0,0,0)
  const stamp=new T.Object3D(),v=new T.Vector3(),up=new T.Vector3(0,1,0)
  const past=Array.from({length:3},()=>({x:999,z:999,foot:1}))
  const marks=Array.from({length:count},(_,i)=>{
    trail.setMatrixAt(i,blank)
    return {z:0,fromSea:0,active:false}
  })
  let index=0
  function step(n:number,x:number,z:number){
    const prev=past[n]
    const dx=x-prev.x,dz=z-prev.z,d=hypot(dx,dz)
    if(d<.617)return
    prev.x=x;prev.z=z
    if(d>2.4||abs(z)>108||w.surface(x,z)!=='sand'||w.weather.snow>.44&&w.height(x,z)>.42)return
    x+=dz*.097*prev.foot/d;z-=dx*.097*prev.foot/d
    prev.foot*=-1
    const fromSea=shore(z)-x
    if(fromSea<reach(z,w.time)||fromSea>5.64)return
    const a=(w.height(x+.14,z)-w.height(x-.14,z))/.28,b=(w.height(x,z+.14)-w.height(x,z-.14))/.28
    stamp.position.set(x,w.height(x,z)+.015,z)
    stamp.quaternion.setFromUnitVectors(up,v.set(-a,1,-b).normalize())
    stamp.rotateY(PI+Math.atan2(dx,dz));stamp.updateMatrix()
    marks[index]={z,fromSea,active:true}
    trail.setMatrixAt(index,stamp.matrix);trail.instanceMatrix.needsUpdate=true
    index=(index+1)%count
  }
  w.tick(t=>{
    uniforms.time.value=t;uniforms.night.value=w.night
    if(w.scene.fog)uniforms.fog.value.copy(w.scene.fog.color)
    step(0,w.player.x,w.player.z)
    for(let i=0;i<count;i++){
      const mark=marks[i]
      if(!mark.active||mark.fromSea>reach(mark.z,t))continue
      mark.active=false
      trail.setMatrixAt(i,blank);trail.instanceMatrix.needsUpdate=true
    }
  })
  return step
}
