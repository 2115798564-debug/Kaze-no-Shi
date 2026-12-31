import * as T from 'three'
import { branch } from './grove'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { World } from '../engine/World'
import { canvas } from '../engine/Textures'

const {sin,cos,PI} = Math
const {damp,clamp,smoothstep} = T.MathUtils
const V=T.Vector3
type Rib=[number,number,number,number]

// A sequence of elliptical cross sections defines the flank, shoulders and jaw.
function loft(ribs:Rib[],sides=22) {
  const positions:number[]=[],uv:number[]=[],triangles:number[]=[]
  for(let i=0;i<ribs.length;i++) {
    const [z,y,rx,ry]=ribs[i]
    for(let k=0;k<=sides;k++) {
      const a=k*2*PI/sides
      positions.push(sin(a)*rx,y-cos(a)*ry,z)
      uv.push(i/(ribs.length-1),k/sides)
      if(i && k) {
        const right=i*(sides+1)+k,left=right-sides-1
        triangles.push(left-1,left,right-1,right-1,left,right)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(triangles);g.computeVertexNormals()
  return g
}

function spotted(w:World) {
  const c=canvas(512)
  const f=c.createLinearGradient(0,0,0,512)
  for(const [u,s] of [[0,'#fae5ba'],[.104,'#efe1b2'],[.21,'#ca8659'],[.42,'#ad5933'],[.5,'#754323'],
    [.58,'#ad5933'],[.79,'#ca8659'],[.896,'#efe1b2'],[1,'#fae5ba']] as const) f.addColorStop(u,s)
  c.fillStyle=f;c.fillRect(0,0,512,512)
  c.fillStyle='#fff4d4'
  for(const s of [-1,1]) for(let r=0;r<4;r++) for(let k=0;k<11;k++) {
    const x=66+34*k+w.rng()*18, y=256+s*(36+r*25+w.rng()*16)
    c.globalAlpha=.52+w.rng()*.46
    c.beginPath()
    c.ellipse(x,y,4+w.rng()*5,3.8+w.rng()*3,.37*w.rng(),0,2*PI)
    c.fill()
  }
  const map=new T.CanvasTexture(c.canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map,roughness:.94})
}

export function deer(w: World,x:number,y:number,z:number) {
  const root=new T.Group()
  root.name='日本鹿'
  root.position.set(x,y,z)
  w.scene.add(root)
  const mesh=(group:T.Group,g:T.BufferGeometry,m:T.Material)=>{
    const obj=new T.Mesh(g,m)
    obj.castShadow=obj.receiveShadow=true
    group.add(obj)
    return obj
  }
  const fur=w.mat('plain',0xb57443), ivory=w.mat('plain',0xf6dfbb),dark=w.mat('plain',0x362220)
  const body=mesh(root,loft([
    [-.545,.691,.008,.012],[-.518,.707,.114,.147],[-.426,.702,.177,.217],
    [-.271,.693,.194,.223],[-.059,.659,.199,.231],[.143,.661,.194,.226],
    [.271,.698,.16,.206],[.354,.718,.114,.155],[.396,.742,.032,.053],[.402,.758,.002,.002]
  ]),spotted(w))
  const neck=mesh(root,branch([new V(0,.721,.196),new V(0,.886,.324),
    new V(0,1.158,.418)],.127,.074,9,14),fur)
  const tail=mesh(root,loft([[-.214,-.094,.001,.002],[-.172,-.097,.054,.032],[-.094,-.053,.078,.061],
    [0,0,.012,.014]]),ivory)
  tail.position.set(0,.82,-.433)
  const head=new T.Group()
  head.position.set(0,1.117,.41)
  root.add(head)
  mesh(head,loft([[-.129,.041,.001,.001],[-.089,.058,.079,.099],[-.035,.058,.104,.124],
    [.04,.042,.096,.103],[.106,.019,.078,.083],[.188,-.013,.062,.057],[.233,-.015,.034,.033],
    [.237,-.011,.01,.011]]),fur)
  mesh(head,loft([[.042,-.032,.012,.01],[.123,-.04,.063,.041],[.193,-.048,.058,.03],[.241,-.041,.003,.003]]),ivory)
  mesh(head,loft([[.194,-.003,.012,.003],[.218,-.007,.056,.035],[.242,-.012,.038,.024],[.254,-.014,.002,.002]]),dark)
  const ears:T.Group[]=[],eyes:T.Mesh[]=[],legs:T.Group[]=[]
  const antlers:T.BufferGeometry[]=[]
  const glossy=new T.MeshStandardMaterial({color:0x221819,roughness:.24})
  for(const s of [-1,1]){
    const ear=new T.Group()
    ears.push(ear)
    ear.position.set(.086*s,.119,-.049)
    ear.rotation.set(-.885,s*1.5,-s*.15)
    const blade=loft([[0,0,.019,.023],[.067,.002,.048,.033],[.131,0,.053,.027],[.194,0,.027,.016],[.234,0,.001,.001]],14)
    mesh(ear,blade,fur)
    mesh(ear,blade.clone().scale(.63,.53,.84).translate(0,-.022,.018),ivory)
    head.add(ear)
    const eye=mesh(head,new T.SphereGeometry(.021,12,9).scale(.62,1.02,1.42),glossy)
    eye.position.set(.091*s,.063,.064)
    eye.rotation.y=.46*s;eyes.push(eye)
    const glint=mesh(head,new T.SphereGeometry(.0053,6,5),ivory)
    glint.position.set(.102*s,.072,.076)
    const fork=(p:number[][],r:number)=>antlers.push(branch(p.map(([u,v,q])=>new V(s*u,v,q)),r,.0025,7,6))
    fork([[.055,.12,-.006],[.076,.214,-.063],[.172,.338,-.122],[.152,.524,-.168]],.022)
    fork([[.083,.231,-.076],[.118,.303,.002],[.114,.351,.098]],.014)
    fork([[.174,.35,-.13],[.206,.402,-.087],[.243,.46,-.023]],.013)
    for(const back of [false,true]){
      const leg=new T.Group()
      legs.push(leg)
      leg.position.set(.11*s,.633,back?-.34:.23)
      const bend=back?-.112:.023
      mesh(leg,branch([new V(),new V(0,-.175,back?.052:0),
        new V(0,-.307,bend),new V(0,-.56,bend*.51)],back?.088:.054,.018,10,9),fur)
      mesh(leg,branch([new V(0,-.528,bend*.57),new V(0,-.593,bend*.51),
        new V(0,-.61,bend*.51+.041)],.021,.03,5,7),dark)
      root.add(leg)
    }
  }
  mesh(head,mergeGeometries(antlers),w.mat('plain',0x946849))
  antlers.forEach(g=>g.dispose())
  const home=new V(x,y,z),away=new V(),trial=new V()
  let startled=0,calm=0,shuffle=0,lastCall=-12
  const target=w.interact(x,y+1.07,z,'向小鹿鞠躬',()=>{
    calm=3.15
    w.sound('deer',root.position.x,root.position.y+1,root.position.z,.51)
    w.notify('它也轻轻点了点头。')
  },2.71)
  w.tick((t,dt)=>{
    const p=root.position
    away.subVectors(w.player,p);away.y=0
    const dist=away.length()
    if(w.running && dist<5.43) {
      startled=1.45
      if(t-lastCall>5.36){
        w.sound('deer',p.x,p.y+1,p.z,.38)
        lastCall=t
      }
    }
    const attention=1-smoothstep(dist,3.5,w.crouch?10:7.66)
    const bearing=Math.atan2(away.x,away.z)
    const turn=bearing-root.rotation.y
    root.rotation.y+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-3*attention*dt))
    const motion=Math.min(dt,.096)
    if(startled>0) {
      trial.copy(p).addScaledVector(away.normalize(),-1.4*motion*smoothstep(startled,0,.52))
      if(trial.distanceTo(home)<3.15 && Math.abs(w.height(trial.x,trial.z)-p.y)<.18) p.copy(trial)
    } else if(dist>3.24) p.lerp(home,1-Math.exp(-.69*motion))
    p.y=w.floor(p.x,p.z)
    target.set(p.x,p.y+1.07,p.z)
    const gait=Math.max(smoothstep(startled,0,.36),dist>3.24?Math.min(1,p.distanceTo(home)):0)
    shuffle+=motion*6.39
    legs.forEach((leg,i)=>{leg.rotation.x=sin(shuffle+(i===1||i===2?PI:0))*.316*gait})
    const nod=calm>0?.45*sin(calm*3.989)**2*Math.min(1,calm):0
    const incline=Math.atan2(w.player.y-p.y-1.165,Math.max(.8,dist))
    head.rotation.y=attention*clamp(Math.atan2(sin(turn),cos(turn)),-.68,.68)
    head.rotation.x=damp(head.rotation.x,(1-attention)*(.55+.19*sin(t))-.7*incline*attention+nod,6,dt)
    neck.rotation.z=.01*sin(t*1.37)
    body.scale.y=1+.005*sin(t*2.7)
    ears.forEach((ear,i)=>{ear.rotation.x=-.85+.122*sin(t*3+i)+.22*Math.max(0,sin(t*1.49+i))**16*sin(t*17)})
    for(const eye of eyes) eye.scale.y=1-.97*Math.max(0,cos(t*1.46))**124
    tail.rotation.y=.24*sin(t*4.9)
    startled=Math.max(0,startled-dt)
    calm=Math.max(0,calm-dt)
  })
}
