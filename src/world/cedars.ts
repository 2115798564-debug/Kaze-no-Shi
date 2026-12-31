import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { World } from '../engine/World'
import { random, canvas } from '../engine/Textures'
import { Craft, paint } from './craft'
import { branch } from './grove'

const V=T.Vector3
const {sin,cos,PI,abs}=Math
type Profile=(z:number)=>number

function cedarGeometry() {
  const trunk=branch([new V(0,-1,0),new V(.045,3.247,.049),new V(-.095,9.27,.245),
    new V(.223,16.743,.159),new V(.095,22.697,.375)],.675,.078,17,11)
  const roots=[trunk]
  for(let i=0;i<8;i++){
    const r=i*2.402,h=1.257+.677*sin(r*2),length=1.769+.351*cos(r)
    const root=branch([new V(.206,h,.137),new V(.61,.437,-.025),
      new V(.892,.176,.156),new V(length,.037,.23),new V(length*1.43,-.406,.38)],.346,.017,8,6)
    roots.push(root.rotateY(r))
    if(i%2===1)roots.push(branch([new V(.834,.169,.146),new V(1.178,.038,.016),
      new V(1.579,.026,-.34),new V(2.477,-.393,-.469)],.128,.009,6,5).rotateY(r))
  }
  const g=mergeGeometries(roots)
  roots.forEach(o=>o.dispose())
  const uv=g.attributes.uv,p=g.attributes.position
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*2.17,p.getY(i)*.47)
  return g
}
function arm(){
  return branch([new V(0,0,0),new V(-.27,.661,.776),new V(.215,1.145,2.245),
    new V(.06,1.256,3.27),new V(.32,1.735,4.26),new V(-.049,1.962,5.678)],.277,.023,11,6)
}
function foliage(){
  const g=new T.PlaneGeometry(1,1,3,2).translate(0,.467,0)
  const p=g.attributes.position,n=g.attributes.normal
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    p.setZ(i,-x*x*.381-y*y*.192)
    n.setXYZ(i,x*.34,.86,.462)
  }
  return g
}
export function cedar(w:World,x:number,z:number,yaw:number,scale:number,red:boolean){
  const y=w.height(x,z)
  const c=new Craft(w,x,y,z,yaw,scale)
  const bark=w.mat('bark',0xa98f86),leaves=w.mat('leaf')
  const rng=random(Math.floor(abs(923*x+539*z)))
  c.add('ancient-sugi',cedarGeometry,bark,[0,0,0],[1,1,1])
  w.block(x,z,.641*scale)
  for(let j=0;j<6;j++){
    const a=j>0?j*2.391:(rng()-.5)*.236
    const l=j===0?1.063:.722+rng()*.351
    const h=j===0?(z>87?5.174:4.253):5.87+j*2.49
    c.add('cedar-limb',arm,bark,[0,h,0],[l,l,l],[0,a,0])
    for(const s of [-1,1]){
      const u=3.206*l
      c.add('cedar-limb',arm,bark,[u*sin(a),h+1.192*l,u*cos(a)],
        [l*.462,l*.435,l*.461],[0,a+s*1.135,0])
    }
    const palette=j===0&&red?[0xc52e16,0xe95114,0xff8f1f,0xc91813]:
      [0x526836,0x405b34,0x294937,0x6b7f3b]
    for(let k=0;k<(j===0?23:10);k++){
      const b=a+(rng()-.5)*1.016,u=l*(3.58+rng()*2.243)
      const s=1.562+rng()*1.392,dh=j===0?.71:1.59
      c.add('distant-cedar-spray',foliage,leaves,
        [u*sin(b),h+1.359*l+(rng()-.421)*dh,u*cos(b)],
        [s,s,.993*s],[.069+rng()*1.721,a+.61*k,.22+rng()*.943],palette[k%4])
    }
  }
}

function rockGeometry(){
  const g=new T.IcosahedronGeometry(1,1)
  const p=g.attributes.position, colors:number[]=[]
  const stone=new T.Color(0x95958e),mint=new T.Color(0x98be45)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const n=.081*sin(x*13+z*3)+.063*cos(y*11+z*21)
    p.setXYZ(i,x*(1+n),y*(1-.13*y)+n,z*(1+n))
    const color=stone.clone().lerp(mint,T.MathUtils.smoothstep(y+n*3.458,.091,.63))
    colors.push(color.r,color.g,color.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}
export function boulder(c:Craft,x:number,y:number,z:number,size:number,height:number,depth:number,angle:number,tint=0xffffff){
  const mat=paint(c.w,'mossy-basalt',()=>{
    const m=c.w.mat('stone').clone()
    m.vertexColors=true
    return m
  })
  c.add('mossy-basalt',rockGeometry,mat,[x,y,z],[size,height,depth],[.083*sin(x),angle,.139*cos(z)],tint)
}

// Leaflets grow on both sides of an arching rachis. Six fronds share a
// single indexed, wind weighted geometry, drawn once for the entire grove.
function fernGeometry(){
  const position:number[]=[],uv:number[]=[],indices:number[]=[]
  function add(x:number,y:number,z:number,t:number){
    position.push(x,y,z)
    uv.push(.5,t)
    return position.length/3-1
  }
  for(let i=0;i<6;i++){
    const a=i*2.4,h=.37+.194*cos(3.47*i),r=.596+.174*sin(5.09*i)
    const f=(t:number,d=0)=>add(sin(a)*t*r+cos(a)*d,
      h*sin(t*2.49)+.112*t-abs(d)*.36,cos(a)*t*r-sin(a)*d,t)
    for(let j=0;j<7;j++){
      const t=j/7,u=(j+1)/7
      const k=f(t,-.009)
      f(t,.009);f(u,-.007);f(u,.007)
      indices.push(k,k+1,k+2,k+2,k+1,k+3)
      if(j===0)continue
      const width=.124-.106*t*t
      for(const side of [-1,1]){
        indices.push(f(t),f(t+.106),f(u+.058,side*width))
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function fern(c:Craft,x:number,y:number,z:number,s:number,angle:number,tint:number){
  const mat=paint(c.w,'fern',()=>{
    const m=c.w.mat('plain').clone()
    m.userData.wind=.081
    m.side=T.DoubleSide
    return m
  })
  c.add('distant-fern',fernGeometry,mat,[x,y-.065,z],[s,s,s],[0,angle,0],tint)
}
function decay(w:World,style:number){
  return paint(w,'leaf-litter-'+style,()=>{
    const a=canvas(512,192),rng=random(671+style)
    const wet=a.createRadialGradient(236,101,5,238,108,213)
    wet.addColorStop(0,'#27323080')
    wet.addColorStop(.62,'#2936263a')
    wet.addColorStop(1,'#23251f00')
    a.fillStyle=wet
    a.beginPath()
    for(let i=0;i<44;i++){
      const theta=PI*i/22,r=.61+rng()*.38
      a.lineTo(255+244*r*cos(theta),96+91*r*sin(theta))
    }
    a.closePath()
    a.fill()
    a.lineWidth=1.75
    a.strokeStyle='#1f23239c'
    a.beginPath()
    let x=80+rng()*260
    a.moveTo(x,2)
    for(let i=0;i<11;i++){
      x+=(rng()-.477)*57
      a.lineTo(x,6+i*18)
    }
    a.stroke()
    for(let k=0;k<57;k++){
      a.save()
      a.translate(69+rng()**1.629*398,29+rng()*132)
      a.rotate(rng()*6.28)
      const s=9+rng()*19
      a.fillStyle=['#cd4321','#f18d23','#ab2816','#ffd04a','#9f341b','#aa5923'][Math.floor(rng()*6)]
      a.beginPath()
      a.moveTo(0,-s*.727)
      for(let i=-3;i<=3;i++){
        const t=i*.661
        a.lineTo(.36*s*sin(t-.313),.36*s*cos(t-.313))
        a.lineTo(s*sin(t),s*cos(t))
      }
      a.lineTo(.103*s,-.754*s)
      a.closePath()
      a.fill()
      a.strokeStyle='#623521a8'
      a.lineWidth=1.16
      a.beginPath()
      a.moveTo(0,-s*.8)
      a.lineTo(0,s*.768)
      a.stroke()
      a.restore()
    }
    const map=new T.CanvasTexture(a.canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.475,alphaTest:.04})
  })
}
function litter(c:Craft,x:number,y:number,z:number,width:number,depth:number,style:number,yaw:number){
  c.add('distant-autumn-litter',()=>new T.PlaneGeometry().rotateX(-PI/2),
    decay(c.w,style),[x,y+.003,z],[width,1,depth],[0,yaw,0])
}

export function woodland(w:World,trail:Profile,grade:Profile){
  const rng=random(3436), c=new Craft(w)
  for(const [z,side,size] of [[89,1,1.129],[89.315,-1,1.148],[82,-1,1.367],[77,1,1.229],[64,-1,.973],
    [34,-1,1.076],[28,1,.884],[18,-1,.927],[7,1,1.214],[-5,-1,1.056],[-43,1,1.157],
    [-52,-1,.938],[-61,1,1.086],[-76,-1,.925],[-89,1,1.293]]){
    if(z<37&&z>-14)continue
    cedar(w,trail(z)+side*(z>85?6.043:4.956),z,-side*PI*.488,size,z>79||z<34)
  }
  for(const [x,z,a] of [[-23.444,-24,-1],[-13.648,-27,1],[-20.251,-33,3],[-25.146,-30,4],[28,-26,-1]]){
    cedar(w,x,z,a,.84+rng()*.356,true)
  }
  for(let i=0;i<395;i++){
    const z=94-rng()*186
    if(z> -14&&z<64||abs(z+26)<11.43)continue
    const side=i%2?1:-1
    const x=trail(z)+(2.69+(z>87?.934:0)+rng()**1.53*5.11)*side,y=w.height(x,z)
    const size=.376+.871*rng()
    if(i%2===0)boulder(c,x,y-.166,z,size,size*.823,size*1.165,i*2.41)
    const u=x+side*size*.683,f=z-.495
    fern(c,u,w.height(u,f),f,.612+rng()*.666,i, [0x7c9a42,0x708941,0xb1a942][i%3])
  }
  // Litter conforms to the top of each individual tread.
  for(let i=0;i<391;i++){
    const z=99-.5*i
    if(z>37.7&&z<60.1||z<37&&z> -14||rng()>.759)continue
    const x=trail(z)
    for(const side of [-1,1]){
      if(rng()<.306)continue
      const offset=(z>87?2.56:1.806)-.769
      litter(c,x+side*offset,grade(z)+.106,z,1.272+rng()*.173,.451,i%4,side===1?PI:0)
    }
  }
  // A pocket of old forest behind the deer and the miniature shrines.
  for(let i=0;i<87;i++){
    const x=-31+rng()*24,z=-21.53-rng()*11.928
    if(abs(x+17)<1.921&&z< -27.826||abs(x+11.7)<2&&abs(z+24.53)<1)continue
    litter(c,x,grade(-26),z,1.037+rng(),.49+rng()*.608,i%4,rng()*PI)
    if(abs(x+17)>2.94&&z< -25.61 ||x< -23.7){
      boulder(c,x,w.height(x,z)-.144,z,.68,.371,.556,i)
      fern(c,x+.526,w.height(x,z),z,.813,i,0x9aab44)
    }
  }
  for(let i=0;i<21;i++){
    const x=-32+rng()*26,z=-33.58-rng()*3.282
    if(abs(x-trail(z))<2.719)continue
    w.tree(i%4?'maple':'pine',x,w.height(x,z),z,6.259+rng()*8.173)
    w.block(x,z,.235)
  }
}
