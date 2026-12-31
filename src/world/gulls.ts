import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {branch} from './grove'
import type { World } from '../engine/World'

const V=T.Vector3
const {sin,cos}=Math
function bird() {
  const parts:T.BufferGeometry[]=[]
  function tint(g:T.BufferGeometry,value:number){
    const geometry=g.index?g.toNonIndexed():g
    geometry.deleteAttribute('uv')
    const c=new T.Color(value),colors=new Float32Array(geometry.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(geometry)
    if(g!==geometry)g.dispose()
  }
  const body=new T.SphereGeometry(1,16,12)
  const p=body.attributes.position
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),scale=.83+.29*z
    p.setXYZ(i,.112*p.getX(i)*scale,.13*p.getY(i)*scale-z*.023,.341*z)
  }
  body.computeVertexNormals();tint(body,0xfffcf0)
  tint(branch([new V(0,.016,.129),new V(0,.034,.236),new V(0,.065,.313)],.081,.058,7,8),0xfffcf0)
  tint(new T.SphereGeometry(.072,11,8).translate(0,.065,.323),0xfffcf0)
  tint(branch([new V(0,.053,.377),new V(0,.051,.439),new V(0,.037,.473)],.023,.006),0xe2a141)
  for(const s of [-1,1]){
    tint(new T.SphereGeometry(.011,7,5).translate(.063*s,.079,.348),0x252c38)
    tint(branch([new V(.034*s,-.063,-.12),new V(.041*s,-.067,-.182),new V(.049*s,-.046,-.235)],.012,.008),0xdc8f52)
  }
  for(let i=-3;i<=3;i++){
    const f=new T.SphereGeometry(1,8,6).scale(.028,.008,.135)
    f.translate(0,.03,-.322).rotateY(i*.085)
    tint(f,0xc8d1d3)
  }
  const g=mergeGeometries(parts)
  parts.forEach(o=>o.dispose());return g
}

function wing(sign:number) {
  const rows=[
    [.032,.042,.152,-.146],[.16,.054,.131,-.119],[.316,.12,.095,-.105],
    [.448,.177,.136,-.057],[.58,.148,.061,-.107],[.711,.079,-.077,-.166],[.81,.013,-.222,-.234]
  ]
  const pos:number[]=[],idx:number[]=[],rgb:number[]=[]
  for(let i=0;i<rows.length;i++){
    const [x,y,front,back]=rows[i]
    for(let j=0;j<=4;j++){
      const f=j/4
      pos.push(sign*x,y+.022*sin(f*Math.PI),front+(back-front)*f)
      const color=i>4&&j>0?0x43505d:j===4||i===0?0xf6f3ec:0xc5d3de
      new T.Color(color).toArray(rgb,rgb.length)
      if(i>0&&j>0){
        const at=i*5+j
        idx.push(at-6,at-1,at-5,at-1,at,at-5)
      }
    }
  }
  if(sign<0)idx.reverse()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

export function gulls(w:World,x:number,y:number,z:number,radius:number) {
  const population=17
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
  const batches=[bird(),wing(-1),wing(1)].map(g=>{
    const mesh=new T.InstancedMesh(g,mat,population)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=new T.Sphere(new V(x,y,z),radius*1.58+12)
    w.scene.add(mesh);return mesh
  })
  const flock=Array.from({length:population},()=>({
    phase:w.rng()*6.283,pace:(w.rng()*.75+.64)*4.14/Math.max(radius,4),
    r:radius*(.36+.72*w.rng()),height:w.rng()*6.7-3.08,scale:.72+.42*w.rng()
  }))
  const origin=new T.Object3D(),bend=new T.Matrix4(),pose=new T.Matrix4()
  w.tick(t=>{
    flock.forEach(({phase,pace,r,height,scale},i)=>{
      const a=phase+t*pace,climb=sin(a*2.3+phase)
      const pulse=Math.max(0,cos(t*.871+phase))**8
      const flap=.07*sin(t*1.24+i)+.473*pulse*sin(12*t+i)
      origin.position.set(x+cos(a)*r,y+height+climb*1.66+flap*.13,z+sin(a)*r*1.27)
      origin.rotation.set(-.086*cos(a*2.3+phase),Math.atan2(-sin(a),cos(a)*1.27),.207+.125*sin(a*1.71+i),'YXZ')
      origin.scale.setScalar(scale);origin.updateMatrix()
      batches[0].setMatrixAt(i,origin.matrix)
      for(let k=1;k<=2;k++){
        bend.makeRotationZ(k===1?-flap:flap)
        batches[k].setMatrixAt(i,pose.multiplyMatrices(origin.matrix,bend))
      }
    })
    batches.forEach(m=>m.instanceMatrix.needsUpdate=true)
  })
}
