import * as T from 'three'
import type { World } from '../engine/World'
import { Stock, illustrated, paint, glow, type XYZ } from './railKit'

const pi = Math.PI
const east = pi / 2
const clamp = T.MathUtils.clamp

/** Each span is sampled from a catenary; the messenger wire and the contact wire have independent tension. */
export function utilityLine(w: World, points: XYZ[], height = 7.6, rail = false) {
  const parts = new Stock(w.scene)
  const timber = w.mat('wood',0x998575,1,3)
  const steel = paint(0x5e665f,.44), steelDark = paint(0x313b3c,.53)
  const porcelain = paint(0xdcdcc3,0,.22)
  const warning = paint(0xe8ad50)
  const cables = paint(0x242734,.23)
  const anchors: XYZ[][] = []
  for (let i=0;i<points.length;i++) {
    const [x,y,z] = points[i]
    const a = points[Math.max(0,i-1)], b = points[Math.min(points.length-1,i+1)]
    const yaw = Math.atan2(b[0]-a[0],b[2]-a[2])
    const dx = Math.cos(yaw), dz = -Math.sin(yaw)
    const loc = (width: number, h: number):XYZ => [x+width*dx,y+h,z+width*dz]
    const postTop = height+.32
    parts.post(timber,x,y-.15,z,.117,postTop+.15)
    parts.post(steelDark,x,y,z,.134,.81)
    parts.post(steel,x,y+postTop-.09,z,.123,.12)
    for(const h of [1.1,1.3,1.5]) parts.post(warning,x,y+h,z,.119,.09)
    parts.box(steel,x,y+height,z,2.6,.12,.12,yaw)
    for(const side of [-1,1]) parts.rod(steel,loc(0,height-.88),loc(side*.9,height-.06),.041)
    const anchor: XYZ[] = []
    for (const p of [-1.09,-.38,.38,1.09]) {
      parts.rod(steelDark,loc(p,height),loc(p,height+.29),.021)
      for(let j=0;j<3;j++) {
        const [xx,yy,zz]=loc(p,height+.08+.051*j)
        parts.post(porcelain,xx,yy,zz,.073-j*.006,.045)
      }
      anchor.push(loc(p,height+.24))
    }
    for(const h of [height-1.35,height-1.57]) {
      parts.box(steelDark,x,y+h,z,.8,.064,.084,yaw)
      anchor.push(loc(-.34,h))
    }
    if (rail) {
      // Rail poles sit at x=3.45, spans run in increasing z.
      parts.rod(steel,loc(0,5.55),loc(-3.89,5.55),.051)
      parts.rod(steel,loc(0,6.78),loc(-3.53,5.55),.041)
      parts.rod(steel,loc(-3.45,5.55),loc(-3.45,4.84),.028)
      for (let k=0;k<4;k++) {
        const [xx,yy,zz]=loc(-3.45,5.1+.07*k)
        parts.post(porcelain,xx,yy,zz,.086,.052)
      }
      anchor.push(loc(-3.45,5.51),loc(-3.45,4.84))
    } else if (i % 3 === 1) {
      const [tx,ty,tz]=loc(.4,height-2.65)
      parts.post(steel,tx,ty,tz,.23,.72)
      parts.post(steelDark,tx,ty+.72,tz,.26,.055)
      parts.rod(steel,loc(0,height-2.6),loc(.4,height-2.6),.067)
      parts.rod(cables,loc(.4,height-1.9),anchor[3],.024)
    }
    anchors.push(anchor)
    w.block(x,z,.18)
  }
  for (let j=1;j<anchors.length;j++) {
    anchors[j-1].forEach(([x,y,z],k)=>{
      const [xx,yy,zz] = anchors[j][k]
      const distance = Math.hypot(xx-x,zz-z)
      const sag = k===7 ? 0 : k===6 ? .012 : k>=4 ? .041 : .027
      const samples = k===7 ? 1 : Math.max(8,Math.ceil(distance*.5))
      let last: XYZ = [x,y,z]
      for(let seg=1;seg<=samples;seg++){
        const f = seg/samples
        const drop = distance*sag*(Math.cosh(1)-Math.cosh(f*2-1))/(Math.cosh(1)-1)
        const pt: XYZ = [x+(xx-x)*f,y+(yy-y)*f-drop,z+(zz-z)*f]
        parts.rod(cables,last,pt,k===4 ? .027 : .014,true)
        if(k===6 && seg%3===0) parts.rod(cables,pt,[pt[0],y+(yy-y)*f-.67,pt[2]],.01,true)
        last=pt
      }
    })
  }
  parts.finish()
}

function train(w: World, winter: boolean) {
  const group = new T.Group()
  const kits = new Stock(group)
  const trim=paint(0x252e36,.64,.39), frame=paint(0x959fa1,.65,.38), steel=paint(0xc3c6c1,.65,.4)
  const top=paint(winter ? 0xeff0df : 0xffe4a2,.21,.32)
  const band=paint(winter ? 0xad3332 : 0x116854,.32,.38)
  const gold=paint(winter ? 0xf5d6a2 : 0xefd37a,.56,.32)
  const glass=paint(0x354f5a,.51,.14)
  const lamp=glow(0xffda88,5.5)
  const red=glow(0xff2310,2.1)
  const passengers=[[[169,264],[532,240],[654,275]],[[403,231]],[[178,226],[284,263]],[]]
  const salon=passengers.map(seats=>illustrated(512,256,ctx=>{
    ctx.scale(2/3,2/3)
    const g=ctx.createLinearGradient(0,0,0,384)
    g.addColorStop(0,'#fff2c9')
    g.addColorStop(.62,'#ffc987')
    g.addColorStop(1,'#985e41')
    ctx.fillStyle=g;ctx.fillRect(0,0,768,384)
    ctx.fillStyle='#ffffec';ctx.fillRect(40,20,688,16)
    ctx.fillStyle='#774437';ctx.fillRect(0,68,768,5)
    ctx.strokeStyle='#9e724c';ctx.lineWidth=5
    for(let i=0;i<5;i++){
      const x=81+i*157
      ctx.beginPath();ctx.moveTo(x,72);ctx.lineTo(x,134);ctx.stroke()
      ctx.beginPath();ctx.arc(x,151,17,0,2*pi);ctx.stroke()
    }
    ctx.fillStyle='#684947'
    for(const [x,y] of seats){
      ctx.beginPath();ctx.ellipse(x,y,30,36,.25,0,2*pi);ctx.fill()
      ctx.beginPath();ctx.ellipse(x,y+99,61,82,0,0,2*pi);ctx.fill()
    }
    ctx.fillStyle='#563b36';ctx.fillRect(0,337,768,47)
  },.89))
  salon.forEach(material=>w.light(material,1.17,.42))
  const destination=(ctx:CanvasRenderingContext2D,otaru=false)=>{
    ctx.fillStyle='#263439';ctx.fillRect(0,0,512,128)
    ctx.fillStyle='#ffe3a6';ctx.font='bold 78px serif'
    ctx.fillText(winter ? (otaru?'小　 樽':'札　 幌') : '藤　 沢',256,65)
  }
  const head=illustrated(512,128,destination,1.3)
  const sideNumber=illustrated(512,128,ctx=>{
    ctx.fillStyle=winter ? '#952927':'#125a49';ctx.fillRect(0,0,512,128)
    ctx.fillStyle='#ffeac3';ctx.font='bold 71px serif'
    ctx.fillText(winter ? '７１１ － １２' : 'Ｅ  ３０５',256,68)
  },.16)
  const carriageLength=14.45
  const count=winter ? 3 : 2
  for(let i=0;i<count;i++){
    const z = -i*carriageLength
    kits.round(top,0,1.885,z,2.78,2.87,14,.29)
    kits.round(band,0,1.0,z,2.80,1.08,14.03,.225)
    kits.round(frame,0,3.24,z,2.61,.38,13.76,.19)
    kits.box(trim,0,.43,z,2.12,.37,12.91)
    if(i<count-1) kits.box(trim,0,1.72,z-7.22,2.12,2.36,.6)
    for (const dz of [-4.57,4.57]) {
      kits.box(frame,0,3.54,z+dz,1.52,.35,1.94)
      for(let v=0;v<9;v++) kits.box(trim,0,3.725,z+dz-.81+.20*v,1.28,.03,.083)
      for (const ax of [-.83,.83]) {
        kits.rod(trim,[-.99,.365,z+dz+ax],[.99,.365,z+dz+ax],.31)
        for(const side of [-1,1]){
          kits.rod(frame,[.95*side,.365,z+dz+ax],[1.08*side,.365,z+dz+ax],.164)
        }
      }
      kits.box(trim,0,.34,z+dz,2.14,.19,2.1)
    }
    for(const side of [-1,1]){
      kits.box(gold,1.408*side,1.49,z,.022,.072,13.53)
      kits.box(band,side*1.397,2.91,z,.022,.094,13.51)
      kits.box(steel,side*1.39,.60,z,.036,.071,13.43)
      kits.panel(sideNumber,side*1.411,1.19,z+.2,.97,.24,side*east)
      let index=i+(side===1?1:0)
      for(const dz of [-6.03,-3.02,-1.51,0,1.51,3.02,6.03]) {
        kits.round(trim,1.388*side,2.21,z+dz,.078,1.11,1.35,.038)
        kits.panel(salon[index++%4],side*1.431,2.21,z+dz,1.23,1.0,side*east)
        kits.box(frame,side*1.436,2.21,z+dz,.018,1.01,.039)
        kits.box(trim,side*1.438,2.54,z+dz,.014,.028,1.23)
      }
      for(const dz of [-4.54,4.54]) {
        kits.box(frame,side*1.396,1.76,z+dz,.053,2.36,1.27)
        kits.box(trim,side*1.427,1.76,z+dz,.025,2.32,.031)
        for(const offset of [-.28,.28]) kits.panel(salon[3],side*1.43,2.19,z+dz+offset,.427,.99,side*east)
        kits.box(steel,side*1.35,.54,z+dz,.36,.072,1.26)
      }
      const x=side*.37
      kits.rod(trim,[x,3.45,z-1.24],[x,4.20,z+.23],.043)
      kits.rod(trim,[x,4.20,z+.23],[x,4.84,z-.98],.043)
      kits.rod(steel,[x,3.45,z+.48],[x,4.20,z+.23],.028)
      kits.rod(steel,[x,4.2,z+.23],[x,4.78,z-.52],.025)
    }
    kits.box(trim,0,4.815,z-.98,1.65,.053,.123)
    if(i===0 || i===count-1){
      const side = i===0 ? 1 : -1
      kits.round(trim,0,2.31,z+7*side,2.48,1.29,.142,.071)
      for(const dir of [-1,1]){
        kits.round(glass,dir*.604,2.32,z+7.064*side,1.12,1.115,.056,.027)
        kits.rod(steel,[dir*.98,1.782,z+7.105*side],[dir*.3,2.11,z+7.105*side],.018)
        kits.rod(trim,[dir*.88,1.15,z+6.99*side],[dir*.88,1.15,z+7.08*side],.187)
        kits.rod(i===0?lamp:red,[dir*.88,1.15,z+7.08*side],[dir*.88,1.15,z+7.105*side],.134)
        kits.box(gold,dir*.77,1.49,z+7.03*side,.84,.071,.05)
      }
      kits.panel(head,0,3.07,z+7.032*side,.985,.212,i===0 ? 0 : pi)
      kits.box(frame,0,.564,z+7*side,2.19,.209,.34)
      kits.box(trim,0,.535,z+7.20*side,.55,.265,.22)
    }
  }
  kits.finish()
  const beam = new T.SpotLight(0xffde9d,0,27,.48,.65,1.25)
  beam.position.set(0,1.24,7.21)
  beam.target.position.set(0,.035,18.4)
  group.add(beam,beam.target)
  w.scene.add(group)
  const turnBack=(otaru:boolean)=>{
    group.rotation.y=otaru?pi:0
    const map=head.map!
    destination((map.image as HTMLCanvasElement).getContext('2d')!,otaru)
    map.needsUpdate=true
  }
  return {group,beam,turnBack}
}

/** Railhead is 16 cm above grade. The line and warning timing share the same local clock. */
export function railway(w: World, grade: number, crossingZ: number, winter: boolean, wire?:(w:World,grade:number)=>void) {
  const bed=new Stock(w.scene)
  const wood=w.mat('wood',0x746353,2,1), gravel=w.mat('gravel',0xa99c95,1,88)
  const iron=paint(0x635448,.63), silver=paint(0xbac2c8,.89,.22)
  const dark=paint(0x292931,.34), yellow=paint(0xffbe37,.28), zinc=paint(0x91959c,.67)
  const rock=new T.IcosahedronGeometry(1,0)
  const ballast = [paint(0x887f79),paint(0x645e56),paint(0x9c978b)]
  const y=grade
  for (const line of winter?[0,4.15]:[0]){
    bed.box(gravel,line,y-.080,0,3.61,.18,354)
    for(let k=0;k<(winter?3100:4600);k++){
      const z=w.rng()*230-115, x=(w.rng()-.5)*3.5
      if(Math.abs(z-crossingZ)<2.74) continue
      const r=.026+w.rng()*.061
      bed.place(rock,ballast[k%3],[x+line,y+.026,z],[r*1.3,r*.67,r],[0,w.rng()*pi,w.rng()])
    }
    for(let j=-255; j<=255;j++){
      const z=j*.648
      if (Math.abs(z-crossingZ)<2.65) continue
      bed.box(wood,line,y+.05,z,2.2,.1,.211)
      if(Math.abs(z)<66) for(const side of [-1,1]){
        bed.box(iron,line+side*.533,y+.103,z,.235,.023,.16)
        bed.post(zinc,line+side*.61,y+.106,z,.027,.025)
      }
    }
    for(const x of [line-.533,line+.533]){
      bed.box(iron,x,y+.111,0,.055,.115,352)
      bed.box(silver,x,y+.17,0,.075,.034,352)
    }
    for(let i=-11;i<=11;i++){
      const z=crossingZ+i*.232
      bed.box(wood,line,y+.083,z,.908,.182,.226)
      for(const s of [-1,1]){
        const middle=winter&&(line===0?s===1:s===-1)
        const inner=.64,outer=middle?2.074:2.40
        bed.box(wood,line+s*(inner+outer)/2,y+.083,z,outer-inner,.182,.226)
      }
    }
  }
  const stop=illustrated(256,128,ctx=>{
    ctx.fillStyle='#e8b146';ctx.fillRect(0,0,256,128)
    ctx.fillStyle='#292329';ctx.font='bold 72px sans-serif';ctx.fillText('とまれ',128,64)
  },.14)
  const lights=[glow(0xff1710,.16),glow(0xff1710,.16)]
  const arms:T.Group[]=[]
  for(const side of [-1,1]){
    const off = side*3.51+(winter&&side===1?4.15:0), z=crossingZ+side*2.49
    bed.post(dark,off,y,z,.097,3.82)
    bed.box(zinc,off,y+.55,z,.39,1.09,.38)
    for(let k=0;k<5;k++) bed.post(yellow,off,y+1.25+k*.46,z,.101,.226)
    for(const sign of [-1,1]) {
      bed.box(yellow,off+.116*side,y+3.36,z,.055,.178,1.35,0,0,sign*.68)
      for(const j of [-2,0,2]) {
        bed.box(dark,off+.155*side,y+3.36-Math.sin(sign*.68)*j*.25,z+Math.cos(sign*.68)*j*.25,.055,.181,.205,0,0,sign*.68)
      }
      const zz=z+.242*sign
      bed.rod(dark,[off, y+2.55, zz],[off+side*.18, y+2.55, zz],.206)
      bed.rod(lights[sign>0?1:0],[off+side*.182, y+2.55, zz],[off+side*.213, y+2.55, zz],.136)
      bed.box(dark,off+side*.2,y+2.74,zz,.29,.046,.27)
    }
    bed.panel(stop,off+.118*side,y+1.962,z,.655,.327,side*east)
    const arm = new T.Group(), factory=new Stock(arm)
    for(let k=0;k<19;k++) factory.box(k%2 ? dark : yellow,0,0,-side*(k+.5)*.24,.084,.104,.24)
    factory.finish()
    arm.position.set(off, y+1.028,z)
    w.scene.add(arm); arms.push(arm)
    w.block(off,z,.23)
    // A rider already inside a crossing must still be able to leave it.
    w.wall(off,crossingZ,.085,5.28,0,()=>arm.rotation.x*side<.92&&(w.player.x-off)*side>.2225)
  }
  bed.finish()
  if(wire)wire(w,grade)
  else {
    const poles:XYZ[]=[]
    for(let j=-8;j<=8;j++) {
      const z=crossingZ+10+20*j
      poles.push([3.45,y,z])
    }
    utilityLine(w,poles,7.36,true)
  }
  w.walk((x,z)=>x> -2.38 && x<(winter?6.53:2.38) ? (Math.abs(z-crossingZ)<2.72 ? y+.176 : y+.112) : undefined,'wood')
  const {group,beam,turnBack}=train(w,winter)
  let reverse=false
  const period=winter?45:40
  const speed=winter?14.2:10.5
  const length=winter?43:29
  let bell=-1,rolling=-1
  w.tick(t=>{
    const phase=(t+period*.5-10)%period-period*.5
    const otaru=winter&&Math.floor((t+period*.5-10)/period)%2===1
    if(reverse!==otaru){reverse=otaru;turnBack(otaru)}
    const direction=otaru?-1:1,x=winter&&!otaru?4.15:0
    const z=crossingZ+direction*phase*speed
    const active=phase>-7 && phase<(length+6)/speed
    const angle=clamp(Math.max((-phase-3)/2.6,(phase-(length+6)/speed)/2.43),0,1)
    arms[0].rotation.x=-1.413*angle
    arms[1].rotation.x=1.413*angle
    lights.forEach((m,j)=>m.emissiveIntensity=active && Math.floor(t*2.7)%2===j?4.2:.032)
    if(active && t-bell>.742) {
      bell=t; w.sound('crossing',-3.51,y+2.56,crossingZ-2.49,.74)
    }
    group.visible=z*direction>-174 && z*direction<174+length
    group.position.set(x,y+.127,z-7*direction)
    beam.intensity=group.visible ? 19+92*w.night : 0
    if(group.visible && t-rolling>.88 && Math.abs(z-w.player.z)<95) {
      rolling=t; w.sound('train',x,y+1.1,direction*clamp(w.player.z*direction,direction*z-length,direction*z),.88)
    }
  })
}
