import * as T from 'three'
import type { World } from '../engine/World'
import { canvas, random } from '../engine/Textures'
import { Craft, lamp, paint } from './craft'
import { branch } from './grove'
import { paperLantern, stoneLantern } from './shrine'
import { shide } from './temple'

const { sin,cos,PI }=Math
const V=T.Vector3
const donors=['稲穂講','白川講','若葉会','西山講','木ノ花会','松風講']
const years=['昭和六十三年','平成九年','平成二十五年','平成三十年','令和二年','令和五年']

// One cylindrical impression per post, following the taper of the lacquer.
// The rear carries the date and the association that donated this gate.
function ink(c:Craft,side:number,serial:number){
  const style=(serial*5+Math.floor(serial/3))%donors.length
  return paint(c.w,'donor-'+side+'-'+style,()=>{
    const a=canvas(512,1024),rng=random(style*708+413)
    a.fillStyle=['#b8562363','#ad522846','#ff7a472e','#933b2f31','#f9442214','#ff2b1813'][style]
    a.fillRect(0,0,512,1024)
    for(let k=0;k<790;k++){
      const height=k<440?1024-rng()**2*359:rng()*1024
      a.fillStyle=k%3?'#391d193c':'#ffc27f54'
      a.fillRect(rng()*512,height,1+rng()*3,1+rng()**3*(9-style)*3.19)
    }
    a.textAlign='center'
    a.textBaseline='middle'
    a.fillStyle='#211514'
    a.font='bold 104px "Yu Mincho","Noto Serif CJK JP",serif'
    a.fillText(side>0?'奉':'納',512/3,258)
    const chars=side>0?donors[style]:years[style]+'吉日'
    a.font='bold 67px "Yu Mincho","Noto Serif CJK JP",serif'
    Array.from(chars).forEach((ch,i)=>a.fillText(ch,512*5/6,205+i*78))
    a.font='bold 57px "Yu Mincho","Noto Serif CJK JP",serif'
    Array.from(side>0?'稲荷':'大社').forEach((ch,i)=>a.fillText(ch,512/3,724+i*69))
    a.strokeStyle='#412018'
    a.lineWidth=5
    a.strokeRect(512/3-35,682,70,149)
    const map=new T.CanvasTexture(a.canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.81})
  })
}

export function dedication(c:Craft,serial:number){
  for(const side of [-1,1]){
    const bottom=1.005, top=3.38
    const radius=(y:number)=>.222-.216*.17*(y-.16)/4.42
    c.add('torii-script',()=>new T.CylinderGeometry(radius(top),radius(bottom),top-bottom,18,1,true,-2*PI/3),
      ink(c,side,serial),[side*1.945,(bottom+top)*.5,0],[1,1,1],[0,0,side*.026])
  }
}

export function kitsune(w:World,x:number,y:number,z:number,sign:number,scale=1) {
  const c=new Craft(w,x,y,z,sign*-.372,scale)
  const stone=w.mat('stone'),scarf=0xda1e19
  const body=0xf5f2de,shade=0xb8b499
  const round=(a:number,b:number,d:number,rx:number,ry:number,rz:number,
    tilt=0,tint=body,roll=0)=>{
    c.add('carved-fox',()=>new T.SphereGeometry(1,12,9),stone,[a,b,d],
      [rx,ry,rz],[tilt,0,roll],tint)
  }
  for(const [h,width,height,color] of [[.027,.958,.25,0xaaa886],[.208,.838,.116,shade],
    [.469,.707,.493,0xc1c0a2],[.731,.788,.097,shade],[.831,.867,.116,0xe4dec2]]){
    c.box(stone,0,h,0,width,height,width+.072,undefined,color)
  }
  c.box(stone,0,.267,.398,.751,.031,.061,undefined,0x87954c)
  round(0,1.235,-.116,.239,.396,.272,.246)
  round(0,1.505,.031,.209,.346,.22,.237)
  round(0,1.73,.105,.175,.212,.176,.239)
  // Raised tail and its carved ridge.
  c.add('fox-tail',()=>branch([new V(0,1.004,-.259),new V(.216,1.086,-.362),
    new V(.335,1.319,-.389),new V(.319,1.574,-.341),new V(.428,1.911,-.354)],.118,.009,11,9),
    stone,[0,0,0],[1,1,1],undefined,body)
  round(.317,1.399,-.364,.124,.256,.109,0,shade)
  for(const s of [-1,1]){
    round(s*.165,1.124,-.098,.127,.225,.232,-.47)
    round(s*.115,1.221,.176,.064,.328,.093,-.188)
    round(s*.124,.923,.257,.08,.064,.135)
    for(const r of [-1,1])round(s*.124+.027*r,.927,.362,.007,.021,.028,0,shade)
    round(s*.128,1.894,.139,.122,.132,.147,.172,body,s*.353)
  }
  round(0,1.941,.148,.216,.206,.209,.177)
  // Long tapered muzzle, ink-dark nose, pointed ears and slender eyes.
  c.column(stone,0,1.901,.365,.132,.332,.41,10,[1.414,0,0],body)
  round(0,1.941,.53,.063,.042,.044,0,0x474241)
  for(const s of [-1,1]){
    c.column(stone,s*.151,2.154,.141,.124,.355,.03,6,[.092,0,-s*.213],body)
    c.column(stone,s*.15,2.155,.195,.072,.213,.03,6,[.042,0,-s*.212],0x847167)
    round(s*.124,1.989,.308,.061,.017,.029,0,0x393132,s*.308)
    c.beam(0x58493d,[s*.036,1.902,.524],[s*.118,1.849,.293],.007)
  }
  c.column(scarf,0,1.739,.099,.228,.094,.914,16,[.166,0,0])
  c.add('kitsune-bib',()=>{
    const g=new T.PlaneGeometry(.401,.363,10,6)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),d=.5-v/.363
      p.setXYZ(i,u*(1-.131*d),v+d*(u*u*2.034+.013*sin(71*u)),-3.25*u*u+.014*sin(71*u))
    }
    g.computeVertexNormals()
    return g
  },scarf,[0,1.538,.302],[1,1,1])
  c.column(0xd59639,0,1.675,.329,.047,.065,.72,12)
  c.column(0x8d5822,0,1.647,.329,.052,.013,1,12)
  w.wall(x,z,.835*scale,.875*scale,sign*-.372)
}

function oracle(w:World,x:number,y:number,z:number){
  const c=new Craft(w,x,y,z,-.137)
  const wood=w.mat('wood',0xd6a27e),rng=random(174)
  const paper=paint(w,'fortunes',()=>{
    const m=w.mat('paper').clone()
    m.userData.wind=-.081
    m.side=T.DoubleSide
    return m
  })
  for(const side of [-1,1]){
    c.box(wood,1.474*side,1.06,0,.124,2.27,.129)
    c.box(0x46414b,1.474*side,2.22,0,.159,.084,.166)
    c.box(w.mat('stone'),1.474*side,.101,0,.346,.261,.348)
    c.box(wood,0,2.137,side*.16,3.449,.082,.407,[side*.46,0,0])
  }
  for(let j=0;j<5;j++){
    const h=.867+j*.257
    c.box(0x723f2c,0,h,0,2.947,.021,.024)
    for(let k=0;k<22;k++){
      if(rng()<.155)continue
      const u=-1.308+.125*k+rng()*.034,length=.095+rng()*.096
      const color=[0xffffff,0xfffffd,0xffd4df,0xfefefe][Math.floor(rng()*4)]
      c.box(0xf4ddd0,u,h,.044,.066,.056,.065,[0,0,.6])
      for(const side of [-1,1]){
        c.add('fortune-slip',()=>new T.PlaneGeometry(1,1,1,3).translate(0,-.5,0),
          paper,[u,h,.061],[.045,length,1],[-.453-rng()*.611,0,side*(.293+rng()*.359)],color)
      }
    }
  }
  w.wall(x,z,3.03,.305,-.137)
  let draw=0
  const verses=['小吉 · 溪水有声，归心自静。','中吉 · 叶落知秋，故人将至。','大吉 · 长夜过后，群山见晴。']
  w.interact(x,y+1.4,z,'系一纸秋愿',()=>{
    w.notify(verses[draw++%verses.length])
    w.sound('chime',x,y+1.5,z,.52)
    w.burst(x,y+1.66,z+.18,'gold')
  },2.13)
}

export function hokora(w:World,x:number,y:number,z:number,scale=1,heading=0){
  const c=new Craft(w,x,y,z,heading,scale)
  const wood=w.mat('wood'),red=w.mat('paint'),stone=w.mat('stone')
  const tile=w.mat('tile'),iron=0x342433
  c.box(stone,0,.151,0,2.112,.446,1.673)
  c.box(stone,0,.44,0,1.874,.174,1.424)
  c.box(wood,0,.603,0,1.931,.168,1.522)
  c.box(red,0,1.322,-.105,1.331,1.346,.993)
  for(const side of [-1,1]){
    const sideLight=lamp(w,1,true)
    c.box(sideLight,.268*side,1.262,.403,.455,.846,.04)
    for(const t of [0,.279,-.279])c.box(iron,.268*side,1.274+t,.449,.509,.024,.04)
    c.column(red,.614*side,1.325,.557,.082,1.38)
    c.box(wood,0,1.941,.604*side,2.036,.171,.135)
    c.box(tile,side*.602,2.285,0,1.462,.139,2.17,[0,0,-side*.463])
    c.box(iron,side*1.245,1.99,0,.101,.166,2.258)
    c.box(wood,side*.602,2.157,.943,1.423,.12,.165,[0,0,-side*.463])
    c.box(0xead9aa,.694*side,.776,.663,.141,.182,.144)
  }
  c.box(iron,0,2.64,0,.225,.181,2.298)
  c.add('small-gable',()=>{
    const p=new T.Shape()
    p.moveTo(-1.08,0);p.lineTo(0,.522);p.lineTo(1.08,0);p.closePath()
    return new T.ExtrudeGeometry(p,{depth:1.53,bevelEnabled:false}).translate(0,0,-.765)
  },wood,[0,2.034,0],[1,1,1],undefined,0xbc7449)
  c.box(0xd5a976,0,2.224,.79,.256,.348,.076)
  c.box(0x352738,0,2.224,.834,.217,.303,.038)
  c.box(0xd5a976,0,2.224,.859,.113,.113,.021,[0,0,.785])
  c.box(wood,0,2.048,0,1.158,.287,1.351)
  shide(c,1.779,.717,.798)
  w.wall(x,z,2.11*scale,1.69*scale,heading)
  w.shelter(x,z,2.477*scale,2.157*scale,y+1.991*scale,heading)
}

export function sanctuary(w:World,base:number) {
  oracle(w,-11.677,base,-24.535)
  hokora(w,-17.216,base,-29.342,1.257)
  hokora(w,-22.179,base,-27.433,.857,.492)
  hokora(w,-20.416,base,-27.983,.629,.346)
  for(const s of [-1,1]){
    stoneLantern(w,-17.216+2.107*s,base,-27.127,.68)
    paperLantern(w,-17.216+1.24*s,base+3.15,-28.285,.734)
    kitsune(w,20+2.944*s,base,-21.945,s,.845)
  }
}
