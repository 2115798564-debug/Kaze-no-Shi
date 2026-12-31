import * as T from 'three'
import { random,canvas } from '../engine/Textures'
import type { World } from '../engine/World'
import {Stock,paint,glow,illustrated,type XYZ} from './railKit'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI,abs}=Math
const half=PI/2
const Y=4.71

// Worn areas expose timber along the direction of foot traffic. Rounded windrows
// gather behind the waiting room, station sign and benches.
export function driftSurface(w:World) {
  const g=new T.PlaneGeometry(7.215,44,68,288).rotateX(-half)
  const p=g.attributes.position,colors=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),z=p.getZ(i)+14,x=u-5.502
    const swirl=.018*sin(2*x+z*.65)+.012*sin(6*x-z*2.24)+.018*sin(x*.6+z*1.68)
    const ridge=Math.max(0,1-abs(x+8.88+.19*cos(z*2.15)))
    const front=Math.max(0,1-abs(x+4.8+.23*sin(z*1.31))*1.3)
    const edge=Math.max(0,1-3*abs(x+2.57+.08*cos(z*1.9)))
    const drift=.28*ridge*(.74+.25*sin(1.21*z))+.05*edge+.087*front*(.5+.46*sin(z*.97))
    const clear=Math.exp(-((x+3.56+.17*sin(z*.48))**2)/.74)
    const tracks=Math.exp(-((z-14.45+sin(x*1.22)*.4)**2)/.44)
    const ramp=T.MathUtils.smoothstep(Math.min(x+9.11,z+8,36-z),0,.34)
    const lip=T.MathUtils.smoothstep(-1.893-x,0,.126)
    const depth=lip*ramp*Math.max(-.084,drift+swirl*1.29-.05*clear-.032*tracks)-.074*(1-lip)
    const penumbra=1-T.MathUtils.smoothstep(x,-7.214,-4.04)
    const underRoof=(1-T.MathUtils.smoothstep(abs(z-13.2),7.16,8.6))*penumbra
    const sill=Math.exp(-1*Math.max(0,abs(x+6.72)-2.039)**2*3.36-Math.max(0,abs(z+2.219)-4.513)**2*3.36)
    const shade=.171*underRoof+.326*sill
    const contact=(a:number,b:number,width:number,d:number)=>Math.exp(-(((x-a)/width)**2+((z-b)/d)**2))
    const foreground=.331*contact(-4.075,6.921,.359,.31)+.259*contact(-4.91,9.42,.305,.304)
      +.29*contact(-4.91,6.15,.254,.266)+.25*contact(-3.63,-5.634,.29,.301)+.21*contact(-4.238,3.16,.32,.30)
    const darkness=Math.max(.43,.975+swirl*1.04-.118*clear-.045*tracks-.076*cos(z*1.92)*front-shade-foreground)
    colors.set([darkness*.98,darkness,Math.min(1.15,darkness+.091)],3*i)
    p.setY(i,z> -6.95&&z<2.49&&x> -8.88&&x< -4.528?-.046:depth)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.computeVertexNormals()
  const m=w.mat('snow',0xffffff,3.8,17).clone()
  m.vertexColors=true
  const mesh=new T.Mesh(g,m)
  mesh.position.set(-5.502,Y,14);mesh.receiveShadow=true;w.scene.add(mesh)

  const rng=random(400)
  const c=canvas(128,256)
  c.fillStyle='#1f365fb5'
  for(const dy of [0,143]){
    c.save();c.translate(64,dy+56);c.scale(.77,1)
    const fill=c.createRadialGradient(0,0,8,0,-4,63)
    fill.addColorStop(0,'#8291afcf');fill.addColorStop(.57,'#687b99c9')
    fill.addColorStop(.76,'#9dabcac7');fill.addColorStop(.87,'#fff8');fill.addColorStop(1,'#fff0')
    c.fillStyle=fill;c.fillRect(-64,-65,128,130);c.restore()
  }
  c.fillStyle='#3f4e6959';for(let i=0;i<17;i++)c.fillRect(31,27+12*i,65,4)
  const tex=new T.CanvasTexture(c.canvas);tex.colorSpace=T.SRGBColorSpace
  const boot=new T.MeshBasicMaterial({map:tex,depthWrite:false,transparent:true,opacity:.66,polygonOffset:true,polygonOffsetFactor:-2})
  const print=new T.PlaneGeometry(.17,.299).rotateX(-half)
  const patches=new Stock(w.scene)
  const track=(x:number,z:number,yaw:number)=>{
    const u=Math.round((x+9.1095)/7.215*68),v=Math.round((z+8)/44*288),n=u+69*v
    if(n<70||n>p.count-71)return
    const dz=(p.getY(n+69)-p.getY(n-69))*3.27,dx=(p.getY(n+1)-p.getY(n-1))*4.71
    const h=p.getY(n)+dx*(x+5.502-p.getX(n))+dz*(z-14-p.getZ(n))
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-dx,1,-dz).normalize())
    q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw+rng()*.193-.096))
    patches.place(print,boot,[x,Y+Math.max(-.081,h+.007),z],[.87+rng()*.24,1,.91+rng()*.16],q)
  }
  for(let i=0;i<63;i++)track(-3.54+.34*sin(i*.19)+(i%2?.108:-.108),-7.31+i*.562,0)
  for(let i=0;i<9;i++)track(-3.33-i*.478,14.9+(i%2?.08:-.08)+sin(i*.51)*.23,half)
  for(let i=0;i<7;i++)track(-3.73-i*.51,5-i*.42+(i%2?.11:-.11),.84)
  for(let i=0;i<8;i++)track(-4.02-i*.354,7.06-i*.551+(i%2?.083:-.097),.611)
  patches.finish()
}
function clock(w:World,p:Stock) {
  const x=-6.7,y=Y+2.251,z=-6.578
  const rim=paint(0x2c423d,.7,.28),gilt=paint(0xdfb769,.5)
  const round=new T.CylinderGeometry(1,1,1,48).rotateX(half)
  p.place(round,rim,[x,y,z],[.19,.19,.086])
  p.place(round,gilt,[x,y,z+.036],[.173,.173,.033])
  const dial=illustrated(384,384,c=>{
    c.fillStyle='#fcebc7';c.fillRect(0,0,384,384);c.translate(192,192)
    c.fillStyle='#252626'
    for(let i=0;i<60;i++){
      c.fillRect(i%5?-1.5:-3,-187,i%5?3:6,i%5?9:18)
      if(i%5===0) {
        c.save();c.translate(0,-137);c.rotate(-i*PI/30);c.font='bold 39px Georgia'
        c.fillText(String(i/5||12),0,0);c.restore()
      }
      c.rotate(PI/30)
    }
    c.fillStyle='#814f31';c.font='19px serif';c.fillText('朝　里',0,71)
  },.54)
  p.place(new T.CircleGeometry(.165,48),dial,[x,y,z+.055])
  const hands=[new T.Mesh(new T.BoxGeometry(.022,.162,.014).translate(0,.081,0),rim),new T.Mesh(new T.BoxGeometry(.014,.234,.014).translate(0,.117,0),rim)]
  hands.forEach((h,i)=>{h.scale.setScalar(.47);h.position.set(x,y,z+.061+i*.007);w.scene.add(h)})
  p.place(round,gilt,[x,y,z+.072],[.013,.013,.027])
  w.tick(t=>{
    hands[0].rotation.z=-(w.hour+t/3600)*PI/6
    hands[1].rotation.z=-(w.hour*60+t/60)*PI/30
  })
}
function poster(route:boolean){
  return illustrated(448,624,c=>{
    c.fillStyle='#fff0d7';c.fillRect(0,0,448,624)
    if(route){
      c.fillStyle='#275351';c.fillRect(0,0,448,103)
      c.fillStyle='#faefdc';c.font='bold 39px serif';c.fillText('函 館 本 線',224,51)
      c.fillStyle='#482f2c';c.font='20px sans-serif';c.fillText('海を行く列車　小樽 — 札幌',224,141)
      c.beginPath();c.moveTo(102,180);c.lineTo(106,555);c.strokeStyle='#4d8582';c.lineWidth=10;c.stroke()
      const names=['小樽','南小樽','小樽築港','朝里','銭函','手稲','札幌']
      for(let i=0;i<7;i++){
        c.fillStyle=i===3?'#c5482c':'#304d54';c.font='bold 32px serif'
        c.beginPath();c.arc(104,188+60*i,i===3?21:14,0,PI*2);c.fill()
        c.fillText(names[i],247,189+i*60)
      }
    } else {
      const g=c.createLinearGradient(0,0,0,397);g.addColorStop(0,'#253a6a');g.addColorStop(1,'#ec8964')
      c.fillStyle=g;c.fillRect(12,12,424,456)
      c.fillStyle='#fff7d8';c.beginPath();c.arc(302,167,66,0,PI*2);c.fill()
      for(let i=0;i<3;i++){
        c.fillStyle=['#9985a8','#38547b','#e9edf3'][i]
        c.beginPath();c.moveTo(12,468)
        for(let t=12;t<=436;t+=4)c.lineTo(t,263+i*67+39*sin(t*.014+i*2))
        c.lineTo(436,468);c.fill()
      }
      c.fillStyle='#163447'
      for(let i=0;i<9;i++){
        const x=56+i*38,y=403+23*sin(i*1.82)
        c.beginPath();c.moveTo(x-22,y);c.lineTo(x,y-79-i*3);c.lineTo(x+25,y);c.fill()
      }
      c.fillRect(49,434,341,4)
      c.fillStyle='#bf452e';c.fillRect(81,391,239,43);c.fillStyle='#ffe1ad'
      for(let i=0;i<10;i++)c.fillRect(89+i*23,400,16,17)
      c.font='bold 29px Georgia';c.fillStyle='#fff';c.fillText('H O K K A I D O',224,70)
      c.fillStyle='#942e22';c.font='bold 43px serif';c.fillText('小 樽 ・ 冬 の 旅',224,529)
      c.font='22px serif';c.fillText('雪と灯りの海辺へ',224,586)
    }
  },.14)
}
function waitingRoom(w:World,p:Stock) {
  const wood=w.mat('wood',0x896960,2,1),dark=w.mat('wood',0x624f49)
  const snow=w.mat('snow'),trim=paint(0x366059),tile=w.mat('tile',0x8a8698,3,2)
  const glowPane=glow(0xffb966,1)
  w.light(glowPane,1.48,.42)
  const panes=illustrated(256,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#c7ebff68');g.addColorStop(.26,'#c7ebff1c');g.addColorStop(.7,'#ffe49f13');g.addColorStop(1,'#c7ebffb5')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    const rng=random(8188)
    for(let i=0;i<2800;i++){
      const x=rng()*256,y=rng()<.5?rng()**3*62:256-rng()**3*70
      c.fillStyle='#ebf9ff75';c.fillRect(x,y,rng()*3,rng()*5)
    }
  },.26)
  panes.side=T.DoubleSide;panes.transparent=true;panes.depthWrite=false
  const x=-6.7,z=-2.22
  w.shelter(x,z,5.12,9.73,Y+3.04)
  const frame=(xx:number,zz:number,width:number,r:number,hasPane=true)=>{
    const halfWidth=width*.5
    const point=(u:number,v:number):XYZ=>[xx+u*cos(r),Y+v,zz-u*sin(r)]
    if(hasPane){
      p.box(wood,...point(0,.381),width,.796,.11,r)
      p.panel(panes,...point(0,1.65),width,1.75,r)
      for(const h of [.8,1.652,2.52])p.box(trim,...point(0,h),width,.057,.128,r)
      for(let i=0;i<=3;i++)p.box(wood,...point((i/3-.5)*width,1.654),.045,1.73,.109,r)
    }
    p.box(wood,...point(0,2.79),width,.507,.132,r)
    p.box(dark,...point(-halfWidth,1.5),.14,3.15,.159,r)
    p.box(dark,...point(halfWidth,1.5),.14,3.15,.159,r)
  }
  for(const s of [-1,1]){
    const a=z+s*4.5
    if(s===1){
      for(const u of [-1.337,1.337]){
        frame(x+u,a,1.376,0);w.wall(x+u,a,1.375,.152)
      }
      const door=new T.Group(),q=new Stock(door)
      q.panel(panes,0,1.561,0,1.293,1.832)
      q.box(wood,0,.32,0,1.24,.65,.081)
      for(const u of [-.61,0,.61])q.box(trim,u,1.53,0,.05,1.92,.069)
      for(const b of [.668,1.565,2.479])q.box(trim,0,b,0,1.275,.05,.089)
      q.post(dark,.44,1.073,.077,.031,.336);q.finish()
      door.position.set(x,Y,a+.113);w.scene.add(door)
      w.tick((_,dt)=>{
        const d=Math.hypot(w.player.x-x,w.player.z-a)
        door.position.x=T.MathUtils.damp(door.position.x,d<2.48?x-1.326:x,5.3,dt)
      })
      const plaque=illustrated(512,112,c=>{
        c.fillStyle='#19423e';c.fillRect(0,0,512,112);c.fillStyle='#ffeab4';c.font='bold 57px serif';c.fillText('朝 里　待 合 室',256,55)
      },.61)
      p.box(wood,x,Y+2.823,a,2.183,.572,.194);p.panel(plaque,x,Y+2.821,a+.102,2.094,.478)
    }else{
      w.wall(x,a,4.17,.18);p.box(wood,x,Y+1.583,a,4.17,3.22,.18)
      const notice=illustrated(512,224,c=>{
        c.fillStyle='#fbf1dd';c.fillRect(0,0,512,224);c.fillStyle='#a4382e';c.font='bold 37px serif';c.fillText('お 知 ら せ',256,41)
        c.fillStyle='#2b4351';c.font='26px cursive'
        c.fillText('雪の日は足元にご注意ください。',256,98)
        c.fillText('車内にお忘れ物のないように。',256,142);c.fillText('朝里駅',433,192)
      },.19)
      p.panel(notice,x-.066,Y+1.62,a+.108,1.174,.534)
      for(let i=0;i<2;i++)p.panel(poster(i===1),x-1.682+i*.656,Y+1.6,a+.111,.578,.808)
      const shield=paint(0x6a5751,.31,.66)
      p.box(shield,x+1.104,Y+1.249,a+.137,1.014,2.413,.046)
      for(let i=0;i<=10;i++)p.box(dark,x+.691+i*.084,Y+1.214,a+.164,.026,2.262,.031)
    }
    const side=x+2.025*s
    for(let i=0;i<5;i++)frame(side,z+1.8*(i-2),1.8,half)
    w.wall(side,z,.19,9.11)
    p.box(dark,side,Y+3,z,.17,.26,9.41)
    p.box(tile,x+s*1.283,Y+3.42,z,2.72,.166,9.79,0,-s*.307)
    p.box(snow,x+s*1.284,Y+3.576,z,2.766,.191,9.88,0,-s*.307)
    for(let i=-9;i<=9;i++)p.rod(wood,[x,Y+3.76,z+i*.5],[x+s*2.567,Y+2.979,z+i*.5],.062)
    const bx=x+s*1.51
    for(let i=-3;i<=3;i++)p.box(wood,bx+i*.092,Y+.466,z,.084,.065,6.1)
    for(let i=-3;i<=3;i++)p.box(dark,bx+s*.323,Y+.762+i*.072,z,.064,.063,6.11)
    for(const v of [-2.87,0,2.87])p.box(trim,bx,Y+.201,z+v,.51,.438,.085)
    for(const v of [-1.74,1.66])w.seat(bx,Y+.516,z+v,x-s*5,Y+1.327,z-v,1.7)
    w.wall(bx,z,.61,6.114)
    const points=[new T.Vector2(-2.041,3.0),new T.Vector2(2.041,3.0),new T.Vector2(0,3.751)]
    p.place(new T.ExtrudeGeometry(new T.Shape(points),{depth:.112,bevelEnabled:false}),wood,[x,Y,a-.052])
  }
  for(let i=0;i<41;i++)p.box(i%4?wood:dark,x,Y-.019,z+(i-20)*.22,4.06,.155,.215)
  w.walk((a,b)=>abs(a-x)<2.03&&abs(b-z)<4.5?Y+.059:undefined,'wood')
  for(const u of [-2.64,0,2.64]){
    p.post(dark,x,Y+2.65,z+u,.022,.923)
    p.post(trim,x,Y+2.643,z+u,.305,.136)
    p.post(glowPane,x,Y+2.519,z+u,.224,.123)
  }
  const lamp=new T.PointLight(0xffad66,11,6.26)
  lamp.position.set(x,Y+2.36,z);w.scene.add(lamp)
  w.tick(()=>{lamp.intensity=8+7*w.night})
  // Wood slat newspaper rack under the illustrated winter campaign.
  const rackX=-7.726, rackZ=-5.933
  for(const offset of [-.44,.44])p.post(wood,rackX+offset,Y,rackZ+.082,.043,.891)
  const paperFace=illustrated(224,384,c=>{
    c.fillStyle='#fbf3df';c.fillRect(0,0,224,384)
    c.fillStyle='#323546';c.font='bold 35px serif';c.fillText('小樽日報',112,34)
    c.fillRect(15,61,194,4)
    c.fillStyle='#364a51';c.fillRect(118,79,91,68)
    c.fillStyle='#bec8c8'
    for(let i=0;i<9;i++)c.fillRect(122+i*9,136-i*2,8,10+i*2)
    c.fillStyle='#524f4b'
    for(let i=0;i<31;i++)c.fillRect(14,79+i*9,i>8?183:87,3)
  },.097)
  for(let i=0;i<3;i++){
    const h=Y+.281+.21*i
    for(let j=0;j<4;j++){
      p.box(j%2?w.mat('paper',0xc1c3cc):w.mat('paper'),rackX-.317+j*.22,h+.105,rackZ+.105*i,.205,.355,.058,0,0,-.22)
      p.panel(paperFace,rackX-.317+j*.22,h+.111,rackZ+.105*i+.032,.193,.348,0,-.22)
    }
    p.box(wood,rackX,h,rackZ+.105*i+.081,.96,.128,.055)
  }
  w.wall(rackX,rackZ+.094,1,.35)
  // Glazed blue cast-iron heater with a flue that exits through the rear wall.
  const enamel=paint(0x294452,.42,.31),grate=paint(0x342f2e,.56)
  const heat=glow(0xff812e,1.53)
  const hx=-5.68,hz=-5.881
  p.round(grate,hx,Y+.084,hz,.918,.065,.831,.024)
  p.round(enamel,hx,Y+.479,hz,.717,.753,.593,.088)
  p.round(grate,hx,Y+.883,hz,.778,.073,.633,.032)
  p.box(grate,hx,Y+.472,hz+.301,.596,.41,.047)
  p.box(heat,hx,Y+.471,hz+.332,.469,.326,.028)
  for(let i=-4;i<=4;i++)p.post(grate,hx+.057*i,Y+.292,hz+.363,.012,.362)
  for(let i=0;i<4;i++)p.box(grate,hx,Y+.337+i*.09,hz+.351,.511,.021,.016)
  p.rod(grate,[hx,Y+.873,hz-.149],[hx,Y+2.436,hz-.149],.076)
  p.rod(grate,[hx,Y+2.411,hz-.154],[hx,Y+2.411,hz-1.147],.078)
  p.post(grate,hx,Y+2.337,hz-1.146,.087,1.772)
  p.post(grate,hx,Y+4.017,hz-1.146,.133,.097)
  p.post(snow,hx,Y+4.106,hz-1.146,.137,.051)
  // The small kettle breathes in the same rhythm as the heat behind the grate.
  p.place(new T.LatheGeometry([[.073,0],[.123,.041],[.114,.128],[.076,.176],[.016,.181]].map(a=>new T.Vector2(a[0],a[1])),16),grate,[hx,Y+.919,hz+.084])
  p.rod(grate,[hx-.096,Y+.986,hz+.079],[hx-.211,Y+1.138,hz+.079],.031)
  p.place(new T.TorusGeometry(.133,.011,6,18,PI),grate,[hx,Y+1.014,hz+.088])
  let last=-1
  w.tick(t=>{
    heat.emissiveIntensity=1.52+.211*sin(t*3.437)+.226*w.night
    if(t-last>2.66&&Math.hypot(w.player.x-hx,w.player.z-hz)<12){
      last=t;w.burst(hx-.211,Y+1.153,hz+.079,'steam')
    }
  })
  w.wall(hx,hz,.89,.861)
  const blanket=paint(0x873325,.06),stripe=paint(0xe49c63)
  for(let i=0;i<3;i++)p.round(blanket,x+1.51,Y+.537+i*.065,z-2.243,.551,.079,.846,.031)
  for(const v of [-.31,-.263,.263,.31])p.box(stripe,x+1.51,Y+.708,z-2.243+v,.529,.011,.027)
}
function travelDetails(w:World,p:Stock){
  const snow=w.mat('snow'),brass=paint(0xcc9e53,.56),iron=paint(0x354244,.38),red=paint(0xc13424,.23),leather=paint(0x774633)
  const x=12.131,z=6.637
  const mailbox=new T.LatheGeometry([[.18,0],[.18,.12],[.097,.168],[.094,.561],[.184,.645],[.229,.688],[.234,1.253],[.268,1.301],[.27,1.349],[.176,1.397],[.067,1.423],[0,1.441]].map(v=>new T.Vector2(v[0],v[1])),26)
  p.place(mailbox,red,[x,Y,z]);p.post(iron,x,Y,z,.19,.165)
  const cap=new T.LatheGeometry([[.27,0],[.26,.067],[.174,.113],[.063,.131],[0,.134]].map(v=>new T.Vector2(v[0],v[1])),24)
  p.place(cap,snow,[x,Y+1.347,z])
  const mail=illustrated(256,256,c=>{
    c.fillStyle='#ac291e';c.fillRect(0,0,256,256);c.fillStyle='#fbe6ce';c.font='bold 172px serif';c.fillText('〒',128,102)
    c.font='bold 33px Georgia';c.fillText('P O S T',128,213)
  },.21)
  p.panel(mail,x+.117,Y+.941,z+.198,.229,.232,.536)
  p.box(iron,x+.122,Y+1.185,z+.205,.274,.063,.047,.536)
  p.box(red,x+.135,Y+1.253,z+.228,.31,.042,.152,.536)
  w.block(x,z,.23);w.interact(x,Y+1,z,'把信寄往春天',()=>{w.sound('chime',x,Y+1,z,.53);w.notify('朝里駅　·　寄给下一场融雪的信，已投递。');w.burst(x,Y+1,z,'gold')},1.64)
  const bagZ=18.31,bagX=-7.115
  p.round(leather,bagX,Y+.364,bagZ,.361,.736,.549,.049)
  for(const s of [-1,1]){
    p.box(iron,bagX,Y+.373,bagZ+.167*s,.374,.74,.047)
    p.box(brass,bagX+.191,Y+.603,bagZ+.168*s,.024,.072,.059)
    p.post(brass,bagX,Y+.709,bagZ+s*.091,.012,.12)
    for(const side of [-1,1])p.box(brass,bagX+.151,Y+.362+side*.318,bagZ+.251*s,.065,.084,.052)
  }
  p.box(iron,bagX,Y+.837,bagZ,.053,.031,.198)
  const scarf=paint(0xae1624)
  const stripe=w.mat('paper')
  const geometry=new T.PlaneGeometry(.19,1.238,6,49)
  const pos=geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getY(i)+.619
    const px=Math.min(.666,v),py=Math.max(0,v-.666)
    pos.setXYZ(i,-8.14+px+.041*sin(3.96*v),Y+.561-py*.878+.016*sin(15*v+74*u)+.054*Math.max(0,1-v*8),7.22+u+.116*sin(v*3))
  }
  geometry.computeVertexNormals()
  scarf.side=T.DoubleSide
  p.place(geometry,scarf,[0,0,0])
  for(let i=0;i<10;i++)p.rod(i%3?scarf:stripe,[-7.515,Y+.085,7.056+i*.02],[-7.477,Y+.026,7.06+i*.02],.006)
  const cupX=-7.712,cupZ=13.672
  const cup=new T.LatheGeometry([[.035,0],[.048,.135],[.048,.139],[.037,.133],[.03,.01]].map(a=>new T.Vector2(a[0],a[1])),14)
  p.place(cup,stripe,[cupX,Y+.513,cupZ]);p.post(leather,cupX,Y+.571,cupZ,.044,.054)
  p.post(iron,cupX,Y+.634,cupZ,.046,.021)
  let last=-4
  w.tick(t=>{if(t-last>2.18&&w.player.distanceToSquared(new T.Vector3(cupX,Y+1,cupZ))<47){last=t;w.burst(cupX,Y+.632,cupZ,'steam')}})
  const glass=new T.MeshStandardMaterial({color:0xbae5f1,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide,roughness:.11})
  const ux=-7.62,uz=9.99
  for(let i=0;i<9;i++){
    const a=i*2*PI/9
    p.rod(iron,[ux,Y+.063,uz],[ux+.113*cos(a),Y+.777,uz+.113*sin(a)],.005)
  }
  p.place(new T.LatheGeometry([[0,.067],[.033,.148],[.083,.459],[.125,.739],[.027,.712]].map(a=>new T.Vector2(a[0],a[1])),9),glass,[ux,Y,uz])
  p.post(iron,ux,Y+.021,uz,.014,.938);p.post(red,ux,Y+.47,uz,.094,.044)
  p.place(new T.TorusGeometry(.086,.014,7,18,PI),leather,[ux+.086,Y+.959,uz])
  // A step-through bicycle with wire spokes, chain guard and a wicker basket.
  const bx=10.966,bz=19.113
  const point=(u:number,h:number,v=0):XYZ=>[bx+u,Y+h,bz+v]
  const tyre=new T.TorusGeometry(.312,.025,7,26),rim=new T.TorusGeometry(.282,.009,4,24)
  for(const side of [-1,1]){
    const u=.554*side
    p.place(tyre,iron,point(u,.335));p.place(rim,brass,point(u,.335))
    const snowEdge=new T.TorusGeometry(.348,.031,7,12,2.36)
    p.place(snowEdge,snow,point(u,.335),[1,1,1],[0,0,.391])
    for(let i=0;i<14;i++)p.rod(iron,point(u,.335),point(u+.279*cos(i*.449),.335+.279*sin(i*.449)),.004)
  }
  const frame:XYZ[]=[point(-.554,.335),point(-.21,.721),point(-.12,.33),point(-.554,.335),point(-.12,.33),point(.406,.733),point(.554,.335)]
  for(let i=1;i<frame.length;i++)p.rod(i<5?iron:red,frame[i-1],frame[i],.022)
  p.rod(iron,point(-.21,.71),point(-.22,.775),.019)
  p.rod(iron,point(.406,.725),point(.343,.98),.024)
  p.rod(iron,point(.36,.973,-.29),point(.36,.973,.29),.016)
  p.rod(iron,point(.367,.866),point(.512,.864),.019)
  p.rod(iron,point(-.492,.335),point(-.42,.014,.19),.014)
  p.place(new T.TorusGeometry(.093,.012,5,14),iron,point(-.122,.33,.035))
  for(const s of [-1,1]){
    p.rod(iron,point(-.122,.33,s*.069),point(-.122+.076*s,.33+.116*s,s*.069),.011)
    p.box(iron,...point(-.122+.076*s,.33+.116*s,s*.111),.064,.024,.107)
    p.rod(iron,point(-.121,.33+s*.088,.034),point(-.551,.33+s*.041,.034),.007)
    p.rod(leather,point(.36,.973,s*.29),point(.36,.973,s*.164),.023)
    for(const v of [-1,1])p.box(brass,bx+.61+.138*s,Y+.835,bz+.162*v,.018,.24,.018)
    p.rod(iron,point(.554,.335,.051*s),point(.647,.71,.138*s),.009)
  }
  p.box(leather,bx-.22,Y+.779,bz,.265,.052,.13);p.box(snow,bx-.22,Y+.818,bz,.262,.053,.134)
  p.box(snow,bx+.613,Y+.968,bz,.282,.042,.328)
  for(let i=0;i<5;i++)for(const s of [-1,1]){
    p.box(brass,bx+.61,Y+.719+.053*i,bz+s*.167,.279,.012,.015)
    p.box(brass,bx+.61+s*.14,Y+.719+.053*i,bz,.012,.012,.34)
  }
  w.wall(bx,bz,1.68,.217)
  const rack=paint(0x3a6866,.48,.51)
  for(const s of [-1,1]){
    const u=bx+s*1.243
    p.post(rack,u,Y,bz+.519,.051,2.19)
    p.rod(rack,[u,Y+1.712,bz+.519],[u,Y+2.257,bz-.214],.036)
    p.rod(rack,[u,Y+2.182,bz+.638],[u,Y+2.329,bz-.824],.048)
    w.block(u,bz+.519,.076)
  }
  p.box(rack,bx,Y+2.28,bz-.107,2.94,.069,1.6,0,0,.103)
  p.box(snow,bx,Y+2.351,bz-.107,2.937,.113,1.624,0,0,.103)
  p.box(rack,bx,Y+.62,bz+.512,2.53,.071,.076)
  for(let i=-3;i<=3;i++){
    const x=bx+.247*i
    p.rod(iron,[x,Y+.033,bz+.56],[x,Y+.38,bz+.124],.018)
    p.rod(iron,[x,Y+.38,bz+.124],[x,Y+.614,bz+.511],.018)
  }
  w.shelter(bx,bz-.11,2.94,1.6,Y+2.28)
  for(const [xx,zz] of [[-8.124,21.733],[-8.151,22.497],[-8.01,27.39]]){
    const wood=w.mat('wood')
    p.box(wood,xx,Y+.283,zz,.766,.591,.728)
    for(const v of [-1,1]){
      p.box(leather,xx+.38,Y+.279,zz+v*.299,.049,.59,.08)
      p.box(leather,xx+v*.307,Y+.279,zz+.367,.079,.59,.043)
    }
    p.rod(leather,[xx+.414,Y+.079,zz-.258],[xx+.414,Y+.501,zz+.26],.046)
    p.round(snow,xx,Y+.601,zz,.786,.11,.749,.042)
    w.wall(xx,zz,.79,.73)
  }
  p.rod(leather,[-7.463,Y+.033,21.71],[-7.984,Y+1.417,21.71],.025)
  p.box(red,-7.481,Y+.176,21.71,.067,.401,.451,0,.362)
  p.box(iron,-7.984,Y+1.417,21.71,.047,.044,.217)
}
function roadside(w:World,p:Stock){
  const wood=w.mat('wood',0x927460,2,1),dark=w.mat('wood',0x624f49)
  const snow=w.mat('snow'),light=glow(0xffc482)
  w.light(light,1.33,.31)
  for(const z of [7.86,17.83]){
    p.box(light,-8.741,Y+1.573,z,.047,1.187,3.13)
    for(let i=-3;i<=3;i++)p.box(dark,-8.795,Y+1.571,z+.52*i,.109,1.248,.071)
    for(const h of [.93,1.51,2.204])p.box(wood,-8.792,Y+h,z,.124,.084,3.342)
    p.box(wood,-8.94,Y+.889,z,.41,.139,3.413)
    p.box(snow,-8.97,Y+.976,z,.386,.074,3.41)
  }
  const lettering=illustrated(640,192,c=>{
    c.fillStyle='#315354';c.fillRect(0,0,640,192)
    c.fillStyle=c.strokeStyle='#ffe1b2';c.lineWidth=4;c.strokeRect(12,12,616,168)
    c.font='bold 106px serif';c.fillText('朝　里　驛',320,78)
    c.font='bold 24px Georgia';c.fillText('A S A R I　・　S T A T I O N',320,148)
  },.19)
  p.box(dark,-8.81,Y+1.711,12.84,.149,1.226,3.748)
  p.box(snow,-8.816,Y+2.339,12.84,.21,.088,3.849)
  p.panel(lettering,-8.89,Y+1.711,12.84,3.58,1.076,-half)
  for(const z of [10.62,15.06]){
    p.box(dark,-8.93,Y+2.497,z,.466,.085,.124)
    p.post(light,-9.081,Y+2.143,z,.136,.301)
    for(const h of [2.084,2.438])p.post(dark,-9.081,Y+h,z,.164,.066)
    p.post(snow,-9.081,Y+2.513,z,.163,.048)
  }
}
function fallingSnow(w:World,p:Stock){
  const rng=random(337)
  const frost=paint(0xc3ddf1,.07,.183)
  const spike=new T.LatheGeometry([[0,0],[.035,.084],[.034,.24],[.023,.638],[.008,.91],[0,1]].map(([x,y])=>new T.Vector2(x,-y)),7)
  const snow=w.mat('snow')
  const trim=new T.IcosahedronGeometry(1,1)
  for(let i=0;i<92;i++){
    const z=5.37+i*.17
    const x=-4.072
    const h=.058+.23*rng()**2+.13*(1+sin(i*.56))
    p.place(spike,frost,[x,Y+3.182,z],[.545+rng()*.63,h,.66+rng()*.6])
    if(i%2===0)p.place(trim,snow,[x-.015,Y+3.268,z],[.104,.106+rng()*.05,.336])
  }
  const falling=new T.Mesh(trim,snow)
  w.scene.add(falling)
  const place=new T.Vector3(-4.05,Y+3.25,0)
  let last=0
  w.tick(t=>{
    const cycle=Math.floor(t/12.1),age=t-cycle*12.1
    falling.visible=age<.795
    place.z=8.1+2.16*(cycle%6)
    if(falling.visible){
      falling.position.set(place.x+.12*age,place.y-4.936*age*age,place.z)
      falling.scale.set(.079,.052,.19);falling.rotation.set(age*2,0,age*4)
    }else if(last!==cycle){last=cycle;w.burst(place.x+.13,Y+.032,place.z,'snow')}
  })
}

// Flatten each assembly in its own local frame. Coloured paint can share one
// vertex-colour pass, while emissive, transparent and textured parts stay separate.
export function consolidate(group:T.Group){
  const rows=new Map<T.Material,T.BufferGeometry[]>()
  const lacquer=paint(0xffffff,.16,.58)
  lacquer.vertexColors=true
  group.traverse(o=>{
    if(!(o instanceof T.Mesh)||Array.isArray(o.material))return
    if(o.material.transparent || (o instanceof T.InstancedMesh&&o.count>32))return
    const ink=o.material
    const key=ink instanceof T.MeshStandardMaterial&&!ink.map&&ink.emissive.getHex()===0&&ink.side===T.FrontSide?lacquer:ink
    const list=rows.get(key)||[]
    o.updateMatrix()
    const count=o instanceof T.InstancedMesh?o.count:1
    for(let i=0;i<count;i++){
      const m=o.matrix.clone()
      if(o instanceof T.InstancedMesh)o.getMatrixAt(i,m)
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
      if(key===lacquer){
        const colors=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
        for(let j=0;j<colors.count;j++)colors.setXYZ(j,ink.color.r,ink.color.g,ink.color.b)
        g.setAttribute('color',colors)
      }
      g.applyMatrix4(m);list.push(g)
    }
    rows.set(key,list)
    o.userData.merged=true
  })
  const gone=group.children.filter(c=>c.userData.merged)
  gone.forEach(o=>{group.remove(o);if(o instanceof T.InstancedMesh)o.dispose()})
  for(const [mat,items] of rows){
    const mesh=new T.Mesh(mergeGeometries(items),mat)
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
    items.forEach(g=>g.dispose())
  }
}
export function stationLife(w:World){
  const g=new T.Group(),p=new Stock(g)
  w.scene.add(g)
  waitingRoom(w,p)
  travelDetails(w,p)
  roadside(w,p)
  clock(w,p)
  fallingSnow(w,p)
  p.finish()
  consolidate(g)
  w.tick(()=>{g.visible=w.player.distanceToSquared(center)<88*88})
  const center=new T.Vector3(-7,Y+1,8)
}
