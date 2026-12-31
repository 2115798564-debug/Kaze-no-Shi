import * as T from 'three'
import type {World} from '../engine/World'
import {Craft, lamp} from './craft'
import {Enamel} from './visitors'
import {illustrated} from './railKit'

const {PI,abs,min,max}=Math
const cream=0xfff7db, zinc=0xbfc8c1, rail=0x677983, tyre=0x202932, glass=0x29485d
export const west=64
const crossings=[-92,0,west,118]

/** Narrow kei cars and a longer surf wagon. Local forward is +Z. */
function motor(w:World,color:number,wagon:boolean){
  const root=new T.Group(),body=new Enamel(),lens=new Enamel(),brake=new Enamel()
  w.scene.add(root)
  const nose=wagon?2.05:1.71,side=wagon?.863:.788,axle=nose-.524
  const shoulder=wagon?1.02:.924,canopy=wagon?1.811:1.562
  const roof=wagon?cream:color
  body.box(tyre,[0,.391,0],[side*1.969,.274,2*nose-.14],undefined,.072)
  body.box(color,[0,(shoulder+.377)/2,0],[side*2,shoulder-.377,nose*2],undefined,.134)
  body.box(roof,[0,canopy,-.214],[1.851*side,.148,nose*2-.941],undefined,.072)
  // Taper the pillars and glass towards the gutters; hatch at the rear.
  const corners=(y:number,k:number)=>{
    const x=side*(.988-.096*k),front=nose-.218-.491*k,back=-nose+.041+.24*k
    return [[x,y,back],[-x,y,back],[-x,y,front],[x,y,front]] as [number,number,number][]
  }
  const lower=corners(shoulder-.076,0),upper=corners(canopy-.042,1)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const p=[...lower[i],...lower[j],...upper[i],...upper[i],...lower[j],...upper[j]]
    const panel=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
    panel.computeVertexNormals()
    body.put(panel,glass,[0,0,0])
    body.rod(roof,lower[i],upper[i],.061)
    body.rod(rail,lower[i],lower[j],.026)
    body.rod(rail,upper[i],upper[j],.022)
  }
  body.box(tyre,[0,.592,nose-.018],[side*1.06,.217,.067],undefined,.03)
  for(let j=0;j<3;j++)body.box(zinc,[0,.539+.056*j,nose+.022],[side,.018,.018])
  for(const s of [-1,1]){
    body.box(zinc,[0,.433,s*nose],[side*1.86,.081,.112],undefined,.038)
    body.box(wagon?cream:0xf3ca49,[0,.486,s*(nose+.077)],[.337,.177,.021])
    for(let j=0;j<4;j++)body.box(tyre,[(j-1.5)*.066,.47,s*(nose+.09)],[.026,.059,.006])
    body.rod(tyre,[side*s,.948,-.121],[side*s*.89,canopy-.019,-.121],.046)
    for(const k of [-1,1]){
      body.box(tyre,[s*side,.739,k*.65-.322],[.04,.043,.21])
      body.rod(tyre,[s*(side-.179),.322,axle*k],[s*side,.322,axle*k],.318,.318,20)
      body.rod(zinc,[s*side,.322,axle*k],[s*(side+.022),.322,axle*k],.213,.213,16)
      body.rod(rail,[s*(side+.024),.322,axle*k],[s*(side+.034),.322,axle*k],.128)
    }
    body.box(color,[s*(side+.07),shoulder+.09,nose-.533],[.221,.139,.18],undefined,.055)
    body.box(zinc,[s*(side+.101),shoulder+.09,nose-.631],[.152,.081,.012])
    lens.box(cream,[s*side*.676,.731,nose],[.327,.163,.054],undefined,.026)
    brake.box(0xff4332,[s*side*.761,.725,-nose],[.187,.261,.063],undefined,.03)
    body.box(0xffa432,[s*side*.744,.547,-nose],[.184,.065,.04])
    if(wagon){
      body.box(rail,[0,canopy+.118,s*.693],[1.498,.067,.105])
      body.smooth(s<0?0xea6742:0x4ab9c0,[s*.33,canopy+.204,0],.298,.07,1.287)
      body.box(tyre,[0,canopy+.283,s*.693],[1.324,.02,.059])
    }
  }
  body.model(w,root).material.roughness=.28
  const head=lens.model(w,root),rear=brake.model(w,root)
  head.material.emissive.set(0xffdf8c);w.light(head.material,3.12,.224)
  rear.material.emissive.set(0xff1809)
  return {root,rear}
}

function coastalTraffic(w:World,h:number){
  // Keep a queue independently per lane. Drivers yield to walkers, including
  // anyone crossing away from the painted zebra crossings.
  for(const s of [-1,1]){
    const colors=s>0?[0xfbe2ae,0xbc5537,0xf6f6ea]:[0x5ba9af,0x305471,0xeac06c]
    const x=8.294+s*1.58,cruise=6.42+.34*s
    const cars=colors.map((color,i)=>({
      ...motor(w,color,i===0),speed:cruise,z:-163+i*109+(s===1?32:61)
    }))
    w.tick((_t,dt)=>{
      for(const car of cars){
        let gap=124
        const dz=(w.player.z-car.z)*s
        if(abs(w.player.x-8.29)<4.66&&dz>0)gap=dz-4.59
        for(const other of cars)if(other!==car)gap=min(gap,(s*(other.z-car.z)+342)%342-6.8)
        const target=min(cruise,Math.sqrt(max(0,gap)*6.8))
        car.speed+=T.MathUtils.clamp(target-car.speed,-dt*6,dt*1.91)
        car.z+=s*max(0,min(gap,car.speed*dt))
        if(car.z>171)car.z-=342
        if(car.z< -171)car.z+=342
        car.root.position.set(x,h,car.z)
        car.root.rotation.y=s===1?0:PI
        car.root.visible=abs(car.z-w.player.z)<147
        car.rear.material.emissiveIntensity=target<cruise?2.95:.15+w.night
      }
    })
  }
}

function shields(w:World,h:number){
  const shield=illustrated(384,384,d=>{
    d.beginPath();d.moveTo(57,38);d.quadraticCurveTo(192,6,327,38)
    d.quadraticCurveTo(382,52,354,137);d.quadraticCurveTo(313,265,222,337)
    d.quadraticCurveTo(192,363,162,337);d.quadraticCurveTo(71,265,30,137)
    d.quadraticCurveTo(2,52,57,38);d.closePath();d.fillStyle='#0954a1';d.fill()
    d.strokeStyle='#fffcef';d.lineWidth=11;d.stroke()
    d.fillStyle='#fffdf2';d.font='bold 46px sans-serif';d.fillText('国 道',192,81)
    d.font='bold 138px sans-serif';d.fillText('134',192,180)
    d.font='bold 36px sans-serif';d.fillText('ROUTE',192,267)
  },.14)
  shield.alphaTest=.44
  for(const [x,z,yaw] of [[12.26,14.94,PI],[4.33,48.78,0],[4.33,-58,0]]){
    const c=new Craft(w,x,h,z,yaw)
    c.column(zinc,0,1.382,0,.067,2.872)
    c.column(rail,0,.241,0,.109,.464)
    for(const dir of [-1,1])c.add('route-shield',()=>new T.PlaneGeometry(),shield,[0,2.866,dir*.079],[.919,.917,1],[0,dir<0?PI:0,0])
    w.block(x,z,.103)
  }
}

export function coastalDrive(w:World,grade:number){
  const h=grade+.084
  const c=new Craft(w,0,h,0)
  const stone=w.mat('stone',0xe0dfd5,1,2)
  c.box(w.mat('road',0xf0ede8,1,43),8.29,-.072,0,7.036,.144,332)
  c.box(w.mat('gravel',0xe3dbc7,1,59),3.57,-.041,0,2.422,.165,332)
  c.box(w.mat('stone',0xf4eade,1,95),12.358,-.052,0,1.133,.205,332)
  w.walk((x)=>x>=4.775&&x<11.81?h:x>=2.366&&x<12.91?h+.048:undefined,'road')
  for(let j=-54;j<=54;j++){
    const z=j*3
    if(crossings.every(k=>abs(z-k)>3.91)){
      c.box(0xffaf40,8.29,.012,z,.118,.016,3.013)
      for(const x of [4.71,11.87])c.box(stone,x,.02,z,.171,.191,2.973)
    }
    if(crossings.some(k=>abs(z-k)<5.1))continue
    for(const edge of [4.389,12.147]){
      c.column(rail,edge,.424,z,.058,.771)
      c.box(0xfff4d8,edge,.689,z,.147,.082,.116)
      c.box(0xe28239,edge,.688,z,.08,.045,.124)
      if(crossings.some(k=>abs(z+3-k)<5.1))continue
      c.beam(zinc,[edge,.764,z],[edge,.764,z+3],.084)
      c.beam(rail,[edge,.344,z],[edge,.344,z+3],.047)
      w.wall(edge,z+1.5,.085,3.016)
    }
  }
  for(const z of crossings){
    for(let j=0;j<8;j++)c.box(cream,5.498+j*.795,.012,z,.421,.014,3.224)
    for(const s of [-1,1]){
      c.box(cream,8.29+s*1.596,.013,z-s*3.138,2.861,.016,.313)
      const x=s===1?12.41:4.213
      c.box(0xffc03c,x,.062,z,.592,.023,3.108)
      for(let k=0;k<11;k++)c.box(0xffd768,x,.075,z+(k-5)*.276,.493,.02,.037)
      for(let k=0;k<2;k++){
        c.column(0xe87534,x,.452,z+(k?1:-1)*1.861,.064,.821)
        for(const off of [.64,.764])c.column(cream,x,off,z+(k?1:-1)*1.861,.066,.063)
      }
    }
  }
  for(let j=-5;j<=5;j++){
    const z=24*j+16.4
    if(abs(z-west)<5)continue
    c.column(rail,12.18,2.723,z,.074,5.423)
    c.beam(rail,[12.18,5.405,z],[11.67,5.812,z],.113)
    c.beam(rail,[11.67,5.812,z],[10.891,5.812,z],.095)
    c.box(rail,10.894,5.784,z,.898,.14,.313)
    c.box(lamp(w,(j+5)%3),10.894,5.703,z,.785,.073,.29)
    w.block(12.18,z,.098)
  }
  coastalTraffic(w,h)
  shields(w,h)
}
