import * as T from 'three'
import type { World } from '../engine/World'
import {overhead, stationAcross, overpass} from '../world/winterRail'
import {winterTravellers} from '../world/winterTravellers'
import { railway } from '../world/rail'
import { driftSurface,stationLife } from '../world/winterStation'
import { winterCoast,insideVillage } from '../world/winterCoast'
import { Stock, glow, illustrated, paint, type XYZ } from '../world/railKit'

const grade = 3.9
const level = grade + .81
const east = Math.PI / 2
const { sin,cos,abs,hypot } = Math
const smooth = T.MathUtils.smoothstep
const trail = (x:number)=>-15 + .48*(x+9) + 4*sin((x+10)*.14)
const coast = (z:number)=>27+.86*sin(.2*(z+15))+1.7*sin(.08*(z+15))

function terrain(x:number,z:number) {
  if(x>17) {
    const line = coast(z)
    const run = smooth(x,17,line-.2)
    const bank=grade * (1-run) + .195*run - .56*Math.max(0,x-line+.07) + .13*sin(z*1.37+x)*run
    const underSteps=grade-.176*(x-17.1)/.462-.225
    const blend=(1-smooth(abs(z+15),1.65,2.91))*(1-smooth(x,26.04,27.41))
    return T.MathUtils.lerp(bank,Math.min(bank,underSteps),blend)
  }
  const plateau = smooth(-x,9,36)
  const valley = smooth(abs(z-trail(x)),1.22,6.6)
  const ridges = .76*sin(.15*z+.12*x)+.31*sin(.31*x+.19*z)+.22*cos(.68*z)
  const hill = 23 * Math.exp(-(((x+88)/36)**2 + ((z+53)/45)**2))
  const side = smooth(-x,77,154)*(6+3*cos(z*.056))
  return grade + plateau * (hill + side + 2.9 + 1.56*sin(.066*x-.07*z) + valley * (.45+ridges))
}

function signage() {
  return illustrated(1024,480,c=>{
    c.fillStyle='#eae6d6';c.fillRect(0,0,1024,480)
    c.fillStyle='#1c3035';c.font='bold 132px serif';c.fillText('朝  里',512,150)
    c.font='42px serif';c.fillText('あ さ り',512,46)
    c.strokeStyle='#2a5649';c.lineWidth=8;c.beginPath();c.arc(90,93,52,0,Math.PI*2);c.stroke()
    c.font='bold 38px sans-serif';c.fillText('S 12',90,93)
    c.fillStyle='#2c7260';c.fillRect(0,289,1024,98)
    c.fillStyle='#fffbde';c.font='bold 56px Georgia';c.fillText('Asari',512,340)
    c.font='45px serif';c.fillText('◁',61,336);c.fillText('▷',963,336)
    c.fillStyle='#1c3035';c.font='32px sans-serif';c.fillText('S13　小樽築港',173,435);c.fillText('銭 函　S11',859,435)
    c.strokeStyle='#998f75';c.lineWidth=4;c.strokeRect(7,7,1010,466)
  },.21)
}
function timetable() {
  return illustrated(480,720,c=>{
    c.fillStyle='#eee9d6';c.fillRect(0,0,480,720)
    c.fillStyle='#194452';c.fillRect(0,0,480,90)
    c.fillStyle='#fff3d6';c.font='bold 40px serif';c.fillText('朝里駅 発車時刻表',240,47)
    c.fillStyle='#2e4745';c.font='21px sans-serif';c.fillText('札幌 方面　　小樽 方面',240,120)
    c.font='21px monospace'
    for(let i=0;i<16;i++){
      c.fillStyle=i%2===0 ? '#ddd7bf':'#ede6d8'
      c.fillRect(12,135+i*33,456,33)
      c.fillStyle=i%5===2 ? '#b14f3a':'#22363f'
      const f=(v:number)=>String(v%60).padStart(2,'0')
      c.fillText(f(6+i)+'  |  '+f(7+i*2)+'  '+f(39+i)+'      '+f(9+i)+'  '+f(37+i),235,152+i*33)
    }
    c.fillStyle='#844331';c.fillText('雪の日は足元にご注意ください',240,691)
  },.17)
}
function vend(w: World, p: Stock, x:number, y:number,z:number) {
  const shell=paint(0xad3128,.19,.38),trim=paint(0xecebd9,.46,.35),slot=paint(0x252731,.54)
  const warm=glow(0xffcc73,1.1)
  w.light(warm,1.32,.61)
  const selections=illustrated(512,432,c=>{
    c.fillStyle='#f8dbc0';c.fillRect(0,0,512,432)
    for(let row=0;row<3;row++)for(let i=0;i<8;i++){
      const l=i*63+12,t=row*144+12
      c.fillStyle=['#a23a27','#324b5b','#d59a56','#327752','#efe7ce'][(i+row)%5];c.fillRect(l,t+8,41,83)
      c.fillStyle='#ddd6c5';c.fillRect(l+2,t,37,8)
      c.fillStyle='#fff4c9';c.beginPath();c.arc(l+20,t+46,13,0,Math.PI*2);c.fill()
      c.fillStyle='#784030';c.font='bold 14px serif';c.fillText(['茶','湯','豆'][(i+row)%3],l+20,t+46)
      c.fillStyle='#53322e';c.fillRect(l,t+103,41,19)
      c.fillStyle='#ffcc9a';c.font='12px sans-serif';c.fillText('¥120',l+20,t+113)
    }
  },.72)
  const hot=illustrated(512,112,c=>{
    c.fillStyle='#992e23';c.fillRect(0,0,512,112)
    c.fillStyle='#ffe0a9';c.font='bold 49px serif';c.fillText('あ た た か い',256,60)
  },.9)
  p.round(shell,x,y+.96,z,.79,1.92,1.17,.066)
  p.round(w.mat('snow'),x,y+1.942,z,.84,.122,1.23,.058)
  p.box(trim,x+.398,y+1.344,z,.033,.925,1.09)
  p.panel(selections,x+.423,y+1.344,z,1.02,.855,east)
  p.box(warm,x+.408,y+1.835,z,.051,.047,1.035)
  p.panel(hot,x+.404,y+.704,z+.17,.71,.156,east)
  p.box(slot,x+.418,y+.697,z-.37,.125,.289,.212)
  p.box(trim,x+.487,y+.708,z-.369,.01,.032,.14)
  p.box(slot,x+.408,y+.282,z,.083,.233,.808)
  p.box(trim,x+.468,y+.16,z,.192,.041,.853)
  const drink = new T.Group(), can = new Stock(drink)
  can.post(shell,0,0,0,.048,.153)
  can.post(trim,0,.151,0,.05,.013)
  can.post(trim,0,.054,0,.049,.054)
  can.finish()
  w.scene.add(drink);drink.visible=false
  w.wall(x,z,.83,1.17)
  const light = new T.PointLight(0xffa95f,1.6,4.2)
  light.position.set(x+.65,y+1.15,z)
  w.scene.add(light)
  let since=-8
  w.interact(x+.51,y+1.14,z,'取一罐热饮',()=>{
    if(w.time-since<2.2)return
    since=w.time
    w.sound('can',x+.4,y+.4,z)
    w.notify('双手捧住了一小片暖冬。')
  },2.5)
  let steam=-1
  w.tick(t=>{
    const f=t-since
    light.intensity=1.2+w.night*.8+Math.max(0,1-f)*3.8
    selections.emissiveIntensity=.72+.42*w.night+Math.max(0,1-f)*1.1
    drink.visible=f>=.1&&f<5
    if(!drink.visible)return
    drink.position.set(x+.519,y+.186+Math.max(0,.43-f)**2*2+.032*Math.exp(-6*Math.abs(f-.45))*Math.abs(sin(18*f)),z)
    drink.rotation.z=Math.max(0,.65-f)*.45*cos(21*f)
    if(f>.42 && f<3.1 && t-steam>.26) { steam=t;w.burst(x+.527,y+.35,z,'steam') }
  })
}

function station(w: World) {
  const p=new Stock(w.scene)
  const y=level
  const dark=w.mat('wood',0x7b6758,1,2)
  const board=w.mat('wood',0xc5a88d,3,1)
  const iron=paint(0x315054,.57), brass=paint(0xa48655,.7,.36)
  const snow=w.mat('snow'), tile=w.mat('tile',0x6f8383,3,3)
  const light=glow(0xffc07a), glass=glow(0xffab68)
  w.light(light,3.2,1.07); w.light(glass,1.5,.21)
  const step=paint(0xd8aa55,.07)
  // Open wood platform, safety studs and deep, broken-edged snow on the rear side.
  for(let i=0;i<122;i++){
    const z=-7.84+.36*i
    p.box(i%4===0?dark:board,-5.476,y-.174,z,7.32,.164,.354)
    p.box(step,-2.15,y+.027,z,.26,.031,.351)
    for(let k=0;k<3;k++)p.post(step,-2.15,y+.041,z-.106+.105*k,.02,.01)
  }
  driftSurface(w)
  p.box(dark,-1.915,y-.48,14,.147,.78,43.95)
  for(let i=0;i<23;i++){
    const z=-7.7+i*1.96
    for(const x of [-8.9,-6,-2.06])p.post(dark,x,grade-.08,z,.113,.75)
    p.box(iron,-1.82,y-.42,z,.069,.73,.076)
  }
  w.walk((x,z)=>{
    if(x> -1.78 || x< -11.8 || z< -11.9 || z>39)return
    const dz=Math.max(-8-z,z-36,0)
    const side=Math.max(-x-9.14,0)
    return grade+.81*(1-Math.max(smooth(dz,0,3),smooth(side,0,2.6)))
  },'snow')
  const angle = Math.atan(.81 / 3)
  for(const end of [-1,1]) {
    const z=14+end*23.5
    p.box(snow,-5.48,y-.514,z,7.30,.221,3.13,0,0,end*angle)
    for(const side of [-1,1]) {
      const x=side===1 ? -1.996 : -8.96
      for(let i=0;i<3;i++)p.post(iron,x,y-i*.405,z+end*(i-1)*1.5,.044,.91)
      p.rod(iron,[x,y+.91,z-end*1.5],[x,grade+.91,z+end*1.5],.052)
    }
  }
  p.box(snow,-10.44,y-.52,14,2.83,.21,43.9,0,Math.atan(.81/2.6))
  // Weathered platform shelter, with open rafters and glass panes behind the waiting area.
  for(let i=0;i<4;i++){
    const z=i===1?9.42:6.15+i*4.7
    for(const x of [-8.69,-4.91]){
      if(i===2&&x===-4.91)continue
      p.box(dark,x,y+1.646,z,.174,3.298,.19)
      p.box(iron,x,y+.18,z,.192,.37,.215)
      p.box(brass,x,y+.381,z,.191,.04,.207)
      for(const side of [-1,1])p.rod(dark,[x,y+2.33,z],[x,y+3.07,z+side*.93],.065)
      w.block(x,z,.13)
    }
    p.box(dark,-6.8,y+3.085,z,5.19,.174,.196)
    p.rod(board,[-8.6,y+3.16,z],[-6.8,y+3.82,z],.069)
    p.rod(board,[-5,y+3.16,z],[-6.8,y+3.82,z],.069)
  }
  for(const side of [-1,1]){
    p.box(board,-6.80+side*1.894,y+3.19,13.2,.165,.227,16.042)
    p.box(tile,-6.8+side*1.37,y+3.577,13.2,2.943,.126,16.07,0,-side*.314)
    p.box(snow,-6.8+side*1.37,y+3.725,13.2,2.96,.194,16.16,0,-side*.314)
    p.box(dark,-6.8+side*2.76,y+3.156,13.2,.143,.243,16.21)
    p.box(iron,-6.8+side*2.78,y+3.061,13.2,.181,.075,16.24)
  }
  for(let i=0;i<30;i++) {
    const z=5.61+.521*i
    p.box(board,-8.667,y+1.49,z,.125,2.974,.513)
    p.box(dark,-8.583,y+1.49,z,.091,2.974,.043)
    if(i%3===0)p.box(board,-6.8,y+3.20,z,5.13,.152,.131)
  }
  w.wall(-8.65,13.2,.18,15.55)
  for(const z of [7.92,12.7,17.4]){
    p.box(glass,-8.56,y+1.732,z,.05,1.35,3.36)
    for(let i=0;i<=6;i++)p.box(dark,-8.5,y+1.732,z-1.69+i*.56,.075,1.415,.054)
    for(const h of [1.04,1.83,2.423])p.box(board,-8.49,y+h,z,.086,.079,3.416)
    p.rod(iron,[-6.72,y+3.24,z],[-6.72,y+2.804,z],.019)
    p.post(iron,-6.72,y+2.797,z,.25,.056)
    p.post(light,-6.72,y+2.64,z,.136,.16)
  }
  // The plate is at the far platform's back line, parallel to the rails.
  const sign=new T.Group(), frame=new Stock(sign)
  sign.position.set(10.77,y,-2.24);sign.rotation.y=-east
  w.scene.add(sign)
  for(const side of [-1,1]){
    const x=.79*side
    frame.post(iron,x,0,0,.043,2.064)
    frame.post(brass,x,.05,0,.074,.124)
    frame.post(snow,x,2.035,0,.055,.049)
  }
  w.wall(10.77,-2.24,.15,1.81)
  frame.round(iron,0,1.574,0,1.88,.902,.095,.044)
  frame.round(snow,0,2.042,0,1.902,.077,.163,.037)
  frame.panel(signage(),0,1.574,.052,1.813,.843)
  for(const x of [-.863,.863])for(const h of [1.202,1.94])frame.rod(brass,[x,h,.052],[x,h,.064],.011)
  frame.finish()
  p.box(dark,-8.44,y+1.654,19.841,.085,1.39,.97)
  p.panel(timetable(),-8.388,y+1.654,19.841,.85,1.28,east)
  const columnName=illustrated(122,592,c=>{
    c.fillStyle='#fbf7e9';c.fillRect(0,0,122,592)
    c.fillStyle='#2d7858';c.fillRect(0,483,122,109)
    c.fillStyle='#1f3437';c.font='bold 86px serif'
    for(const [i,char] of [...'あさり'].entries())c.fillText(char,61,103+i*137)
    c.fillStyle='#fbf7e9';c.font='bold 43px Georgia';c.fillText('S12',61,534)
  },.26)
  for(const z of [9.42,20.25]) {
    p.box(iron,-4.91,y+1.66,z+.103,.194,.943,.022)
    p.panel(columnName,-4.91,y+1.66,z+.119,.18,.919)
  }
  const platform=illustrated(480,132,c=>{
    c.fillStyle='#284448';c.fillRect(0,0,480,132)
    c.fillStyle='#fff4cf';c.fillRect(11,11,111,110)
    c.fillStyle='#284448';c.font='bold 101px sans-serif';c.fillText('1',66,69)
    c.fillStyle='#fff4cf';c.font='bold 50px serif';c.fillText('小 樽 方 面',292,50)
    c.font='30px Georgia';c.fillText('for Otaru',292,103)
  },.32)
  p.box(iron,-5.91,y+2.591,9.42,1.456,.418,.078)
  for(const dx of [-.52,.52])p.post(iron,-5.91+dx,y+2.791,9.42,.014,.315)
  for(const s of [-1,1])p.panel(platform,-5.91,y+2.591,9.42+s*.042,1.412,.39,s<0?Math.PI:0)
  w.shelter(-6.8,13.2,5.49,16.08,y+3.2)
  vend(w,p,-7.81,y,15.6)
  function bench(x:number,h:number,z:number){
    for(const dz of [-1.02,1.02]){
      p.rod(iron,[x-.31,h,z+dz],[x-.284,h+.988,z+dz],.046)
      p.rod(iron,[x+.272,h,z+dz],[x+.202,h+.487,z+dz],.047)
      p.box(iron,x,h+.39,z+dz,.667,.084,.071)
    }
    for(let j=0;j<4;j++) {
      p.box(board,x-.221+.154*j,h+.434,z,.145,.064,2.696)
      if(j<3)p.box(board,x-.312,h+.617+j*.167,z,.066,.146,2.696)
    }
    p.round(snow,x,h+.487,z,.602,.069,2.724,.034)
    p.round(snow,x-.312,h+1.038,z,.124,.065,2.713,.03)
    w.seat(x,h+.526,z,x+14,h+1.1,z-7,2.26)
  }
  for(const z of [7.94,12.69,17.94])bench(-7.86,y,z)
  bench(-85,terrain(-85,-50),-50)
  w.animal('cat',-7.79,y+.522,12.37)
  // Arc-neck lamps, fluted metal shades and glowing warm bulbs.
  const shade = new T.LatheGeometry([[.27,0],[.255,.039],[.137,.117],[.081,.167],[.061,.219],[.022,.243]].map(([u,v])=>new T.Vector2(u,v)),16)
  for(const [x,z] of [[-4.22,-7.39],[-4.238,3.16],[-4.112,24.034],[-3.829,32.779]]) {
    p.post(iron,x,y,z,.067,3.28)
    p.post(iron,x,y,z,.144,.46)
    p.post(brass,x,y+.448,z,.131,.048)
    const path=new T.CatmullRomCurve3([[0,3.23],[.02,3.464],[.21,3.674],[.48,3.708],[.692,3.611],[.753,3.427]].map(([u,v])=>new T.Vector3(x+u,y+v,z)))
    const curve=path.getPoints(12)
    for(let i=1;i<curve.length;i++)p.rod(iron,curve[i-1].toArray(),curve[i].toArray(),.046)
    p.place(shade,iron,[x+.753,y+3.192,z])
    p.post(light,x+.753,y+3.038,z,.137,.169)
    w.block(x,z,.14)
  }
  const pool=new T.PointLight(0xffab61,3.72,8.8)
  pool.position.set(-5.2,y+2.7,10.97);w.scene.add(pool)
  w.tick(()=>{ pool.intensity=2.1+6*w.night })
  p.finish()
}

function seafront(w: World) {
  const p = new Stock(w.scene)
  const stone=w.mat('stone',0x5c6065), pine=w.mat('wood',0x786855)
  const snow=w.mat('snow')
  const z=-15
  const steps=21, tread=.462, drop=.176
  for(let i=0;i<steps;i++){
    const top=grade-drop*i, x=17.1+tread*i
    p.box(stone,x,top-.211,z,tread+.03,.33,3.23)
    p.box(snow,x-.01,top-.047,z,tread+.02,.094,3.24)
    if(i%4===0){
      for(const side of [-1,1]){
        const edge=z+1.57*side
        p.post(pine,x,top-.084,edge,.082,1.035)
        p.post(snow,x,top+.941,edge,.088,.068)
        if(i>0)p.rod(pine,[x-4*tread,top+.878+drop*4,edge],[x,top+.878,edge],.071)
      }
    }
    w.seat(x,top+.012,z+.923,39,.64,-24,.88)
  }
  w.walk((x,d)=>{
    if(x<16.86||x>26.79||abs(d-z)>1.62)return
    return grade-drop*(x-17.1)/tread
  },'snow')
  w.sound('sea',27,.37,z)
  w.sound('sea',27,.37,36,.68)
  const shale=new T.DodecahedronGeometry(1,0)
  const iceMat=paint(0xb3d7de,.12,.23), rock=w.mat('stone',0x393e49)
  for(let i=0;i<268;i++){
    const a=w.rng()*259-130
    if(abs(a-z)<2.65)continue
    const x=coast(a)+w.rng()*6-1.13, scale=.33+w.rng()**2*1.351
    const yaw=w.rng()*6.28
    p.place(shale,rock,[x,-.23,a],[scale,scale*.715,scale*1.314],[.09,yaw,.15])
    if(scale>.93)p.place(shale,snow,[x,scale*.554-.224,a],[scale*.658,scale*.147,scale*.873],[.09,yaw,.05])
  }
  // Organic floes are two instanced sections, each slab has its own drift, roll and phase.
  const poly=new T.Shape()
  for(let i=0;i<=11;i++){
    const a=i*Math.PI*2/11,r=1+.083*sin(a*3)+.095*sin(a*5)
    if(i===0)poly.moveTo(r,0)
    else poly.lineTo(r*cos(a),r*sin(a))
  }
  const g=new T.ExtrudeGeometry(poly,{depth:.177,bevelThickness:.03,bevelSize:.039,bevelSegments:1})
  g.rotateX(-Math.PI/2)
  const count=111
  const floes=new T.InstancedMesh(g,iceMat,count)
  const caps=new T.InstancedMesh(g,snow,count)
  const seeds=Array.from({length:count},()=>[32+w.rng()**1.4*79,234*w.rng()-125,.34+w.rng()**2*2.32,w.rng()*6.28])
  const transform=new T.Object3D()
  const update=(t:number)=>{
    seeds.forEach(([x,a,size,r],i)=>{
      const f=r+t*.782
      transform.position.set(x+.43*sin(f*.64),-.071+.041*sin(f),a+.284*cos(f*.39))
      transform.rotation.set(.034*cos(f),r+.049*sin(f*.73),.026*sin(f))
      transform.scale.set(size,1,size*.612);transform.updateMatrix()
      floes.setMatrixAt(i,transform.matrix)
      transform.position.y+=.155
      transform.scale.set(size*.974,.375,size*.601);transform.updateMatrix()
      caps.setMatrixAt(i,transform.matrix)
    })
    floes.instanceMatrix.needsUpdate=caps.instanceMatrix.needsUpdate=true
  }
  update(0);w.tick(update)
  w.scene.add(floes,caps)
  p.finish()
}

function backcountry(w:World) {
  const p=new Stock(w.scene)
  const iron=paint(0x74675e,.354), red=paint(0xc9432a), snow=w.mat('snow'), wood=w.mat('wood',0xb59b85)
  const rock=w.mat('stone',0x66636b)
  const shale=new T.IcosahedronGeometry(1,1)
  for(let j=0;j<37;j++){
    const x=-12-j*2.16,z=trail(x)+2.283,y=terrain(x,z)
    p.post(wood,x,y-.086,z,.074,1.095)
    p.post(snow,x,y+1.00,z,.082,.086)
    if(j%4===0) {
      p.post(iron,x,y+1.041,z,.024,.77)
      p.post(red,x,y+1.67,z,.044,.184)
      p.post(red,x,y+.626,z,.08,.132)
    }
    if(j>0){
      const zz=trail(x+2.16)+2.283
      const q=terrain(x+2.16,zz)
      for(const h of [.39,.83])p.rod(wood,[x,y+h,z],[x+2.16,q+h,zz],.05)
    }
  }
  for(let j=0;j<429;j++){
    const x=-12.2-w.rng()*135,z=w.rng()*291-145
    const y=terrain(x,z), near=abs(z-trail(x))
    if(near<3.561||hypot(x+87,z+54)<24 || (z>43&&x< -84)||insideVillage(x,z)||x> -17&&z> -7&&z<42)continue
    const h=3.1+w.rng()**.65*8.73
    w.tree(j%9<2?'pine':'birch',x,y-.18,z,h)
    w.block(x,z,.124+h*.008)
    if(j%4===0)p.place(shale,rock,[x+.59,y-.079,z+.41],[.78,.42,.653],[.42,j,.21])
  }
  for(let j=0;j<64;j++){
    const x=-14-w.rng()*54,z=trail(x)+(j%2?-1:1)*(3.1+w.rng()*6)
    w.tree('birch',x,terrain(x,z)-.124,z,4.52+w.rng()*6.27)
    w.block(x,z,.168)
  }
  for(let j=0;j<1250;j++) {
    const x=-12-w.rng()*111,z=w.rng()*180-90
    if(abs(z-trail(x))<1.75||insideVillage(x,z)||x> -17&&z> -7&&z<42) continue
    w.grass(x,terrain(x,z)-.04,z,.17+w.rng()*.24,.144+w.rng()*.36,j%2===0?0xb9966d:0xd7c8ab)
  }
  const y=terrain(-87,-54)
  w.tree('bare',-87,y-.12,-54,13.84)
  w.block(-87,-54,.49)
  // A single broad-crowned tree at the bay lookout. A few heavily iced boughs catch the last light.
  const bark=w.mat('bark',0x776353)
  for (let k=0;k<9;k++){
    const a=k*2.4
    const end=4.9+w.rng()*1.66
    const chain:XYZ[]=[[-87,y-.1,-54],[-87+.44*cos(a),y+3.265,-54+.28*sin(a)],[-87+2.73*cos(a),y+5.2+k%4,-54+2.73*sin(a)],[-87+end*cos(a),y+6.13+k%4,-54+end*sin(a)]]
    for(let i=1;i<chain.length;i++){
      const [x,h,z]=chain[i], [xx,hh,zz]=chain[i-1]
      const r=.358/(i*i*.42+.47)
      p.rod(bark,chain[i-1],chain[i],r)
      if(i>1)p.rod(snow,[xx,hh+r,zz],[x,h+r,z],r*.73)
    }
    const [x,h,z]=chain[3]
    for(let j=0;j<4;j++)p.rod(bark,[x,h,z],[x+cos(a+j)*1.54,h+1.4+.32*j,z+sin(a+j)*1.54],.039)
  }
  p.finish()
}

function headlands(w: World) {
  // Two headlands in front of the open sea, alternating crags and drifting snow.
  for(let k=0;k<2;k++) {
    const g=new T.PlaneGeometry(394,114,133,32).rotateX(-Math.PI/2)
    const a=g.getAttribute('position')
    for(let i=0;i<a.count;i++) {
      const x=a.getX(i),z=a.getZ(i)
      const ridge=12+7*cos(x*.051+k)+4.8*sin(x*.097+z*.04)+1.9*sin(x*.36+z*.087)
      const height=(ridge*(k+1.1)+w.rng()*2.54)*(1-(z/57)**2)*smooth(172-x,4,85)-3.21
      a.setY(i,height)
    }
    g.computeVertexNormals()
    const mountain=new T.Mesh(g,w.mat('snow',k?0x9babc3:0xc3d1e6,24,11))
    mountain.position.set(26,0,-187-k*69)
    w.scene.add(mountain)
  }
}

export default function hokkaido(w:World) {
  w.hour=17.7;w.azimuth=.45
  w.terrain(terrain,'snow',0xf5f9ff,330,330)
  // Carry the open sea to the camera horizon even at the hilltop lookout.
  w.water(356,0,0,680,1360,'sea')
  railway(w,grade,-15,true,overhead)
  station(w)
  seafront(w)
  backcountry(w)
  headlands(w)
  stationAcross(w)
  stationLife(w)
  overpass(w)
  winterTravellers(w)
  winterCoast(w)
  w.spawn(-3.7,level+1.64,16,-1.76,level+1.693,3.21)
  w.memory(26.46,w.floor(26.46,-16.04),-16.04,'冰排漂向暮色，海收下最后一班车的回声。','流氷や　最終列車の　音を抱く')
  const a=-43,b=trail(a)-2.15
  w.memory(a,terrain(a,b),b,'雪落在白桦的枝头，像一封还未拆开的信。','白樺に　開かぬ手紙　雪の花')
  w.memory(-84.81,terrain(-84.81,-55.77),-55.77,'独自立在丘上的树，替整个海湾等春天。','丘の木や　湾を見守り　春を待つ')
}
