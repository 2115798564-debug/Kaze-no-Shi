import * as T from 'three'
import type { World } from '../engine/World'
import { Craft, finishCraft, lamp, paint } from '../world/craft'
import { torii, windChime, stoneLantern } from '../world/shrine'
import { comet, driftingEmbers } from '../world/comet'
import { pot, streetlamp, townhouse, skyline } from '../world/town'
import { utilityLine } from '../world/rail'
import { street } from '../world/hillside'
import { lakeside, shoreRadius } from '../world/lakeside'
import { eveningTrail, neighbors } from '../world/afterglow'

const { sin, cos, hypot, abs, PI } = Math
const { smoothstep, clamp, lerp } = T.MathUtils
const rim = 25.4, lake = 13.25, rise = .195, run = .45
const flight = 18, length = 10.5

function grade(z: number) {
  const d = clamp(z-30,0,63)
  return rim - rise*(flight*Math.floor(d/length) + Math.min(flight,d%length/run))
}

function caldera(x: number,z: number) {
  const r=hypot(x,z+30)
  const south=smoothstep(z,27,34)
  const wilderness=smoothstep(abs(x),15,52)
  const swell=sin(.079*x-.061*z)*cos(.094*z)+.35*sin(.206*x+.174*z)+.18*sin(.52*x-.15*z)
  const jagged=(1-smoothstep(z,12,28))*smoothstep(r,44,57)
  const contour=shoreRadius(Math.atan2(x,z+30))
  const shore=r+(42-contour+swell*.58)*(1-smoothstep(r,Math.max(contour+.5,39),57))
  const bowl=lake+clamp((shore-42)*.68,-9,0)+(rim-lake)*smoothstep(shore,42,58)
  const summit=bowl+jagged*(1.68+.78*swell)*sin(x*.11-z*.07)
  const trail=summit - 9*smoothstep(r,62,97) + smoothstep(r,61,92)*swell*3.4
  const distant=smoothstep(r,101,172)*(25+9*sin(z*.059+x*.043)+4*swell)
  const center=30+length*clamp(Math.floor((z-30)/length),0,5)+5.28+(x<0?.47:-.47)
  const terrace=smoothstep(abs(x),2.775,5.462)*(1-smoothstep(abs(x),12,16))*
    (1-smoothstep(abs(z-center),3.596,5.12))
  const city=lerp(grade(z)-.19,grade(center)-.056,terrace)+2.3*wilderness*swell-4*smoothstep(z,98,131)
  // A sheltered shoulder between the pass and the lake supports the
  // camping meadow and lookout. Leave the rim walk at its exact height.
  const landing=(1-smoothstep(abs(x-5),9,18))*smoothstep(z,13,19)*(1-smoothstep(z,24,28))
  return lerp(lerp(trail+distant,rim-.48+.037*(z-20),landing),city,south)
}

function stairs(w: World) {
  const c = new Craft(w)
  const stone=w.mat('stone',0xfaf4f2,3,.66)
  const trim=w.mat('stone',0x858295)
  const red=paint(w,'enamel',()=>new T.MeshStandardMaterial({
    color:0xdf3522,metalness:.27,roughness:.34,emissive:0xa11404,emissiveIntensity:.084
  }))
  for(let k=0;k<6;k++) {
    const z=30+k*length, y=grade(z)
    for(let i=0;i<flight;i++){
      const h=y-rise*(i+.5), f=z+run*(i+.5)
      c.box(stone,0,h-.278,f,4.852,.556,.449,undefined,i%3===1?0xe6e8ff:0xfdfae8)
      c.box(trim,0,h-.016,f+.157,4.669,.032,.063)
      if(i%3===1) for(const side of [-1,1]) {
        w.seat(side*.913,h+.086,f,side*.19,h-2.68,176,1.45)
      }
    }
    const bottom=y-flight*rise, end=z+flight*run
    c.box(stone,0,bottom-.322,end+1.2,5.9,.644,2.4)
    for(const s of [-1,1]) {
      const railX=s*1.983
      c.box(trim,2.362*s,(y+bottom)*.5-.114,z+4.05,.236,.676,8.85,[Math.atan(rise/run),0,0])
      w.wall(2.36*s,z+4.05,.23,8.12)
      for(const dh of [.531,.947]) {
        c.beam(red,[railX,y+dh,z],[railX,bottom+dh,end],.08)
        for(const [a,b,dir] of [[z,y,-1],[end,bottom,1]]) {
          c.beam(red,[railX,b+dh,a],[railX,b+dh,a+dir*.39],.08)
          c.column(red,railX,b+.741,a+dir*.389,.041,.418)
        }
      }
      w.wall(railX,z+4.05,.091,8.83)
      for(let i=0;i<=6;i++) {
        const pz=z+run*i*3, h=grade(pz)
        c.column(red,railX,h+.384,pz,.045,1.2)
        c.column(0x4b4350,railX,h+.04,pz,.097,.152)
        c.column(0xf3d4a0,railX,h+.885,pz,.052,.032)
      }
      const homeZ=z+5.28+(s<0?.47:-.47)
      const homeX=s*(8.76+.63*sin(k*3.74+s))
      townhouse(w,homeX,grade(homeZ)-.073,homeZ,-s*PI/2,k*2+Number(s>0))
      for(let i=-3;i<=3;i++) {
        const f=homeZ+i*.997, h=w.height(s*3.613,f)
        c.box(trim,s*3.613,h-.453,f,.277,1.854,.986)
        c.box(stone,s*3.613,h+.471,f,.336,.09,.989)
        if((k+i)%4===0) {
          w.tree('oak',s*4.556,w.height(s*4.556,f),f,1.431+w.rng()*.862)
        }
      }
      w.wall(s*3.613,homeZ,.292,6.947)
      for(let p=0;p<3;p++) {
        const pz=end+.485+.549*p, px=s*(3.61+.2*sin(k+p))
        pot(w,px,w.height(px,pz),pz,.68+w.rng()*.65)
      }
      if(k%2===Number(s<0)) streetlamp(w,s*2.75,bottom-.236,end+.955,-s*PI/2)
    }
  }
  w.walk((x,z)=>abs(x)<2.411 && z>=30 && z<=93 ? grade(z) : undefined,'stone')
  utilityLine(w,[33.7,54.7,75.7,96.7,117.7].map(z=>[-3.14,w.height(-3.14,z),z]),7.43)
  utilityLine(w,[43.91,64.91,85.91,106.91].map(z=>[3.21,w.height(3.21,z),z]),7.18)
  windChime(w,4.62,grade(55.32)+2.688,55.32)
  const corner = grade(91.58)
  w.memory(-4.54,corner,91.58,'阶下的万家灯火，各有一人等候。','坂の下、灯の数だけ待つ人がいる。')
  const avenue=new T.PlaneGeometry(11,56,8,68).rotateX(-PI/2).translate(0,0,120)
  const pos=avenue.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,w.height(pos.getX(i),pos.getZ(i))+.04)
  avenue.computeVertexNormals()
  const lane=new T.Mesh(avenue,w.mat('road',0xffffff,1,8))
  lane.receiveShadow=true
  w.scene.add(lane)
  w.walk((x,z)=>abs(x)<5.49&&z>93?w.height(x,z)+.04:undefined,'road')
  for(const s of [-1,1]) for(let i=0;i<5;i++) {
    const x=s*(9.651+sin(i+s)*.934),z=100+i*10.412
    if(i%3===0)townhouse(w,x,w.height(x,z)+.03,z,-s*PI*.5,2*i+Number(s>0))
    else if(i===1&&s>0||i===2&&s<0) continue
    else {
      w.tree('oak',x,w.height(x,z),z,7+i*.779)
      w.block(x,z,.276)
    }
    streetlamp(w,s*5.728,w.height(s*5.728,z),z,-s*PI*.5)
  }
  skyline(w,0,1.7,156)
  street(w,grade)
}

function ridge(w: World) {
  const c=new Craft(w)
  // Sample both shoulders independently so the gravel follows the high saddle.
  const vertices:number[]=[], uv:number[]=[], indices:number[]=[]
  const strips=512
  for(let i=0;i<=strips;i++) {
    const t=i/strips*2*PI
    for (const d of [-1,0,1]) {
      const radius=60+d*(1.487+.147*sin(t*23))
      const x=sin(t)*radius,z=cos(t)*radius-30
      vertices.push(x,w.height(x,z)+.052-(abs(d)*.015),z)
      uv.push(i/6,(d+1)*.5)
    }
    if(i===strips) break
    for(const j of [3*i,3*i+1]) indices.push(j,j+1,j+3,j+1,j+4,j+3)
  }
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const gravel = new T.Mesh(g,w.mat('gravel',0xffdcaa))
  gravel.receiveShadow=true
  w.scene.add(gravel)
  w.walk((x,z)=>abs(hypot(x,z+30)-60)<1.53?w.height(x,z)+.048:undefined,'stone')
  torii(w,0,rim,28.56,0,1.16,true)
  for(const s of [-1,1]) stoneLantern(w,s*3.278,w.height(s*3.278,28.55),28.55)
  for(let i=1;i<32;i++) {
    const a=i*PI/16,x=sin(a)*62.033,z=cos(a)*62.033-30,y=w.height(x,z)
    c.column(w.mat('wood'),x,y+.359,z,.117,1.14)
    c.column(lamp(w,i%4),x,y+.807,z,.121,.141)
    c.column(0x44313b,x,y+.939,z,.128,.103)
  }
  const x=-58.17,z=-42.6
  w.memory(x,w.height(x,z),z,'风从湖上经过，带走夏天的最后一页。','湖を渡る風が、夏の最後の頁をめくる。')
  for(let i=0;i<510;i++) {
    const a=w.rng()*PI*2,r=shoreRadius(a)-.64+w.rng()*4.15
    const u=sin(a)*r,v=cos(a)*r-30
    if(u>0&&abs(v+30)<4.77||abs(a-PI)<1.27)continue
    const s=.223+(1.015+.58*sin(a*9))*w.rng()**2
    c.add('shore-rocks',()=>new T.DodecahedronGeometry(1),w.mat('stone',0x737177),
      [u,w.height(u,v)-.16,v],[s,s*.821,s*.663],[w.rng(),w.rng()*PI,w.rng()])
  }
  for(let i=0;i<178;i++){
    const a=w.rng()*PI*2,r=shoreRadius(a)+2+w.rng()*10
    const u=sin(a)*r,v=cos(a)*r-30
    if(u>0&&abs(v+30)<4.29 || v>5&&abs(u)<17 || abs(a-PI)<1.26&&r<shoreRadius(a)+5)continue
    const h=2.82+w.rng()**2*8.36
    w.tree(i%4===0?'pine':'oak',u,w.height(u,v),v,h)
    w.block(u,v,h*.026)
  }
  for(let i=0;i<8700;i++) {
    const a=w.rng()*PI*2, r=42.25+w.rng()*40
    const x=sin(a)*r,z=cos(a)*r-30
    if(abs(r-60)<1.583 || (z>15&&abs(x)<16) || (abs(z+30)<3.91&&x>15&&x<51)) continue
    const y=w.height(x,z)
    if(y>lake-.164) w.grass(x,y,z,.735+w.rng()*.424,.384+w.rng()*.638,
      [0xd4ad5b,0xeed391,0xc4a750,0xbdba67][i%4])
  }
  for(let i=0;i<157;i++) {
    const a=w.rng()*PI*2,r=64+w.rng()*80
    const x=sin(a)*r,z=cos(a)*r-30
    if(z>30&&abs(x)<16) continue
    const h=3.46+w.rng()*11.24
    w.tree(i%3?'oak':'pine',x,w.height(x,z),z,h)
    w.block(x,z,h*.026)
  }
  for(const x of [-7.5,8.81]) {
    const z=x<0?26:25.5
    w.tree('oak',x,w.height(x,z),z,7.74)
    w.block(x,z,.22)
  }
}

function pier(w: World) {
  const c=new Craft(w,0,lake+.57,-30)
  const wood=w.mat('wood',0xc9a683,3,1), beam=w.mat('wood',0x86553c)
  for(let i=0;i<57;i++) {
    const x=31+i*.244
    c.box(wood,x,-.066,0,.235,.133,x<37?7.156:2.622)
  }
  for(const s of [-1,1]) {
    c.box(beam,37.85,-.247,s*1.05,13.94,.268,.225)
    c.box(beam,33.963,-.247,s*3.216,6.192,.268,.225)
    for(const x of [31.192,33.947,36.758,39.845,42.791]){
      const z=s*(x<37?3.275:1.066)
      c.column(beam,x,-4.268,z,.154,10.355)
      c.column(lamp(w,2),x,.912,z,.128,.277)
      c.column(0x45333a,x,1.071,z,.162,.076)
      if(x<36) c.beam(beam,[x,.789,z],[x+2.788,.789,z],.128,.132)
    }
  }
  w.walk((x,z)=>x>=30.88&&x<44.91&&abs(z+30)<(x<37?3.59:1.313)?
    Math.max(lake+.57,w.height(x,z)):undefined,'wood')
  for(const z of [-.843,.843]) c.box(beam,34.61,.213,z,.364,.444,.15)
  for(const x of [34.418,34.625,34.831]) c.box(wood,x,.448,0,.194,.082,2.16)
  w.seat(34.62,lake+1.061,-30,5,lake+7,-79,1.838)
  w.memory(32.32,lake+.57,-32.174,'一颗星落进水里，另一颗留在眼底。','星はひとつ水に、ひとつ瞳に。')
}

export default function twilight(w: World) {
  w.hour=18
  w.azimuth=.45
  w.terrain(caldera,'grass',0xffe7ad,350,384)
  w.water(0,-30,lake,98,98,'lake')
  w.sound('cicada',7,26,28,.33)
  w.sound('cicada',-48,22,-52,.41)
  w.animal('firefly',6.5,25.57,23.65,5.6)
  w.animal('firefly',42.38,13.61,-30.56,8.92)
  stairs(w)
  ridge(w)
  pier(w)
  lakeside(w)
  eveningTrail(w)
  neighbors(w,grade)
  comet(w)
  driftingEmbers(w)
  finishCraft(w)
  w.spawn(-.42,grade(59.88)+1.601,59.88,.41,30.25,28.56)
}
