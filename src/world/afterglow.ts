import * as T from 'three'
import type {World} from '../engine/World'
import {Craft,lamp,paint} from './craft'
import {citizen} from './visitors'
import {silverGrass} from './lakeside'
import {random} from '../engine/Textures'

const {sin,cos,abs,PI}=Math
const bronze=0x473634,black=0x2e3845,brass=0xc88d46
type Point=[number,number,number]

function lamps(c:Craft,p:Point,q:Point,sag:number,n:number){
  let prev=p
  for(let i=1;i<=n;i++){
    const t=i/n,x=p[0]+t*(q[0]-p[0]),y=p[1]+t*(q[1]-p[1])-sag*4*t*(1-t),z=p[2]+t*(q[2]-p[2])
    c.beam(black,prev,[x,y,z],.014)
    if(i<n){
      c.column(black,x,y-.053,z,.029,.117)
      c.lathe('campsite-bulb',[[0,0],[.032,-.018],[.052,-.053],[.047,-.088],[.035,-.097],[0,-.117]],
        lamp(c.w,i%3,true),x,y-.088,z,1,8)
    }
    prev=[x,y,z]
  }
}

function campsite(w:World){
  const x=12.18,z=20.41,y=25.16
  const c=new Craft(w,x,y,z,-1.814)
  const wood=w.mat('wood',0xe3ae81,2,1)
  for(let i=-12;i<=12;i++){
    c.box(wood,i*.259,-.057,0,.251,.123,5.18)
    if(i%4===0){
      c.box(wood,i*.259,-.262,0,.145,.288,5.154,undefined,0x775e4c)
      for(const side of [-1,1])c.box(wood,i*.259,-1.826,side*2.347,.152,3.53,.154,undefined,0x745747)
    }
  }
  for(const side of [-1,1]){
    c.box(wood,0,-.209,side*2.397,6.457,.253,.147)
    c.column(wood,side*3.03,.844,2.346,.057,3.768)
    c.column(brass,side*3.03,2.686,2.346,.069,.14)
    c.box(wood,side*3.125,.658,0,.077,.085,4.793)
    c.box(wood,side*3.125,.29,0,.061,.071,4.793)
    for(const d of [-2.4,-.24])c.box(wood,side*3.133,.317,d,.091,.794,.102)
  }
  c.box(wood,.43,-.263,2.817,1.491,.168,.476)
  for(const side of [-1,1])c.box(wood,.43+side*.582,-.515,2.817,.112,.407,.101)
  // A checked throw, folded up by the bed.
  c.box(0xf6c799,-.976,.057,1.354,1.633,.091,.709)
  for(let k=-5;k<=5;k++){
    c.box(0x9c4230,-.976+k*.142,.106,1.354,.048,.008,.709)
    c.box(0x9c4230,-.976+k*.142,.051,1.711,.048,.091,.008)
  }
  for(const k of [-1,1])c.box(0x9c4230,-.976,.111,1.354+k*.26,1.633,.008,.035)
  lamps(c,[-3.03,2.59,2.346],[3.03,2.59,2.346],.451,13)
  const toLocal=(u:number,v:number)=>[(u-x)*cos(-1.814)-(v-z)*sin(-1.814),(u-x)*sin(-1.814)+(v-z)*cos(-1.814)]
  w.walk((u,v)=>{
    const [a,b]=toLocal(u,v)
    if(abs(a)<3.24&&abs(b)<2.59)return y
    if(abs(a-.43)<.747&&abs(b-2.817)<.24)return Math.max(w.height(u,v),y-.179)
  },'wood')
  for(const side of [-1,1]){
    const [ux,,vz]=c.point(side*3.125,0,0)
    w.wall(ux,vz,.08,4.81,-1.814)
  }
  // An A-frame tent with guy ropes, a pair of rolled flaps and a lit inner.
  const mat=paint(w,'backlit-canvas',()=>{
    const m=w.mat('paper',0xd89e5c).clone()
    m.side=T.DoubleSide;m.emissive.set(0xf6742c);w.light(m,.818,.109)
    return m
  })
  const a=-.994
  c.box(0x423d46,a,.061,-.942,2.993,.111,2.867)
  c.box(0x926853,a,.122,-.942,2.677,.05,2.666)
  c.add('inner-tent',()=>{
    const f=new T.Shape()
    f.moveTo(-1.4,0);f.lineTo(0,2.03);f.lineTo(1.4,0);f.closePath()
    return new T.ShapeGeometry(f)
  },mat,[a,.082,-2.31],[1,1,1])
  c.beam(bronze,[a,2.176,-2.377],[a,2.176,.644],.067)
  for(const s of [-1,1]){
    const side=a+s*1.493
    c.box(mat,a+s*.765,1.131,-.889,.061,2.641,3.016,[0,0,s*.628])
    c.beam(black,[side,.021,.531],[a,2.184,.531],.048)
    c.beam(black,[side,.021,-2.32],[a,2.184,-2.32],.048)
    c.beam(0xffd99b,[a,2.091,.56],[side,.096,.566],.128)
    c.beam(0xe2c98c,[side-s*.837,1.261,.47],[side+s*.45,.014,1.034],.017)
    c.column(black,side+s*.45,.061,1.034,.024,.168)
    c.box(s>0?0x456773:0x903735,a+s*.482,.196,-.683,.749,.139,1.736)
    c.add('cot-pillow',()=>new T.SphereGeometry(1,10,7),0xffedc5,
      [a+s*.482,.313,-1.38],[.297,.127,.223])
  }
  c.beam(black,[a,2.15,.203],[a,1.633,.203],.021)
  c.column(black,a,1.551,.203,.168,.162,.31)
  c.column(lamp(w,0,true),a,1.411,.203,.078,.136)
  const [u,,v]=c.point(a,0,-.898)
  w.shelter(u,v,2.9,3,y+2.18,-1.814)
  w.wall(u,v,2.98,2.932,-1.814)
  // Folding picnic table, milk coffee, enamel kettle and a stool.
  const table=1.935
  for(let j=-3;j<=3;j++)c.box(wood,table,.623,j*.218,.819,.058,.204)
  for(const side of [-1,1]){
    for(const k of [-1,1])c.beam(black,[table+side*.351,.02,k*.591],[table-side*.349,.613,k*.591],.039)
    const mug=side>0?0xb54e37:0x3e7385
    c.column(mug,table,.759,side*.513,.097,.207)
    c.column(0xe0dac9,table,.864,side*.513,.099,.011)
    c.column(0x472e21,table,.873,side*.513,.087,.01)
    c.add('mug-handle',()=>new T.TorusGeometry(.058,.013,5,11),mug,[table+.105,.772,side*.513],[1,1,1])
  }
  c.lathe('kettle',[[.087,0],[.145,.036],[.166,.136],[.123,.217],[.096,.236],[0,.25]],black,table,.654,0)
  c.column(brass,table,.909,0,.04,.045)
  c.beam(black,[table,.736,.096],[table,.869,.243],.053)
  c.add('mug-handle',()=>new T.TorusGeometry(.058,.013,5,11),black,[table,.834,0],[2.6,2.9,2.6],[0,PI/2,0])
  c.box(wood,table,.411,1.32,.597,.085,.462)
  for(const k of [-1,1])for(const s of [-1,1])c.beam(black,[table+k*.213,.025,1.32+s*.167],[table-k*.213,.397,1.32+s*.167],.043)
  const [sx,,sz]=c.point(table,0,1.32)
  const [tx,,tz]=c.point(table,0,0)
  w.wall(tx,tz,.82,1.549,-1.814)
  w.seat(sx,y+.447,sz,-1,22,-39,1.436)
  w.interact(tx,y+1,tz,'煮一壶咖啡',()=>{
    w.sound('splash',tx,y+.93,tz,.6)
    for(const s of [-1,1]){
      const p=c.point(table,.892,s*.513)
      w.burst(...p,'steam')
    }
    w.notify('灯慢慢亮了。再等一会，星星也会来。')
  },1.56)
}

function lookout(w:World){
  const wood=w.mat('wood',0xc79773,2,1),beam=w.mat('wood',0x744735)
  const y=24.968,z=16.79
  const c=new Craft(w,0,y,z)
  for(let i=-17;i<=17;i++){
    const x=i*.228,cut=Math.max(0,abs(x)-2.75)
    c.box(wood,x,-.082,cut*.5,.218,.164,5.63-cut)
    if(i%2===0)for(const s of [-1,1])c.column(black,x,.002,s*2.446+(s<0?cut:0),.012,.009,1,6)
  }
  c.box(beam,0,-.263,2.62,7.937,.199,.174)
  for(const side of [-1,1]){
    const edge=side*3.794
    const posts:Point[]=[[side*1.596,.883,-2.651],[side*2.606,.89,-2.651],[edge,.885,-1.48],[edge,.884,.678],[edge,.883,2.59]]
    posts.forEach(([x,h,d],j)=>{
      c.box(beam,x,-4.151,d,.161,10.118,.166)
      c.box(brass,x,h+.044,d,.166,.057,.171)
      c.box(black,x,h+.097,d,.218,.064,.219)
      if(j%2===0){
        c.column(lamp(w,j,true),x,h+.25,d,.097,.233)
        c.column(black,x,h+.403,d,.146,.09,.54)
      }
      if(j===0)return
      const [u,v,f]=posts[j-1]
      c.beam(beam,[x,h-.062,d],[u,v-.062,f],.112,.126)
      c.beam(beam,[x,-.22,d],[u,-.22,f],.192,.18)
      for(const dy of [.295,.581]){
        for(let k=0;k<5;k++){
          const at=(t:number):Point=>[x+(u-x)*t,h-dy-.136*sin(PI*t),d+(f-d)*t]
          c.beam(0xb6966c,at(k/5),at((k+1)/5),.029)
        }
      }
    })
    // Keep the centre of the view clear for photography.
    w.wall(edge,z+.557,.161,4.069)
    w.wall(side*2.098,z-2.65,1.133,.164)
    w.wall(side*3.189,z-2.07,1.636,.164,-side*PI*.25)
    for(let k=-1;k<=1;k++) c.box(wood,side*2.478,.431,1.606+.187*k,1.956,.082,.175)
    for(const k of [-1,1])c.box(beam,side*2.478+k*.787,.199,1.608,.108,.409,.463)
    w.seat(side*2.478,y+.475,z+1.61,-4,23,-71,1.511)
  }
  w.walk((x,v)=>abs(x)<3.98&&v-z>=-2.815+Math.max(0,abs(x)-2.75)&&v-z<=2.816?Math.max(y,w.height(x,v)):undefined,'wood')
}

function shade(w:World){
  const c=new Craft(w),rng=random(326)
  const stone=w.mat('stone',0xc9baba,2,1)
  const bend=(v:number)=>-1.746*sin((v-19)*.341)**2
  // A trail of stones follows the slope down. Each one is set a little
  // differently; its top stays flush with the surrounding hillside.
  for(let k=0;k<16;k++){
    const z=19.6+k*.549,x=bend(z)
    const slope=Math.atan((w.height(x,z-.28)-w.height(x,z+.28))/.56)
    for(const s of [-1,1]){
      const v=x+s*(.48+.07*sin(k*2.314)),h=w.height(v,z)
      c.box(stone,v,h-.075,z,.894+rng()*.082,.247,.511,[slope,.057*sin(k),0],k%3===1?0xc6b699:0xe8e4df)
    }
    if(k%4===2)for(const side of [-1,1]){
      if(k===2&&side===1)continue
      const x0=x+side*1.388,h=w.height(x0,z)
      c.box(black,x0,h+.228,z,.147,.579,.147)
      c.box(lamp(w,k%3),x0,h+.502,z,.154,.126,.151)
      c.box(black,x0,h+.58,z,.174,.044,.172)
      w.block(x0,z,.092)
    }
  }
  w.walk((x,z)=>z>19.354&&z<28.072&&abs(x-bend(z))<.966?w.height(x,z)+.043:undefined,'stone')
  // Asymmetric frame of conifers and low oaks leaves the comet visible
  // in the opening between crowns from both the steps and the terrace.
  const trees=[[-4,26,6.17],[3.6,26.02,6.27],[-4.6,23.81,8.79],[.926,23.44,3.29],
    [2.92,22.37,8.27],[5.87,24.39,9.24],[-6.84,20.52,7.81],[-5.65,18.14,5.28],
    [6.5,16.7,6.271],[-10.63,19.1,11.23],[-9.8,14.192,6.17],[12.84,15.1,5.91]]
  trees.forEach(([x,z,h],i)=>{
    w.tree(i%3===0?'oak':'pine',x,w.height(x,z),z,h)
    w.block(x,z,.037*h)
  })
  const exclusions=(x:number,z:number)=>(z<19.78&&abs(x)<4.02)||(x>8.6&&x<15.25&&z>16.52&&z<24.32)
    || (z>19&&abs(x-bend(z))<1.277) || (x>0&&abs(z-20.55)<1.165)
  for(let i=0;i<631;i++){
    const x=rng()*23-9,z=15.31+rng()*12.57
    if(exclusions(x,z))continue
    const y=w.height(x,z)
    const height=.246+rng()*.674
    w.grass(x,y,z,.75+rng()*.5,height, i%3?0x8b904e:0xcab164)
    if(i%5)continue
    silverGrass(c,x,y-.113,z,.81,height*1.462,rng()*PI,i%2?0xffe6ab:0xffd993)
  }
  // The tent can be reached on dry ground below the old cedar.
  for(let i=0;i<12;i++){
    const x=.59+i*.754,z=20.409+.092*sin(i*.831)
    c.add('flagstone',()=>new T.CylinderGeometry(.5,.593,.151,9),stone,[x,w.height(x,z)-.038,z],
      [.794,1,1.105],[0,.216*sin(i),0])
  }
}

export function eveningTrail(w:World){
  shade(w)
  lookout(w)
  campsite(w)
}

export function neighbors(w:World,grade:(z:number)=>number){
  const walker=citizen(w,'wait',0xb7442a,false,.99)
  const photographer=citizen(w,'camera',0xf2c68f,true,.963)
  photographer.root.position.set(-2.577,24.973,15.498)
  photographer.root.rotation.y=2.849
  const guest=citizen(w,'walk',0x6396a4,true,.94)
  w.tick(t=>{
    // Climb as far as the last landing, pause to look up, then go down.
    const phase=t*.046+.668
    const z=55.188-15.262*sin(phase),dir=cos(phase),x=1.252
    walker.root.position.set(x,grade(z)+.015,z)
    walker.root.rotation.y=PI*.5+Math.atan(dir*8)
    walker.update(t*.77,Math.min(1,abs(dir)*.946))
    photographer.update(t,0)
    const a=2.5+.794*sin(t*.027),u=60*sin(a),v=60*cos(a)-30
    guest.root.position.set(u,w.floor(u,v),v)
    guest.root.rotation.y=PI*.5+a+(cos(t*.027)>0?0:PI)
    guest.update(t,abs(cos(t*.027)))
    for(const actor of [walker,photographer,guest])actor.root.visible=w.player.distanceToSquared(actor.root.position)>1.124
  })
  w.animal('cat',-1.462,grade(49.45),49.45)
}
