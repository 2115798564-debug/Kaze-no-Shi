import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Tree,World} from '../engine/World'
import { random } from '../engine/Textures'
const V=T.Vector3
export function branch(path:T.Vector3[],start:number,end:number,segments=6,sides=6){
  const curve=new T.CatmullRomCurve3(path)
  const geo=new T.TubeGeometry(curve,segments,1,sides,false)
  const p=geo.attributes.position,center=new V(),offset=new V()
  for(let i=0;i<=segments;i++){
    curve.getPointAt(i/segments,center)
    for(let j=0;j<=sides;j++){
      const id=i*(sides+1)+j
      offset.fromBufferAttribute(p,id).sub(center).multiplyScalar(T.MathUtils.lerp(start,end,i/segments)).add(center)
      p.setXYZ(id,offset.x,offset.y,offset.z)
    }
  }
  geo.computeVertexNormals()
  return geo
}
type Anchor={x:number,z:number,size:number}
type Entry={m:T.Matrix4,c:T.Color,anchor?:Anchor}
function tuft(count=12){
  const pieces:T.BufferGeometry[]=[],rng=random(918)
  for(let i=0;i<count;i++){
    const x=rng()-.5,z=rng()-.5,h=.38+rng()*.66,dx=(rng()-.5)*.36,w=.022+rng()*.05
    const b=new T.BufferGeometry()
    b.setAttribute('position',new T.Float32BufferAttribute([x-w,0,z,x+w,0,z,x+dx,h,z+.16],3))
    b.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
    b.rotateY(rng()*6);b.computeVertexNormals();pieces.push(b)
  }
  const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());return g
}
function spray(cuts=2){
  const geo=new T.PlaneGeometry(1,1,cuts,cuts).translate(0,.45,0)
  const p=geo.attributes.position,n=geo.attributes.normal
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)
    p.setZ(i,.25*y-.46*x*x+.31*x*(y-.33)-.33*y*y)
    const dir=new V(x*.88,.86,.32+y*.2).normalize()
    n.setXYZ(i,dir.x,dir.y,dir.z)
  }
  return geo
}
const colors:Record<Tree,number[]>={
  oak:[0x568449,0x9ca94b,0x3b733d],birch:[0xebe4d1,0xf3f1e7],cherry:[0xffcfdb,0xffefe9,0xee9eb9],
  maple:[0xd8441e,0xbd2019,0xfa7820,0xf7a426],bamboo:[0x62864b,0x93b351,0x3b6c3b],bare:[0x75442f],
  pine:[0x366254,0x1d4935,0x608276],hydrangea:[0x6788eb,0x9781e9,0x8bafff,0xbdb6ff]
}
/** All three levels consume the same sequence, keeping the silhouette and the leaf anchors aligned. */
function form(kind:Tree,seed:number,detail=0){
  const rng=random(seed),parts:T.BufferGeometry[]=[],tips:T.Vector3[]=[]
  const bamboo=kind==='bamboo',birch=kind==='birch',flower=kind==='hydrangea',pine=kind==='pine'
  const trunk=bamboo?.006:birch?.014:kind==='cherry'?.047:.028
  const sway=bamboo?.045:birch?.044:.105, top=new V(sway*(rng()-.5),1,sway*(rng()-.5))
  const bent=new V(-sway*.42,.29,sway*.28)
  parts.push(branch([new V(0,-.06,0),bent,new V(sway*.31,.61,0),top],trunk,bamboo?.003:.002,
    [11,7,4][detail],[8,6,4][detail]))
  if(bamboo&&detail<2)for(let i=1;i<17;i+=detail+1){
    const curve=new T.CatmullRomCurve3([new V(0,-.06,0),bent,new V(sway*.31,.61,0),top])
    const p=curve.getPointAt(i/17)
    const collar=new T.CylinderGeometry(.007-.003*i/17,.007-.003*i/17,.005,8,1,true).translate(p.x,p.y,p.z)
    parts.push(collar)
  }
  const count=bamboo?8:pine?17:flower?13:12
  const stem=new T.CatmullRomCurve3([new V(0,-.06,0),bent,new V(sway*.31,.61,0),top])
  for(let i=0;i<count;i++){
    const t=i/count,angle=i*2.4+seed,origin=stem.getPointAt((bamboo?.61:pine?.18:.34)+t*(bamboo?.33:pine?.76:.59))
    const spread=(.76+.35*rng())*(bamboo?.12:birch?.17:pine?.27:flower?.59:.37)*(1-t*.7)
    const radial=new V(Math.cos(angle),0,Math.sin(angle))
    const end=origin.clone().addScaledVector(radial,spread)
    end.y+=pine?-.035:bamboo?.072:(.12+.17*rng())*(1-.45*t)
    const middle=origin.clone().lerp(end,.53);middle.y-=kind==='bare'?.01:.054;middle.x+=.025*rng()
    parts.push(branch([origin,middle,end],trunk*.5*(1-t*.75),.001+detail*.00023,4-detail,5-detail))
    tips.push(end)
    if(!bamboo&&!flower){
      for(let j=0;j<(birch||kind==='bare'?4:2);j++){
        const base=middle.clone().lerp(end,j*.22)
        const fork=radial.clone().applyAxisAngle(new V(0,1,0),(j%2?-1:1)*(.4+rng())).multiplyScalar(spread*.48).add(base)
        fork.y+=(pine?.04:.08)+rng()*.08
        const joint=base.clone().lerp(fork,.58);joint.y+=.03
        if(detail===0||detail===1&&j%2===0||detail===2&&j===0)
          parts.push(branch([base,joint,fork],trunk*(.16+.018*detail),.0007,3-detail,detail===0?4:3))
        if(birch||kind==='bare'||kind==='cherry'){
          const tip=fork.clone().add(new V(.06*rng(),kind==='cherry'?-.19:.06,.045))
          if(detail===0)parts.push(branch([joint,fork,tip],trunk*.075,.0004,3,3))
          if(kind==='cherry')tips.push(tip)
        }
        if(j===0)tips.push(fork)
      }
    }
  }
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose())
  if(!g)throw Error('树枝几何合并失败')
  const uv=g.attributes.uv,p=g.attributes.position
  for(let i=0;i<p.count;i++)uv.setXY(i,uv.getY(i),p.getY(i))
  return {g,tips,kind,seed}
}

/** Keep contiguous leaf sprays together, so distant trees never detach from their leaves.
 * A group changes buckets only after crossing a small hysteresis band. Source matrices
 * are retained in packed arrays, not per-frame Object3D graphs. */
function streamGrove(w:World,key:string,entries:Entry[],geometries:T.BufferGeometry[],mat:T.MeshStandardMaterial){
  const grass=key==='grass',foliage=key==='leaf'||key==='bloom'
  const n=entries.length
  const matrices=new Float32Array(n*16),colors=new Float32Array(n*3)
  const groups:{x:number,z:number,near:number,far:number,start:number,end:number,lod:number}[]=[]
  const bounds=new T.Box3()
  for(let i=0;i<n;i++){
    const {m,c,anchor}=entries[i]
    m.toArray(matrices,16*i);c.toArray(colors,3*i)
    const x=anchor?.x??m.elements[12],z=anchor?.z??m.elements[14]
    bounds.expandByPoint(new V().setFromMatrixPosition(m))
    if(anchor&&i>0&&entries[i-1].anchor===anchor){
      groups[groups.length-1].end=i+1
    }else{
      const size=T.MathUtils.clamp(anchor?.size??1,.5,15)
      groups.push({x,z,near:grass?24:15+size*1.85,far:grass?82:44+size*3.9,start:i,end:i+1,lod:-1})
    }
  }
  const boundsSphere=bounds.expandByScalar(28).getBoundingSphere(new T.Sphere())
  const levels=geometries.map((geometry,i)=>{
    const mesh=new T.InstancedMesh(geometry,mat,n)
    mesh.name=key+' · LOD '+i
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere=boundsSphere.clone()
    mesh.receiveShadow=true
    mesh.castShadow=!grass&&i===0
    w.scene.add(mesh)
    return {mesh,matrices:mesh.instanceMatrix.array,colors:mesh.instanceColor.array,count:0}
  })
  function update(){
    let dirty=false
    const quality=w.scene.userData.quality??3
    const range=[.46,.64,.88,1][quality]
    for(const group of groups){
      const dx=w.player.x-group.x,dz=w.player.z-group.z,d2=dx*dx+dz*dz
      const near=group.near*range+(group.lod===0?1.5:0),far=group.far*range+(group.lod===1?2:0)
      const lod=d2<near*near?0:d2<far*far?1:d2>160**2&&quality<2?3:2
      if(lod!==group.lod){group.lod=lod;dirty=true}
    }
    if(!dirty)return
    for(const level of levels)level.count=0
    for(const group of groups){
      if(group.lod===3||grass&&group.lod===2)continue
      const level=levels[foliage&&group.lod===2?1:group.lod]
      // Thin only the furthest overlapping planes. Their higher coverage restores canopy density.
      const thin=foliage&&group.lod===2
      for(let index=group.start;index<group.end;index++){
        if(thin&&(index-group.start)%3===2)continue
        const slot=level.count++
        for(let k=0;k<16;k++)
          level.matrices[16*slot+k]=matrices[16*index+k]*(thin&&k<12?1.09:1)
        for(let k=0;k<3;k++)level.colors[3*slot+k]=colors[3*index+k]
      }
    }
    for(const {mesh,count} of levels){
      mesh.count=count;mesh.visible=count>0
      if(count===0)continue
      for(const attribute of [mesh.instanceMatrix,mesh.instanceColor!]){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,count*attribute.itemSize)
        attribute.needsUpdate=true
      }
    }
  }
  return update
}
export class Grove {
  private sets=new Map<string,{geo:T.BufferGeometry,mat:T.MeshStandardMaterial,entries:Entry[]}>()
  private forms=new Map<string,ReturnType<typeof form>>()
  private rng=random(9608)
  private readonly w:World
  constructor(world:World){this.w=world}
  private add(key:string,geo:()=>T.BufferGeometry,mat:()=>T.MeshStandardMaterial,m:T.Matrix4,c:T.Color,anchor?:Anchor){
    let set=this.sets.get(key)
    if(!set){set={geo:geo(),mat:mat(),entries:[]};this.sets.set(key,set)}
    set.entries.push({m,c,anchor})
  }
  grass=(x:number,y:number,z:number,width:number,height:number,color:T.ColorRepresentation)=>{
    const m=new T.Matrix4().makeRotationY(this.rng()*6.28).scale(new V(width,height,width)).setPosition(x,y-.025,z)
    this.add('grass',tuft,()=>{
      const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.89})
      m.userData={wind:.135,leaf:true}
      return m
    },m,new T.Color(color))
  }
  tree=(kind:Tree,x:number,y:number,z:number,h:number)=>{
    const rnd=this.rng,key=kind+Math.floor(rnd()*3),w=this.w
    if(!this.forms.has(key))this.forms.set(key,form(kind,key.charCodeAt(0)+key.charCodeAt(key.length-1)*17))
    const {g,tips}=this.forms.get(key)!
    const anchor={x,z,size:h}
    const matrix=new T.Matrix4().makeRotationY(6.28*rnd()).scale(new V(h,h,h)).setPosition(x,y,z)
    const birch=kind==='birch',bamboo=kind==='bamboo',flower=kind==='hydrangea',petal=kind==='cherry'||flower
    this.add(key,()=>g,()=>{
      const bark=w.mat(birch?'snow':'bark',birch?0xe1dad1:bamboo?0x98d67b:0xaca6a1,1,4).clone()
      if(bamboo){bark.userData.wind=.28;bark.color.setRGB(.88,1.94,.63)}
      if(birch){
        const tex=w.mat('bark').map!.clone();tex.repeat.set(.5,5)
        tex.rotation=Math.PI/2;tex.needsUpdate=true;bark.map=tex;bark.color.setRGB(3.5,5.8,8)
      }
      return bark
    },matrix,new T.Color().setScalar(.72+rnd()*.47),anchor)
    if(birch||kind==='bare')return
    const palette=colors[kind],base=palette[Math.floor(rnd()*palette.length)]
    for(const tip of tips){
      const p=tip.clone().applyMatrix4(matrix)
      for(let j=0;j<(bamboo?3:flower?7:4);j++){
        const a=j*2.4+rnd()*.49,sz=(bamboo?.123:flower?.36:kind==='cherry'?.188:kind==='pine'?.196:.26)*h*(.72+rnd()*.54)
        const orientation=kind==='cherry'&&j===0?2.5:.34+rnd()*1.09
        const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(orientation,a,rnd()-.5,'YXZ'))
        m.scale(new V(sz*(bamboo?.53:1.2),sz,sz))
        m.setPosition(p.x,p.y-sz*.19,p.z)
        const c=new T.Color(j%3?base:palette[Math.floor(rnd()*palette.length)]).multiplyScalar(.76+rnd()*.42)
        this.add(petal?'bloom':'leaf',spray,()=>w.mat(petal?'petal':'leaf').clone(),m,c,anchor)
      }
      if(flower){
        const m=new T.Matrix4().makeRotationY(rnd()*6.28).scale(new V(h*.65,h*.63,h*.65)).setPosition(p.x,y+.03,p.z)
        this.add('leaf',spray,()=>w.mat('leaf').clone(),m,new T.Color(0x285f42),anchor)
      }
    }
  }
  flush(){
    const refresh:(()=>void)[]=[]
    for(const [key,{geo,mat,entries}] of this.sets){
      const tree=this.forms.get(key),levels=[geo]
      if(tree)levels.push(form(tree.kind,tree.seed,1).g,form(tree.kind,tree.seed,2).g)
      else levels.push(key==='grass'?tuft(5):spray(1))
      refresh.push(streamGrove(this.w,key,entries,levels,mat))
    }
    this.forms.clear();this.sets.clear()
    const previous=new V(Infinity,Infinity,Infinity)
    let quality=-1
    const refreshAll=()=>{
      if(quality===this.w.scene.userData.quality&&previous.distanceToSquared(this.w.player)<1.8)return
      quality=this.w.scene.userData.quality
      previous.copy(this.w.player)
      for(const update of refresh)update()
    }
    refreshAll()
    this.w.tick(refreshAll)
  }
}
