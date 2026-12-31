import * as T from 'three'
import type {World} from '../engine/World'
import {Craft,lamp,finishCraft} from '../world/craft'
import {paperLantern,stoneLantern,pavilion,windChime} from '../world/shrine'
import {canvas} from '../engine/Textures'
import {spring} from '../world/spring'
import {promenade} from '../world/katsura'

const {sin,cos,abs,hypot,PI}=Math
const smooth=T.MathUtils.smoothstep
const river=(x:number)=>(3.8*sin(x*.054)+5*sin(x*.099)*smooth(abs(x),18,68))*(1-smooth(x,16,35))
const bank=(x:number)=>9.45+21.8*smooth(x,15,36)+3.62*sin(x*.138)*smooth(x,53,100)
const footpath=(z:number)=>-10*Math.pow(sin((z+14)*.047),2)*smooth(-z,14,29)-14*smooth(-z,54,88)
const teaX=footpath(-88)
function terrain(x:number,z:number){
  const d=abs(z-river(x))
  const pond=hypot((x-teaX)*.89,z+106)
  const ground=Math.min(d-bank(x),pond-13.2)
  const hill=smooth(abs(x),x>0?76:37,137)*22+smooth(abs(z),89,160)*16
  const roll=1.3+.65*sin(x*.096+z*.04)+.52*sin(z*.22-x*.12)+.23*sin(.57*x+z*.24)
  const away=smooth(abs(x-footpath(z)),2,12)*smooth(d,14,35)
  const garden=1-Math.min(smooth(pond,16,30),smooth(hypot(x-teaX,z+88),13,23))
  const quay=1-smooth(x,1,4)*(1-smooth(d-bank(x),13,28))
  return -2.18+3.12*smooth(ground,-3.4,3.1)+(hill*(.9+roll*.25)+away*roll*2.8*quay)*(1-garden)
}
function footbridge(w:World,x:number,arched:boolean){
  const z=river(x),c=new Craft(w,x,0,z),red=w.mat('paint',0xffc1ab,1,4).clone()
  red.emissive.set(0x731b0d);red.roughness=.38;w.light(red,.41,0)
  const wood=w.mat('wood',0xb38b70,3,1),brace=arched?red:wood
  const rise=arched?2.26:.41,radius=arched?2.11:1.18,span=arched?14:15
  const height=(a:number)=>1.012+rise*(1-(a/span)**2)
  const gild=new T.MeshStandardMaterial({color:0xffc867,metalness:.64,roughness:.24,emissive:0x6a3011,emissiveIntensity:.53})
  const planks=span*8,iron=0x312525
  for(let i=0;i<planks;i++){
    const v=-span+i*.25+.125,y=height(v)
    c.box(wood,0,y-.081,v,2*radius+.24,.162,.248,[Math.atan(2*rise*v/span**2),0,0],i%3?0xf7e6d4:0xfff6ef)
    if(i%4===0)c.box(brace,0,y-.24,v,2*radius+.81,.194,.232)
  }
  for(const s of [-1,1]){
    const px=s*radius
    w.wall(x+px,z,.1,2*span)
    for(let i=-span;i<span;i++){
      const y=height(i),yy=height(i+1)
      c.beam(brace,[px,y-.33,i],[px,yy-.33,i+1],.29,.32)
      for(const dh of [.17,.58,1.04])c.beam(brace,[px,y+dh,i],[px,yy+dh,i+1],dh>1?.152:.083)
      if(arched)c.beam(gild,[px,y+1.104,i],[px,yy+1.104,i+1],.023)
      for(let j=0;j<3;j++)c.box(brace,px,height(i+j/3)+.34,i+j/3,.067,.51,.063)
    }
    for(let i=-span;i<=span;i+=2){
      const y=height(i)
      c.column(brace,px,y+.565,i,.128,1.46)
      c.column(iron,px,y+1.258,i,.139,.093)
      if(arched){
        c.lathe('giboshi',[[.133,0],[.143,.064],[.086,.105],[.093,.155],[.151,.212],[.159,.273],[.109,.342],[.05,.407],[0,.511]],gild,px,y+1.284,i)
        c.column(gild,px,y+.09,i,.141,.056)
      }
      if(i%4===0){
        c.column(wood,px,-.62,i,.195,2*(y+.48))
        c.beam(brace,[px,y-1.7,i],[px,height(i+1.87)-.32,i+1.87],.16)
      }
    }
    for(const i of [-span,span]){
      c.box(w.mat('stone'),px,.398,i,.8,1.29,.82)
      if(arched)stoneLantern(w,x+px*1.38,terrain(x+px*1.38,z+i),z+i,1)
    }
  }
  w.walk((u,v)=>abs(u-x)<radius+.12&&abs(v-z)<span+.06?height(v-z):undefined,'wood')
}
function lanterns(w:World){
  const count=49,body=lamp(w,1,true)
  const shade=new T.InstancedMesh(new T.BoxGeometry(.315,.383,.315),body,count)
  const rim=new T.InstancedMesh(new T.BoxGeometry(.408,.063,.408),w.mat('wood',0xbf5d3a),count*2)
  const frame=new T.InstancedMesh(new T.BoxGeometry(.022,.402,.022),w.mat('wood'),count*4)
  const glint=new T.InstancedMesh(new T.PlaneGeometry(.74,2).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xff7028,transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false}),count)
  const grad=canvas(128),g=grad.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(1,'#fff0');grad.fillStyle=g;grad.fillRect(0,0,128,128)
  glint.material.map=new T.CanvasTexture(grad.canvas);glint.renderOrder=2
  const offsets=Array.from({length:count},()=>w.rng()*14-7)
  const m=new T.Matrix4(),b=new T.Matrix4()
  for(const mesh of [shade,rim,frame,glint]){mesh.frustumCulled=false;w.scene.add(mesh)}
  w.tick(t=>{
    glint.material.opacity=.07+.36*w.night
    for(let i=0;i<count;i++){
      const x=((i*5.13+t*.42)%245)-121.5,z=river(x)+offsets[i]*(bank(x)/9.45)+.45*sin(t*.25+i)
      const h=.235+.021*Math.cos(t*1.2+i)
      m.makeRotationY(i+.19*sin(i+t*.42)).setPosition(x,h,z)
      shade.setMatrixAt(i,m)
      for(let j=0;j<2;j++)rim.setMatrixAt(i*2+j,b.makeTranslation(0,j?.207:-.196,0).premultiply(m))
      for(let j=0;j<4;j++)frame.setMatrixAt(i*4+j,b.makeTranslation(j%2?.15:-.15,0,j<2?.15:-.15).premultiply(m))
      glint.setMatrixAt(i,b.makeTranslation(x,.042,z))
    }
    for(const mesh of [shade,rim,frame,glint])mesh.instanceMatrix.needsUpdate=true
  })
}
function lanternPost(w:World,x:number,z:number,side:number){
  const c=new Craft(w,x,terrain(x,z),z),wood=w.mat('wood',0x865642,1,3)
  c.column(wood,0,1.67,0,.089,3.49)
  c.box(wood,-side*.313,3.14,0,1.32,.113,.12)
  c.beam(wood,[0,2.41,0],[-side*.61,3.14,0],.084)
  c.column(0x384042,0,.37,0,.108,.77)
  paperLantern(w,...c.point(-side*.789,3.073,0),1.17)
  w.block(x,z,.115)
}
function glow(w:World,x:number,y:number,z:number,power:number){
  const l=new T.PointLight(0xff9461,power,7,1.72)
  l.position.set(x,y,z);w.scene.add(l)
  w.tick(t=>{l.intensity=(.11+w.night*.89)*power*(1+.045*sin(t*3+x))})
}
function trail(w:World){
  const c=new Craft(w),stone=w.mat('stone',0xcdcbd1),rail=w.mat('bark',0xc9ab67)
  const pebble=()=>new T.DodecahedronGeometry(1,0)
  for(let i=0;i<184;i++){
    const z=-14-i*.4,x=footpath(z),y=terrain(x,z)
    const a=Math.atan((footpath(z+.18)-footpath(z-.18))/.36)
    for(let k=-1;k<=1;k++){
      const u=x+.76*k*cos(a),v=z-.76*k*sin(a)
      c.add('pathstones',pebble,stone,[u,y-.08,v],[.68,.137,.44],[.03,a+w.rng()*.152,.024],i%3?0xcacfdb:0xffffff)
    }
    if(i%4===0){
      for(const s of [-1,1]){
        const u=x+s*1.93,v=z-1.6,b=footpath(v)+s*1.93
        if(z< -73||i%44<5)continue
        c.column(rail,u,y+.38,z,.057,.93)
        c.column(0x2f3028,u,y+.71,z,.071,.096)
        for(const h of [.39,.69])c.beam(rail,[u,y+h,z],[b,terrain(b,v)+h,v],.074)
      }
    }
    if(i%18===0&&z> -83)stoneLantern(w,x+(i%36?1:-1)*1.63,y,z,.77)
  }
  w.walk((x,z)=>z< -14&&z> -88&&abs(x-footpath(z))<1.61?terrain(x,z)+.048:undefined,'stone')
  for(let i=0;i<751;i++){
    const z=-16-w.rng()*65,s=i%2?1:-1
    const x=footpath(z)+s*(2.34+28*w.rng()**1.68)
    if(hypot(x-teaX,z+88)<12||abs(z+48)<1.8||x>12&&abs(z)<bank(x)+12)continue
    const y=terrain(x,z)
    w.tree('bamboo',x,y,z,9.5+w.rng()*9.2)
    if(abs(x-footpath(z))<5)w.block(x,z,.073)
  }
  for(const z of [-28,-47,-67])w.animal('firefly',footpath(z),terrain(footpath(z),z)+.5,z,9)
  const rock=w.mat('stone',0x73857a)
  for(let i=0;i<275;i++){
    const x=w.rng()*246-123,z=river(x)+(w.rng()-.5)*4+(i%2?1:-1)*(bank(x)+.55)
    if(abs(x)<4||abs(x+62)<3||abs(x-43)<5||abs(x-32)<2.8)continue
    const size=.28+w.rng()*.84
    c.add('riverrock',pebble,rock,[x,terrain(x,z),z],[size,size*.61,size*.74],[.15,w.rng()*6,.08])
  }
}
function tea(w:World){
  const x=teaX,z=-88,y=terrain(x,z)
  pavilion(w,x,y,z,Math.PI,1.41)
  const c=new Craft(w,x,y,z)
  const sand=w.mat('sand',0xf3e8dc,3,3)
  c.column(sand,9,-.046,0,5.71,.185,1,64)
  const limestone=w.mat('stone',0x7d8767),lines=w.mat('sand',0xc5b9a3)
  for(const [a,b,r] of [[7,1.5,.86],[9,-2,1.13],[12,.42,.64]]){
    c.add('garden-suiseki',()=>new T.DodecahedronGeometry(1,.0),limestone,[a,.12,b],[r,r*1.37,r*.75],[.2,a,.25])
    for(let n=0;n<7;n++)c.add('rake-ring',()=>new T.TorusGeometry(1,.014,4,48),lines,[a,.052,b],[r+.123*n, r+.123*n,1],[PI*.5,0,0])
  }
  for(const i of [-1,1])stoneLantern(w,x+i*4.61,y,z-2.24,.87)
  glow(w,x,y+3,z-1.7,7)
  w.tree('pine',x-6,y,z+1,7)
  w.tree('cherry',x+6,y,z-3,6)
  w.animal('firefly',x,y,z-5,10)
  w.sound('brook',x,.2,-98,.52)
  w.memory(x-5.8,y,z-2.6,'茶凉之前，水面又多了一轮月亮。','茶の冷めぬ間に　水面にもうひとつの月')
}
export default function arashiyama(w:World){
  w.hour=21.1;w.azimuth=.088
  w.terrain(terrain,'grass',0xb79b7e,344,374)
  w.water(0,0,0,332,77,'river')
  w.water(teaX,-106,0,38,34,'lake')
  footbridge(w,0,true);footbridge(w,-62,false)
  lanterns(w);trail(w);tea(w)
  const c=new Craft(w),floor=w.mat('stone',0xffe5cf,2,.8)
  for(let i=0;i<86;i++){
    const z=14.4+i*.78,x=.52*sin(z*.16)
    const y=terrain(x,z)
    c.box(floor,x,y-.047,z,3.83,.122,.774,[-.02,.035*cos(z*.16),.005],i%4?0xf3e0cc:0xffe8dc)
    if(i%5===0)for(const side of [-1,1]){
      const u=x+side*(4.45+w.rng()*.51+(i===5?(side<0?2.6:1.03):0))
      w.tree('cherry',u,terrain(u,z),z,6.64+w.rng()*1.86);w.block(u,z,.23)
      if(i%10===0)lanternPost(w,x+side*2.39,z+1.1,side)
    }
  }
  w.walk((x,z)=>z>14&&z<81&&abs(x-.52*sin(z*.16))<1.95?terrain(x,z)+.022:undefined,'stone')
  for(const s of [-1,1]){
    glow(w,s*1.74,3.51,15.43,10.3);glow(w,s*1.69,3.04,23.3,12.6)
    glow(w,s*2.08,3.3,-14.5,8.2)
    for(let i=0;i<36;i++){
      const x=s*(6+i*3.78),z=river(x)+bank(x)+4+w.rng()*1.81
      if(abs(x+62)<4.2||x>4&&x<77)continue
      w.tree('cherry',x,terrain(x,z),z,5.9+w.rng()*3.4)
      if(i%2===0)paperLantern(w,x,terrain(x,z)+3.2,z-1.16)
      if(i%3===0)stoneLantern(w,x,terrain(x,z+4),z+4,.68)
    }
    w.animal('koi',s*5.29,0,river(s*5.29),4.93)
    w.animal('firefly',s*6.6,1.46,13.2,7.7)
    w.sound('brook',s*14,.39,river(s*14),.78)
  }
  for(let i=0;i<321;i++){
    const x=w.rng()*276-138,z=w.rng()*279-137
    if(abs(z-river(x))<bank(x)+14||abs(x)<12||z<0&&abs(x)<38||hypot(x-teaX,z+106)<28)continue
    w.tree(i%4?'pine':'cherry',x,terrain(x,z),z,5+w.rng()*11)
  }
  for(let i=0;i<5000;i++){
    const x=w.rng()*148-74,z=river(x)+(i%2?1:-1)*(bank(x)+1+12*w.rng())
    if(abs(x)<2.77||abs(x+62)<2.36||abs(x-43)<3.34||abs(x-32)<2||z<0&&abs(x-footpath(z))<2||x>4&&abs(z-river(x))>bank(x)+2.9)continue
    w.grass(x,terrain(x,z),z,.27+w.rng()*.42,.17+w.rng()*.55,i%3?0x6a973e:0xaaa879)
  }
  windChime(w,1.47,3.39,15.5)
  w.memory(-62,1.42,river(-62),'月亮从桥下经过，没有惊动一条鱼。','月が橋をくぐる　魚は眠ったまま')
  const a=footpath(-48)+7.6
  w.memory(a,terrain(a,-48),-48,'竹影一寸一寸，量着春夜的深浅。','竹の影　一寸ずつ春の夜を測る')
  w.spawn(-.64,2.61,22.2,.54,2.87,-7)
  spring(w,teaX,river,footpath,bank)
  promenade(w,river,bank)
  finishCraft(w)
}
