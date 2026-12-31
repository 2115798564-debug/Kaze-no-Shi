import * as T from 'three'
import type {World} from '../engine/World'
import {Stock,paint,glow,type XYZ} from './railKit'
import {Craft,finishCraft,lamp} from './craft'
import {canvas,random} from '../engine/Textures'
import {consolidate} from './winterStation'

const {sin,cos,abs,PI,hypot}=Math
const village=[
  [-15,-34,1],[-24,-39,.81],[-34,-46,.93],[-48,-56,.77],[-43,-63,.94],
  [-29,-64,.82],[-32,-95,1],[-21,-82,.77],[-41,24,.83],[-48,16,1],[-57,28,1.12],
  [-47,39,.84],[-33,40,.93],[-24,48,.81],[-12,53,.94],[-28,57,.78],[-19,65,.84],
  [-72,5,.83],[-93,-4,.76],[-104,-113,.88],[-77,-91,.72]
]
export function insideVillage(x:number,z:number){
  return village.some(([u,v,h])=>abs(x-u)<4.9*h&&abs(z-v)<6.4*h)
}
function slopes(w:World,chimneys:XYZ[]){
  const walls=[0xe1cbb4,0xd4e0db,0xc59c80,0x8d9f9f]
  const wood=w.mat('wood',0x926f59),stone=w.mat('stone',0x7b7a82),snow=w.mat('snow')
  const windows=[lamp(w,0),lamp(w,1),lamp(w,3)]
  const steel=0x3d4c55
  village.forEach(([x,z,h],i)=>{
    const y=w.height(x,z)-.126*h
    const yaw=(i%3-1)*.099
    const c=new Craft(w,x,y,z,yaw,h)
    const eave=i%3===2?3.25:5.72
    const wall=walls[i%4]
    c.box(stone,0,-1.08,0,6.2,3.18,7.73)
    c.box(wall,0,eave*.5,0,6,eave,7.51)
    for(const s of [-1,1]){
      c.box(wood,s*2.968,eave*.5,3.753,.12,eave,.13)
      c.box(wood,0,eave,s*3.75,6.11,.13,.13)
      c.box(steel,s*1.78,eave+.71,0,4.263,.199,8.68,[0,0,-s*.593])
      c.box(snow,s*1.78,eave+.906,0,4.37,.296,8.84,[0,0,-s*.593])
      for(const len of [-3.76,3.76]){
        c.beam(wood,[0,eave+1.929,len],[s*3.52,eave-.435,len],.187,.258)
      }
      for(let v=0;v<10;v++)c.box(wall,0,eave+.106+v*.196,s*3.761,5.91-.591*v,.207,.118)
      for(let floor=0;floor<(eave>4?2:1);floor++){
        const Y=1.651+2.75*floor
        c.box(wood,0,Y-1.064,s*3.794,6.078,.126,.078)
        for(const u of [-1.72,1.72]){
          c.box((i+floor+s+1)%4?windows[(i+floor)%3]:steel,u,Y,s*3.81,1.44,1.26,.072)
          c.box(steel,u,Y,s*3.857,.071,1.27,.064)
          c.box(snow,u,Y-.637,s*3.94,1.71,.138,.277)
        }
        for(const offset of [-2.36,1.63]){
          c.box((i+floor)%4===1?steel:windows[(i+floor)%3],3.029*s,Y,offset,.09,1.25,1.78)
          c.box(wood,3.083*s,Y,offset,.082,1.28,.071)
          c.box(snow,3.119*s,Y-.647,offset,.224,.136,1.97)
        }
      }
    }
    c.box(wood,3.073,1.29,0,.22,2.58,1.093)
    c.box(steel,3.26,2.65,0,1.141,.281,1.95)
    c.box(snow,3.26,2.819,0,1.18,.171,1.97)
    c.box(steel,1.27,eave+1.75,-2.06,.596,2.79,.652)
    c.box(stone,1.27,eave+3.136,-2.06,.878,.187,.795)
    if(i%3!==2)chimneys.push(c.point(1.27,eave+3.246,-2.06))
    w.wall(x,z,6.06*h,7.58*h,yaw)
  })
}

function snowFence(w:World){
  const c=new Craft(w),r=random(961)
  const stone=w.mat('stone',0x717a8a),snow=w.mat('snow')
  const timber=w.mat('wood',0x9c7a67)
  const flat=()=>new T.IcosahedronGeometry(1,0)
  const anther=()=>new T.IcosahedronGeometry(1,1)
  // A narrow ploughed access road runs along the downhill side of the village.
  // The tyre marks share the underlying terrain grid so they stay on the slope.
  const road=new T.PlaneGeometry(8,48,8,48).rotateX(-PI/2).translate(-14,0,18)
  const position=road.attributes.position
  for(let j=0;j<position.count;j++)position.setY(j,w.height(position.getX(j),position.getZ(j))+.009)
  const tracks=canvas(256,1536)
  for(let i=0;i<1536;i++){
    const row=128+18*sin(.006*i)+7*cos(.013*i)
    tracks.globalAlpha=Math.min(1,i*.013,(1536-i)*.009)*(.68+.31*r())
    for(const s of [-1,1]){
      const u=row+s*23
      tracks.fillStyle='#46507527';tracks.fillRect(u-6,i,13,1)
      tracks.fillStyle='#2737573f';tracks.fillRect(u-4,i,8,1)
      tracks.fillStyle='#edf3fa9d';tracks.fillRect(u+4,i,1.5,1)
      if(i%4===0){
        tracks.fillStyle='#27375746';tracks.fillRect(u-4,i,4,2)
        tracks.fillRect(u,i+1,4,2)
      }
    }
  }
  const trackMap=new T.CanvasTexture(tracks.canvas)
  trackMap.colorSpace=T.SRGBColorSpace
  w.scene.add(new T.Mesh(road,new T.MeshBasicMaterial({map:trackMap,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1})))
  for(let j=0;j<45;j++){
    const z=-5.58+r()*45
    if(abs(z-31.41)<2.5||abs(z-1.66)<1.72)continue
    const x=j%2?-16.44:-11.87
    const h=.26+.36*r()
    c.add('distant-powder',anther,snow,[x,w.height(x,z)+h*.114,z],[h*1.219,h,1.16+r()*.934],[0,.194,-.146])
    if(j%4===1){
      const y=w.height(x,z)
      for(let k=0;k<7;k++){
        const a=k*2.41
        const limb:XYZ=[x+.76*cos(a),y+.51+.81*r(),z+.69*sin(a)]
        c.beam(timber,[x,y-.04,z],limb,.024,.022)
        c.beam(timber,[limb[0],limb[1],limb[2]],[limb[0]+.287*cos(a+.41),limb[1]+.178,limb[2]+.14*sin(a+.41)],.016,.019)
      }
    }
  }
  for(let i=-42;i<43;i++){
    const x=16.926,z=i*2.614+1
    if(abs(z+15)<3.5||abs(z-31)<3.7||abs(z+64)<3.72)continue
    c.column(timber,x,4.28,z,.088,1.148,.92,7)
    c.box(stone,x,4.017,z,.259,.289,.254)
    c.add('distant-powder',anther,snow,[x,4.856,z],[.117,.091,.126])
    if(i%4===0)c.column(0xc54e36,x,4.729,z,.094,.075,1,7)
    for(const h of [4.29,4.68]){
      c.box(timber,x,h,z+1.311,.072,.096,2.62)
      if(h>4.4)c.add('distant-powder',anther,snow,[x,h+.069,z+1.32],[.071,.051,1.436])
    }
  }
  // Broken windrows lie outside the loading gauge. They conceal part of the ballast
  // while leaving both railheads, the crossing and the platform edge exposed.
  for(let i=0;i<682;i++){
    const z=-84+167*r(),s=i%2?1:-1
    if(abs(z+15)<3.8)continue
    const x=(i%4<2?4.15:0)+s*(.928+r()*.742)
    const scale=.19+.56*r()
    c.add('distant-track-snow',flat,snow,[x,3.895+scale*.029,z],[scale*.468,scale*.276,scale*1.8],[0,.131*sin(z*.71),.13],i%4?0xf2f5ff:0xd4deeb)
    if(i%5===0)c.add('distant-track-snow',flat,snow,[.08*sin(z*.233),3.968,z],[.33,.067,.894],[0,.039,0],0xe1e6f3)
  }
  for(let j=0;j<203;j++){
    const z=-93+r()*183
    if(abs(z+15)<3.7||abs(z+61)<2.9)continue
    const x=17.46+r()*5.144,y=w.height(x,z)
    const h=.226+r()*.523
    c.add('distant-powder',anther,snow,[x,y-.16,z],[.92*h,h*.784,2.136*h],[.014,.25,-.212])
    for(let i=0;i<5;i++){
      const a=j*2.4+i*1.27,u=x+cos(a)*.427,v=z+sin(a)*.382
      const color=(i+j)%4?0xa6743e:0xa28e6f
      w.grass(u,w.height(u,v)-.023,v,.51,.37+r()*.476,color)
    }
    if(j%2===0){
      const size=.46+r()*.85
      const u=x-.18
      const top:XYZ=[u+.18,y+size,z+.069]
      c.beam(0xc6955d,[u,y-.21,z],top,.015)
      c.add('oat',flat,0xe3c389,top,[.042,.156,.043],[0,0,-.24])
      if(j%3)c.add('distant-track-snow',flat,snow,[u+.162,y+size+.067,z+.069],[.042,.111,.043],[0,0,-.24])
    }
  }
  const poleColor=w.mat('wood',0xa39591)
  for(const z of [-24.3,22.93,39.15,57.73,-73.31]){
    const x=17.064
    c.column(poleColor,x,5.079,z,.054,2.45)
    for(let j=0;j<5;j++)c.column(j%2?0xe04d23:0xf7dfc0,x,5.264+j*.213,z,.07,.213)
    c.add('oat',flat,0xcb3422,[x,6.324,z],[.092,.09,.096])
  }
  for(const [u,z,h] of [[5.91,9.53,5.036],[6.61,14.77,3.69],[4.74,-4.72,2.314],[7.81,-42.62,5.31],[5.6,38.2,4.71],[9.04,46.2,4.397],[6.752,-34,3.62],[5.51,-87,4.31]]){
    const x=u+13
    const y=w.height(x,z)
    w.tree('pine',x,y-.28,z,h)
    w.block(x,z,.18)
    for(let j=0;j<13;j++){
      const angle=j*2.4
      const drip=.13+(1-j/13)*h*.167
      const dy=(.241+.046*j)*h
      c.add('distant-powder',anther,snow,[x+drip*cos(angle),y+dy,z+drip*sin(angle)],[drip*.82,.101,drip*.358],[0,-angle,-.18])
    }
  }
}

function harbor(w:World){
  const c=new Craft(w)
  const stone=w.mat('stone',0x778593),snow=w.mat('snow'),steel=0x384952
  const red=0xc04a36,white=0xe2dccb
  const x=59,z=-42.75
  for(let i=0;i<36;i++){
    const u=24.51+i+.5
    c.box(stone,u,.178,-61,1.004,2.32,3.98)
    c.box(snow,u,1.349,-61,.989,.102,3.94)
    if(i%3===0)c.column(steel,u,1.792,-62.826,.091,.99)
  }
  for(let i=0;i<20;i++){
    const v=-59.5+i
    c.box(stone,x,.177,v,3.92,2.28,1.038)
    c.box(snow,x,1.348,v,3.928,.118,.99)
  }
  const r=random(283)
  for(let i=0;i<129;i++){
    const u=24+r()*38,v=-39-r()*25
    const size=.77+r()*.96
    c.add('sea-wall',()=>new T.IcosahedronGeometry(),stone,i%2?[u,.044,-63.66]:[61.71,.071,v],[size,size*.684,size*1.11],[.08,i*.4,.31])
  }
  c.column(stone,x,.156,z,3.94,2.42,1,18)
  c.column(snow,x,1.372,z,3.83,.154,1,18)
  c.lathe('white-beacon',[[1.76,0],[1.63,.654],[1.431,.724],[1.119,6.8],[1.39,7.006],[1.42,7.332],[1.416,7.494],[0,7.494]],white,x,1.39,z,1,26)
  c.column(red,x,6.147,z,1.301,1.44,.95,26)
  c.column(red,x,9.1,z,1.51,.354,1,26)
  c.column(steel,x,9.59,z,.817,.755)
  const lamp=glow(0xffdd8c,2.78)
  w.light(lamp,3.87,1.48)
  c.column(lamp,x,10.487,z,.848,1.284)
  c.lathe('beacon-roof',[[1.152,0],[1.039,.241],[.791,.507],[.551,.621],[.195,.749],[0,.792]],red,x,11.122,z)
  c.column(steel,x,12.211,z,.048,.961)
  for(let i=0;i<=12;i++){
    const angle=i*PI/6
    const pt=(a:number,y:number):XYZ=>[x+1.44*cos(a),y,z+1.44*sin(a)]
    c.column(steel,x+1.44*cos(angle),9.699,z+1.44*sin(angle),.041,.885)
    c.column(steel,x+.874*cos(angle),10.528,z+.874*sin(angle),.035,1.39)
    if(i>0)c.beam(steel,pt(angle,10.089),pt(angle-PI/6,10.089),.052)
  }
  c.box(steel,x-1.47,2.547,z,.18,2.089,1.162)
  for(const h of [4.82,7.88])c.box(steel,x-1.133,h,z+.609,.446,.731,.471)
  w.walk((a,b)=>{
    if(hypot(a-x,b-z)<3.86)return 1.449
    if(abs(b+61)<1.99&&a>23.69&&a<60.99)return 1.395
    if(abs(a-x)<1.94&&b>=-61&&b< -40)return 1.406
  },'snow')
  w.block(x,z,1.58)
  const fx=canvas(128),grad=fx.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'#ffe1a4');grad.addColorStop(.183,'#ffc37970');grad.addColorStop(1,'#ff956000')
  fx.fillStyle=grad;fx.fillRect(0,0,128,128)
  const flash=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(fx.canvas),blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  flash.position.set(x-.52,10.485,z+.71);flash.scale.setScalar(7.9);w.scene.add(flash)
  w.tick(t=>{
    const strength=cos(t*.711)**34
    flash.material.opacity=.143+.899*strength
    lamp.emissiveIntensity+=.31*strength
  })
  w.animal('gull',49,9.8,-32,24)
}
function fishingBoats(w:World){
  const group=new T.Group()
  const p=new Stock(group)
  const gunwale=paint(0xf2ddd0),teal=paint(0x2e595e),red=paint(0xa93729),mast=paint(0x424451)
  const lamp=glow(0xffb45a,.84)
  w.light(lamp,.83,.38)
  const profile=new T.Shape()
  profile.moveTo(-1.227,3.713)
  profile.quadraticCurveTo(-1.473,.542,-1.272,-1.321)
  profile.quadraticCurveTo(-1.09,-3.442,0,-4.181)
  profile.quadraticCurveTo(1.16,-3.44,1.272,-1.321)
  profile.quadraticCurveTo(1.473,.542,1.227,3.713)
  profile.closePath()
  const hull=new T.ExtrudeGeometry(profile,{depth:.78,bevelEnabled:true,bevelThickness:.134,bevelSize:.069,bevelSegments:2,curveSegments:8}).rotateX(PI/2)
  p.place(hull,teal,[0,.727,0])
  p.place(hull,red,[0,.181,0],[.96,.9,.937])
  p.place(hull,gunwale,[0,.806,0],[1.054,.156,1.019])
  p.round(gunwale,0,1.271,-.85,1.77,1.061,2.659,.118)
  p.box(mast,0,1.99,-1,1.694,.641,2.059)
  p.box(lamp,0,2.01,-1,1.72,.477,2.086)
  for(let i=-1;i<=1;i++)p.box(mast,.792*i,2,-2.061,.076,.639,.057)
  p.round(teal,0,2.385,-.917,2.082,.208,2.619,.093)
  p.post(mast,0,1.23,.794,.074,4.345)
  p.post(lamp,0,5.574,.794,.115,.211)
  p.rod(mast,[0,5.39,.794],[0,.851,3.683],.021)
  p.rod(mast,[0,5.302,.794],[0,.859,-3.941],.021)
  p.rod(mast,[-1.083,4.394,.794],[1.083,4.394,.794],.043)
  p.box(red,.492,4.861,.802,.873,.453,.039)
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)p.box(mast,side*.879,2,-1.94+i*.934,.068,.643,.066)
    p.rod(mast,[side*.941,1.461,3.44],[side*1.233,1.451,-1.992],.023)
    for(let i=0;i<5;i++)p.post(mast,side*(1+i*.05),.784,3.392-i*1.294,.028,.66)
    const ring=new T.TorusGeometry(.246,.071,6,14)
    p.place(ring,red,[side*1.262,1.099,.495],[1,1,1],[0,PI/2,0])
  }
  p.finish();consolidate(group)
  const homes=[[41,-32,1.161,.89],[38,-48,-1.74,.8],[79,15,1.194,1.13],[97,-73,-.829,.94]]
  const parts=group.children.filter((o):o is T.Mesh=>o instanceof T.Mesh).map(part=>{
    const instanced=new T.InstancedMesh(part.geometry,part.material,homes.length)
    instanced.instanceMatrix.setUsage(T.DynamicDrawUsage)
    instanced.frustumCulled=false
    w.scene.add(instanced)
    return instanced
  })
  const ship=new T.Object3D()
  const bob=(t:number)=>{
    homes.forEach(([x,z,yaw,scale],i)=>{
      ship.position.set(x+.233*sin(t*.374+i),.105*sin(.94*t+i*2.14),z)
      ship.rotation.set(.024*cos(t*.79+i*.814),yaw,.043*sin(t*1.41+i))
      ship.scale.setScalar(scale);ship.updateMatrix()
      for(const part of parts)part.setMatrixAt(i,ship.matrix)
    })
    for(const part of parts)part.instanceMatrix.needsUpdate=true
  }
  bob(0);w.tick(bob)
}

function flurries(w:World,chimneys:XYZ[]){
  const {PI}=Math
  const paper=canvas(64),round=paper.createRadialGradient(32,32,0,32,32,32)
  round.addColorStop(0,'#fff');round.addColorStop(.31,'#ffffff93');round.addColorStop(1,'#ffffff00')
  paper.fillStyle=round;paper.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(paper.canvas)
  const sprites=(count:number,size:number,opacity:number)=>{
    const g=new T.BufferGeometry()
    const p=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',p)
    const cloud=new T.Points(g,new T.PointsMaterial({color:0xfff6e9,transparent:true,map,size,opacity,depthWrite:false}))
    cloud.frustumCulled=false;cloud.renderOrder=4;w.scene.add(cloud)
    return {cloud,p}
  }
  const smoke=sprites(chimneys.length*14,1.679,.284)
  const gust=sprites(410,1.421,.318)
  const glowTex=canvas(128),g=glowTex.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#ffb35a');g.addColorStop(.37,'#ffbb8b99');g.addColorStop(1,'#ffecdf00')
  glowTex.fillStyle=g;glowTex.fillRect(0,0,128,128)
  const pool=new T.MeshBasicMaterial({map:new T.CanvasTexture(glowTex.canvas),blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  const sweep=new T.InstancedMesh(new T.PlaneGeometry(3.67,2.229).rotateX(-PI/2),pool,15)
  const pose=new T.Matrix4()
  sweep.frustumCulled=false;sweep.renderOrder=3;w.scene.add(sweep)
  const r=random(881)
  const seeds=Array.from({length:410},()=>r())
  const foam=sprites(284,1.497,.38)
  const shoreSeed=Array.from({length:284},()=>r())
  w.tick(t=>{
    chimneys.forEach(([x,y,z],j)=>{
      for(let i=0;i<14;i++){
        const q=((t*.143+j*.187+i/14)%1)
        const drift=1.9*q*q+q*.36*sin(i*.34+t)
        smoke.p.setXYZ(i+14*j,x+drift,y+q*4.109,z+q*.319*cos(t*1.13+i*.27))
      }
    })
    smoke.p.needsUpdate=true
    for(let i=0;i<284;i++){
      const a=shoreSeed[i],z=156*a-87
      const x=27+.86*sin(.2*(z+15))+1.7*sin(.08*(z+15))
      const age=(.531*t+i*.061+phaseBias(z))%1
      const burst=Math.max(0,sin(z*2.24+t*.825))
      foam.p.setXYZ(i,x+1.19+.917*age,.059+burst*sin(age*PI)*.765,z+.265*age)
    }
    foam.p.needsUpdate=true
    const phase=(t+12.5)%45-22.5
    const dir=Math.floor((t+12.5)/45)%2?-1:1
    const nose=-15+dir*phase*14.2
    const track=dir===1?4.15:0
    sweep.visible=gust.cloud.visible=nose*dir> -173&&nose*dir<217
    if(!gust.cloud.visible)return
    for(let i=0;i<410;i++){
      const k=seeds[i],s=i%2?1:-1
      const age=(t*.93+k+i*.73)%1
      const y=4.109+.841*sin(age*PI)*(.36+.64*k)
      gust.p.setXYZ(i,track+s*(1.121+.87*age+.319*sin(i*.92+t*.628)),y,nose-dir*((i/410)*47.38+age*9))
    }
    gust.p.needsUpdate=true
    for(let i=0;i<15;i++)sweep.setMatrixAt(i,pose.makeTranslation(track+dir*2.74,4.798,nose-dir*(1.13+i*2.929)))
    pool.opacity=.122+.284*w.night
    sweep.instanceMatrix.needsUpdate=true
  })
  function phaseBias(z:number){return .48+.44*cos(z*.425)}
}
export function winterCoast(w:World){
  const chimneys:XYZ[]=[]
  chimneys.push([11.289,8.584,-35.037],[-5.68,8.949,-7.027])
  slopes(w,chimneys);snowFence(w);harbor(w);finishCraft(w)
  fishingBoats(w)
  flurries(w,chimneys)
}
