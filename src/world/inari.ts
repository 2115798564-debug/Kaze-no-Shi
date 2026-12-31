import * as T from 'three'
import type {World} from '../engine/World'
import {canvas,random} from '../engine/Textures'
import {Craft,paint} from './craft'
import {dedication,kitsune,hokora} from './sanctuary'
import {paperLantern,stoneLantern,torii} from './shrine'
import {shide} from './temple'
import {boulder,cedar,fern} from './cedars'
import {mapleShape} from './mapleCreek'

type Profile=(z:number)=>number
const {sin,cos,abs,PI}=Math
const {smoothstep}=T.MathUtils
const charcoal=0x34323b, red=0xb83623, gold=0xc49a56
const routeZ=12

// The two tunnels part at a level court on the far bank, then converge on
// the upper sanctuary. All terrain, paving and gate placement use this curve.
export const spread=(z:number)=>2.946*smoothstep(z,-14,-7)*(1-smoothstep(z,29.86,36.7))
export const pass=(z:number)=>z<37&&z>-14
export const clearing=(x:number,z:number)=>smoothstep(x,.124,2.914)*(1-smoothstep(x,11.45,15.67))
  *(1-smoothstep(abs(z-routeZ),4.368,7.538))
const offset=(z:number)=>Math.max(spread(z),1.145)
export const forkEdge=(z:number)=>pass(z)?offset(z)+1.143:1.835

function prayerStone(w:World,x:number,y:number,z:number,scale:number,heading:number,word:number){
  const c=new Craft(w,x,y,z,heading,scale),stone=w.mat('stone')
  const writing=paint(w,'prayer-stone-'+word,()=>{
    const a=canvas(128,512)
    a.textAlign='center';a.textBaseline='middle'
    a.fillStyle='#413d38';a.font='bold 84px serif'
    const phrase=['奉納','家内安全','商売繁昌','道中安全','五穀豊穣'][word]
    for(let k=0;k<phrase.length;k++)a.fillText(phrase[k],64,252+(k-(phrase.length-1)*.5)*106)
    const map=new T.CanvasTexture(a.canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
    return new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.95})
  })
  c.box(stone,0,.037,0,.622,.353,.53,undefined,0x757958)
  c.box(stone,0,.282,0,.498,.154,.42,undefined,0xb6b8a1)
  c.box(stone,0,.949,0,.388,1.23,.286,undefined,0xb3b19a)
  c.add('stone-script',()=>new T.PlaneGeometry(),writing,[0,.95,.145],[.264,1.057,1])
  c.column(stone,0,1.642,0,.243,.169,.25,4,[0,PI/4,0],0x90a05f)
  w.block(x,z,.249*scale)
}

function fork(w:World,trail:Profile,grade:Profile) {
  const rng=random(6583), c=new Craft(w)
  const stone=w.mat('stone',0xe6dece,1.386,.684)
  for(let i=1;i<102;i++){
    const z=37-i*.5,center=trail(z),a=offset(z)
    for(const side of [-1,1]){
      const x=center+a*side,y=grade(z)+.108
      const joint=.309*sin(i*1.364+side)
      const height=.509+.009*sin(3.62*i)
      for(const s of [-1,1]){
        const end=s*1.145
        c.box(stone,x+(joint+end)*.5,y-height*.5,z,abs(joint-end)-.007,height,.494,
          undefined,[0xeadfcf,0xf6e0ca,0xfaf2da,0xe7edd6][(i+side+4)%4])
      }
      for(let k=0;k<5;k++){
        const sz=.049+rng()*.079
        c.add('momiji',mapleShape,[0xbd2815,0xf28f29,0xf4872b,0xdf3817][k%4],
          [x+(k%2?1:-1)*(1.103-rng()**2*.844),y+.007+rng()*.007,z+(rng()-.5)*.288],
          [sz,sz,1],[-PI*.5,0,rng()*PI*2])
      }
      if(a>2.164&&i%3===1&&!(side>0&&abs(z-routeZ)<1.85)){
        const d=side*(a+1.82+rng()*.613)+center
        boulder(c,d,w.height(d,z)-.177,z,.448+rng()*.328,.534+rng()*.542,.864,rng()*PI)
        fern(c,d-side*.513,w.height(d,z),z,.63+rng()*.49,i,0x91a348)
      }
      if(i%7===2)w.seat(x+side*.439,y+.039,z,trail(z+8)+side*offset(z+8),grade(z+8)+1.334,z+8,1.33)
    }
    if(a>2.435){
      const d=center+.396*sin(i*2.01)
      fern(c,d,w.height(d,z),z,.642+rng()*.4,i,0x96a254)
      if(i%4===3)boulder(c,center,w.height(center,z)-.19,z,.748,.507+rng()*.403,.87,rng()*PI)
    }
  }
  w.walk((x,z)=>z<36.75&&z>=-13.75&&abs(abs(x-trail(z))-offset(z))<1.16?grade(z)+.108:undefined,'stone')
  // Interleaving keeps bracket ends and the upturned lintels of the two
  // rows independent even where the curved paths run close together.
  for(const s of [-1,1]){
    for(let i=0;i<30;i++){
      const z=29.83-i*1.244-(s>0?.193:0)
      if(s>0&&abs(z-routeZ)<1.737)continue
      const x=trail(z)+s*spread(z),yaw=Math.atan(trail(z+.5)-trail(z-.5))
      const k=101+i+(s>0?31:0),major=i===0||i===29
      const scale=major?.735:.667+.037*cos(2.26*k)
      const y=grade(z)+.093
      torii(w,x,y,z,yaw,scale,!major&&k%19===0)
      const frame=new Craft(w,x,y,z,yaw,scale)
      dedication(frame,k)
      if(major)shide(frame,3.067,.193,1.893)
      if(major||i%4===2)paperLantern(w,...frame.point(s*1.498,3.395,.127),scale*.642)
    }
  }
  const x=trail(30.85)
  stoneLantern(w,x,grade(30.85),30.85,.827)
  for(const [z,s,h] of [[27,1,.824],[26,-1,.639],[20,1,.987],[18,-1,.71],[10,-1,.858],[2,1,.791],[-4,-1,.952]]){
    const px=trail(z)+s*.501
    prayerStone(w,px,w.height(px,z),z,h,s*.932,Math.floor(z+10)%5)
  }
  for(const s of [-1,1]){
    const x=trail(31.59)+s*4.769
    kitsune(w,x,w.height(x,31.59),31.59,s,.718)
    const z=25.713,u=trail(z)+s*7.967
    cedar(w,u,z,-s*PI*.5,1.073,true)
  }
}

function foxFace(variant:number){
  const a=canvas(256),rng=random(446+variant)
  a.fillStyle=['#f8d597','#eebd83','#fff0c8','#f5c692'][variant];a.fillRect(0,0,256,256)
  for(let i=0;i<108;i++){
    a.fillStyle=i%2?'#7f472311':'#ffefbe44'
    a.fillRect(0,rng()*256,256,.7+rng()*2.1)
  }
  a.lineCap='round'
  for(const side of [-1,1]){
    a.save();a.translate(128,0);a.scale(side,1)
    a.fillStyle='#b14635'
    a.beginPath();a.moveTo(52,86);a.lineTo(96,41);a.lineTo(92,98);a.fill()
    a.strokeStyle='#4c312e';a.lineWidth=9
    a.beginPath();a.moveTo(24,138);a.quadraticCurveTo(52,variant%2?107:154,74,125);a.stroke()
    a.strokeStyle='#bd422b';a.lineWidth=5
    for(let k=0;k<3;k++){
      a.beginPath();a.moveTo(59,156+k*7);a.lineTo(84,147+k*8);a.stroke()
    }
    a.strokeStyle='#45302a';a.lineWidth=4
    a.beginPath();a.moveTo(0,183);a.quadraticCurveTo(12,204,27,187);a.stroke()
    a.restore()
  }
  a.fillStyle='#583531';a.beginPath();a.ellipse(128,179,12,7,0,0,2*PI);a.fill()
  a.fillStyle='#af3326';a.font='bold 36px serif';a.textAlign='center'
  a.fillText(['福','寿','縁','夢'][variant],128,112)
  const map=new T.CanvasTexture(a.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide});mat.userData.wind=-.026
  return mat
}

function plaque(){
  const p=new T.Shape()
  p.moveTo(0,-.316)
  for(const [x,y] of [[-.137,-.207],[-.133,-.014],[-.04,-.083],[.04,-.083],[.133,-.014],[.137,-.207]])p.lineTo(x,y)
  p.closePath()
  const g=new T.ExtrudeGeometry(p,{depth:.024,bevelSegments:1,bevelThickness:.003,bevelSize:.003})
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/.316,1+uv.getY(i)/.327)
  return g
}

function rack(w:World,x:number,y:number,z:number,yaw:number){
  const c=new Craft(w,x,y,z,yaw),rng=random(542),oak=w.mat('wood',0xb98556)
  for(const s of [-1,1]){
    c.box(oak,s*1.473,1.103,0,.128,2.342,.129)
    c.box(w.mat('stone'),s*1.473,.086,0,.351,.291,.354)
    c.box(w.mat('tile'),0,2.343,s*.278,3.558,.103,.64,[s*.391,0,0])
    c.box(oak,0,2.185,s*.533,3.597,.101,.086)
    c.box(red,s*1.474,1.784,0,.146,.114,.147)
  }
  for(let i=-7;i<=7;i++)c.box(oak,i*.228,2.164,0,.084,.062,1.081)
  c.box(charcoal,0,2.497,0,3.683,.112,.132)
  for(let row=0;row<4;row++){
    const h=2.017-row*.434
    c.box(oak,0,h,0,3.198,.083,.116)
    for(let j=-3;j<=3;j++){
      if(rng()<.104)continue
      const q=j*.374,r=.092+rng()*.028
      c.column(gold,q,h,.095,.017,.174,1,7,[PI*.5,0,0])
      for(const s of [-1,1])c.beam(red,[q,h+.012,.149],[q+s*.062,h-r-.048,.137],.008)
      const k=(3+j+row)%4
      c.add('fox-votive',plaque,paint(w,'fox-votive-'+k,()=>foxFace(k)),
        [q,h-r,.118],[1,1,1],[-.067,0,(rng()-.5)*.22])
    }
  }
  w.wall(x,z,3.15,.317,yaw)
  const notes=['一切顺心，山风替你收下了。','愿明天是散步的好日子。','离开这片树林时，请带一片红叶回家。']
  let n=0
  const point=c.point(0,1.298,.29)
  w.interact(...point,'挂上狐面绘马',()=>{
    w.sound('chime',...point,.48);w.burst(...point,'gold')
    w.notify(notes[n++%notes.length])
  },2.075)
}

function sideShrine(w:World,grade:Profile){
  const y=grade(routeZ), c=new Craft(w),rng=random(666)
  const slate=w.mat('stone',0xe4e1df),oak=w.mat('wood',0x804a2f)
  const toriiX=2.126,toriiZ=routeZ+.17
  torii(w,toriiX,y+.061,toriiZ,-PI/2,.809,true)
  const gate=new Craft(w,toriiX,y+.061,toriiZ,-PI/2,.809)
  shide(gate,3.04,.144,1.936)
  for(const s of [-1,1])paperLantern(w,...gate.point(s*1.56,3.414,.131),.589)
  for(let i=0;i<=13;i++){
    const x=-1.527+i*.688,z=routeZ+.351*sin(i*.309),h=w.height(x,z)
    c.add('votive-paving',()=>new T.CylinderGeometry(.91,1,.401,9),slate,[x,h-.099,z],
      [.383,.996,.521+.078*sin(i*2.38)],[0,rng()*.174,0],i%2?0xc6c4ab:0xb6b896)
  }
  w.walk((x,z)=>x>=-1.77&&x<7.81&&abs(z-routeZ-.351*sin((x+1.527)*.45))<.659?w.height(x,z)+.094:undefined,'stone')
  c.box(w.mat('gravel',0xe5d1ad,3,2),7.227,y-.122,11.893,7.783,.36,7.02)
  w.walk((x,z)=>abs(x-7.227)<3.888&&abs(z-11.893)<3.51?y+.063:undefined,'stone')
  hokora(w,8.89,y+.064,9.991,1.35,-.435)
  const shrine=new Craft(w,8.89,y+.064,9.991,-.435,1.35)
  for(const side of [-1,1]){
    shrine.box(oak,side*.969,1.826,.627,.079,.108,.76)
    paperLantern(w,...shrine.point(side*.969,1.771,.93),.586)
    shrine.box(0x87422c,side*.657,1.339,-.12,.086,1.208,.848)
    for(let i=-3;i<=3;i++)shrine.box(0xc94b2b,side*.711,1.369,-.12+i*.121,.041,1.237,.061)
    shrine.box(oak,side*.724,1.354,-.12,.05,.045,.896)
  }
  rack(w,4.989,y+.057,9.328,.188)
  kitsune(w,7.137,y+.058,10.412,-1,.531)
  kitsune(w,10.335,y+.058,11.794,1,.571)
  stoneLantern(w,3.65,y+.053,13.441,.816)
  for(let i=0;i<6;i++)prayerStone(w,10.589-.074*i,y+.057,12.549+i*.526,.85+.29*sin(i*4.2),-1.24,i%5)
  for(let i=0;i<9;i++){
    const x=3.626+i*.884,z=7.681+.218*sin(i*2.13)
    boulder(c,x,w.height(x,z)-.17,z,.615,.503+.31*sin(i),.618,i*.927)
    fern(c,x,w.height(x,z),z+.377,.749,i,0x88aa57)
  }
  for(const [x,z] of [[7.2,7.136],[13.14,10.203],[6.17,16.92],[10.34,16.918]])w.tree('maple',x,w.height(x,z),z,5.884)
  for(const side of [-1,1]){
    const x=7.451+side*.837
    c.box(oak,x,y+.281,14.483,.139,.512,.328)
    c.box(slate,x,y+.079,14.483,.269,.203,.431)
  }
  for(let i=-1;i<=1;i++)c.box(oak,7.451,y+.529,14.483+.147*i,2.378,.094,.141)
  w.seat(7.451,y+.577,14.483,8.536,y+1.739,10.41,1.815)
  for(const [x,z,a] of [[4.512,6.328,0],[10.215,6.611,.083],[13.331,13.583,-1.735],[4.732,17.223,2.982]]){
    cedar(w,x,z,a,.864+.354*rng(),true)
  }
  for(let i=0;i<60;i++){
    const x=1.5+rng()*11.83,z=7+rng()*10
    if(x>2.843&&x<11.538&&z>8.13&&z<15.7||abs(z-routeZ)<1.379)continue
    const h=w.height(x,z)
    fern(c,x,h,z,.569+rng()*.692,rng()*PI,0x7b9348)
    if(i%2===0)boulder(c,x,h-.135,z,.716,.398+.424*rng(),.543,rng()*PI)
  }
  for(let i=0;i<81;i++){
    const x=3.43+rng()*7.549,z=8.47+rng()*6.931,h=.038+rng()*.083
    c.add('momiji',mapleShape,i%2?0xc14412:0xf79928,[x,y+.067,z],[h,h,1],[-PI*.5,0,rng()*2*PI])
  }
  w.animal('firefly',5.31,y+.451,12.597,3.891)
}

export function inariPass(w:World,trail:Profile,grade:Profile){
  fork(w,trail,grade)
  sideShrine(w,grade)
  for(const side of [-1,1]){
    for(const [i,z] of [88.21,87.69,86.827,85.94,85.25].entries()){
      const x=trail(z)+side*(3.864+.278*cos(i*.825))
      prayerStone(w,x,w.height(x,z),z,[.91,1.121,1.384,.956,1.242][i],-side*.755,i)
    }
  }
}
