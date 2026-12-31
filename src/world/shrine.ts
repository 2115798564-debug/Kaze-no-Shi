import * as T from 'three'
import type { World } from '../engine/World'
import { Craft, lamp, paint } from './craft'
export { finishCraft } from './craft'

// Kasagi and shimaki are individually shaped so the upper and lower lips
// sweep upwards on different radii. Negative space at the tips is intentional.
function sweptLintel(upper: boolean) {
  const half = upper ? 3.52 : 3.34, lip = upper ? .07 : -.11, depth = upper ? .58 : .435
  const shape = new T.Shape()
  shape.moveTo(-half, .37)
  shape.bezierCurveTo(-half*.53, -.124, half*.53, -.124, half, .37)
  shape.lineTo(half+lip, .39 + (upper ? .16 : .245))
  shape.bezierCurveTo(half*.46, upper?.018:.103, -half*.46, upper?.018:.103,
    -half-lip, .39+(upper?.16:.245))
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true,
    bevelSegments: 2, bevelThickness: .018, bevelSize: .012, curveSegments: 18 }).translate(0,0,-depth*.5)
}

export function torii(w:World, x:number, y:number, z:number, yaw=0, scale=1, weathered=false) {
  const c = new Craft(w,x,y,z,yaw,scale)
  const lacquer = weathered ? w.mat('wood',0xa68364,1,3) : w.mat('paint')
  const stone = w.mat('stone',0x464454)
  const iron = 0x292630, bronze = 0xc69552
  for (const side of [-1,1]) {
    const px = 2*side
    const [bx,,bz] = c.point(px,0,0)
    w.block(bx,bz,.355*scale)
    c.lathe('kamebara',[[0,-.47],[.41,-.47],[.41,.105],[.39,.16],[.32,.185],[.30,.245],[0,.25]],
      stone,px,0,0)
    const tilt: [number,number,number] = [0,0,side*.026]
    c.column(lacquer,px-.06*side,2.37,0,.216,4.42,.83,18,tilt)
    c.column(iron,px-.014*side,.575,0,.227,.74,1,18,tilt)
    for (const h of [.27,.93,3.93,4.31]) {
      c.column(iron,px-h*.026*side,h,0,h>1?.201:.239,.066,1,18,tilt)
      c.column(bronze,px-h*.026*side,h+.037,0,h>1?.202:.24,.014,1,18,tilt)
    }
    c.column(iron,side*1.887,4.445,0,.29,.152,1,18)
    c.box(lacquer,side*1.89,4.555,0,.73,.12,.52)
    c.box(iron,side*1.89,4.61,0,.86,.058,.57)
    // A pair of driven kusabi lock the Nuki in its mortise.
    for(const s of [-1,1]) c.box(lacquer,side*1.91+s*.32,3.803,0,.27,.108,.15,[0,0,s*.083])
    c.box(iron,side*2.88,3.58,0,.051,.33,.239)
    c.box(bronze,side*2.913,3.58,0,.018,.195,.151)
  }
  c.box(lacquer,0,3.578,0,5.77,.316,.222)
  c.box(lacquer,0,4.18,0,.42,.913,.217)
  c.add('shimaki',()=>sweptLintel(false),lacquer,[0,4.565,0],[1,1,1])
  c.add('kasagi',()=>sweptLintel(true),iron,[0,4.828,0],[1,1,1])
  c.box(bronze,0,4.08,.147,.493,.822,.072)
  c.box(iron,0,4.08,.192,.45,.781,.034)
  c.box(bronze,0,4.14,.218,.165,.165,.025,[0,0,Math.PI*.25])
  c.box(iron,0,4.14,.231,.085,.085,.025,[0,0,Math.PI*.25])
}

export function stoneLantern(w:World,x:number,y:number,z:number,scale=1) {
  const c = new Craft(w,x,y,z,0,scale)
  const moss = w.mat('stone',0xbec6a7)
  c.lathe('ishidoro-foot',[[0,-.35],[.406,-.35],[.406,.08],[.34,.12],[.32,.188],[.308,.207],
    [.21,.246],[.174,.335],[.155,.802],[.209,.85],[.237,.928],[.385,1.005],[.382,1.071],[.311,1.143],[0,1.147]],
    moss,0,0,0,1,8)
  c.box(lamp(w,Math.floor(w.rng()*4),true),0,1.365,0,.395,.46,.395)
  for (const i of [-1,1]) {
    for (const j of [-1,1]) c.box(moss,.215*i,1.363,.215*j,.094,.44,.094)
    c.box(moss,0,1.354,.217*i,.034,.45,.04)
    c.box(moss,.217*i,1.354,0,.044,.45,.034)
  }
  c.lathe('ishidoro-cap',[[0,1.569],[.34,1.57],[.394,1.632],[.53,1.66],[.548,1.733],
    [.445,1.742],[.296,1.793],[.181,1.905],[.112,1.932],[.113,1.969],[.159,2.015],
    [.151,2.098],[.11,2.163],[.05,2.204],[0,2.297]],moss,0,0,0,1,8)
  w.block(x,z,.321*scale)
}

export function paperLantern(w: World,x:number,y:number,z:number,scale=1) {
  const c = new Craft(w,x,y,z,0,scale)
  c.column(0x46352a,0,-.129,0,.01,.258)
  const rib: [number,number][] = [[0,-.94]]
  for(let i=0;i<=26;i++) {
    const t = i/26
    rib.push([.126+.123*Math.pow(Math.sin(Math.PI*t),.63)-(i%2)*.009,-.931+.638*t])
  }
  rib.push([0,-.293])
  c.lathe('chochin-pleats',rib,lamp(w,Math.floor(w.rng()*3),true),0,0,0,1,14)
  for(const h of [-.288,-.932]) {
    c.column(0x312730,0,h,0,.153,.069)
    c.column(0xb98954,0,h-.017,0,.154,.01)
  }
  c.box(0xa54635,0,-1.031,0,.078,.138,.029)
}

export function windChime(w: World,x:number,y:number,z:number) {
  const pivot = new T.Group()
  pivot.position.set(x,y,z)
  w.scene.add(pivot)
  const glass = new T.MeshStandardMaterial({
    color:0x82edff, roughness:.12, metalness:.29, transparent:true, opacity:.47,
    side:T.DoubleSide, depthWrite:false, envMapIntensity:1.7
  })
  const cord = w.mat('plain',0x783c36)
  const metal = w.mat('plain',0xb98239)
  const shape = [[.148,-.475],[.16,-.425],[.163,-.38],[.136,-.30],[.05,-.247],[0,-.24]]
  pivot.add(new T.Mesh(new T.LatheGeometry(shape.map(([r,h])=>new T.Vector2(r,h)),24),glass))
  const add = (g:T.BufferGeometry,m:T.Material,h:number) => {
    const o = new T.Mesh(g,m)
    o.position.y=h
    pivot.add(o)
    return o
  }
  add(new T.CylinderGeometry(.004,.004,.714,6),cord,-.357)
  add(new T.LatheGeometry([new T.Vector2(0,-.054),new T.Vector2(.048,-.044),
    new T.Vector2(.042,.054),new T.Vector2(0,.078)],12),metal,-.429)
  add(new T.TorusGeometry(.149,.006,6,28),w.mat('plain',0xc6f6ff),-.476).rotation.x=Math.PI/2
  const strip = paint(w,'tanzaku',()=>{
    const m=w.mat('paper',0x86b8cf).clone()
    m.side=T.DoubleSide
    m.userData.wind=-.095
    return m
  })
  const paper=add(new T.PlaneGeometry(.125,.381,2,8),strip,-.877)
  let start = -100
  const phase = w.rng()*Math.PI*2
  w.interact(x,y-.77,z,'轻拨风铃',()=>{
    start=w.time
    w.sound('chime',x,y-.4,z)
  })
  w.tick(t=>{
    const elapsed = t-start
    const arc=.66*Math.exp(-elapsed*1.4)*Math.sin(elapsed*7.9)
    pivot.rotation.z = arc+.058*Math.sin(t*2.65+phase)+.023*Math.sin(t*4.7)
    pivot.rotation.x = .042*Math.sin(t*2.1+phase)
    paper.rotation.y = Math.sin(t*1.62+phase)*.81
  })
}

export function pavilion(w: World,x:number,y:number,z:number,yaw=0,scale=1) {
  w.shelter(x,z,6.9*scale,5.2*scale,y+3.14*scale,yaw)
  const c = new Craft(w,x,y,z,yaw,scale)
  const beam=w.mat('wood',0x976c56), plank=w.mat('wood',0xf0d6ad,4,1)
  const tile=w.mat('tile',0xa5adbd,4,2), iron=0x292733
  for(const i of [-1,1]) {
    for (const j of [-1,1]) {
      const px=i*2.75, pz=j*1.74
      c.column(w.mat('stone'),px,-.162,pz,.265,.846,1,8)
      c.box(beam,px,1.65,pz,.209,2.934,.209)
      c.box(iron,px,.52,pz,.229,.315,.229)
      c.box(beam,px,2.91,pz,.675,.223,.32)
      c.box(beam,px,3.066,pz,.33,.16,.693)
      const [bx,,bz]=c.point(px,0,pz)
      w.block(bx,bz,.164*scale)
    }
    c.box(beam,0,.171,i*1.81,6,.271,.19)
    c.box(beam,0,3.166,i*1.81,6.65,.211,.196)
    c.box(beam,i*2.75,3.24,0,.218,.19,4.84)
    c.box(tile,0,3.817,i*1.31,7,.144,2.94,[i*.415,0,0])
    c.box(beam,0,3.145,i*2.63,7.1,.207,.142)
    for(let k=-16;k<=16;k++) {
      c.beam(iron,[k*.214,4.49,0],[k*.214,3.314,i*2.676],.085)
      c.beam(beam,[k*.214,4.288,0],[k*.214,3.084,i*2.698],.084,.083)
    }
    c.beam(beam,[i*3.41,4.421,0],[i*3.41,3.205,-2.75],.192,.155)
    c.beam(beam,[i*3.41,4.421,0],[i*3.41,3.205,2.75],.192,.155)
    paperLantern(w,...c.point(i*2.293,3.1,2.118),scale)
  }
  c.beam(iron,[-3.62,4.466,0],[3.62,4.466,0],.232)
  for(let i=-8;i<=8;i++) c.box(plank,0,.319,i*.235,6,.122,.229)
  for(let i=-1;i<=1;i++) {
    c.box(w.mat('paper',0x496076),i*1.423,.454,0,.775,.144,.721)
    c.box(w.mat('paper',0x899797),i*1.423,.518,0,.723,.056,.687)
    w.seat(...c.point(i*1.423,.542,0),...c.point(i*1.423,1.33,24),1.34*scale)
  }
  windChime(w,...c.point(.88,3.054,2.49))
  w.walk((a,b)=>{
    const u=(a-x)*Math.cos(yaw)-(b-z)*Math.sin(yaw)
    const v=(a-x)*Math.sin(yaw)+(b-z)*Math.cos(yaw)
    if(Math.abs(u)<3*scale && Math.abs(v)<2*scale) return y+.38*scale
  },'wood')
}
