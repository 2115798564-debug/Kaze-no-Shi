import * as T from 'three'
import type { World } from '../engine/World'
import { random } from '../engine/Textures'
import { Craft } from './craft'
import { boulder, cedar, fern } from './cedars'
import { paperLantern } from './shrine'
const {sin, cos, PI, abs}=Math
type Creek=(x:number)=>number

function cascade(w:World,x:number,y:number,z:number){
  // A shallow lip, a free fall and a short run over slanted rock.
  const profile=new T.CatmullRomCurve3([
    new T.Vector3(-.63,2.774,-5.806),new T.Vector3(-.321,2.818,-4.412),
    new T.Vector3(-.19,2.517,-3.771),new T.Vector3(-.068,1.097,-3.429),
    new T.Vector3(.127,.899,-3.098),new T.Vector3(.294,-.144,-1.712)
  ])
  const mat=new T.ShaderMaterial({
    uniforms:{time:{value:0},light:{value:1}},
    vertexShader:`
      varying vec2 flow;
      uniform float time;
      void main(){
        flow=uv;
        vec3 p=position;
        p.z+=.034*sin(time*4.2+uv.x*19.+uv.y*13.);
        p.x+=.028*sin(time*3.5+uv.x*13.+uv.y*7.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float time,light;
      varying vec2 flow;
      float hash(vec2 p){return fract(sin(dot(p,vec2(41.2,59.1)))*484.46);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
          mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec2 q=vec2(flow.x+.013*sin(flow.y*31.+time*4.),1.-flow.y);
        float froth=noise(vec2(q.x*47.,q.y*8.-time*6.));
        float run=noise(vec2(q.x*15.,q.y*4.-time*2.7));
        float foam=smoothstep(.37,.91,froth*.537+run*.63);
        float edge=smoothstep(.0,.154,min(q.x,1.-q.x)+.087*(run-.5));
        float mist=smoothstep(.774,1.,q.y);
        vec3 water=mix(vec3(.062,.321,.379),vec3(.96,1.1,1.19),foam*.81+.31*mist);
        gl_FragColor=vec4(water*light,edge*(.39+.45*foam+.13*mist));
      }`,
    transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true
  })
  const g=new T.PlaneGeometry(1,1,21,28)
  const p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i)-.5,t=1-uv.getY(i)
    const v=profile.getPointAt(t),size=1.634+.471*sin(t*9.6)+1.076*t*t
    p.setXYZ(i,v.x+u*size,v.y-.079*u+.042*sin(u*29),v.z+.1*sin(u*7.25+t*3.21))
  }
  g.computeVertexNormals()
  const water=new T.Mesh(g,mat)
  water.position.set(x,y,z)
  water.renderOrder=2
  water.name='紅葉の滝'
  w.scene.add(water)

  const spray=new T.ShaderMaterial({
    uniforms:mat.uniforms,depthWrite:false,transparent:true,
    vertexShader:`
      uniform float time;
      varying float alpha;
      varying vec2 v;
      void main(){
        v=uv-.5;
        vec4 site=instanceMatrix*vec4(0.,0.,0.,1.);
        float age=fract(time*.531+site.y);
        site.y=.064+age*.458;
        site.x+=age*(site.z+2.63)*.324;
        site.z+=age*.598;
        vec4 view=modelViewMatrix*site;
        view.xy+=position.xy*(.62+.641*age);
        alpha=sin(age*3.14159);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec2 v;
      uniform float light;
      void main(){
        float f=1.-smoothstep(.01,.498,length(v));
        gl_FragColor=vec4(vec3(.716,.934,1.04)*light,f*alpha*.141);
      }`
  })
  const fog=new T.InstancedMesh(new T.PlaneGeometry(),spray,54)
  fog.position.set(x,y,z)
  fog.renderOrder=3
  const matrix=new T.Matrix4(),rng=random(367)
  for(let i=0;i<fog.count;i++){
    fog.setMatrixAt(i,matrix.makeTranslation(.214+(rng()-.5)*2.51,rng(),-2.337+rng()*.755))
  }
  w.scene.add(fog)
  let last=-1
  w.tick(t=>{
    mat.uniforms.time.value=t
    mat.uniforms.light.value=1-w.night*.813
    if(abs(w.player.z-z)<25&&abs(w.player.x-x)<29&&t-last>.427){
      last=t
      const u=x+.29+.881*sin(t*9.166)
      w.ripple(u,z-1.91)
      w.burst(u,y+.007,z-1.919,'splash')
    }
  })
  w.sound('brook',x,y+.736,z-2.33,.917)
}

function spring(w:World,creek:Creek,y:number){
  const x=-9.86,z=creek(x)
  const rng=random(2678),c=new Craft(w)
  for(let j=0;j<36;j++){
    const u=x+(rng()-.5)*8.5,v=z-6.31+rng()*2.158,s=.779+rng()*1.101
    const h=1.8+1.554*cos((u-x)*.387)+rng()*.764
    boulder(c,u,y+h-2.169,v,s,2.46,s*.931,j)
  }
  for(const side of [-1,1])for(let i=0;i<34;i++){
    const distance=rng()*2.743+.93
    const u=x+distance*side,v=z-4.061+rng()*2.481
    const size=.355+rng()*.924
    const rise=Math.max(.07,1.292-.257*(v-z+4.37)-.421*distance+rng()*.491)
    boulder(c,u,y+rise-.441,v,size,size*.921,size*.887,i)
    if(i%3===0)fern(c,u,y+rise-.46+size*.719,v,.659+rng()*.469,i,0x91ae59)
  }
  w.wall(x,z-4.861,5.54,4.648)
  cascade(w,x,y,z)
}

function crossing(w:World,creek:Creek,y:number) {
  const c=new Craft(w), stone=w.mat('stone',0x989a92)
  const middle=-15.467
  const stones:[number,number,number][]=[]
  for(let i=-6;i<=6;i++){
    const x=middle+.429*sin(i*.824),z=creek(middle)+i*.827
    const h=Math.max(y+.134+.041*cos(i*5.436),w.height(x,z)+.042)
    c.column(stone,x,h-.609,z,.439+.038*cos(i*2.117),1.218,.902,9,[0,i*.46,0])
    stones.push([x,z,h])
  }
  w.walk((x,z)=>{
    if(abs(x-middle)>1.256||abs(z-46)>5.994)return
    for(const [u,v,h] of stones)if((x-u)**2+(z-v)**2<.345)return h
  },'stone')
}

export function mapleShape(){
  const s=new T.Shape()
  s.moveTo(0,-.83)
  for(let j=-3;j<=3;j++){
    const a=j*.628
    s.lineTo(.348*sin(a-.314),.348*cos(a-.314))
    s.lineTo(sin(a),cos(a))
  }
  s.lineTo(.078,-.83)
  s.closePath()
  return new T.ShapeGeometry(s)
}

function eddies(w:World,creek:Creek,y:number){
  const rng=random(3156),count=167
  const leaves=new T.InstancedMesh(mapleShape(),w.mat('plain'),count)
  const color=new T.Color(),matrix=new T.Matrix4(),vector=new T.Vector3(),angles=new T.Euler()
  const rows=Array.from({length:count},(_,i)=>{
    leaves.setColorAt(i,color.setHex([0xde4b12,0xdf281f,0xfea12d,0xff7129][i%4]))
    return {x:rng()*66,z:3.316*(rng()-.5),rate:.176+rng()*.374,s:.067+rng()*.093}
  })
  leaves.name='流れもみじ'
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage)
  leaves.frustumCulled=false
  leaves.receiveShadow=true
  w.scene.add(leaves)
  w.tick(t=>{
    leaves.visible=abs(w.player.z-48)<60
    if(!leaves.visible)return
    for(let i=0;i<rows.length;i++){
      const a=rows[i],x=-38+(a.x+t*a.rate)%66
      const z=creek(x)+a.z+.326*sin(t*.619+i*.621)
      const size=a.s*T.MathUtils.smoothstep(Math.min(x+38,28-x),0,2.386)
      matrix.makeRotationFromEuler(angles.set(-PI*.5+.13*sin(i+t*1.2),.09*cos(t*1.86+i),i+t*a.rate*.824))
      matrix.scale(vector.setScalar(size))
      matrix.setPosition(x,y+.041+.011*sin(t*1.939+i),z)
      leaves.setMatrixAt(i,matrix)
    }
    leaves.instanceMatrix.needsUpdate=true
  })
}

export function mapleCreek(w:World,creek:Creek,y:number,trail:Creek){
  const c=new Craft(w),rng=random(679)
  spring(w,creek,y)
  crossing(w,creek,y)
  eddies(w,creek,y)
  for(let i=0;i<141;i++){
    const x=-35+rng()*68,z=creek(x)+(i%2?-1:1)*(3.658+rng()*1.512)
    if(abs(x-trail(z))<2.365||abs(x+21.37)<1.706||abs(x+15.467)<1.166||x< -6&&x> -13&&z<46)continue
    fern(c,x,w.height(x,z),z,.783+rng()*.971,i,i%3?0x829e4d:0xb29739)
  }
  for(let i=0;i<52;i++){
    const x=-32+rng()*64,z=creek(x)+(i%2?-1:1)*(6.093+rng()*1.71)
    if(abs(x-trail(z))<3.85||abs(x+21.37)<2.158||abs(x+15.467)<1.791||abs(z-35.3)<1.934||abs(z-61.8)<1.854)continue
    w.tree(i%4===0&&abs(x+10)>7?'pine':'maple',x,w.height(x,z),z,6.321+rng()*5.545)
    w.block(x,z,.263)
  }
  for(const [x,z,a] of [[-4.5,39.127,.114],[-17.931,39.214,.369],[16.271,42.9,.177],
    [-12.866,52.692,3.228],[-1.846,55.54,3.21],[12.68,55.649,2.86]]){
    cedar(w,x,z,a,1.068,true)
  }
  // Lanterns hang from the torii at the second crossing.
  for(const s of [-1,1])paperLantern(w,-21.37+s*1.554,10.597,35.376,.576)
}
