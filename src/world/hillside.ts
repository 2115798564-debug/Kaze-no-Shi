import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { World } from '../engine/World'
import { canvas, random } from '../engine/Textures'
import { Craft, paint, lamp } from './craft'

const {sin,cos,PI}=Math
const iron=0x33343e
const cloth=(w: World)=>paint(w,'linen',()=>{
  const m=w.mat('paper',0xffffff).clone()
  m.side=T.DoubleSide
  m.userData.wind=-.135
  return m
})

// One atlas accommodates both street signs and the tiny nameplates on mailboxes.
function enamel(c:Craft,kind:number,x:number,y:number,z:number,width:number,height:number,rot=0){
  const sheet=paint(c.w,'hill-signs',()=>{
    const a=canvas(1024)
    const words=['珈琲','星見荘','雑貨','星見書房','小野','吉川','星野','長谷川',
      '森商店','お茶','東坂','山の駅','パン','水野','星月','あおい']
    a.textAlign='center';a.textBaseline='middle'
    words.forEach((s,i)=>{
      a.save();a.translate((i%4)*256,Math.floor(i/4)*256)
      a.fillStyle=['#d89545','#365477','#ba5245','#3a7772','#fff6df'][Math.min(i,4)]
      a.fillRect(0,0,256,256)
      a.strokeStyle=a.fillStyle=i<4?'#fff0ce':'#40473e'
      a.lineWidth=6;a.strokeRect(10,10,236,236)
      if(i<4){
        a.font='bold 76px serif'
        for(let j=0;j<s.length;j++)a.fillText(s[j],128,27+202*(j+.5)/s.length,148)
      }else{
        a.font='bold 101px serif';a.fillText(s,128,127,216)
      }
      a.restore()
    })
    const map=new T.CanvasTexture(a.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffcc9c,side:T.DoubleSide})
    c.w.light(m,1.22,.17);return m
  })
  c.add('hill-sign-'+kind,()=>{
    const g=new T.PlaneGeometry()
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,(kind%4+.01+uv.getX(i)*.98)/4,(3-Math.floor(kind/4)+.01+uv.getY(i)*.98)/4)
    return g
  },sheet,[x,y,z],[width,height,1],[0,rot,0])
}
function bicycle(c:Craft) {
  const hub=.36
  for(const s of [-1,1]){
    const x=.576*s
    for(const [k,r,mat] of [[0,.335,iron],[1,.302,0xb4b1a0]])c.add('cycle-ring-'+k,()=>new T.TorusGeometry(r,k?.012:.022,6,26),mat,[x,hub,0],[1,1,1])
    for(let i=0;i<6;i++){
      const u=.299*cos(PI*i/6),v=.299*sin(PI*i/6)
      c.beam(0x8d929b,[x-u,hub-v,0],[x+u,hub+v,0],.005)
    }
    c.beam(0x4c776c,[x,hub,0],[s*.366,.849,0],.041)
    c.beam(0x4c776c,[s*.366,.849,0],[-.099,.316,0],.045)
  }
  c.beam(0x328578,[-.575,hub,0],[-.101,.31,0],.038)
  c.beam(0x328578,[-.353,.847,0],[.366,.847,0],.045)
  c.box(0x713e2d,-.33,.87,0,.239,.065,.136)
  c.beam(iron,[.355,.84,0],[.334,1.013,0],.03)
  c.beam(iron,[.33,1.013,-.3],[.33,1.013,.3],.028)
  c.box(0xba8d61,.567,.805,0,.269,.043,.31)
  for(let i=0;i<3;i++){
    const h=.845+.062*i
    for(const s of [-1,1]){
      c.box(0xc39d6c,.567,h,s*.146,.27,.046,.017)
      c.box(0xc39d6c,.567+s*.123,h,0,.02,.046,.304)
    }
  }
}

function hanging(c:Craft,index:number){
  const line=cloth(c.w)
  c.beam(0x717478,[-2.83,4.814,3.871],[2.75,4.814,3.871],.026)
  for(const side of [-1,1])c.beam(iron,[side*2.65,4.828,3.89],[side*2.65,5.438,3.633],.026)
  const drape=()=>{
    const g=new T.PlaneGeometry(1,1,8,5)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setZ(i,.024*sin(PI*7*p.getX(i))+.024*cos(PI*.7*p.getY(i)))
    g.computeVertexNormals();return g
  }
  for(let j=-2;j<3;j++){
    const x=j*.821,h=.66+.19*((index+j+3)%3)
    const col=[0xc3d5ea,0xf8e2db,0x637991,0xffead5,0xaa6476][(index+j+7)%5]
    if((j+index)%3===0) {
      c.beam(iron,[x-.293,4.59,3.885],[x,4.815,3.885],.015)
      c.beam(iron,[x+.293,4.59,3.885],[x,4.815,3.885],.015)
      c.add('cotton-shirt',()=>{
        const outline=new T.Shape(),coords=[[-.22,0],[-.102,.018],[0,-.055],[.1,.018],[.22,0],[.387,-.105],[.313,-.257],[.237,-.193],[.249,-.656],[-.249,-.656],[-.237,-.193],[-.313,-.257],[-.387,-.105]]
        coords.forEach(([x,y],i)=>i?outline.lineTo(x,y):outline.moveTo(x,y));outline.closePath()
        const g=new T.ShapeGeometry(outline),uv=g.attributes.uv
        for(let k=0;k<uv.count;k++)uv.setXY(k,.5+uv.getX(k),1+uv.getY(k)*1.52)
        return g
      },line,[x,4.622,3.88],[.96,.89,1],undefined,col)
    }else {
      c.add('cloth-sheet',drape,line,[x,4.804-h*.5,3.886],[.68,h,1],undefined,col)
      for(const d of [-.245,.245])c.box(0x9a7e5d,x+d,4.787,3.903,.041,.083,.046)
    }
  }
}

export function porch(c:Craft,index:number) {
  const w=c.w,timber=w.mat('wood',0x965a3d)
  const side=index%2?1:-1
  // Rain chains, drain, cooling fins, gas meter and service entrance.
  c.box(0x39404b,0,5.395,3.765,8.151,.082,.103)
  c.column(0xa9a298,side*3.26,1.538,3.226,.032,2.86)
  for(const h of [.597,1.502,2.274])c.column(iron,side*3.26,h,3.226,.049,.066)
  c.box(0xc6baa3,side*3.17,1.53,3.321,.396,.411,.166)
  c.box(0x41474b,side*3.17,1.594,3.411,.245,.124,.046)
  c.box(0xc08957,side*3.17,1.436,3.414,.071,.055,.037)
  c.box(0xb83e30,-.879,.921,3.321,.329,.382,.214)
  c.box(iron,-.876,1.019,3.439,.238,.052,.023)
  enamel(c,4+index%4,.952,1.689,3.178,.324,.163)
  if(index%3!==1)hanging(c,index)
  if(index%3===1||index===5||index===6) {
    const code=index===5?0:index===6?1:index%4
    // Projecting double-sided blade signs are readable from either stair landing.
    const room=index%2===0?-1:1,ax=room*2.976
    for(const v of [2.528,4.358])c.box(iron,ax,v,4.259,.059,.085,1.614)
    c.box(iron,ax,3.462,4.771,.14,1.949,.836)
    for(const s of [-1,1])enamel(c,code,ax+s*.074,3.462,4.771,.742,1.822,PI*.5*s)
    const cloths=[0x8d3a2d,0x436784,0x3a655e,0xab6a43]
    for(let j=-2;j<3;j++){
      c.add('noren',()=>new T.PlaneGeometry(1,1,3,6),cloth(w),[j*.349,1.973,3.581],[.34,.689,1],undefined,cloths[code])
      c.box(timber,j*.349,2.336,3.56,.401,.037,.038)
    }
  }
  if(index%3!==0){
    const [x,y,z]=c.point(side*2.119,.12,3.616)
    bicycle(new Craft(w,x,y,z,-side*PI*.5,.927))
  }
  // A different roofline on each family of houses.
  if(index%3===1){
    for(let j=0;j<6;j++){
      c.box(0x344c6b,j*.75-1.9,6.23,1.868,.729,.069,2.41,[.35,0,0])
      c.box(0xa8b4b7,j*.75-1.9,6.27,1.86,.014,.071,2.404,[.35,0,0])
    }
  }else if(index%3===0){
    c.box(timber,1.712,6.583,1.68,2.368,1.12,1.921)
    c.box(0x414453,1.712,7.133,1.68,2.71,.135,2.166,[.061,0,0])
    c.box(lamp(w,index%4),1.712,6.66,2.649,1.924,.537,.038)
    for(let i=-2;i<=2;i++)c.box(timber,1.712+i*.425,6.654,2.689,.064,.64,.054)
  }else{
    c.column(0x736866,-1.263,6.774,.981,.172,1.839)
    c.column(0x3a424a,-1.263,7.717,.981,.249,.131)
  }
  const vine=w.mat('leaf')
  for(const s of [-1,1]){
    if((index+s)%3===0)continue
    c.box(timber,s*1.85,3.217,4.117,1.795,.341,.245)
    c.box(iron,s*1.85,3.37,4.122,1.827,.043,.267)
    for(let j=0;j<9;j++){
      const x=s*1.85+j*.184-.74
      c.add('garland',()=>new T.PlaneGeometry(1,1,3,3),vine,[x,3.257+.221*cos(index+j),4.318],
        [.528,.646+j%4*.144,1],[.348,.422*sin(j),PI+.264*cos(j)],j%2===1?0x648644:0x708e5e)
      if(j%3!==1)c.add('garland',()=>new T.PlaneGeometry(),w.mat('petal'),[x,3.51,4.351],
        [.396,.411,1],[.118,j*.21-.4,.2],j%2?0xff916a:0xffdeba)
    }
  }
}
function shop(w:World,s:number,z:number) {
  const x=s*10.63,y=w.height(s*6.055,z)
  const c=new Craft(w,x,y,z,-s*PI*.5)
  const pillar=0x343f47, cream=0xfff3d1
  const board=s>0?0x467367:0x814745
  w.wall(x,z,7.28,9.44)
  w.shelter(x,z,7.941,9.508,y+3.76)
  c.box(w.mat('stone'),0,-.953,0,9.391,2.231,7.216)
  c.box(cream,0,1.882,0,9.185,3.675,7.108)
  c.box(pillar,0,3.685,0,9.556,.332,7.961)
  c.box(board,0,3.248,3.95,9.486,.692,.113)
  for(const yy of [3.024,3.448]) c.box(lamp(w,1),0,yy,4.013,9.488,.075,.019)
  for(let i=-4;i<=4;i++){
    c.box(pillar,i,1.487,3.609,1.062,2.707,.139)
    c.box(lamp(w,i+4),i,1.521,3.697,.924,2.436,.051)
    c.box(pillar,i,.99,3.763,1.053,.084,.056)
    if(i%3!==0)enamel(c,8+(i+4)%6,i,1.56,3.74,.761,.586)
  }
  for(const side of [-1,1]) {
    c.column(0x606d7a,side*4.47,1.546,3.966,.084,3.316)
    c.box(board,4.255*side,.629,4.192,.59,.976,.72)
    c.box(0xffc55e,4.255*side,1.153,4.22,.65,.111,.787)
    c.box(0x28303d,4.255*side,.936,4.562,.437,.136,.026)
  }
  c.box(pillar,-3.863,4.236,4.48,.163,1.572,1.539)
  for(const k of [-1,1])enamel(c,s>0?8:12,-3.863+k*.088,4.236,4.486,1.408,1.271,k*PI*.5)
  c.box(0x75747a,0,-.475,4,9.513,1.235,1.144)
  w.walk((u,v)=>Math.abs(u-s*6.63)<.584&&Math.abs(v-z)<4.746?Math.max(w.height(u,v),y+.143):undefined,'stone')
  c.box(0x353544,0,.125,4.183,1.428,.043,.703)
  for(let j=-1;j<=1;j++)c.box(0x65616a,j*1.721,.57,4.203,.142,1.1,.167)
}

export function street(w:World,grade:(z:number)=>number) {
  const c=new Craft(w),rng=random(58411)
  const wall=w.mat('stone',0x9e9c9d),leaves=w.mat('leaf')
  for(let k=0;k<6;k++){
    const z=30+10.5*k
    for(const side of [-1,1]){
      // Fitted masonry under each garden, with a staggered cap and a low
      // picket fence. These retain the raised gardens on the steep slope.
      const homeZ=z+5.28+(side<0?.47:-.47),bench=grade(homeZ)+.033
      for(let n=0;n<3;n++){
        const x=side*(3.966+n*.518),v=homeZ+3.478+.454*n
        w.tree(n===1?'oak':'hydrangea',x,w.height(x,v)-.109,v,n===1?1.994:.974+n*.098)
      }
      for(let j=-4;j<=4;j++){
        const v=homeZ+j*.887,u=side*4.07
        const h=Math.max(bench,w.height(u,v)+.16)
        c.box(wall,u,h-1.22,v,.44,2.43,.884)
        c.box(0x9f998d,u,h+.029,v,.5,.087,.88)
        if(h>bench+.03||Math.abs(j)<2)continue
        c.box(0x68514b,u,h+.423,v,.08,.795,.104)
        for(let n=0;n<3;n++)c.box(0x715753,u,h+.237+.219*n,v,.044,.11,.906)
      }
      if((k+Number(side>0))%3!==0){
        const x=side*3.03,f=z+.113,y=w.height(x,f)
        const b=new Craft(w,x,y,f,-side*PI*.365)
        b.box(wall,0,.347,0,.472,1.262,.402)
        b.box(iron,0,1.032,0,.502,.271,.446)
        b.box(0xb94c3b,0,1.103,.24,.488,.064,.117,[-.19,0,0])
        b.box(0x0f1926,0,1.021,.235,.34,.053,.03)
        b.box(0xc3b89f,0,.836,.218,.33,.17,.022)
        enamel(b,4+(k+Number(side>0))%4,0,.835,.232,.296,.14)
        b.box(iron,0,1.307,0,.302,.318,.289)
        b.box(lamp(w,k%4),0,1.307,0,.324,.204,.306)
        b.box(iron,0,1.48,0,.376,.05,.374)
        w.block(x,f,.275)
      }
      for(let j=0;j<30;j++){
        const f=z+.126+rng()*8.02
        const u=side*(3.174+.157*sin(j*.27))
        const h=w.height(u,f)
        w.grass(u,h-.044,f,.55,.36+rng()*.37,j%3?0x708144:0x8b8d49)
        if(j%5===0){
          const size=.46+.26*sin(j)
          c.add('garland',()=>new T.PlaneGeometry(1,1,3,3),w.mat('petal'),
            [side*2.879,h+.527,f],[size,size,1],[-.316,-side*.98,.39],
            [0xf49270,0xfcda8a,0xe488a6,0xb78ded][(j+k)%4])
        }
        if(j%2)continue
        const length=.45+rng()*.827
        c.add('garland',()=>new T.PlaneGeometry(1,1,3,3),leaves,[side*3.423,h+.346,f],
          [.563,length,1],[.183,-side*PI*.5,PI+rng()*.652],j%4?0x526e3d:0x456c49)
      }
      for(let j=0;j<4;j++){
        const dx=side*(2.83+rng()*.39),f=z+1.12+j*1.905
        c.add('garden-border',()=>new T.DodecahedronGeometry(1),wall,[dx,w.height(dx,f)-.097,f],
          [.161,.23,.298],[0,rng()*PI,.183],0x908781)
      }
      if((k+Number(side>0))%2===0){
        const u=side*3.424,v=z+2.434
        // Keep the sky over the upper landing visible from the lower flight.
        w.tree('oak',u,w.height(u,v),v,(k===2?2.52:k===1?3.53:5.21)+rng()*1.463)
        w.block(u,v,.17)
      }
    }
    // Low guide lights support the rhythm of the landings after dark.
    for(const s of [-1,1]){
      const x=2.375*s,v=z+8.54,y=grade(v)
      c.box(iron,x,y+.434,v,.139,.852,.141)
      c.box(lamp(w,k%4),x,y+.775,v,.167,.167,.166)
      c.box(iron,x,y+.883,v,.196,.059,.188)
    }
  }
  for(let i=0;i<12;i++){
    const z=93.76+i*1.236
    c.box(0xc1bba8,0,w.height(0,z)+.055,z,.177,.028,.764)
  }
  for(let i=-6;i<=6;i++) {
    const x=i*.735
    c.box(0xd6d2c3,x,w.height(x,95.34)+.07,95.34,.47,.027,2.07)
  }
  shop(w,1,109.72);shop(w,-1,121.56)
  for(const s of [-1,1]){
    c.column(iron,s*4.773,w.height(s*4.773,97)+2.47,97,.068,5.54)
    c.box(iron,s*4.773,w.height(s*4.773,97)+4.981,97,1.748,.565,.43)
    for(let j=-1;j<=1;j++) c.column(j===s?lamp(w,s>0?2:1):iron,s*4.773+j*.526,w.height(s*4.773,97)+4.981,96.765,.179,.059,1,12,[PI*.5,0,0],s>0?0xff2835:0x50de89)
  }
  overpass(w)
}

function overpass(w:World) {
  const c=new Craft(w,0,0,133.7),iron=0x47465a, stone=w.mat('stone',0xaf9f98,2,1)
  c.box(stone,0,8.225,0,261,.74,5.22)
  for(const s of [-1,1]){
    c.box(iron,0,8.586,s*2.42,261,.625,.215)
    c.box(0xd0c7aa,0,9.395,s*2.42,261,.097,.132)
    for(let j=-66;j<=66;j++)c.box(iron,j*1.947,9.1,s*2.42,.076,.566,.103)
    c.box(iron,0,8.733,s*.608,261,.103,.09)
  }
  for(let i=-8;i<8;i++){
    const x=i*16+8
    c.box(stone,x,1.24,0,2.41,13.186,2.286)
    c.box(stone,x,7.171,0,4.516,1.287,3.673)
    w.wall(x,133.7,2.411,2.287)
    c.column(iron,x,12.09,1.97,.069,7.19)
    c.box(iron,x,15.388,.381,.131,.148,3.795)
    c.box(iron,x,15.287,0,16.089,.041,.048)
  }
  // Local rolling stock, with warm carriages, a pantograph and separately lit cabs.
  const train=new T.Group()
  const raw=w.mat('plain',0xe1d3b4),trim=w.mat('plain',0x354552)
  const body=new T.InstancedMesh(new RoundedBoxGeometry(14.27,3.097,2.839,2,.29),raw,4)
  const under=new T.InstancedMesh(new T.BoxGeometry(13.5,.681,2.29),trim,4)
  const glow=new T.InstancedMesh(new T.BoxGeometry(1.001,1.19,2.87),lamp(w,1,true),4*11)
  const belt=new T.InstancedMesh(new T.BoxGeometry(14.18,.38,2.878),w.mat('plain',0x427479),4)
  const glass=new T.InstancedMesh(new T.BoxGeometry(.11,1.39,2.416),trim,2)
  const light=new T.InstancedMesh(new T.BoxGeometry(.22,.282,.271),lamp(w,2,true),4)
  const ac=new T.InstancedMesh(new T.BoxGeometry(2.106,.338,1.877),trim,8)
  const shoes=new T.InstancedMesh(new T.BoxGeometry(1.35,.062,.531),trim,4)
  const truss=new T.InstancedMesh(new T.BoxGeometry(1.49,.065,.072),trim,16)
  const matrix=new T.Matrix4(),temp=new T.Matrix4()
  for(let j=0;j<4;j++){
    const k=(j-1.5)*14.42
    body.setMatrixAt(j,matrix.makeTranslation(k,2.09,0))
    under.setMatrixAt(j,matrix.makeTranslation(k,.35,0))
    belt.setMatrixAt(j,matrix.makeTranslation(k,1.196,0))
    shoes.setMatrixAt(j,matrix.makeTranslation(k,6.39,0))
    for(let s=0;s<4;s++)truss.setMatrixAt(j*4+s,matrix.makeRotationZ((s%2?1:-1)*.615).setPosition(k+(s<2?-.55:.55),s%2?5.99:5.15,0))
    for(let n=0;n<2;n++)ac.setMatrixAt(j*2+n,matrix.makeTranslation(k+(n?3:-3),3.77,0))
    for(let i=-5;i<=5;i++)glow.setMatrixAt(j*11+i+5,matrix.makeTranslation(k+i*1.225,2.58,0))
  }
  for(let i=0;i<2;i++){
    const k=i===0?-28.79:28.79
    glass.setMatrixAt(i,matrix.makeTranslation(k,2.67,0))
    for(let j=0;j<2;j++)light.setMatrixAt(i*2+j,matrix.makeTranslation(k,1.354,j-.52))
  }
  train.add(body,under,belt,glow,glass,light,ac,shoes,truss);w.scene.add(train)
  const n=7,cars=new T.InstancedMesh(new RoundedBoxGeometry(1.64,.788,3.86,1,.214),raw,n)
  const roof=new T.InstancedMesh(new RoundedBoxGeometry(1.38,.66,2.08,1,.231),trim,n)
  const headlights=new T.InstancedMesh(new T.BoxGeometry(.431,.179,.092),lamp(w,0,true),n*2)
  const stop=paint(w,'tail-reflector',()=>{
    const m=new T.MeshStandardMaterial({color:0xcd1c12,emissive:0xe31106})
    w.light(m,1.862,.274)
    return m
  })
  const tails=new T.InstancedMesh(new T.BoxGeometry(.401,.19,.094),stop,n*2)
  const wheels=new T.InstancedMesh(new T.CylinderGeometry(.285,.285,.208,10),trim,n*4)
  for(const mesh of [cars,roof,headlights,tails,wheels])mesh.frustumCulled=false
  w.scene.add(cars,roof,headlights,tails,wheels)
  const wheelYaw=new T.Matrix4().makeRotationZ(PI*.5)
  for(let i=0;i<n;i++){
    cars.setColorAt(i,new T.Color([0x9785a3,0x385d61,0xe1deca,0xc16452][i%4]))
    for(let j=0;j<2;j++){
      headlights.setColorAt(i*2+j,new T.Color(0xfffee6));tails.setColorAt(i*2+j,new T.Color(0xff1d0d))
    }
  }
  let lastBell=-21
  w.tick(t=>{
    const phase=(t+16)%37
    train.position.set((phase-18)*9,8.812,133.69)
    train.visible=phase>1.32&&phase<34.56
    if(Math.abs(train.position.x)<21&&t-lastBell>1.1){
      lastBell=t;w.sound('train',train.position.x,10,133.7,.41)
    }
    for(let i=0;i<n;i++){
      const direction=i%2===0?1:-1,edge=(t*4.68+i*9.668)%77
      const x=direction*2.247,z=direction>0?98.689+edge:175.689-edge
      const y=w.height(x,z)+.074
      const slope=Math.atan((w.height(x,z-1.51)-w.height(x,z+1.51))/3.02)
      matrix.makeRotationX(slope).setPosition(x,y,z)
      cars.setMatrixAt(i,temp.makeTranslation(0,.616,0).premultiply(matrix))
      roof.setMatrixAt(i,temp.makeTranslation(0,1.098,0).premultiply(matrix))
      for(let j=0;j<2;j++){
        const s=j?1:-1
        headlights.setMatrixAt(i*2+j,temp.makeTranslation(s*.547,.706,1.91*direction).premultiply(matrix))
        tails.setMatrixAt(i*2+j,temp.makeTranslation(s*.566,.747,-1.91*direction).premultiply(matrix))
        for(let k=0;k<2;k++)wheels.setMatrixAt(i*4+j*2+k,temp.makeTranslation(s*.79,.335,k===0?1.227:-1.227).multiply(wheelYaw).premultiply(matrix))
      }
    }
    for(const mesh of [cars,roof,headlights,tails,wheels])mesh.instanceMatrix.needsUpdate=true
  })
}
