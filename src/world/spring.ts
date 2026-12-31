import * as T from 'three'
import type {World} from '../engine/World'
import {random,canvas} from '../engine/Textures'
import {Craft,lamp} from './craft'
import {paperLantern} from './shrine'
import {teaCeremony,umbrella} from './teahouse'

const {PI,abs,sin,cos}=Math
type Curve=(v:number)=>number
type Point=[number,number,number]

function diffuse(w:World){
  const ctx=canvas(128),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  ;['#fff','#ffffffa4','#ffffff34','#ffffff0e','#fff0'].forEach((color,i)=>gradient.addColorStop(i*.25,color))
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  const map=new T.CanvasTexture(ctx.canvas),c=new Craft(w)
  const pool=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const haze=new T.SpriteMaterial({map,color:0xff9553,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const fog=new T.SpriteMaterial({map,color:0xa2bcfc,transparent:true,depthWrite:false})
  const mist:T.Sprite[]=[]
  for(let i=0;i<18;i++){
    const f=new T.Sprite(fog)
    f.scale.set(9+i%4,1.5+i%3*.38,1);f.renderOrder=2;mist.push(f);w.scene.add(f)
  }
  w.tick(t=>{
    pool.opacity=.012+w.night*.26;haze.opacity=.018+w.night*.19;fog.opacity=.048+w.night*.084
    for(let i=0;i<mist.length;i++){
      const x=(i-7)*6+sin(t*.14+i*7)*3
      mist[i].position.set(i<14?x:-23+(i-14)*6,.49+sin(i+t*.27)*.18,i<14?sin(i*2)*3.8-3:-106+cos(i)*3)
    }
  })
  return {
    glow(x:number,y:number,z:number,size:number){
      const f=new T.Sprite(haze);f.position.set(x,y,z);f.scale.setScalar(size);w.scene.add(f)
    },
    light(x:number,y:number,z:number,r:number,tint=0xffa358,slope=0){
      c.add('distant-lantern-pool',()=>new T.PlaneGeometry(2,2).rotateX(-PI/2),pool,[x,y+.03,z],[r,1,r],[slope,0,0],tint)
    }
  }
}

// A folded blade shares a shallow crease along its spine. The small notch is the split tip of a cherry petal.
function blade(petal:boolean){
  const g=new T.BufferGeometry()
  const pts=petal?[0,0,-1, -.51,.12,-.17, -.42,.19,.49, -.22,.18,.55, 0,.12,.34, .22,.18,.55, .42,.19,.49, .51,.12,-.17]:
    [0,.2,-1,-.15,.065,-.1,0,.2,1,.15,.065,-.1]
  const idx:number[]=[],n=pts.length/3
  for(let i=0;i<n;i++)idx.push(n,i,(i+1)%n)
  g.setAttribute('position',new T.Float32BufferAttribute([...pts,0,0,0],3))
  g.setIndex(idx);g.computeVertexNormals();return g
}
function scatter(w:World,river:Curve,path:Curve,teaX:number){
  const rng=random(2327),c=new Craft(w)
  const pink=new T.MeshStandardMaterial({color:0xffffff,roughness:.62,emissive:0x6c233a,emissiveIntensity:.38,side:T.DoubleSide})
  const colors=[0xffe5e4,0xfbb3cd,0xff91a6,0xfff7f6,0xffb2bc]
  const leaf=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.85})
  for(let i=0;i<470;i++){
    const bamboo=i>300
    const z=bamboo?-15-rng()*68:14.1+65*rng()**1.45
    const x=(bamboo?path(z):.52*sin(z*.16))+(i%2?1:-1)*(1.91+.45*sin(z*2)+rng()*2-2*rng()**3)
    const count=i%3?12:34
    for(let k=0;k<count;k++){
      const u=x+(rng()-.5)*1.5,v=z+(rng()-.5)*1.8
      const h=w.floor(u,v)+.006+.013*rng(),r=(bamboo?.103:.039)*(.53+rng())
      c.add(bamboo?'distant-willow':'distant-hanafubuki',()=>blade(!bamboo),bamboo?leaf:pink,
        [u,h,v],[r,r,r],[.09*rng(),rng()*6.28,.12*rng()],bamboo?(k%2?0xd9cc81:0xb9a953):colors[k%5])
    }
  }
  // Rafts of flowers float together on a meandering current. Only the cluster transforms change at runtime.
  const count=52,rafts=new T.InstancedMesh(blade(true),pink,count*23)
  const m=new T.Matrix4(),base:T.Matrix4[]=[],seed:Point[]=[]
  for(let i=0;i<count;i++){
    seed.push([rng()*62,rng()*12-6,rng()*PI])
    for(let j=0;j<23;j++){
      const r=.028+rng()*.049
      base.push(new T.Matrix4().makeRotationY(rng()*6.28).scale(new T.Vector3(r,r,r)).setPosition(rng()-.5,0,(rng()-.5)*.44))
      rafts.setColorAt(i*23+j,new T.Color(colors[j%5]))
    }
  }
  rafts.frustumCulled=false;rafts.renderOrder=2;w.scene.add(rafts)
  const wave=new T.Matrix4()
  w.tick(t=>{
    rafts.visible=w.player.z> -37||w.player.z< -75
    if(!rafts.visible)return
    for(let i=0;i<count;i++){
      const [a,b,q]=seed[i],pond=i>=43
      const x=pond?teaX+sin(t*.04+q*3)*7:(a+t*.36)%62-31
      const z=pond?-106+b:river(x)+b+sin(t*.38+q)*.37
      wave.makeRotationY(q+.41*sin(t*.24+i)).setPosition(x,.038+sin(t*2+i)*.013,z)
      for(let k=i*23;k<i*23+23;k++)rafts.setMatrixAt(k,m.multiplyMatrices(wave,base[k]))
    }
    rafts.instanceMatrix.needsUpdate=true
  })
}
function mooring(w:World,river:Curve){
  const x=10,z=river(x)+9,wood=w.mat('wood',0xbd9977,4,1),dark=w.mat('wood',0x86665b)
  const jetty=new Craft(w,x,0,z)
  for(let i=0;i<26;i++)jetty.box(wood,0,.78,3.15-i*.25,2.45,.12,.246,undefined,i%3?0xffe8cf:0xd7bbad)
  for(const s of [-1,1]){
    jetty.box(dark,s*.98,.61,0,.16,.25,6.6)
    for(let k=-1;k<=1;k++){
      const v=k*2.98
      jetty.column(dark,1.13*s,-.52,v,.134,3.84)
      jetty.column(0x9f784c,1.13*s,1.28,v,.152,.14)
      w.block(x+1.13*s,z+v,.14)
      if(k<1&&s<0)for(let j=0;j<6;j++){
        const a=(j:number):Point=>[s*1.13,1.28-.215*sin(j*PI/6),v+2.98*j/6]
        jetty.beam(0x9f784c,a(j),a(j+1),.044)
      }
    }
  }
  w.walk((u,v)=>abs(x-u)<1.26&&abs(z-v)<3.3?.84:undefined,'wood')
  const boat=new Craft(w,x+2.34,.025,z-1.04,.062)
  const hull=(j:number,s:number,top:boolean):Point=>{
    const t=j/6
    return [s*(.79-.57*t*t)*(top?1:.74),(top?.49:-.12)+.26*t**4,3.3*t]
  }
  for(let i=-6;i<6;i++){
    for(const s of [-1,1]){
      const top=hull(i,s,true),end=hull(i+1,s,true)
      boat.beam(0xac6637,top,end,.078)
      for(let j=0;j<=4;j++){
        const at=(k:number):Point=>new T.Vector3(...hull(k,s,true)).lerp(new T.Vector3(...hull(k,s,false)),(j+.5)/5).toArray()
        boat.beam(j%2?dark:wood,at(i),at(i+1),.11,.15)
      }
    }
    const [a,b,c]=hull(i,1,false)
    boat.box(dark,0,b,c+.27,2*a,.12,.56)
    if(i%3===0){
      const [width,y]=hull(i,1,true)
      boat.box(wood,0,y-.11,c,2*width+.05,.08,.38)
    }
  }
  for(const i of [-6,6])boat.box(dark,0,.45,.55*i,.465,.66,.095)
  boat.beam(wood,[.58,.83,1.14],[-1.05,.03,-2.42],.076)
  boat.box(wood,-.99,.08,-2.27,.237,.079,.74,[-.23,.42,0])
  jetty.beam(0xc79867,[1.12,1.28,-2.94],[2.16,.68,-4.27],.035)
  jetty.column(wood,-1.12,2,-2.96,.057,1.63)
  jetty.box(wood,-.79,2.78,-2.96,.9,.088,.09)
  paperLantern(w,x-.52,2.76,z-2.96,.85)
  w.seat(x,.84,z-2.91,x-6,1.9,z-11,1.4)
}
export function ryokan(w:World,x:number,z:number,angle:number,levels:number){
  const y=w.height(x,z),c=new Craft(w,x,y,z,angle)
  const wood=w.mat('wood',0x64463b),tile=w.mat('tile',0x6b6a7e,5,1)
  c.box(w.mat('stone',0x564c52),0,-3,0,13,6.1,6.4)
  for(let j=0;j<levels;j++){
    const h=j*3.26
    c.box(wood,0,h+1.46,0,12,3,5.75)
    c.box(wood,0,h+.08,3.34,12.8,.24,1.61)
    for(let k=-5;k<=5;k++){
      c.box((k+2*j)%4?lamp(w,Math.abs(k+j)%4):0x534f55,k*1.06,h+1.52,2.905,.93,2.07,.05)
      c.box(wood,k*1.06,h+1.52,2.966,.038,2.14,.042)
      c.box(wood,k*1.06+.53,h+1.32,3.97,.077,2.74,.08)
    }
    for(const a of [.57,1.29,1.93,2.48])c.box(wood,0,h+a,2.968,12,.06,.058)
    for(const a of [.63,1.01])c.box(wood,0,h+a,3.94,12.8,.082,.089)
    for(const s of [-1,1])c.box(tile,0,h+3.12,s*2.38,14.1,.24,5.03,[s*.26,0,0])
  }
  w.wall(x,z,12.2,6,angle)
}
export function spring(w:World,teaX:number,river:Curve,path:Curve,bank:Curve){
  const fx=diffuse(w),c=new Craft(w),rng=random(3033)
  for(const s of [-1,1]){
    for(let k=0;k<4;k++){
      const x=s*(18+14.4*k)
      if(abs(x+62)<4||abs(x-43)<6)continue
      ryokan(w,x,river(x)-bank(x)-12.55-(s<0?3*k:0),-s*.22,k%2?2:3)
    }
    ryokan(w,teaX+s*9,-126,.03-s*.12,2)
    for(let i=0;i<10;i++){
      const z=15.5+i*7.8
      const at=(f:number):Point=>[.52*sin((z+f*7.8)*.16)+s*(2.37+.99*sin(f*PI)),4.29-.56*sin(f*PI),z+f*7.8]
      for(let j=0;j<12;j++)c.beam(0x482f34,at(j/12),at((j+1)/12),.029)
      for(let j=1;j<=4;j++){
        if(s<0&&i===0&&j<4)continue
        paperLantern(w,...at(j/5),j%2?.67:.53)
      }
      fx.light(.52*sin(z*.16)+s*1.48,w.height(0,z)+.02,z,2.64)
    }
    for(const z of [-12,-8,-4,0,4,8,12]){
      const h=3.272-2.26*(z/14)**2
      c.box(0x582a21,s*2.11,h+1.67,z,.13,.17,.13)
      c.box(0x3b2422,s*2.11,h+1.78,z,.382,.08,.382)
      c.box(lamp(w,0,true),s*2.11,h+1.99,z,.298,.361,.298)
      for(let j=0;j<4;j++)c.box(0x572925,s*2.11+(j%2?.144:-.144),h+1.99,z+(j>1?.144:-.144),.022,.37,.022)
      c.column(0x432c2a,s*2.11,h+2.251,z,.352,.19,.23,4,[0,PI/4,0])
      c.column(0xc19547,s*2.11,h+2.36,z,.052,.09)
      fx.glow(s*2.11,h+1.99,z,1.36)
      fx.light(s*1.61,h,z,2.53,0xff905c,Math.atan(4.52*z/196))
    }
    for(let j=0;j<270;j++){
      const z=-15-68*rng(),x=path(z)+s*(2.07+rng()*3.61)
      if(abs(z+48)<1.42)continue
      const y=w.height(x,z),r=.16+rng()*.39
      c.add('moss',()=>new T.DodecahedronGeometry(1),w.mat('grass',0x83ac65),[x,y,z],[r*1.32,r*.57,r],[0,x,.13])
      if(j%4===0)c.lathe('takenoko',[[.16,0],[.13,.24],[.17,.22],[.114,.41],[.142,.4],[.069,.56],[.11,.54],[0,.74]],0xb19147,x,y,z,r*2.3,7)
      for(let k=0;k<4;k++)w.grass(x+r*cos(k*1.5),y,z+r*sin(k*1.5),.47,.18+rng()*.51,0x8ec65c)
    }
    for(let i=0;i<39;i++){
      const z=15+i*1.65,x=.52*sin(z*.16)+s*2.15
      if(i%5===0)continue
      c.column(0x8c653c,x,1.37,z,.055,.91)
      const nx=.52*sin((z+1.65)*.16)+s*2.15
      if(i%5!==4)for(const a of [1.28,1.59])c.beam(0xb78148,[x,a,z],[nx,a,z+1.65],.065)
      c.column(0x272036,x,1.59,z,.064,.077)
      for(let j=0;j<16;j++){
        const u=x+s*rng()*.83,v=z+1.7*rng()
        w.grass(u,w.height(u,v),v,.55,.3+rng()*.46,j%2?0x7d9b4a:0xa4b33c)
      }
    }
  }
  for(let j=0;j<18;j++){
    const z=-15-j*3.84,x=path(z)+sin(j*3.47)*.9
    fx.light(x,w.height(x,z)+.077,z,1.2+rng()*1.5,j%2?0x7abaff:0xffbf68)
    for(let i=0;i<8;i++)fx.light(x+2.5*rng()-1.25,w.height(x,z)+.079,z+rng(),.1+rng()*.37,0x81bcfe)
  }
  // Frame the view from the cushions and break up the far shoreline below the inn.
  for(let i=0;i<77;i++){
    const angle=.33+rng()*(PI-.66),r=13.79+rng()*1.52
    const x=teaX+cos(angle)*r/.89,z=-106-sin(angle)*r,y=w.height(x,z)
    const b=.38+rng()*.91
    c.add('moss',()=>new T.DodecahedronGeometry(1),w.mat('grass',0x83ac65),[x,y-.31,z],[b,b*.84,b*.54],[0,x,.19])
    if(i%5===0)w.tree(i%3?'pine':'cherry',x,y,z,4.02+rng()*5.21)
    for(let j=0;j<7;j++)w.grass(x+rng(),y,z,.71,.28+rng()*.74,0xb2ae67)
  }
  for(let i=0;i<15;i++){
    const x=teaX-16+2.25*i,z=-129-12*rng()
    w.tree('pine',x,w.height(x,z),z,5.1+rng()*8.4)
  }
  umbrella(w,-3.31,18.36,1.12)
  umbrella(w,3.29,29.6,1.17)
  mooring(w,river)
  scatter(w,river,path,teaX)
  teaCeremony(w,teaX)
}
