import * as T from 'three'
import type {World} from '../engine/World'
import {Craft,lamp} from './craft'

const {PI,cos,sin,abs,max,min,pow,hypot}=Math

/** Nearby island, distant peninsula and the high summit are kept in separate
 * depth planes, so their silhouettes slide against each other along the beach. */
export function shonanSkyline(w:World){
  const mountain=new T.PlaneGeometry(348,171,120,63).rotateX(-PI/2)
  const p=mountain.attributes.position
  const col=new Float32Array(p.count*3)
  const ridge=new T.Color(0x43637c),shade=new T.Color(0x304558),cap=new T.Color(0xdbe8ed)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i)
    const r=hypot(x*.87,z),a=Math.atan2(x,z)
    const base=pow(max(0,1-max(0,r-5.18)/123),2.18)
    const fold=.57*sin(22*a+sin(r*.177))+.38*sin(a*39)+.29*cos(a*81+.19*r)
    const detail=.6*cos(.167*x+.213*z)+.42*sin(.58*x+.51*z)
    const foothill=(.5+.48*sin(.042*x+.89)+.133*cos(x*.148-z*.065))*9.86
    const y=base*45.36+detail+foothill*(1.-base)+fold*min(2,r*.113)-4.32
    const snow=T.MathUtils.smoothstep(y+fold*4.4,30.8,35.74)
    p.setY(i,y)
    shade.clone().lerp(ridge,.5+.21*fold+.09*detail).lerp(cap,snow).toArray(col,i*3)
  }
  mountain.setAttribute('color',new T.BufferAttribute(col,3))
  mountain.computeVertexNormals()
  const mat=w.mat('plain').clone();mat.vertexColors=true
  const fuji=new T.Mesh(mountain,mat)
  fuji.position.set(100,0,349)
  fuji.name='遠富士'
  w.scene.add(fuji)

  for(const side of [-1,1]){
    const g=new T.PlaneGeometry(316,132,83,33).rotateX(-PI/2)
    const v=g.attributes.position
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),z=v.getZ(i)
      const summit=27.033+7.394*cos(x*.059)+5.562*sin(x*.095+z*.016)+1.406*cos(x*.195)
      const outline=T.MathUtils.smoothstep(1-abs(z)/62,0,1)*(1-T.MathUtils.smoothstep(x,-49,141))
      v.setY(i,summit*outline-2.83+.81*sin(x*.39+z*.136))
    }
    g.computeVertexNormals()
    const range=new T.Mesh(g,w.mat('grass',side<0?0x58847b:0x62826a,16,8))
    range.position.set(-49,0,side*214)
    w.scene.add(range)
  }
  const c=new Craft(w,196,0,145)
  const pearl=0xfff9e4,ink=0x3b6669
  const lookout=lamp(w,2)
  c.column(ink,0,31.564,0,.819,15.597)
  for(let i=0;i<15;i++){
    const a=i*2*PI/15,b=a+PI*.788
    const xyz=(r:number,h:number,q:number):[number,number,number]=>[r*cos(q),h,r*sin(q)]
    c.beam(pearl,xyz(1.389,24.177,a),xyz(3.592,38.721,b),.191)
    c.beam(pearl,xyz(1.389,24.177,b),xyz(3.592,38.721,a),.149)
    c.column(pearl,3.267*cos(a),40.144,3.267*sin(a),.082,2.47)
  }
  c.column(pearl,0,38.773,0,3.199,.587,1.14,30)
  c.column(lookout,0,40.018,0,3.22,2.071,1,30)
  c.column(pearl,0,41.187,0,3.673,.375,1,30)
  c.column(ink,0,41.627,0,1.916,.686,.471)
  c.column(pearl,0,44.34,0,.204,5.011)
  c.column(lookout,0,46.941,0,.332,.421)
  const walls=[0xf5fbff,0xbfd5d7,0xe9d7b9]
  const seaWall=w.mat('stone',0x807975,2,6)
  c.box(seaWall,-37.28,.266,28.602,23.633,2.733,48.48)
  for(let i=0;i<14;i++){
    const x=-41.2+.2*i+.96*cos(i*4.75),z=7.44+i*3.24
    const h=10.621+2.06*cos(i*2.384)-.34*i+1.42*sin(i*.83)
    c.box(walls[i%3],x,h*.5,z,9.473,h,3.336)
    c.box(ink,x,h+.351,z,9.736,.673,3.539)
    for(let j=0;j<3;j++)c.box(i%3===0?lamp(w,j):ink,x-4.754,h-1.24-j*2.196,z,.133,1.282,2.174)
    c.column(walls[(i+1)%3],x+1.22,h+.976,z,.711,1.257)
    if(i%2===0)c.column(ink,x-2.96,h+1.643,z,.081,2.278)
    if(i%3!==1)w.tree('pine',147.886,1.452,145+z,3.614+1.368*sin(i*2.271))
  }
}
