import * as T from 'three'
import type {World} from '../engine/World'
import {canvas,random} from '../engine/Textures'
import {Craft,lamp} from './craft'
import {paperLantern,stoneLantern,windChime} from './shrine'
import {umbrella} from './teahouse'
import {citizen,Enamel} from './visitors'
import {ryokan} from './spring'

const {PI,sin,cos,abs}=Math
type Point=[number,number,number]
type Curve=(x:number)=>number
const center=43
const deck=(z:number)=>1.015+1.09*(1-(z/36)**2)

function inscription(text:string,bg:string,ink:string,width=600){
  const c=canvas(width,144)
  c.fillStyle=bg;c.fillRect(0,0,width,144)
  c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(8,8,width-16,128)
  c.textAlign='center';c.textBaseline='middle';c.font='bold 72px "Yu Mincho","SimSun",serif'
  c.fillStyle=ink;c.fillText(text,width/2,76,width-48)
  const map=new T.CanvasTexture(c.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.76,emissiveMap:map,emissive:0xffdca3,emissiveIntensity:.42})
}

function bridge(w:World){
  const c=new Craft(w,center),wood=w.mat('wood',0xbd9375,3,1)
  const dark=w.mat('wood',0x634233,1,3),stone=w.mat('stone',0x938a82)
  const iron=0x36383c,brass=0xb8874e
  const sign=inscription('渡 月 橋','#625049','#ffda9f',382)
  for(let j=-144;j<144;j++){
    const z=(j+.5)*.25
    c.box(wood,0,deck(z)-.083,z,6.19,.17,.248,[Math.atan(2.18*z/1296),0,0],j%5===2?0xe1ccbb:0xf8f2e7)
  }
  for(let j=-36;j<=36;j+=6){
    const y=deck(j)
    c.box(dark,0,y-.391,j,6.43,.32,.38)
    for(const s of [-1,1]){
      c.column(stone,s*2.13,(y-3.35)/2,j,.312,y+2.47,1,10)
      c.box(wood,s*2.13,y-.754,j,.456,.62,.48)
      c.column(iron,s*2.13,y-1.05,j,.321,.104)
      if(j<36){
        for(const k of [-1,1]){
          const u=j+3+3*k
          c.beam(dark,[s*2.13,deck(u)-1.29,u],[s*2.13,deck(u-1.64*k)-.43,u-1.64*k],.19,.188)
        }
      }
    }
    if(j<36)for(const x of [-2.8,-.98,.98,2.8])c.beam(dark,[x,y-.28,j],[x,deck(j+6)-.28,j+6],.24,.305)
  }
  for(const s of [-1,1]){
    const x=2.937*s
    w.wall(center+x,0,.15,72)
    for(let j=-36;j<=36;j+=1.5){
      const y=deck(j)
      c.box(dark,x,y+.54,j,.16,1.26,.18)
      c.box(iron,x,y+1.161,j,.18,.098,.20)
      c.box(brass,x,y+1.212,j,.196,.032,.216)
      if(j!==36){
        for(const h of [.16,.61,1.053])c.beam(wood,[x,y+h,j],[x,deck(j+1.5)+h,j+1.5],h>1?.17:.115,.113)
        for(const k of [.38,.75,1.12])c.box(wood,x,deck(j+k)+.38,j+k,.062,.47,.065)
      }
      if(j%12===0){
        c.box(dark,x,y+1.574,j,.115,1.007,.113)
        c.box(iron,x,y+2.069,j,.485,.077,.485)
        c.box(lamp(w,2,true),x,y+2.325,j,.362,.446,.362)
        for(const u of [-.183,.183])for(const v of [-.183,.183])c.box(iron,x+u,y+2.31,j+v,.035,.505,.035)
        c.column(iron,x,y+2.65,j,.444,.238,.17,4,[0,PI/4,0])
        c.lathe('finial',[[.076,0],[.058,.065],[.085,.106],[0,.18]],brass,x,y+2.764,j)
      }
    }
    for(const d of [-1,1]){
      c.box(stone,x,.51,d*36,.69,1.24,.68)
      c.box(dark,x,1.57,d*36,.45,1.18,.43)
      c.add('bridge-sign',()=>new T.PlaneGeometry(),sign,[x,1.64,36.23*d],[.43,.16,1],[0,d<0?PI:0,0])
    }
  }
  w.walk((x,z)=>abs(x-center)<3.12&&abs(z)<36.14?deck(z):undefined,'wood')
  w.sound('brook',center,0,4,.84)
  const visitor=citizen(w,'walk',0x8ba7be,true,.963)
  const companion=citizen(w,'wait',0x9d523b,false,1.03)
  w.tick(t=>{
    const a=.042*t+.49,z=27*sin(a)
    visitor.root.position.set(center-1.59,deck(z),z)
    visitor.root.rotation.y=PI*.5-Math.atan(24*cos(a))
    visitor.update(t,abs(cos(a)))
    companion.root.position.set(center-2.33,deck(-2),-2);companion.root.rotation.y=-1.46
    companion.update(t+2,0)
    for(const p of [visitor,companion])p.root.visible=p.root.position.distanceToSquared(w.player)>1.06&&w.player.x> -13
  })
}

function teaStall(w:World,x:number,z:number,yaw:number,matcha:boolean){
  const y=w.height(x,z),c=new Craft(w,x,y,z,yaw)
  const wood=w.mat('wood',0x956449,2,1),roof=w.mat('tile',0x848393,4,2)
  const dye=matcha?0x2a5556:0x912e3d
  const text=inscription(matcha?'嵐 山　茶 屋':'桜　だ ん ご',matcha?'#214b4a':'#8c313b','#fff1cc')
  c.box(wood,0,.146,0,4.42,.374,2.68)
  c.box(wood,0,.543,.977,4.2,.923,.476)
  for(let j=-12;j<=12;j++)c.box(wood,j*.163,.571,1.237,.118,.949,.062,undefined,j%3?0xfceacf:0xc99783)
  c.box(wood,0,1.049,1.01,4.34,.123,.731)
  c.box(lamp(w,3),0,1.36,-1.17,4,2.19,.09)
  for(let i=-8;i<=8;i++)c.box(0x452c22,i*.243,1.44,-1.089,.047,2.22,.067)
  for(let i=0;i<5;i++)c.box(wood,0,.4+i*.497,-1.05,4,.046,.046)
  for(const s of [-1,1]){
    for(const d of [-1,1])c.box(wood,s*1.974,1.43,d*1.14,.139,2.84,.141)
    c.box(roof,0,2.745,s*.872,4.953,.129,1.907,[s*.276,0,0])
    c.box(wood,0,2.428,s*1.749,5,.124,.131)
    c.box(wood,s*1.964,1.289,0,.126,2.43,2.29)
    paperLantern(w,...c.point(s*1.927,2.421,1.62),1.16)
  }
  c.box(wood,0,2.967,0,5.097,.182,.256)
  c.box(wood,0,2.636,1.774,2.45,.62,.089)
  c.add('bridge-sign',()=>new T.PlaneGeometry(),text,[0,2.636,1.821],[2.38,.568,1])
  const curtains=w.mat('paper',dye).clone()
  curtains.userData.wind=-.073;curtains.side=T.DoubleSide;curtains.emissive.set(dye);w.light(curtains,.42)
  for(let i=-3;i<=3;i++){
    const u=i*.434
    c.add('shop-curtain',()=>new T.PlaneGeometry(.425,.555,3,7),curtains,[u,2.123,1.455],[1,1,1])
    c.box(0xf5d697,u,1.942,1.482,.41,.027,.019)
  }
  for(let i=-2;i<=2;i++){
    const a=i*.628
    c.box(0x822e2c,a,1.143,1.024,.553,.048,.417)
    if(matcha){
      c.lathe('chawan',[[0,0],[.079,.004],[.106,.045],[.157,.123],[.169,.18],[.149,.18],[.113,.092],[0,.073]],0xcfdbbd,a,1.167,1.047)
      c.column(0x85913c,a,1.311,1.047,.144,.01)
    }else{
      for(const s of [-1,1]){
        c.beam(0xd8bd89,[a-.196,1.221,1.02+s*.087],[a+.248,1.221,1.02+s*.087],.016)
        for(let k=0;k<3;k++)c.add('dango',()=>new T.SphereGeometry(.063,9,7),[0xe9a8ac,0xffecc8,0x859f62][k],[a-.142+.119*k,1.223,1.02+s*.087],[1,1,1])
      }
    }
  }
  w.wall(x,z,4.18,2.5,yaw)
  w.shelter(x,z,4.83,3.4,y+2.4,yaw)
  const [a,b,d]=c.point(0,1.26,1.25)
  w.interact(a,b,d,matcha?'点一碗抹茶':'品尝樱团子',()=>{
    w.sound(matcha?'bamboo':'chime',a,b,d,.52)
    w.burst(a,b,d,matcha?'steam':'gold')
    w.notify(matcha?'热茶微苦，杯底映着月亮。':'米香和樱花的咸甜，留在舌尖。')
  },2.19)
  let next=0
  if(matcha)w.tick(t=>{
    if(t<next||Math.hypot(w.player.x-x,w.player.z-z)>15)return
    w.burst(...c.point(Math.round(sin(t)*2)*.628,1.31,1.047),'steam');next=t+1.96
  })
}

function excursion(w:World,phase:number){
  const boat=new T.Group(),shape=new Enamel()
  // Lapstrake planks follow the rising stem at each end. A light reed
  // canopy keeps the sides of the cabin open to the lantern reflections.
  const point=(i:number,s:number,t:number):Point=>{
    const k=i/10,end=k**4
    return [k*4.26,-.22+.68*t+.39*end,s*(.71+.29*t)*(1-.81*end)]
  }
  for(let i=-10;i<10;i++){
    for(const s of [-1,1]){
      for(let j=0;j<5;j++)shape.rod(j===4?0xb45037:j%2?0x935130:0x71452c,point(i,s,j/4),point(i+1,s,j/4),.101)
      shape.rod(0xe5ac68,point(i,s,1),point(i+1,s,1),.043)
    }
    const [x,y,z]=point(i,1,.44)
    shape.box(0xbd8057,[x+.215,y,0],[.432,.081,z*2])
  }
  for(const s of [-1,1]){
    for(const x of [-2.53,-.84,.84,2.53]){
      shape.rod(0xac774a,[x,.336,s*.73],[x,1.993,s*.73],.048)
      shape.rod(0x77513c,[x,1.951,s*.961],[x,2.174,0],.052)
      shape.box(0x9a452f,[x,.41,0],[.42,.161,1.43])
    }
    shape.rod(0x653a2f,[-2.88,1.93,s*.895],[2.88,1.93,s*.895],.069)
    for(let k=0;k<36;k++){
      const a=k*.027*s,h=2.26-.22*a*a
      shape.rod(k%3?0xc29b67:0xb5855c,[-2.85,h,a],[2.85,h,a],.025)
    }
  }
  shape.model(w,boat)
  const shade=lamp(w,phase?2:1,true)
  for(const a of [-2.44,-.82,.82,2.44])for(const side of [-1,1]){
    const lampion=new T.Mesh(new T.SphereGeometry(.174,10,8).scale(1,1.41,1),shade)
    lampion.position.set(a,1.631,.933*side);boat.add(lampion)
  }
  w.scene.add(boat)
  let last=-1
  w.tick(t=>{
    const a=t*.047+phase
    const x=69+15*cos(a),z=phase?15+5*sin(a):-14+6*sin(a)
    boat.position.set(x,.034+.018*sin(t*1.6),z)
    boat.rotation.set(.018*sin(t),Math.atan2(-5*cos(a),-15*sin(a)),.012*cos(t*1.2),'YXZ')
    if(last+1.26<t){last=t;w.ripple(x,z)}
  })
}

function floatingLights(w:World){
  const pier=new Craft(w,32,0,33.1),cedar=w.mat('wood',0x916551)
  for(let j=0;j<34;j++)pier.box(cedar,0,.834,5.25-j*.286,3.19,.194,.283,undefined,j%3?0xebd3bd:0xffffff)
  for(const s of [-1,1]){
    for(const v of [-4,-1,2,5]){
      pier.column(cedar,1.52*s,-.33,v,.125,3.61)
      pier.column(0xb98852,1.52*s,1.48,v,.135,.063)
      w.block(32+1.52*s,33.1+v,.131)
      if(v<5)pier.beam(cedar,[1.52*s,1.34,v],[1.52*s,1.34,v+3],.091)
    }
    pier.column(cedar,1.52*s,2.042,-1.46,.075,2.106)
    pier.beam(cedar,[1.52*s,3.069,-1.46],[1.97*s,3.069,-1.46],.069)
    paperLantern(w,32+1.915*s,3.066,31.64,.79)
  }
  const sign=inscription('灯 籠 流 し','#783838','#fde3ad')
  pier.box(cedar,1.38,1.59,2.92,1.462,.486,.112)
  pier.add('bridge-sign',()=>new T.PlaneGeometry(),sign,[1.38,1.59,2.981],[1.42,.34,1])
  pier.box(cedar,1.38,1.256,2.92,.115,.675,.115)
  w.walk((x,z)=>abs(x-32)<1.61&&z>28.82&&z<38.48?.931:undefined,'wood')
  w.seat(30.74,.931,31.6,46,2.12,15,1.27)
  const lights=Array.from({length:9},(_,i)=>{
    const obj=new T.Group(),parts=new Enamel()
    const shade=new T.Mesh(new T.BoxGeometry(.37,.454,.37),lamp(w,i%3,true))
    obj.add(shade);shade.position.y=.253
    parts.box(0x7b3923,[0,.017,0],[.52,.076,.52])
    for(const u of [-.19,.19])for(const v of [-.19,.19])parts.box(0x65361e,[u,.27,v],[.024,.44,.024])
    parts.box(0x783831,[0,.489,0],[.432,.047,.432])
    parts.model(w,obj);obj.visible=false;w.scene.add(obj)
    return {obj,stamp:-70,last:0}
  })
  let index=0,previous=-10
  w.interact(32,1.57,29.02,'放一盏河灯',()=>{
    if(w.time-previous<1.9){w.notify('等前一盏灯漂远一点。');return}
    const f=lights[index++%lights.length]
    f.stamp=previous=w.time
    w.sound('chime',32,1,28,.58)
    w.notify(['愿所念之人，一路平安。','春风把心事带到对岸。','今晚的月亮，也照在故乡。'][(index-1)%3])
  },2.33)
  w.tick(t=>{
    lights.forEach(({obj,stamp,last},i)=>{
      const age=t-stamp
      obj.visible=age<45
      if(!obj.visible)return
      const u=T.MathUtils.smoothstep(age,0,1.46)
      const x=32+.97*age+.25*sin(age+i)
      const z=28.86-1.34*u-.47*age+.38*sin(age*.79)
      obj.position.set(x,1.08*(1-u)+.04+.018*sin(t*1.64+i),z)
      obj.rotation.y=.18*age;obj.scale.setScalar(1-T.MathUtils.smoothstep(age,39,45))
      if(age>1.36&&t>last+1.18){w.ripple(x,z);lights[i].last=t}
    })
  })
}

export function promenade(w:World,river:Curve,bank:Curve){
  const rng=random(22303),c=new Craft(w),stone=w.mat('stone',0xdacbbb,1,2)
  const zAt=(x:number,s:number)=>river(x)+s*(bank(x)+6.51)
  for(const s of [-1,1]){
    const path=new T.CatmullRomCurve3([4,10,16,20,23,26,29,32,36,46,56,71,80].map(x=>new T.Vector3(x,0,zAt(x,s))))
    const points=path.getSpacedPoints(134)
    for(let j=0;j<points.length-1;j++){
      const p=points[j],q=points[j+1]
      const x=(p.x+q.x)*.5,z=(p.z+q.z)*.5
      const yaw=Math.atan2(p.z-q.z,q.x-p.x)
      const width=3.41
      c.box(stone,x,.898,z,p.distanceTo(q)+.036,.141,width,[0,yaw,0],j%4===1?0xf9f8ff:0xe6ddd2)
      if(j%6===0&&abs(x-center)>4&&abs(x-32)>3.61&&!(s<0&&x<24)&&!(s>0&&x>34&&x<54)){
        const side=j%12?.5:-.5
        const a=x+sin(yaw)*width*side,b=z+cos(yaw)*width*side
        stoneLantern(w,a,w.height(a,b),b,.61)
      }
    }
    w.walk((x,z)=>x>3.86&&x<80&&abs(z-zAt(x,s))<1.87?.97:undefined,'stone')
    for(let j=0;j<16;j++){
      const x=10.71+4.1*j
      if(abs(x-center)<4.3||abs(x-32)<3.6||x<33&&s<0||s>0&&j===1)continue
      const z=zAt(x,s)-s*3.11
      w.tree('cherry',x,w.height(x,z),z,6.23+rng()*1.87)
      w.block(x,z,.217)
      if(j%2===0)paperLantern(w,x,w.height(x,z)+3.28,z-s*.84,.9)
    }
  }
  // Turn inland from the cherry promenade to the bamboo path.
  for(let j=0;j<13;j++){
    const x=4.06-j*.475,z=-15.12-.114*j
    c.box(stone,x,w.height(x,z)-.024,z,.493,.116,2.18,[0,-.193,0])
  }
  bridge(w);floatingLights(w)
  teaStall(w,37.43,41.92,PI,true)
  teaStall(w,49.51,41.92,PI,false)
  umbrella(w,54.33,40.78,1.18)
  umbrella(w,59.31,40.89,1.1)
  for(const x of [31,46,67])ryokan(w,x,49.88,PI+.04,2)
  ryokan(w,78,-44,.17,3)
  w.animal('firefly',35,1.86,30,6)
  w.animal('firefly',52,1.72,-32,7)
  w.animal('koi',34,0,24,4.16)
  excursion(w,0);excursion(w,PI*.9)
  // An illuminated fingerpost at the fork, readable from the starting walk.
  const post=new Craft(w,2.71,.96,16.88,-.32)
  post.column(0x57433b,0,1.08,0,.072,2.29)
  post.column(0x463339,0,2.244,0,.156,.184,.28,7)
  for(const s of [-1,1]){
    const text=inscription(s===1?'渡月橋　→':'竹の道　↑','#56453c','#ffe2af')
    post.box(0x604332,0,1.47+s*.192,.113,1.541,.353,.11)
    post.add('bridge-sign',()=>new T.PlaneGeometry(),text,[0,1.47+s*.192,.174],[1.51,.337,1])
  }
  w.block(2.71,16.88,.1)
  windChime(w,37.24,3.42,40.24)
  for(let j=0;j<186;j++){
    const x=91+rng()*55,z=(rng()-.5)*117
    if(w.height(x,z)<.97)continue
    w.tree(j%4?'pine':'cherry',x,w.height(x,z),z,5.62+rng()*9.1)
  }
  const mist=canvas(128),g=mist.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(.52,'#fff5');g.addColorStop(1,'#fff0')
  mist.fillStyle=g;mist.fillRect(0,0,128,128)
  const pool=new T.MeshBasicMaterial({map:new T.CanvasTexture(mist.canvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xff9947})
  w.tick(()=>{pool.opacity=.07+w.night*.27})
  const light=(x:number,y:number,z:number,r:number,turn=0)=>c.add('katsura-light',()=>new T.PlaneGeometry(2,2).rotateX(-PI/2),pool,[x,y+.036,z],[r,1,r],[turn,0,0])
  for(const side of [-1,1])for(let j=-36;j<=36;j+=12)light(43+side*2.16,deck(j),j,3.32,Math.atan(j*2.18/1296))
  for(const x of [37.43,49.51])light(x,.987,39.71,2.88)
  light(32,.986,31.64,2.64)
  for(let x=8;x<69;x+=4.16)for(const s of [-1,1])light(x,.972,zAt(x,s),2.13)
}
