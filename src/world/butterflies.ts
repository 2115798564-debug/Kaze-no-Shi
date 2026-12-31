import * as T from 'three'
import type {World} from '../engine/World'
import {canvas,random} from '../engine/Textures'

export function butterflies(w:World,index:number){
  const spots=index===3?[[-32,-3],[-24,3.7],[-41,4],[-11,-4.6],[16,12],[15,-18]]:
    index===1?[[-2,88],[5,72],[-11,46],[8,42],[-5,-23]]:[[3,33],[-5,21],[12,17],[37,-32]]
  const ctx=canvas(128)
  ctx.fillStyle='#241d26';ctx.beginPath()
  ctx.moveTo(0,53);ctx.bezierCurveTo(120,-43,152,24,80,68)
  ctx.bezierCurveTo(108,120,20,152,0,69);ctx.closePath();ctx.fill()
  for(let i=0;i<6;i++){
    ctx.fillStyle=i%2?'#fff':'#ded9d5'
    ctx.beginPath();ctx.ellipse(i<3?57:39,i<3?32+i*12:78+(i-3)*12,i<3?42:28,6,(i-2)*.245,0,Math.PI*2);ctx.fill()
  }
  for(let i=0;i<6;i++){
    ctx.beginPath();ctx.arc(98+13*Math.sin(i*.74),15+i*7,2,0,Math.PI*2);ctx.fill()
  }
  const wing=new T.PlaneGeometry(.078,.088).translate(.039,0,0).rotateX(-Math.PI/2)
  const mat=new T.MeshStandardMaterial({map:new T.CanvasTexture(ctx.canvas),side:T.DoubleSide,alphaTest:.44})
  const pairs=new T.InstancedMesh(wing,mat,spots.length*6)
  pairs.frustumCulled=false;w.scene.add(pairs)
  const rng=random(8990),m=new T.Matrix4(),base=new T.Matrix4(),flip=new T.Matrix4().makeRotationY(Math.PI)
  const swarm=spots.flatMap(([x,z])=>Array.from({length:3},()=>{
    const a=x+2*rng()-1,b=z+2*rng()-1
    return {x:a,z:b,y:w.floor(a,b),phase:rng()*31}
  }))
  swarm.forEach((_,i)=>{
    const color=new T.Color([0xffce5f,0x8bcfff,0xfffeba][i%3])
    pairs.setColorAt(2*i,color);pairs.setColorAt(2*i+1,color)
  })
  w.tick(time=>{
    pairs.visible=w.night<.65&&w.weather.rain+w.weather.snow<.28
    if(!pairs.visible)return
    for(const [i,{x,y,z,phase}] of swarm.entries()){
      const t=time+phase,f=T.MathUtils.smoothstep(Math.sin(t*.53),-.86,-.23)
      const angle=.69+Math.sin(t*44)*(.08+.61*f)
      base.makeRotationY(t*.79).setPosition(x+f*Math.sin(t*.86),y+.53+f*(.67+.43*Math.sin(t*2.13)),z+f*.89*Math.cos(t*1.34))
      m.makeRotationZ(angle);pairs.setMatrixAt(2*i,m.premultiply(base))
      m.makeRotationZ(-angle).multiply(flip);pairs.setMatrixAt(2*i+1,m.premultiply(base))
    }
    pairs.instanceMatrix.needsUpdate=true
  })
}
