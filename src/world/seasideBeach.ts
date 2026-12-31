import * as T from 'three'
import {Craft,paint,lamp} from './craft'
import type { World } from '../engine/World'
import {illustrated} from './railKit'
import {random} from '../engine/Textures'
const {sin,cos,PI,abs}=Math
const east=PI/2,white=0xfff4d5,iron=0x344656,metal=0xb5c3c3
function boats(w:World){
  for(const [i,x,z,yaw] of [[0,67,-9,.42],[1,113,22,-.61],[2,85,54,-.122],[3,129,-45,.71]]){
    const s=i%2?1.35:.917
    const ship=new Craft(w,x,.12,z,yaw,s)
    const boatColor=[0x0c657c,0xecf6ff,0xd47345,0x247a9e][i]
    for(let j=0;j<17;j++){
      const u=j/16,beam=2.31*(1-.899*u**4.8)
      ship.box(boatColor,-3.55+j*.444,.158+.362*u**4,0,.492,.894,beam)
      ship.box(white,-3.55+j*.444,.624+.362*u**4,0,.498,.132,beam+.084)
      ship.box(0xa93923,-3.55+j*.444,.056+.362*u**4,0,.505,.112,beam+.005)
    }
    const fishing=i===0||i===2
    const deck=fishing?-1.29:-.36
    ship.box(white,deck,.94,0,2.92,.61,1.877)
    ship.box(iron,deck+.138,1.65,0,2.804,.833,1.673)
    ship.box(white,deck+.09,2.105,0,3.245,.176,1.986)
    ship.box(0x447995,deck+.09,2.212,0,3.298,.059,2.027)
    ship.column(white,deck,2.414,0,.165,.381)
    ship.column(metal,deck,3.258,0,.037,2.917)
    ship.column(lamp(w,1),deck,4.746,0,.083,.113)
    ship.beam(iron,[deck-1.314,2.123,0],[deck,4.214,0],.044)
    for(const k of [-1,1]){
      for(let j=0;j<=3;j++)ship.box(white,deck-1.209+j*.872,1.707,k*.857,.107,.817,.107)
      for(let j=-3;j<=3;j++){
        const v=1.143*(1-.789*((3.55+j)/7.1)**4.8)
        ship.column(metal,j,.986,v*k,.026,.801)
        if(j<3)ship.beam(metal,[j,1.347,k*v],[j+1,1.347,k*1.143*(1-.789*((4.55+j)/7.1)**4.8)],.034)
      }
      if(fishing){
        ship.beam(iron,[.566,.71,k*.54],[.874,3.012,k*.967],.076)
        ship.beam(iron,[.874,3.012,k*.967],[2.196,3.88,k*.892],.071)
        ship.beam(iron,[2.196,3.88,k*.892],[2.675,.642,k*.693],.03)
      }
      ship.add('lifesaver',()=>new T.TorusGeometry(.293,.08,6,20),0xed4820,[deck-.471,1.139,1.012*k],[1,1,1])
    }
  }
}
function deckChair(w:World,x:number,z:number,yaw:number,color:number){
  const y=w.floor(x,z)+.044
  const c=new Craft(w,x,y,z,yaw)
  for(const s of [-1,1]){
    c.beam(white,[-.512,-.006,s*.334],[.48,.328,s*.334],.039)
    c.beam(white,[-.387,-.006,s*.334],[.343,.488,s*.334],.044)
    c.beam(white,[-.466,.303,s*.334],[-.866,.934,s*.334],.043)
    c.beam(white,[.537,-.241,s*.334],[-.312,.493,s*.334],.043)
    c.beam(white,[-.292,.49,s*.334],[.391,.49,s*.334],.038)
  }
  c.beam(white,[-.866,.932,-.334],[-.866,.932,.334],.036)
  for(let j=0;j<9;j++){
    const z=(j-4)*.074
    c.box(j%2?white:color,.02,.319,z,.971,.023,.074)
    c.box(j%2?white:color,-.666,.62,z,.751,.023,.074,[0,0,-.995])
  }
  w.seat(x,y+.319,z,x+26,1.17,z-1.61,1.11)
}

function castle(w:World,x:number,z:number){
  const c=new Craft(w,x,w.floor(x,z),z,.3)
  const sand=w.mat('sand',0xe0b27e)
  for(const s of [-1,1])for(const q of [-1,1]){
    const a=s*.496,b=q*.469
    c.column(sand,a,.21,b,.209,.65,.8)
    c.column(sand,a,.572,b,.205,.122)
    for(let i=0;i<7;i++)c.box(sand,a+.162*sin(i*.898),.664,b+.162*cos(i*.898),.102,.093,.102)
    c.box(sand,a,.104,0,.219,.497,.905)
    c.box(sand,0,.111,b,.87,.498,.214)
  }
  c.column(sand,0,.298,0,.257,.731,.78)
  c.column(sand,0,.862,0,.259,.453,.065)
  c.column(0x6b4e3c,0,1.134,0,.016,.329)
  const pennant=paint(w,'sand-pennant',()=>{
    const m=w.mat('paper',0xf44122).clone();m.userData.wind=-.059;m.side=T.DoubleSide;return m
  })
  c.add('sand-flag',()=>{
    const path=new T.Shape();path.moveTo(0,0);path.lineTo(-.293,-.079);path.lineTo(0,-.156);path.closePath()
    return new T.ShapeGeometry(path)
  },pennant,[0,1.293,0],[1,1,1],[0,-.584,0])
  c.column(0xe45738,-.133,.149,-.962,.133,.275,1.23)
  c.column(white,-.133,.277,-.962,.169,.025)
  c.add('bucket-handle',()=>new T.TorusGeometry(.144,.009,6,16,PI),0xffdb55,[-.133,.267,-.962],[1,1,1],[.523,0,0])
  c.beam(0x1587bd,[.143,.082,-.872],[.288,.628,-.831],.029)
  c.box(0x1587bd,.299,.637,-.828,.119,.045,.037)
}
function surfside(w:World,shore:(z:number)=>number){
  const c=new Craft(w),rng=random(632),rock=w.mat('stone',0x949699),wood=w.mat('wood',0x8e7b68)
  for(const side of [-1,1]){
    for(let j=0;j<17;j++){
      const x=j<8?28+j*1.705:56.12+(j-8)*2.035,z=-27+side*(3.794+rng()*1.017)
      for(let i=0;i<4;i++){
        const a=i*PI*.66667+j
        const dir=i===0?new T.Vector3(.09,.931,.25):new T.Vector3(cos(a),-.287,sin(a))
        const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize())
        c.add('waveblock',()=>new T.CylinderGeometry(.299,.448,1.376,8),rock,
          [x+dir.x*.573,.599+dir.y*.56+.321*sin(j*3.946),z+dir.z*.584],[1,1,1],q)
      }
    }
  }
  for(let i=0;i<553;i++){
    const z=rng()*107-52,x=shore(z)-.967-7.76*rng()
    if(abs(z+27)<3.4)continue
    const h=w.floor(x,z)+.026,scale=.024+rng()*.054
    c.add('scallop',()=>{
      const g=new T.SphereGeometry(1,12,4,0,PI*2,0,PI*.51)
      const p=g.attributes.position
      for(let i=0;i<p.count;i++){
        const v=p.getZ(i),u=p.getX(i)
        p.setY(i,p.getY(i)*(.66+.34*cos(Math.atan2(v,u)*7)))
      }
      g.computeVertexNormals();return g
    },[0xfff5dc,0xdda384,0xc1afab,0xf1c399][i%4],[x,h,z],[scale,scale*.38,scale*.71],[.117,i,-.131])
  }
  for(let i=0;i<29;i++){
    const z=rng()*99-48,x=shore(z)-4.813-rng()*2.6
    if(abs(z+27)<4.2||abs(z+46.8)<7.4)continue
    const y=w.floor(x,z)+.061
    c.beam(wood,[x,y,z],[x+.323,y-.032,z+.921],.044+rng()*.087)
    c.beam(wood,[x+.103,y,z+.347],[x+.424,y+.038,z+.432],.046)
  }
  // Granular tidal band. It is attached to the real terrain lattice using its vertex colours.
  const terrain=w.scene.children.find(o=>o instanceof T.Mesh&&o.material.userData?.beach&&o.geometry.attributes.color)
  if(terrain instanceof T.Mesh){
    const p=terrain.geometry.attributes.position,col=terrain.geometry.attributes.color
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getZ(i)
      if(u<10)continue
      const wet=T.MathUtils.smoothstep(u-shore(v)+.251*sin(.9*v),-4.28,-.22)
      col.setXYZ(i,col.getX(i)*(1-.53*wet),col.getY(i)*(1-.48*wet),col.getZ(i)*(1-.37*wet))
    }
    col.needsUpdate=true
  }
  const prints=illustrated(128,256,d=>{
    for(let j=0;j<6;j++){
      d.fillStyle=j===0?'#86613e':'#ae8056'
      d.beginPath();d.ellipse(j===0?64:27+j*11,j===0?152:64-j*2,j===0?31:8,j===0?69:12,.083,0,PI*2);d.fill()
    }
    d.fillStyle='#cca576';d.beginPath();d.ellipse(68,159,26,61,.032,0,2*PI);d.fill()
  })
  prints.alphaTest=.49
  for(let i=0;i<89;i++){
    const z=i*.649-16.8,x=shore(z)-4.102+.72*sin(i*.16)+(i%2?.084:-.084)
    const y=w.floor(x,z)
    const a=(w.floor(x+.1,z)-w.floor(x-.1,z))*5,b=(w.floor(x,z+.1)-w.floor(x,z-.1))*5
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-a,1,-b).normalize())
    q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),PI+.13*sin(i*.32)))
    c.add('barefoot',()=>new T.PlaneGeometry(1,1).rotateX(-east),prints,[x,y+.034,z],[.175,1,.296],q)
  }
}

export function seafront(w:World,shore:(z:number)=>number){
  boats(w);surfside(w,shore)
  castle(w,26.77,7.64);castle(w,28.76,24.338)
  for(let j=0;j<8;j++)deckChair(w,27.83+.409*sin(j),14.62+j*5.45,.076*sin(j*6.42),j%2?0x3e95a6:0xf28352)
  const c=new Craft(w)
  for(const z of [-79,-47,19.7,52,89]){
    const x=16.895,h=w.floor(x,z)
    c.column(iron,x,h+.712,z,.047,1.423)
    c.box(metal,x,h+1.18,z,.198,.553,.549)
    c.add('safety-ring',()=>new T.TorusGeometry(.317,.077,7,26),0xeb481f,[x-.16,h+1.246,z],[1,1,1],[0,-east,0])
    for(let k=0;k<4;k++){
      const a=k*PI/2
      c.box(white,x-.16,h+1.246+.319*sin(a),z+.319*cos(a),.166,.097,.133,[a,0,0])
    }
    w.block(x,z,.094)
  }
}
