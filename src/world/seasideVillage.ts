import * as T from 'three'
import type {World} from '../engine/World'
import { Craft, lamp, paint } from './craft'
import { illustrated } from './railKit'
import { bicycle, surfBus, scooter, surfboard } from './seasideGarage'

const {PI,sin,abs}=Math
const east=PI/2, cream=0xfff5dc, ink=0x244151, cedar=0x885034, brass=0xd39348
type Shop='cafe'|'surf'|'ice'
const brands={
  cafe:{name:'喫茶　晴波',sub:'HARUNAMI    •    COFFEE',wall:0xffecd4,trim:0x2d706e,awning:0xd75033},
  surf:{name:'波　音',sub:'N A M I O T O   /   S U R F',wall:0xb9e3df,trim:0x205a70,awning:0x206cb1},
  ice:{name:'海の氷店',sub:'ICE CREAM    /    か き 氷',wall:0xffe1ca,trim:0xb43e32,awning:0xec836b}
}
export function openLane(x:number,side:number){
  if(side<0&&x>=-22.9&&x< -6)return true
  if(side>0&&x>=-27.3&&x< -10)return true
  return [-35,-51,-81,-115].some(a=>abs(x-a)<2.83)
}

function plaque(c:Craft,id:string,face:T.Material,x:number,y:number,z:number,w:number,h:number,yaw=0,lean=0){
  c.add('seaside-panel-'+id,()=>new T.PlaneGeometry(1,1),face,[x,y,z],[w,h,1],[lean,yaw,0])
}

function sign(w:World,kind:Shop){
  const b=brands[kind]
  const mat=illustrated(768,246,c=>{
    c.fillStyle='#'+b.trim.toString(16).padStart(6,'0'); c.fillRect(0,0,768,246)
    c.strokeStyle=c.fillStyle='#fff8dd';c.lineWidth=3;c.strokeRect(12,12,744,222)
    c.font='bold 85px "Yu Mincho",serif';c.fillText(b.name,384,94)
    c.font='bold 32px Georgia';c.fillText(b.sub,384,187)
    for(const x of [91,677]){
      c.fillStyle=kind==='ice'?'#ffd2a4':'#fff2b5'
      c.beginPath();c.arc(x,89,26,0,PI*2);c.fill()
      for(let j=0;j<3;j++){
        const y=115+j*13;c.beginPath();c.moveTo(x-45,y);c.bezierCurveTo(x-14,y-22,x+11,y+23,x+45,y);c.stroke()
      }
    }
  },.15)
  w.light(mat,.68,.16)
  return mat
}
export function hangingFlag(w:World,x:number,z:number,label:string,color:string){
  const c=new Craft(w,x,w.floor(x,z),z,-east-.16),iron=0x4d585a
  c.column(0xb6b1a1,0,.094,0,.19,.17)
  c.column(iron,0,1.369,0,.028,2.61)
  c.column(brass,0,2.707,0,.041,.082)
  c.beam(iron,[-.055,2.623,0],[.713,2.623,0],.037)
  const mat=illustrated(246,738,d=>{
    d.fillStyle=color;d.fillRect(0,0,246,738)
    d.strokeStyle='#fffef2';d.lineWidth=4;d.strokeRect(13,13,220,712)
    d.fillStyle='#fffef2';d.font='bold 124px serif'
    const n=Array.from(label)
    n.forEach((ch,i)=>d.fillText(ch,123,90+547*(i+.5)/n.length))
    for(const y of [57,662]){
      d.beginPath();d.moveTo(30,y);d.bezierCurveTo(93,y-47,162,y+46,216,y);d.stroke()
    }
  },.17)
  mat.userData.wind=-.205;mat.side=T.DoubleSide
  c.add('cloth-banner',()=>{
    const g=new T.PlaneGeometry(1,1,7,12),p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setZ(i,.058*sin(p.getX(i)*9+p.getY(i)*6)*(.5-p.getY(i)))
    return g
  },mat,[.326,1.637,0],[.622,1.91,1])
  w.block(x,z,.11)
}
export function plant(c:Craft,x:number,y:number,z:number,scale=1){
  c.column(0xb95438,x,y+.16*scale,z,.173*scale,.315*scale,1.27,9)
  c.column(0xe7905f,x,y+.324*scale,z,.233*scale,.055*scale,1,9)
  c.column(0x483329,x,y+.35*scale,z,.198*scale,.017*scale,1,9)
  const m=paint(c.w,'store-leaves',()=>{
    const m=c.w.mat('leaf').clone();m.userData.wind=.077;return m
  })
  for(let j=0;j<8;j++){
    c.add('seaside-stem',()=>new T.PlaneGeometry().translate(0,.5,0),m,[x,y+.344*scale,z],
      [.517*scale,(.57+.17*sin(j*9))*scale,scale],new T.Quaternion().setFromEuler(new T.Euler(.73+sin(j)*.54,2.38*j,0,'YXZ')),j%2?0x35a563:0x35854a)
  }
}
export function bistro(c:Craft,x:number,y:number,z:number){
  const wood=c.w.mat('wood'),iron=0x383e3f
  c.column(iron,x,.065+y,z,.284,.067)
  c.column(iron,x,.39+y,z,.044,.722)
  c.column(wood,x,y+.751,z,.452,.074,1,20)
  const drink=lamp(c.w,2)
  for(const s of [-1,1]){
    c.column(cream,x+s*.214,y+.802,z,.124,.019)
    c.column(cream,x+s*.214,y+.874,z,.068,.124,1.25,12)
    c.column(0x442a21,x+s*.214,y+.942,z,.07,.009)
    c.add('cup-ear',()=>new T.TorusGeometry(.042,.011,5,10),cream,[x+s*.29,y+.873,z],[1,1,1])
    const u=x+s*.811
    for(const d of [-1,1]){
      c.beam(iron,[u-s*.179,y,z+d*.165],[u+s*.217,y+.51,z+d*.165],.034)
      c.beam(iron,[u+s*.18,y,z+d*.165],[u-s*.18,y+.498,z+d*.165],.034)
      c.beam(iron,[u+s*.193,y+.5,z+d*.165],[u+s*.254,y+.901,z+d*.165],.03)
      c.box(wood,u+s*.245,y+.827+d*.047,z,.038,.081,.436,[0,0,-s*.14])
    }
    for(let i=0;i<4;i++)c.box(wood,u+(i-1.5)*.103,y+.495,z,.092,.046,.427)
    c.w.seat(...c.point(u,y+.506,z),...c.point(-s*3,y+1.27,z+3.1),1.04)
  }
  c.column(drink,x,y+.884,z,.051,.191)
  c.w.block(...xz(c.point(x,y,z)),.33)
}
function xz(p:number[]):[number,number]{return [p[0],p[2]]}
function cafeMenu(w:World,x:number,z:number){
  const y=w.floor(x,z)
  const c=new Craft(w,x,y,z,-1.04)
  const mat=illustrated(384,528,d=>{
    d.fillStyle='#233f3b';d.fillRect(0,0,384,528);d.fillStyle='#ffefca'
    d.font='italic 62px Georgia';d.fillText('Menu',192,64)
    d.strokeStyle='#e7e9cd';d.lineWidth=2;d.strokeRect(13,13,358,502)
    d.font='30px serif';d.fillText('本日のおすすめ',192,134)
    for(const [s,txt] of ['ネル珈琲　¥450','レモン水　¥420','プリン　　¥500','サンド　　¥650'].entries())d.fillText(txt,192,204+s*56)
    d.fillStyle='#ffbc91';d.font='italic 36px Georgia';d.fillText('Take away',192,454)
  },.24)
  for(const j of [-1,1]){
    c.box(cedar,0,.604,.14*j,.678,.931,.057,[-j*.271,0,0])
    for(const s of [-1,1])c.box(cedar,.343*s,.586,.146*j,.049,1.196,.063,[-j*.271,0,0])
  }
  plaque(c,'menu',mat,0,.605,.179,.605,.853,0,-.271)
  w.block(x,z,.25)
}

export function awningGlass(w:World,lit=false){
  return paint(w,lit?'summer-glass-lit':'summer-glass',()=>{
    const m=illustrated(512,512,d=>{
      const view=d.createLinearGradient(0,0,0,512)
      view.addColorStop(0,lit?'#2b5260':'#214354');view.addColorStop(.345,lit?'#699ead':'#628799')
      view.addColorStop(.64,'#81b9c1');view.addColorStop(.65,'#396172');view.addColorStop(1,'#20374a')
      d.fillStyle=view;d.fillRect(0,0,512,512)
      for(let i=0;i<6;i++){
        d.fillStyle=i%2?'#e2f6ef2c':'#e1f5ed47';d.save();d.translate(i*111-92,51)
        d.rotate(.426);d.fillRect(0,-175,i%2?15:74,784);d.restore()
      }
      if(!lit)return
      d.fillStyle='#253949a5';d.fillRect(0,413,512,14)
      d.fillStyle='#233845bf'
      for(let j=0;j<6;j++){
        d.fillRect(j*57+9,339,33,74);d.fillRect(j*57+18,311,15,54)
      }
      d.fillStyle='#fff7d5';d.fillRect(340,36,5,94)
      d.beginPath();d.arc(343,193,61,PI,2*PI);d.fill()
      d.fillStyle='#ffea9e';d.beginPath();d.arc(343,197,23,0,PI);d.fill()
    },.18)
    m.roughness=.234;m.metalness=.071;m.emissive.set(0xffd596)
    w.light(m,2.6,.28);return m
  })
}

function fabric(c:Craft,x:number,y:number,z:number,width:number,height:number,tint:number){
  const mat=paint(c.w,'dry-linen',()=>{const m=c.w.mat('paper').clone();m.userData.wind=-.13;m.side=T.DoubleSide;return m})
  c.add('pin-tucked',()=>{
    const g=new T.PlaneGeometry(1,1,14,4),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i)
      p.setZ(i,.032*sin(u*25)*(.84-v*.14))
      p.setX(i,u*(.95-.084*v));p.setY(i,v-.023*sin(u*12)*(.5-v))
    }
    g.computeVertexNormals()
    return g
  },mat,[x,y,z],[width,height,1],undefined,tint)
}

function shop(w:World,top:(x:number)=>number,kind:Shop,x:number,z:number,half:number){
  const s=z<0?1:-1,turn=s>0?0:PI,y=top(x)+.298
  const c=new Craft(w,x,y,z,turn),b=brands[kind]
  const wood=w.mat('wood'),tile=w.mat('tile',0xbac6cc,3,1),stone=w.mat('stone',0xeeeeeb,3,1)
  const glass=awningGlass(w),lit=awningGlass(w,true)
  const depth=4.82,H=kind==='ice'?3.85:kind==='surf'?5.69:6.32
  w.shelter(x,z+.803*s,half*2,1.603,y+2.648)
  w.shelter(x,z-s*depth*.5,half*2,depth,y+H+.212)
  const logo=sign(w,kind)
  const front=abs(z)
  c.box(stone,0,-.738,-1.468,half*2+.33,1.43,6.764)
  c.box(b.wall,0,H*.5,-depth/2,half*2,H,depth)
  c.box(b.trim,0,3.143,-depth/2,half*2+.185,.216,depth+.178)
  c.box(cream,0,H-.021,-depth/2,half*2+.28,.204,depth+.34)
  c.box(tile,0,H+.158,-depth/2,half*2+.47,.15,depth+.53)
  for(const j of [-1,1]){
    const side=half*j
    c.box(b.trim,side,H*.5,.064,.127,H,.168)
    c.box(cream,side+.077*j,H*.5,-depth+.094,.192,H,.238)
    for(let k=0;k<3;k++){
      const u=-3.878+k*1.556
      c.box(b.trim,side+.041*j,1.552,u,.14,1.963,1.342)
      c.box(k===1?lit:glass,side+.119*j,1.552,u,.046,1.782,1.143)
      c.box(cream,side+.163*j,1.552,u,.04,1.78,.049)
      c.box(cream,side+.158*j,2.127,u,.046,.038,1.176)
      if(kind!=='ice'){
        c.box(b.trim,side+.043*j,4.354,u,.173,1.382,1.34)
        c.box(glass,side+.132*j,4.354,u,.026,1.253,1.216)
        c.box(cream,side+.162*j,4.354,u,.044,1.251,.052)
        c.box(cream,side+.162*j,4.924,u,.041,.067,1.252)
      }
    }
    if(kind!=='ice')c.box(b.trim,side+.137*j,5.265,-2.36,.493,.079,4.94)
  }
  const logoX=-s*(half+.166)
  c.box(b.trim,logoX,2.923,-2.4,.152,1.068,3.355)
  plaque(c,'logowall',logo,logoX-.081*s,2.923,-2.4,3.299,1.019,-s*east)
  for(let i=0;i<7;i++){
    const px=half*(i-3)*.276
    c.box(i%3===1?lit:glass,px,1.372,.027,half*.273,1.94,.074)
    c.box(b.trim,px-half*.135,1.38,.087,.073,2.02,.128)
    c.box(b.trim,px,1.92,.091,half*.273,.053,.078)
    c.box(wood,px,.325,.069,half*.278,.583,.181)
    if(kind!=='ice'){
      c.box(glass,px,4.423,.041,half*.272,1.383,.093)
      c.box(cream,px-half*.133,4.423,.113,.058,1.487,.11)
      c.box(cream,px,4.983,.139,half*.27,.047,.081)
      if(i%3!==1)fabric(c,px+half*(i%3?.077:-.077),4.397,.135,half*.104,1.119,0xfff2d8)
    }
  }
  for(const j of [-1,1])c.box(wood,(half+.56)*.5*j,.593,.165,half-.56,.107,.375)
  c.box(b.trim,0,.989,.105,1.008,2.014,.143)
  c.box(glass,0,1.193,.189,.828,1.563,.041)
  c.column(brass,.311,1.014,.257,.03,.339)
  for(let i=0;i<21;i++){
    const u=(i-10)*half*.09594,sz=half*.096
    const color=i%2?cream:b.awning
    c.box(color,u,2.833,.791,sz,.074,1.681,[.325,0,0])
    c.box(color,u,2.444,1.591,sz,.239,.04)
    c.column(color,u,2.327,1.591,sz*.498,.037,1,10,[PI/2,0,0])
  }
  for(const j of [-1,1]){
    const px=j*(half-.159)
    c.beam(ink,[px,1.891,.087],[px,2.53,1.51],.046)
    c.column(lamp(w,j+1),px*.6,2.513,.994,.141,.162)
  }
  c.box(cream,0,3.356,.236,2.863,.982,.103)
  plaque(c,'logo',logo,0,3.356,.294,2.813,.913)
  if(kind!=='ice'){
    // Balcony planters and short cloth pennants cast broken shade over the awnings.
    const cloth=paint(w,'festival-cotton',()=>{
      const m=w.mat('paper').clone();m.side=T.DoubleSide;m.userData.wind=-.104;return m
    })
    const bloom=paint(w,'verbena',()=>{
      const m=w.mat('petal').clone();m.userData.wind=.058;return m
    })
    const leaf=paint(w,'verbena-leaves',()=>{
      const m=w.mat('leaf').clone();m.userData.wind=.047;return m
    })
    for(const h of [3.648,4.113])c.box(b.trim,0,h,.518,2*half,.044,.051)
    for(let i=0;i<35;i++)c.box(b.trim,half*(i-17)/17,3.875,.517,.029,.492,.031)
    for(const side of [-1,1]){
      const center=side*2.664
      c.box(0xba5d3d,center,3.768,.631,1.971,.271,.292)
      c.box(0xea9564,center,3.881,.631,1.993,.056,.319)
      for(let k=0;k<10;k++){
        const a=center+.2*(k-4.5),u=.684+.063*sin(k*2.5)
        for(let j=0;j<3;j++){
          const turn=new T.Quaternion().setFromEuler(new T.Euler(.173+j*.614,j*2.394+a,.056,'YXZ'))
          c.add('verbena',()=>new T.PlaneGeometry().translate(0,.5,0),leaf,[a,3.903,u],[.376,.337+.101*sin(k),1],turn,0x508841)
          c.add('verbena',()=>new T.PlaneGeometry().translate(0,.5,0),bloom,[a,4.018,u],[.351,.287,1],turn,[0xf8695f,0xffdfdc,0xffdb77][k%3])
        }
      }
    }
    const sag=(u:number)=>2.221+.239*(u/half)**2
    for(let k=0;k<18;k++){
      const u=half*(k-9)/9
      c.beam(0xd3ac75,[u,sag(u),1.631],[u+half/9,sag(u+half/9),1.631],.016)
      c.add('festival-pennant',()=>{
        const triangle=new T.Shape()
        triangle.moveTo(-.5,0);triangle.lineTo(.5,0);triangle.lineTo(.028,-1);triangle.closePath()
        const g=new T.ShapeGeometry(triangle),uv=g.attributes.uv
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+.5,uv.getY(i)+1)
        return g
      },cloth,[u+half/18,sag(u+half/18),1.631],[.239,.254,1],[.151,-.37*sin(k),0],[0xefb943,0x48bdbc,0xf68470,0xfdf1ce][k%4])
    }
  }
  // The outside edge of this apron follows the street. Its inside edge is level with the veranda.
  for(let i=0;i<13;i++)c.box(wood,0,-.045,.072+i*.15,half*2+.342,.091,.143)
  const edge=front-1.95, run=edge-3.184
  c.add('apron-'+kind,()=>{
    const g=new T.PlaneGeometry(half*2+.314,run,20,6).rotateX(-east)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)
      p.setY(i,(top(x+s*u)+.179-y)*(.5+p.getZ(i)/run))
    }
    g.computeVertexNormals()
    return g
  },stone,[0,0,1.95+run*.5],[1,1,1])
  for(const j of [-1,1]){
    const u=j*(half+.117),h=top(x+s*u)+.179-y
    c.beam(wood,[u,.047,1.919],[u,h+.046,1.95+run],.094,.113)
    for(let k=0;k<10;k++)c.box(stone,u,h*(k+.5)/10-.436,1.95+run*(k+.5)/10,.083,.847,run/9.91)
    for(let k=0;k<3;k++){
      const f=k*.48
      c.column(wood,u,.443+h*f,1.95+run*f,.043,.822)
      c.column(brass,u,.853+h*f,1.95+run*f,.048,.054)
    }
    c.beam(ink,[u,.754,1.95],[u,h*.96+.754,1.95+run*.96],.047)
  }
  w.walk((u,v)=>{
    const side=-s*v
    if(abs(u-x)>half+.157||side<3.18||side>front+.11)return
    return T.MathUtils.lerp(top(u)+.179,y,T.MathUtils.clamp((side-3.18)/run,0,1))
  },'wood')
  w.wall(x,z-s*depth*.5,half*2,depth)
  if(kind==='cafe'){
    c.beam(cedar,[-.86,2.19,.388],[.86,2.19,.388],.043)
    for(let j=0;j<4;j++)fabric(c,-.598+j*.399,1.913,.411,.404,.546,j===1?0xfaf0cc:0x226c6f)
    bistro(c,-1.58,.001,1.147)
    plant(c,2.681,.001,.537,.87)
    plant(c,-3.067,.001,.527,1)
    for(let i=0;i<8;i++){
      c.box(wood,1.67,.146+i*.135,.329,1.84,.112,.108)
      c.box(wood,2.614,.027+i*.138,1.074,.14,.094,1.725)
    }
    for(let j=0;j<6;j++)c.column([0x9d3523,0x1d6e55,0xc48341][j%3],.929+.27*j,1.289,.296,.085,.233)
    for(let j=0;j<3;j++)plant(c,1.141+j*.49,.008,1.055,.632+j*.126)
  }
  if(kind==='surf'){
    for(let j=0;j<4;j++)surfboard(c,1.08+j*.642,1.143,.642,j)
    plant(c,-2.51,0,.80)
    plant(c,-3.094,0,.764,.81)
    c.beam(ink,[-3.06,5.9,-.236],[-3.06,7.03,-.236],.049)
    c.beam(ink,[-3.06,7,-.236],[2.84,7,-.236],.028)
    c.beam(ink,[2.84,7,-.236],[2.84,5.9,-.236],.049)
    const cotton=paint(w,'dry-linen',()=>{const m=w.mat('paper').clone();m.userData.wind=-.13;m.side=T.DoubleSide;return m})
    for(let i=0;i<5;i++)c.add('towels',()=>new T.PlaneGeometry(1,1,6,5),cotton,[-2.41+i*1.084,6.546,-.223],[.749,.915,1],undefined,[0xfefefe,0x70aace,0xffebe2,0xffefd5,0xdba17c][i])
  }
  if(kind==='ice'){
    // The ice-cream cone outside doubles as the shop light after sunset.
    const coneX=-1.499
    c.column(0x1f6483,coneX,.106,1.334,.279,.219)
    c.column(0xeb9442,coneX,.619,1.334,.111,.855,2.455,14)
    for(let k=0;k<8;k++)c.column(0xf2bb64,coneX,.306+.104*k,1.334,.15+.019*k,.034)
    for(let i=0;i<5;i++)c.add('soft-serve',()=>new T.SphereGeometry(1,14,9),lamp(w,1),[coneX+.058*sin(i*PI*.65),1.115+i*.129,1.334],[.322-.052*i,.134,.322-.052*i])
    c.box(cream,1.19,.486,.587,1.882,.971,.889)
    c.box(b.trim,1.19,.925,.587,2.08,.106,.939)
    for(let j=0;j<5;j++){
      const px=.472+j*.354
      c.column([0xee6950,0x6dcca5,0xf2b63c,0x685186,0x5194bf][j],px,1.118+sin(j)*.027,px*.008+.649,.112,.274,1,12)
      c.column(cream,px,1.28+sin(j)*.027,.655,.106,.046,1,12)
    }
    plant(c,-2.138,0,.70)
  }
}

export function garden(w:World,x:number,y:number,z:number,s:number,i:number){
  if(abs(z)>40&&i%2===0)return
  const c=new Craft(w,x,y,z+s*3.337,s>0?0:PI)
  for(const side of [-1,1])for(const level of [1.56,4.346]){
    fabric(c,side*2.409,level,-.267,.434,1.458,0xfff6de)
    if(i%3===0)fabric(c,side*.762,level,-.267,.418,1.458,0xfff6ea)
  }
  const cotton=paint(w,'dry-linen',()=>{const m=w.mat('paper').clone();m.userData.wind=-.13;m.side=T.DoubleSide;return m})
  const color=[0xfbfff9,0x87c4f1,0xffb3a1,0xfaf5bf]
  if(i%3!==1){
    c.beam(ink,[-2.761,5.18,.32],[2.761,5.18,.32],.025)
    for(const j of [-1,1])c.beam(ink,[j*2.754,5.18,.32],[j*2.754,5.39,-.55],.041)
    for(let j=0;j<5;j++){
      const u=-2.13+j*1.027
      c.add('towels',()=>new T.PlaneGeometry(1,1,6,5),cotton,[u,4.716,.328],[.726,.91,1],[0,0,.047*sin(j)],color[(i+j)%4])
    }
  }
  c.box(0x5b4a3c,0,1.11,-.294,.687,2.22,.234)
  c.box(brass,.226,1.075,-.17,.084,.063,.068)
  if(i%3===1){
    c.box(0x8b503e,1.759,4.24,.73,1.89,.273,.366)
    for(let j=0;j<3;j++)plant(c,.972+j*.748,4.382,.733,.46)
  }
  if(i%2===0)plant(c,-2.569,.07,.79,.925)
}
export function summerMarket(w:World,top:(x:number)=>number){
  shop(w,top,'cafe',-17.28,-6.36,3.92)
  shop(w,top,'ice',-9.38,-6.75,2.603)
  shop(w,top,'surf',-21.976,6.21,3.88)
  cafeMenu(w,-20.26,-4.07)
  hangingFlag(w,-14.121,-4.06,'アイス','#3078a3')
  hangingFlag(w,-9.33,-4.234,'かき氷','#c73525')
  hangingFlag(w,-17.916,3.791,'波音','#20657f')
  surfBus(w,-12.83,5.62)
  bicycle(w,-16.9,4.721)
  scooter(w,-24.216,-3.432)
  sideLanes(w)
}

function sideLanes(w:World){
  const c=new Craft(w),stone=w.mat('stone',0xd5cfc2,2,4)
  const nameplate=illustrated(384,132,d=>{
    d.fillStyle='#173f59';d.fillRect(0,0,384,132)
    d.lineWidth=4;d.strokeStyle='#eee5cc';d.strokeRect(6,6,372,120)
    d.fillStyle='#fffdf1';d.font='bold 52px serif';d.fillText('七里ガ浜一丁目',192,45)
    d.font='22px Georgia';d.fillText('SHICHIRIGAHAMA   1',192,94)
  },.169)
  const leaves=paint(w,'hedge',()=>{
    const m=w.mat('leaf').clone();m.userData.wind=.091;return m
  })
  for(const side of [-1,1])for(const [i,x] of [-35,-51,-81,-115].entries()){
    const run=5.478,z=(3.175+run*.5)*side,width=2.23
    c.add('alley-'+side+'-'+i,()=>{
      const g=new T.PlaneGeometry(width,run,7,19).rotateX(-east)
      const p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const u=x+p.getX(j),v=z+p.getZ(j)
        p.setY(j,w.height(u,v)+.129)
      }
      g.computeVertexNormals();return g
    },stone,[x,0,z],[1,1,1])
    w.walk((u,v)=>abs(u-x)<width*.5&&abs(v-z)<run*.5?w.height(u,v)+.129:undefined,'stone')
    for(const s of [-1,1]){
      const u=x+s*(width*.5+.149)
      for(let j=0;j<7;j++){
        const v=(3.812+j*.693)*side,y=w.height(u,v)
        c.box(stone,u,y+.199,v,.313,.661,.684)
        c.box(0x93846c,u,y+.545,v,.36,.063,.699)
        for(let k=0;k<6;k++){
          const h=.557+.229*sin(j*3.93+k*1.57+x)
          const q=new T.Quaternion().setFromEuler(new T.Euler(.918,k*2.399,0,'YXZ'))
          c.add('summer-flowers',()=>new T.PlaneGeometry().translate(0,.5,0),leaves,[u,y+.505,v],[.882,h,1],q,k%2?0x56833f:0x457447)
        }
      }
      w.wall(u,side*5.92,.298,4.846)
      if(s===1)continue
      const h=w.height(u,3.75*side)
      c.box(stone,u,h+.818,3.744*side,.409,1.75,.598)
      const edge=3.459*side
      c.box(cedar,u,h+1.337,edge,.731,.277,.126)
      plaque(c,'address',nameplate,u,h+1.337,edge-.069*side,.695,.232,side<0?0:PI)
      c.column(ink,u,h+1.722,3.745*side,.109,.095)
      c.column(lamp(w,i),u,h+1.89,3.745*side,.122,.253,1,8)
      c.column(ink,u,h+2.066,3.745*side,.223,.132,.275,8)
    }
  }
}
