import * as T from 'three'
import type { World } from '../engine/World'
import { Craft, lamp, paint } from './craft'
import { porch } from './hillside'
import { canvas } from '../engine/Textures'

// Interior shadows are printed on the emissive texture itself, so that the
// curtains, lintels, flowerpots and pendants still read in full darkness.
function windowLight(w:World,kind:number){
  return paint(w,'curtain-'+kind,()=>{
    const a=canvas(256),warm=['#ffd69a','#ffb36f','#ffeac0','#d8e7f3'][kind]
    const glow=a.createRadialGradient(127,90,1,127,102,179)
    glow.addColorStop(0,'#fff6d7');glow.addColorStop(.42,warm);glow.addColorStop(1,'#81555c')
    a.fillStyle=glow;a.fillRect(0,0,256,256)
    a.fillStyle='#462b3bad'
    if(kind!==3){
      const x=91+kind*37
      a.fillRect(x-1,0,3,42)
      a.beginPath();a.moveTo(x-10,42);a.lineTo(x+10,42);a.lineTo(x+22,62);a.lineTo(x-22,62);a.fill()
    }
    a.fillStyle='#4a3347a0'
    a.fillRect(0,233,256,23)
    const q=kind%2?78:175
    a.fillRect(q-16,208,32,27)
    for(let j=-3;j<=3;j++){
      a.beginPath();a.ellipse(q+j*6,194+Math.abs(j)*3,6,23,j*.36,0,2*Math.PI);a.fill()
    }
    for(let x=0;x<256;x++){
      const left=x<128,width=left?55-7*kind:31+7*kind
      const px=left?x:256-x
      a.fillStyle='rgba(74,42,71,'+(.47+.24*Math.cos(px*.47))+')'
      const length=Math.max(0,1-(px-width)/21)
      if(px<=width)a.fillRect(x,0,1,256)
      else {a.fillRect(x,0,1,166*length);a.fillRect(x,256-90*length,1,90*length)}
    }
    const map=new T.CanvasTexture(a.canvas);map.colorSpace=T.SRGBColorSpace
    const mat=new T.MeshStandardMaterial({map,emissiveMap:map,color:0xbeb5bd,emissive:0xfff6de,roughness:.32})
    w.light(mat,1.74,.12)
    return mat
  })
}

export function pot(w: World,x:number,y:number,z:number,scale:number) {
  const c=new Craft(w,x,y,z,w.rng()*Math.PI,scale)
  c.lathe('flower-pot',[[0,0],[.184,0],[.223,.327],[.245,.327],[.245,.381],[.211,.388],[0,.332]],
    0xb56448,0,0,0,1,10)
  c.column(0x4d3127,0,.366,0,.204,.028)
  for(let i=0;i<6;i++) {
    const a=i*2.399
    c.add('sprig',()=>new T.PlaneGeometry(),w.mat('leaf'),[Math.cos(a)*.157,.654,Math.sin(a)*.157],
      [.625,.725,1],[.4,a,.23],i%2?0x558239:0x729a43)
  }
  for(let i=0;i<2;i++) c.add('sprig',()=>new T.PlaneGeometry(),w.mat('petal'),
    [i*.21-.11,.818,0],[.358,.37,1],[0,i*1.38,0],i===1?0xeda8ba:0xffdd9c)
}

export function streetlamp(w: World,x:number,y:number,z:number,yaw:number) {
  const c=new Craft(w,x,y,z,yaw)
  const grey=0x42444c
  c.column(grey,0,2.16,0,.069,4.42)
  c.column(grey,0,.33,0,.112,.76)
  c.column(0x9e8c6a,0,.72,0,.118,.044)
  c.beam(grey,[0,4.318,0],[0,4.318,.875],.087)
  c.beam(grey,[0,3.823,0],[0,4.318,.553],.044)
  c.lathe('enamel-shade',[[0,-.139],[.269,-.139],[.269,-.089],[.119,-.044],[.098,.03],[0,.071]],
    grey,0,4.261,.858)
  c.lathe('opal-shade',[[0,-.323],[.106,-.289],[.143,-.221],[.165,-.128],[0,-.125]],
    lamp(w,1,true),0,4.26,.858)
  w.block(x,z,.118)
}

// Street facade faces local +Z. Cornices and foundation extend down the
// hillside so the lowest corner never hangs free above the sloping road.
export function townhouse(w: World,x:number,y:number,z:number,yaw:number,index:number) {
  const c=new Craft(w,x,y,z,yaw)
  const dark=0x394049, rail=0x5c5151, wood=w.mat('wood',0x995f49)
  const colors=[0xd2bfb0,0xeed6b9,0x799492,0xa1917a,0xe5ba94,0xa0acc6]
  const plaster=paint(w,'plaster',()=>{
    const m=w.mat('paper').clone()
    m.map=null
    return m
  })
  const roof=w.mat('tile',[0xf4ecf2,0xa17569,0x81919a][index%3],4,2)
  w.wall(x,z,7.423,6.26,yaw)
  w.shelter(x,z,8.168,7.276,y+5.438,yaw)
  c.box(w.mat('stone',0x9596a0,5,3),0,-1.556,0,7.31,3.36,6.25)
  c.box(plaster,0,2.794,0,7.15,5.437,6.08,undefined,colors[index%colors.length])
  for(const s of [-1,1]) {
    c.box(roof,0,6.109,1.81*s,8.22,.156,3.96,[s*.35,0,0])
    c.box(dark,0,5.422,3.663*s,8.258,.2,.163)
    c.box(wood,0,2.916,3.062*s,7.294,.127,.182)
    c.box(wood,s*3.52,2.813,3.053,.147,5.506,.172)
    c.box(wood,s*3.52,2.813,-3.053,.147,5.506,.172)
    c.box(wood,s*3.538,2.916,0,.186,.131,6.082)
    c.column(rail,s*3.426,2.718,3.259,.056,5.486)
    c.beam(rail,[s*3.426,5.376,3.259],[s*3.426,5.4,3.667],.096)
    for(const side of [-1,1]) c.beam(wood,[s*4.019,5.441,3.664*side],
      [s*4.019,6.787,0],.184,.165)
    for(const floor of [1.548,4.245]) {
      const pane=(index+(s>0?2:0)+(floor>2?1:0))%4
      const glass = (index+pane*2)%5===1 ? w.mat('plain',0x515567) : windowLight(w,pane)
      // Shutters frame each opening and the transom catches the sunset.
      c.box(dark,s*2.139,floor,3.082,2.146,1.579,.101)
      c.box(glass,s*2.139,floor,3.141,1.983,1.415,.044)
      c.box(wood,s*2.139,floor-.827,3.197,2.265,.111,.31)
      c.box(wood,s*2.139,floor+.492,3.174,2.12,.044,.05)
      for(let j=-1;j<=1;j++) c.box(dark,s*2.139+j*.499,floor,3.184,.045,1.491,.056)
      if((index+pane)%4===0) {
        for(let k=0;k<8;k++)c.box(wood,s*2.139,floor+.693-k*.114,3.236,2.131,.106,.07)
      }
      c.box(dark,s*3.595,floor,0,.097,1.416,2.613)
      c.box(glass,s*3.654,floor,0,.037,1.296,2.497)
      for(let j=-2;j<=2;j++) c.box(dark,s*3.687,floor,j*.445,.048,1.297,.039)
      c.box(wood,s*3.73,floor-.695,0,.326,.107,2.767)
      c.box(roof,s*3.816,floor+.852,0,.672,.091,2.912,[0,0,-s*.162])
      for(const sign of [-1,1])c.beam(rail,[s*3.596,floor+.52,sign*1.34],[s*4.024,floor+.762,sign*1.34],.043)
    }
  }
  c.beam(dark,[-4.192,6.851,0],[4.192,6.851,0],.174)
  c.add('gable',()=>{
    const s=new T.Shape()
    s.moveTo(-3.086,0);s.lineTo(0,1.135);s.lineTo(3.086,0);s.closePath()
    return new T.ExtrudeGeometry(s,{depth:7.119,bevelEnabled:false}).translate(0,0,-3.56)
  },plaster,[0,5.491,0],[1,1,1],[0,Math.PI*.5,0],colors[index%colors.length])
  c.box(wood,0,1.292,3.089,1.641,2.455,.141)
  c.box(lamp(w,index%4),0,1.691,3.164,1.37,1.239,.04)
  for(let k=-4;k<=4;k++) c.box(wood,k*.16,1.318,3.206,.042,2.271,.064)
  c.box(0xd9b16a,-.566,1.211,3.273,.033,.386,.041)
  c.box(w.mat('stone'),0,.032,3.375,1.762,.177,.664)
  // Balcony with balusters, projecting drip cap, and a split AC condenser.
  c.box(dark,0,2.776,3.558,6.717,.17,1.189)
  c.box(rail,0,3.643,4.081,6.664,.077,.081)
  if(index%3===1||index===6){
    const x=index%2===0?-3.118:3.118
    c.column(dark,x,2.428,4.046,.012,.613)
    c.lathe('porch-shade',[[.086,.166],[.134,.124],[.151,0],[.134,-.121],[.086,-.17]],lamp(w,index%3),x,2.068,4.046)
    for(const k of [-1,1])c.column(dark,x,2.068+k*.165,4.046,.094,.047)
    for(let j=-3;j<=3;j++)c.column(0x973d20,x,2.068+j*.036,4.046,.152-.012*(j/3)**2,.006)
  }
  c.box(rail,0,3.044,4.081,6.664,.077,.081)
  if(index%3===2)c.box(plaster,0,3.194,4.014,6.681,.764,.164,undefined,colors[index%colors.length])
  else for(let k=-14;k<=14;k++) c.box(rail,k*.236,3.256,4.081,.031,.829,.031)
  for(const k of [-1,1]) c.box(rail,k*3.297,3.643,3.612,.065,.077,1.069)
  const sx=index%2===0? 2.714 : -2.714
  c.box(0xcac5b4,sx,3.218,3.451,1.113,.718,.481)
  c.column(0x535766,sx-.141,3.219,3.71,.277,.03,1,18,[Math.PI/2,0,0])
  for(let j=-5;j<=5;j++) c.box(0xafa99b,sx-.142,3.218+j*.05,3.734,.592,.019,.017)
  for(const rad of [.098,.256]) c.add('fan-'+rad,()=>new T.TorusGeometry(rad,.012,4,20),
    0xbab6ad,[sx-.14,3.219,3.753],[1,1,1])
  c.box(0x86877c,sx+.362,3.362,3.703,.157,.071,.019)
  if(index%3!==1) {
    c.column(rail,-1.858,7.376,.333,.019,2.88)
    for(let k=-2;k<=2;k++) c.beam(rail,[-2.358,8.031+k*.144,.333],[-1.355,8.031+k*.144,.333],.024)
  }
  if(index%3===1) {
    c.box(0xe0d5b9,0,2.33,3.801,5.681,.096,1.667,[.169,0,0])
    for(let k=-5;k<=5;k++)c.box(0x764242,k*.502,2.369,3.81,.239,.11,1.677,[.169,0,0])
  }
  porch(c,index)
}

// Two aligned atlases keep daytime reflections independent of lit apartments.
function skylineMaterial(w: World,style:number) {
  return paint(w,'skyline-'+style,()=>{
    const map=document.createElement('canvas'), lamps=document.createElement('canvas')
    map.width=lamps.width=128
    map.height=lamps.height=256
    const a=map.getContext('2d')!, b=lamps.getContext('2d')!
    a.fillStyle=['#635f71','#2c445f','#737185','#3d3951'][style]; a.fillRect(0,0,128,256)
    b.fillStyle='#000'; b.fillRect(0,0,128,256)
    for(let x=0;x<8;x++) for(let y=0;y<14;y++) {
      const width=[11,15,8,13][style],height=[9,7,12,12][style]
      a.fillStyle=w.rng()<.68?'#43485f':'#848496'
      a.fillRect(2+x*16,5+y*18,width,height)
      b.fillStyle=w.rng()<(.31+.054*style)?(w.rng()<.63?'#ffcc91':'#b1c8e5'):'#08080d'
      b.fillRect(2+x*16,5+y*18,width,height)
      if(style===1&&y%3===1){
        a.fillStyle='#31485e';a.fillRect(x*16,y*18,16,3)
        b.fillStyle='#92aca1';b.fillRect(x*16,y*18,16,2)
      }
    }
    const albedo=new T.CanvasTexture(map), glow=new T.CanvasTexture(lamps)
    albedo.colorSpace=glow.colorSpace=T.SRGBColorSpace
    const m=new T.MeshStandardMaterial({map:albedo,emissiveMap:glow,emissive:0xffe8ce})
    w.light(m,1.57+style*.19,.095)
    return m
  })
}

export function skyline(w: World, x:number,y:number,z:number,yaw=0,scale=1,mast=true) {
  const c=new Craft(w,x,y,z,yaw,scale)
  const shells = [0,1,2,3].map(i=>skylineMaterial(w,i))
  for(let row=0;row<6;row++) for(let column=-15;column<=15;column++){
    const px=column*12+w.rng()*3.4, pz=row*11+w.rng()*4.2
    const h=13+row*2.026+w.rng()**2*(12+row*4.6), dx=6+w.rng()*5, dz=7+w.rng()*3
    const style=(row*19+column*11+239)%4
    c.add('distant-highrise',()=>new T.BoxGeometry(),shells[style],[px,h*.5-11,pz],
      [dx,h,dz],[0,w.rng()*.34-.17,0],w.rng()<.42?0xd4ccd9:0xffffff)
    c.add('distant-roof',()=>new T.BoxGeometry(),0x65687e,[px,h-10.6,pz],[dx*.57,1.74,dz*.67])
    if(style===2){
      c.add('distant-roof',()=>new T.BoxGeometry(),0x734958,[px+dx*.24,h-9.21,pz],[dx*.21,3.79,dz*.37])
      c.add('distant-roof',()=>new T.BoxGeometry(),lamp(w,style),[px+dx*.24,h-7.236,pz],[dx*.219,.273,dz*.394])
    }
    if(style===1&&row>1) {
      c.add('distant-highrise',()=>new T.BoxGeometry(),shells[0],[px,h-9.194,pz],[dx*.89,5.163,dz*.83])
      c.add('distant-roof',()=>new T.BoxGeometry(),0x868697,[px,h-6.349,pz],[dx*.7,.81,dz*.74])
    }
    if (w.rng()<.16) c.column(0x695d6f,px,h-8,pz,.164,5.72)
  }
  if(!mast) return
  // A two-tier lattice communications mast and alternating aircraft lights.
  const red=0xb34b3e,cream=0xe4c7ad
  const levels=[[0,9.7],[16,4.1],[31,2.32],[45,1.75],[55,.63],[66,.16]]
  for(let i=1;i<levels.length;i++) {
    const [h0,a]=levels[i-1], [h1,b]=levels[i]
    const color=i%2===1?red:cream
    for(const s of [-1,1]) for(const k of [-1,1]) {
      const up:[number,number,number]=[-24+s*b,h1,20+k*b]
      c.beam(color,[-24+s*a,h0,20+k*a],up,.539)
      c.beam(color,[-24-s*a,h0,20+k*a],up,.258)
      c.beam(color,[-24+s*a,h0,20-k*a],up,.258)
      c.beam(color,[-24+s*b,h1,20-k*b],up,.375)
    }
    if(i===1||i===3){
      c.box(red,-24,h1,20,b*2.8,2.93,b*2.8)
      c.box(lamp(w,0,true),-24,h1+.28,20,b*2.867,1.55,b*2.867)
    }
  }
  c.column(lamp(w,2,true),-24,66.02,20,.377,1.236)
}
