import * as T from 'three'
import type {World} from '../engine/World'
import {Craft,lamp} from './craft'
import {Enamel} from './visitors'
import {illustrated,glow,type XYZ} from './railKit'
import {utilityLine} from './rail'
import {west} from './seasideDrive'
import {bicycle} from './seasideGarage'

const {sin,cos,abs,PI}=Math
const steel=0x667079,coal=0x2c383e,zinc=0xccd6cf,safety=0xfeb627,ivory=0xfff6de
const east=PI/2
const incline=(w:World,x:number)=>Math.atan2(w.height(x+.5,west)-w.height(x-.5,west),1)

function barriers(w:World,grade:number){
  const c=new Craft(w,0,grade,west)
  const sleepers=w.mat('wood',0x786453,3,1)
  for(let i=-8;i<=8;i++){
    c.box(sleepers,0,.147,i*.219,.929,.062,.215)
    for(const s of [-1,1])c.box(sleepers,s*1.51,.147,i*.219,1.771,.062,.215)
  }
  w.walk((x,z)=>abs(x)<2.367&&abs(z-west)<1.864?grade+.178:undefined,'wood')
  const lamps=[glow(0xe21411),glow(0xe21411)]
  const label=illustrated(512,172,d=>{
    d.fillStyle='#384553';d.fillRect(0,0,512,172)
    d.strokeStyle='#ffce53';d.lineWidth=9;d.strokeRect(9,9,494,154)
    d.fillStyle='#fff2c9';d.font='bold 62px serif';d.fillText('高校前一号',256,62)
    d.font='32px Georgia';d.fillText('K O K O M A E   N o . 1',256,124)
  },.156)
  const bars=[-1,1].map(s=>{
    const x=s*3.164,z=s*1.86
    c.column(coal,x,1.941,z,.087,3.874)
    c.box(steel,x,.539,z,.371,1.071,.339)
    c.box(zinc,x,.952,z,.418,.172,.376)
    for(let j=0;j<4;j++)c.column(safety,x,1.416+j*.432,z,.089,.214)
    c.box(coal,x+.116*s,1.858,z,.046,.3,.835)
    c.add('crossing-name',()=>new T.PlaneGeometry(),label,[x+.144*s,1.858,z],[.821,.271,1],[0,s*east,0])
    for(let i=0;i<2;i++){
      const side=i===0?-1:1
      for(let j=-3;j<=3;j++)c.box(j%2?safety:coal,x+s*(.131+i*.056),3.404-j*side*.119,z+j*.159,.053,.177,.201,[side*.642,0,0])
      const v=z+side*.228
      c.beam(coal,[x,2.653,v],[x+s*.18,2.653,v],.406)
      c.beam(lamps[i],[x+s*.183,2.653,v],[x+s*.198,2.653,v],.277)
      c.box(coal,x+s*.223,2.852,v,.27,.039,.349)
    }
    for(let j=0;j<2;j++)c.box(zinc,x+.133*s,.37+j*.143,z,.126,.051,.233)
    const bar=new Enamel()
    for(let j=0;j<16;j++)bar.box(j%2?coal:safety,[0,0,-s*(j+.5)*.218],[.075,.093,.218])
    bar.box(0xe45738,[0,-.115,-s*1.657],[.068,.188,.227])
    const arm=bar.model(w,w.scene)
    arm.position.set(x,grade+1.016,west+z)
    w.wall(x,west,.08,3.92,0,()=>arm.rotation.x*s<.92&&(w.player.x-x)*s>.22)
    w.block(x,west+z,.209)
    return arm
  })
  // Same local clock as the Enoden, advanced by its actual journey between crossings.
  let last=-1
  w.tick(t=>{
    const phase=(t+10-west/10.5)%40-20
    const active=phase> -7&&phase<35/10.5
    const angle=T.MathUtils.clamp(Math.max((-phase-3)/2.6,(phase-35/10.5)/2.43),0,1)
    bars[0].rotation.x=-angle*1.416
    bars[1].rotation.x=angle*1.416
    lamps.forEach((m,i)=>m.emissiveIntensity=active&&Math.floor(t*2.7)%2===i?4.3:.026)
    if(active&&t-last>.742){
      last=t
      w.sound('crossing',-3.164,grade+2.653,west-1.86,.707)
    }
  })
}

function school(w:World){
  const board=illustrated(768,156,d=>{
    d.fillStyle='#355e5c';d.fillRect(0,0,768,156);d.strokeStyle='#edd6a3';d.lineWidth=5;d.strokeRect(9,9,750,138)
    d.fillStyle='#f9eac8';d.font='bold 80px serif';d.fillText('湘南海風高等学校',384,84)
  },.16)
  const brass=0xc79648
  const stone=w.mat('stone',0xf2e6cc,2,2),tile=w.mat('tile',0x8ca19f,5,3)
  const dark=0x384855,glass=w.mat('plain',0x59859a).clone()
  glass.roughness=.193;glass.metalness=.22;glass.emissive.set(0xffc478)
  w.light(glass,.83,.011)
  for(let j=0;j<3;j++){
    const x=-27.9-j*10.04,z=west+11.93,y=w.height(x,z)
    const c=new Craft(w,x,y,z)
    c.box(stone,0,-.375,0,10.022,5.673,7.755)
    c.box(0xf3e8d2,0,4.768,0,10.029,8.849,7.463)
    for(let f=0;f<3;f++){
      const h=1.916+3.046*f
      c.box(0xd0d4c8,0,h-1.36,0,10.162,.179,7.764)
      for(let i=-4;i<=4;i++){
        const a=i*1.046
        c.box(i%3===1?lamp(w,f):glass,a,h,-3.761,.984,1.621,.113)
        c.box(ivory,a,h+.4,-3.843,1.007,.051,.039)
        if(i%3===2)c.box(steel,a+.532,h,-3.82,.117,2.877,.139)
      }
      c.box(0x7cabae,0,h-.892,-3.839,9.571,.131,.403)
    }
    c.box(tile,0,9.206,0,10.129,.344,8.251)
    for(let n=0;n<9;n++)c.column(zinc,n*1.23-4.93,9.836,-3.561,.027,.921)
    c.beam(zinc,[-5,10.266,-3.561],[5,10.266,-3.561],.041)
    if(!j){
      c.box(0x93b8b1,4.362,4.625,0,1.38,9.277,7.671)
      c.box(ivory,5.032,4.89,0,.077,7.266,3.293)
      for(let n=0;n<6;n++)c.box(glass,5.091,1.82+n*1.226,0,.059,1.037,3.03)
      c.box(steel,0,9.791,1.96,3.176,1.251,2.749)
      c.column(ivory,0,11.183,1.96,1.121,1.721)
      c.column(steel,0,12.075,1.96,1.152,.091)
      c.column(zinc,0,12.309,1.96,.293,.399)
    }
    w.wall(x,z,10.039,7.772)
  }
  const x=-19.73,z=west+2.796,y=w.height(x,west)
  const c=new Craft(w,x,y,z)
  for(const j of [-1,1]){
    c.box(stone,j*2.032,.668,0,.509,3.157,.528)
    c.box(dark,j*2.032,2.309,0,.641,.157,.644)
    c.box(lamp(w,1),j*2.032,2.562,0,.262,.322,.262)
    c.box(steel,j*2.032,2.73,0,.316,.047,.313)
  }
  for(let j=-12;j<=12;j++){
    const u=j*.141,b=w.height(x+u,west)-y
    c.box(dark,u,b+.909,0,.04,1.923,.061)
  }
  for(const k of [.4,1.438])c.beam(dark,[-1.826,k+.361,0],[1.826,k-.361,0],.097,.081)
  c.box(brass,0,1.604,-.081,3.188,.681,.063)
  c.add('school-name',()=>new T.PlaneGeometry(),board,[0,1.604,-.119],[3.13,.636,1],[0,PI,0])
  w.wall(x,z,4.618,.519)
  bicycle(w,-22.62,west+1.976)
}

function junction(w:World){
  const stone=w.mat('stone',0xe4dfd7,1,23)
  const x=-35
  const c=new Craft(w)
  c.add('school-alley',()=>{
    const g=new T.PlaneGeometry(2.24,west-10.69,6,183).rotateX(-east)
    const p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const a=x+p.getX(j),b=p.getZ(j)+(west+6.59)/2
      p.setXYZ(j,a,w.height(a,b)+.144,b)
    }
    g.computeVertexNormals()
    return g
  },stone,[0,0,0],[1,1,1])
  w.walk((a,b)=>abs(a-x)<1.123&&b>8.633&&b<west-2.05?w.height(a,b)+.144:undefined,'stone')
  for(let i=0;i<35;i++){
    const z=9.41+i*1.518
    for(const s of [-1,1]){
      const u=x+s*1.181,y=w.height(u,z)
      c.box(0xb4ac99,u,y+.071,z,.121,.316,1.539,[Math.atan2(w.height(u,z-.76)-w.height(u,z+.76),1.52),0,0])
      if(i%5===1){
        c.column(steel,u,y+.57,z,.056,1.114)
        c.column(lamp(w,i%3),u,y+1.12,z,.103,.197)
        c.column(steel,u,y+1.261,z,.134,.087,.5)
      }
      if(i<5||i>26)continue
      const dx=u+s*(1.073+.37*cos(i))
      w.tree(i%6?'hydrangea':'pine',dx,w.height(dx,z),z,i%6?1.49+.424*sin(i):6.363)
    }
  }
  const plaque=illustrated(512,171,d=>{
    d.fillStyle='#285364';d.fillRect(0,0,512,171);d.fillStyle='#fff4d5'
    d.font='bold 64px serif';d.fillText('高校前踏切 ↑',256,56)
    d.font='31px Georgia';d.fillText('Seaside crossing   60 m',256,121)
  },.163)
  const h=w.height(-36.793,3.294)
  c.column(0x71533f,-36.793,h+1.414,3.294,.064,2.828)
  c.box(0x71533f,-36.793,h+2.644,3.294,1.436,.515,.072)
  c.add('turn-sign',()=>new T.PlaneGeometry(),plaque,[-36.793,h+2.644,3.25],[1.384,.462,1],[0,PI,0])
}

export function schoolHill(w:World,grade:number){
  const stone=w.mat('stone',0xd6d8cc,2,1)
  const c=new Craft(w)
  barriers(w,grade)
  // Local east-west grade remains flat across the road. Follow it with angled curb pieces.
  const asphalt=w.mat('road',0xf3f5f3,1,18)
  c.add('school-road',()=>{
    const g=new T.PlaneGeometry(4.327,118.3,2,164).rotateX(-east).rotateY(east)
    const p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const x=p.getX(j)-61.51,z=p.getZ(j)+west
      p.setXYZ(j,x,w.height(x,z)+.126,z)
    }
    g.computeVertexNormals()
    return g
  },asphalt,[0,0,0],[1,1,1])
  w.walk((x,z)=>x< -2.36&&x> -120.61&&abs(z-west)<2.166?w.height(x,z)+.126:undefined,'road')
  c.box(ivory,-4.832,grade+.155,west-.677,.233,.022,1.916)
  const poles:XYZ[]=[]
  for(let i=0;i<55;i++){
    const x=-5.753-2.068*i,y=w.height(x,west),tilt=incline(w,x)
    for(const s of [-1,1]){
      const z=west+2.799*s
      if(s===-1&&abs(x+35)<2.758)continue
      if(s===1&&abs(x+19.73)<2.791)continue
      const h=s===1?1.171:.591
      c.box(stone,x,y+.122,z-s*.534,2.148,.199,.232,[0,0,tilt])
      c.box(stone,x,y+.31,z,2.167,2*h-.331,.282,[0,0,tilt])
      c.box(s===1?0x717e76:0xe8dfd4,x,y+h+.177,z,2.15,.113,.332,[0,0,tilt])
      w.wall(x,z,2.062,.293)
      if(s===1&&i>0&&i<22){
        c.column(steel,x,y+h+.881,z,.029,1.486)
        if(i!==6)for(let k=0;k<5;k++)c.beam(steel,[x,y+1.411+k*.287,z],[x-2.068,w.height(x-2.068,west)+1.411+k*.287,z],.018)
      }
      if(i%5===1&&s===-1)poles.push([x,y,z+.358])
      if(i%7===2&&s===1){
        c.column(steel,x,y+2.246,z,.059,4.492)
        c.beam(steel,[x,y+4.398,z],[x,y+4.449,z-.832],.057)
        c.box(steel,x,y+4.453,z-.799,.244,.091,.714)
        c.box(lamp(w,i%3),x,y+4.386,z-.799,.18,.043,.58)
      }
      const k=z+s*1.16
      w.tree(i%6===1?'pine':'hydrangea',x,w.height(x,k),k,i%6===1?5.598+1.042*sin(i):1.587+.413*sin(i*.79))
    }
  }
  utilityLine(w,poles,6.764)
  school(w)
  junction(w)
}
