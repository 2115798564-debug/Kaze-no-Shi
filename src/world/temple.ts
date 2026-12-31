import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { World } from '../engine/World'
import { Craft, lamp, paint } from './craft'
import { paperLantern, windChime } from './shrine'
import { canvas } from '../engine/Textures'

const {sin,cos,PI}=Math
const V=T.Vector3
const bronze=0xbb8d4c, ebony=0x302433

// Roof surface and the cedar underside share the same curvature at the eaves.
function roof(c:Craft,h:number,r:number,d:number,peak:number) {
  const w=c.w
  const tiles=w.mat('tile',0xe2d7cc,4,2)
  const cedar=w.mat('wood',0x9b6546)
  const up=(u:number,v:number)=>peak*(1-v)**1.36+Math.pow(u,4)*(.126+v*.22)
  for(const s of [-1,1]) {
    const key='irimoya-'+r+'-'+d+'-'+s
    const curve=()=>{
      const g=new T.PlaneGeometry(1,1,24,16)
      const pos=g.attributes.position
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i)*2,v=.5-pos.getY(i)
        pos.setXYZ(i,u*r*s,up(u,v),s*d*v)
      }
      g.computeVertexNormals()
      return g
    }
    c.add(key,curve,tiles,[0,h,0],[1,1,1])
    c.add(key+'-under',()=>{
      const g=curve(), indices=g.index!
      for(let i=0;i<indices.count;i+=3) {
        const a=indices.getX(i)
        indices.setX(i,indices.getX(i+2));indices.setX(i+2,a)
      }
      g.computeVertexNormals()
      return g
    },cedar,[0,h-.1,0],[1,1,1])
    for(let j=-12;j<12;j++){
      const u=j/12,v=(j+1)/12
      c.beam(ebony,[u*r,h+up(u,1)-.054,d*s],[v*r,h+up(v,1)-.054,d*s],.18,.22)
      c.beam(bronze,[u*r,h+up(u,1)-.12,d*s+s*.114],[v*r,h+up(v,1)-.12,d*s+s*.114],.029)
      c.beam(ebony,[u*r,h+up(u,0),0],[v*r,h+up(v,0),0],.287)
    }
    for(let i=-8;i<=8;i++) {
      const u=i/8
      for(let k=0;k<6;k++) c.beam(ebony,[u*r,h+up(u,k/6)+.016,s*d*k/6],
        [u*r,h+up(u,(k+1)/6)+.016,s*d*(k+1)/6],i===8||i===-8?.141:.062)
      c.box(cedar,u*r*.966,h-.214+up(u,1),s*d*.797,.109,.159,d*.395,[s*.231,0,0])
      c.box(0xd5b988,u*r*.966,h-.353+up(u,1),s*d*.985,.132,.146,.069)
    }
    for(const i of [-1,1]){
      c.box(cedar,i*r*.771,h-.322,s*d*.673,.87,.248,.8)
      c.box(ebony,i*r*.771,h-.21,s*d*.673,1.043,.105,1.052)
    }
    c.box(cedar,0,h-.286,s*d*.685,r*1.778,.284,.193)
    c.box(ebony,s*r*.771,h-.27,0,.204,.209,d*1.72)
  }
}

export function shide(c:Craft,h:number,front:number,width:number) {
  const paper=paint(c.w,'shide',()=>{
    const m=c.w.mat('paper').clone();m.userData.wind=-.123;m.side=T.DoubleSide
    return m
  })
  for(let i=-12;i<12;i++){
    const f=i/12,g=(i+1)/12
    c.beam(0xceb074,[f*width,h+.234*f*f,front],[g*width,h+.234*g*g,front],.076)
    if((i+12)%4===2) {
      c.add('shide',()=>{
        const s=new T.Shape()
        const p=[[0,0],[.141,0],[.225,-.134],[.135,-.134],[.244,-.29],[.15,-.29],[.245,-.464],
          [.121,-.512],[0,-.256],[.087,-.256],[0,-.111],[.075,-.111]]
        p.forEach(([x,y],j)=>j?s.lineTo(x,y):s.moveTo(x,y))
        s.closePath()
        const g=new T.ShapeGeometry(s)
        const uv=g.attributes.uv
        for(let k=0;k<uv.count;k++)uv.setY(k,1+uv.getY(k)*1.9)
        return g
      },paper,[f*width-.11,h+.234*f*f,front+.034],[1,1,1])
    }
  }
}

export function ema(w:World,x:number,y:number,z:number) {
  const c=new Craft(w,x,y,z)
  const wood=w.mat('wood',0xc99876), top=w.mat('tile')
  for(const s of [-1,1]){
    c.box(wood,s*1.731,1.119,0,.147,2.425,.166)
    c.box(w.mat('stone'),s*1.731,.067,0,.298,.364,.315)
    c.box(top,0,2.344,s*.265,4.058,.142,.599,[s*.381,0,0])
  }
  c.box(ebony,0,2.493,0,4.218,.127,.112)
  for(let r=0;r<4;r++){
    const h=.855+.421*r
    c.box(wood,0,h,0,3.646,.091,.127)
    for(let j=-4;j<=4;j++){
      const px=j*.354
      const color=paint(w,'ema-'+((j+4+r)%3),()=>{
        const a=canvas(256)
        a.fillStyle='#e0aa6f';a.fillRect(0,0,256,256)
        for(let i=0;i<44;i++){
          a.fillStyle='rgba(112,56,22,.12)';a.fillRect(0,256*w.rng(),256,w.rng()*3)
        }
        a.fillStyle='#b83f24';a.beginPath();a.arc(64,155,28,0,PI*2);a.fill()
        a.fillStyle='#4d2b23';a.font='bold 42px serif'
        a.fillText(['良縁','平安','幸福'][(j+4+r)%3],112,168)
        const tex=new T.CanvasTexture(a.canvas);tex.colorSpace=T.SRGBColorSpace
        const m=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide});m.userData.wind=-.045;return m
      })
      c.beam(0x972f2a,[px,h,.11],[px,h-.18,.135],.012)
      c.add('ema-plaque',()=>{
        const p=new T.Shape()
        p.moveTo(-.149,-.243);p.lineTo(.149,-.243);p.lineTo(.149,-.076)
        p.lineTo(0,0);p.lineTo(-.149,-.076);p.closePath()
        const g=new T.ExtrudeGeometry(p,{depth:.017,bevelEnabled:false})
        const uv=g.attributes.uv
        for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*3.3+.5,1+uv.getY(k)*4)
        return g
      },color,[px,h-.119,.112],[1,1,1],[0,0,(w.rng()-.5)*.34])
    }
  }
  w.wall(x,z,3.69,.346)
  w.interact(x,y+1.33,z+.16,'轻触绘马',()=>{
    w.sound('chime',x,y+1.28,z)
    w.burst(x,y+1.2,z,'gold')
    w.notify('祝你珍视的人，四季平安。')
  })
}

export function chozu(w:World,x:number,y:number,z:number){
  const c=new Craft(w,x,y,z)
  const stone=w.mat('stone',0xd2cdbf),wood=w.mat('wood',0x966e4d),bamboo=0x86915a
  roof(c,2.85,2.79,2.023,1.02)
  w.shelter(x,z,5.58,4.046,y+2.816)
  for(const i of [-1,1]) for(const j of [-1,1]){
    c.column(wood,i*2.074,1.282,j*1.356,.124,2.728)
    c.column(stone,i*2.074,.12,j*1.356,.207,.417,1,8)
    w.block(x+i*2.074,z+j*1.356,.16)
  }
  shide(c,2.237,1.412,2.037)
  c.box(stone,0,.266,0,2.317,.673,1.332)
  for(const s of [-1,1]) {
    c.box(stone,s*1.095,.678,0,.164,.332,1.293)
    c.box(stone,0,.672,s*.615,2.336,.351,.143)
    c.column(bamboo,s*.96,.92,-.911,.093,2.017)
    for(const h of [.23,.77,1.26,1.69])c.column(0x5b6443,s*.96,h,-.911,.102,.042)
  }
  c.beam(bamboo,[-1.281,1.394,-.911],[1.33,1.394,-.911],.191)
  c.beam(bamboo,[0,1.394,-.96],[0,1.186,-.09],.141)
  c.beam(0x3e412d,[0,1.186,-.096],[0,1.182,-.077],.11)
  for(let i=-1;i<=1;i++){
    const u=i*.577
    c.beam(wood,[u,.996,.168],[u+.116,.849,.843],.041)
    c.lathe('hishaku',[[0,0],[.085,0],[.116,.148],[.104,.148],[.09,.027],[0,.027]],
      0xba965a,u,.862,.191,1,16)
  }
  w.wall(x,z,2.35,1.38)
  w.water(x,z,y+.768,2.086,1.148,'river',()=>.342)
  const flow=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new V(0,1.185,-.083),
    new V(0,1.146,-.021),new V(0,.982,.032),new V(0,.754,.057)]),16,.016,8,false),
    new T.MeshStandardMaterial({color:0xe7fbff,roughness:.12,transparent:true,opacity:.71}))
  flow.position.set(x,y,z);w.scene.add(flow)
  let last=-1
  w.tick(t=>{
    flow.scale.x=1+.176*sin(t*19)
    if(t-last>.51){last=t;w.ripple(x,z+.057)}
  })
  w.sound('brook',x,y+1,z,.26)
  windChime(w,x+1.48,y+2.63,z+1.745)
}

function bell(w:World,x:number,y:number,z:number){
  const pivot=new T.Group()
  pivot.position.set(x,y,z);w.scene.add(pivot)
  const brass=new T.MeshStandardMaterial({color:0xd8a554,metalness:.74,roughness:.28})
  const shell=[[0,-.57],[.136,-.541],[.231,-.432],[.284,-.301],[.286,-.231],
    [.31,-.207],[.31,-.162],[.27,-.151],[.221,-.084],[.089,0],[0,.042]]
  pivot.add(new T.Mesh(new T.LatheGeometry(shell.map(([r,v])=>new T.Vector2(r,v)),24),brass))
  for(const side of [-1,1]){
    const braid=Array.from({length:85},(_,j)=>{
      const angle=j*.439
      return new V(side*.039*sin(angle),-.488-j*.0277,side*.039*cos(angle))
    })
    const mat=w.mat('wood',side>0?0xff3f26:0xffe6b3)
    pivot.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(braid),164,.044,8,false),mat))
  }
  const tassel:T.BufferGeometry[]=[]
  for(let i=0;i<26;i++){
    const a=i*2.4
    tassel.push(new T.CylinderGeometry(.012,.024,.32+.14*w.rng(),5)
      .rotateZ(.16).translate(.105,-2.932,0).rotateY(a))
  }
  pivot.add(new T.Mesh(mergeGeometries(tassel),w.mat('wood',0xeac584)))
  tassel.forEach(g=>g.dispose())
  for(const v of [-.591,-2.694]){
    const collar=new T.Mesh(new T.CylinderGeometry(.104,.118,.093,16),brass)
    collar.position.y=v;pivot.add(collar)
  }
  let struck=-20
  w.interact(x,y-2.34,z,'摇响神铃',()=>{
    if(w.time-struck<1.38)return
    struck=w.time
    w.sound('bell',x,y-.56,z)
    w.burst(x,y-.62,z,'gold')
    w.notify('余音翻过山岭，穿过整片红叶。')
  },3.01)
  w.tick(t=>{
    const f=t-struck
    pivot.rotation.x=.43*Math.exp(-f*1.087)*sin(f*6.49)+.012*sin(t*.94)
    pivot.rotation.z=.116*Math.exp(-f*.932)*sin(f*5.931)
  })
}

export function honden(w:World,x:number,y:number,z:number) {
  const c=new Craft(w,x,y,z),wood=w.mat('wood',0x773c2d),red=w.mat('paint')
  const deck=w.mat('wood',0xeab889,4,1)
  roof(c,4.944,6.848,4.818,2.413)
  w.shelter(x,z,13.696,9.636,y+4.91)
  for(const s of [-1,1]){
    for(const i of [-2,-1,0,1,2]){
      if(i===0&&s>0)continue
      c.column(red,i*2.529,2.666,s*3.176,.171,4.088)
      c.column(ebony,i*2.529,.967,s*3.176,.193,.488)
      c.column(bronze,i*2.529,1.229,s*3.176,.202,.069)
      c.box(wood,i*2.529,4.434,s*3.176,.863,.239,.641)
    }
    c.box(wood,s*5.089,2.698,0,.172,3.445,6.358)
    c.box(ebony,s*5.832,1.628,0,.194,.164,8.364)
    for(let j=-7;j<=7;j++) c.box(red,s*5.832,1.266,j*.549,.092,.879,.092)
    for(let i=1;i<=2;i++) paperLantern(w,x+s*(i*1.599+.912),y+4.464,z+3.809,1.286)
  }
  for(let i=-3;i<=3;i++) {
    c.box(wood,i*1.38,2.72,.748,1.412,3.584,.296)
    c.box(lamp(w,Math.abs(i)%4),i*1.38,2.821,.915,1.26,2.611,.052)
    for(let j=-2;j<=2;j++) c.box(wood,i*1.38+j*.269,2.821,.954,.047,2.703,.054)
    for(let j=-4;j<=4;j++) c.box(wood,i*1.38,2.821+j*.281,.965,1.277,.041,.05)
  }
  c.box(w.mat('stone'),0,.307,0,11.914,.719,8.49)
  for(let j=-15;j<=15;j++)c.box(deck,0,.753,j*.275,12.051,.209,.269)
  for(let i=0;i<5;i++) {
    const h=.85-.17*i,f=4.439+i*.439
    c.box(deck,0,h-.11,f,5.17,.223,.443)
    w.seat(x-1.99,y+h,z+f,x-3,y+1,z+36,1.77)
    w.seat(x+1.99,y+h,z+f,x+3,y+1,z+36,1.77)
  }
  w.walk((a,b)=>{
    const u=Math.abs(a-x),v=b-z
    if(u<6 && Math.abs(v)<4.262)return y+.856
    if(u<2.6 && v>=4.262 && v<=6.489)return y+.856-(v-4.262)*.385
  },'wood')
  w.wall(x,z-1.168,10.421,4.29)
  c.box(red,0,4.16,3.467,10.143,.264,.317)
  c.box(wood,0,1.344,2.765,2.329,.933,.981)
  for(let i=-6;i<=6;i++)c.box(bronze,i*.178,1.864,2.765,.069,.135,1.038)
  w.wall(x,z+2.765,2.344,1.042)
  shide(c,3.681,3.69,2.521)
  bell(w,x,y+4.1,z+3.976)
}
