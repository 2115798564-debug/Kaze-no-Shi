import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { World } from '../engine/World'
import { branch } from './grove'

const V = T.Vector3
const {sin,cos,exp,atan2,abs}=Math
const {smoothstep,clamp,damp}=T.MathUtils

type Section = [number,number,number,number,number]
type Tint = (x:number,y:number,z:number)=>T.Color

// Cross-sections follow the spine. The fur pattern is in local space so the mask follows each pose.
function coat(rows:Section[],color:Tint,slices=34) {
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[]
  for(let i=0;i<rows.length;i++){
    const [x,y,z,ry,rz]=rows[i]
    for(let j=0;j<slices;j++){
      const t=j/slices*Math.PI*2
      const py=y+cos(t)*ry,pz=z+sin(t)*rz
      positions.push(x,py,pz)
      color(x,py,pz).toArray(colors,colors.length)
      uv.push(i/(rows.length-1),j/slices)
      if(i>0){
        const a=i*slices+j,b=i*slices+((j+1)%slices)
        indices.push(a-slices,b-slices,a,a,b-slices,b)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

export function cat(w:World,x:number,y:number,z:number) {
  const cat=new T.Group(),body=new T.Group(),head=new T.Group(),eyes=new T.Group(),tail=new T.Group()
  cat.position.set(x,y,z);cat.rotation.y=1.20
  cat.add(body,head,tail);head.add(eyes);w.scene.add(cat)
  const white=new T.Color(0xfff2d9),ginger=new T.Color(0xbf6032),soot=new T.Color(0x3b3539)
  const fur=new T.MeshStandardMaterial({vertexColors:true,roughness:.92})
  const ivory=w.mat('plain',0xfff4e1),ink=w.mat('plain',0x372f35),pink=w.mat('plain',0xd27e71)
  const amber=w.mat('plain',0xac993a),shine=w.mat('plain',0xfffdf4)
  const mesh=(part:T.Group,geo:T.BufferGeometry,m:T.Material)=>{
    const obj=new T.Mesh(geo,m)
    obj.receiveShadow=true;obj.castShadow=true
    part.add(obj)
    return obj
  }
  function join(part:T.Group,pieces:T.BufferGeometry[],material:T.Material) {
    const merged=mergeGeometries(pieces)
    pieces.forEach(g=>g.dispose())
    mesh(part,merged,material)
  }
  const torso=coat([
    [-.28,.111,-.028,.001,.001],[-.263,.115,-.027,.062,.089],
    [-.23,.126,-.021,.102,.129],[-.184,.139,-.015,.132,.166],
    [-.104,.145,-.021,.145,.177],[-.03,.146,-.029,.145,.159],
    [.055,.132,-.036,.13,.146],[.104,.121,-.033,.12,.143],
    [.157,.119,-.021,.114,.12],[.208,.114,.005,.087,.095],
    [.233,.12,.021,.044,.055],[.24,.124,.023,.001,.001]
  ],(u,v,a)=>{
    const grain=.016*sin(u*51+v*68)+.009*cos(a*96-v*86)
    const patch=sin(u*19+v*11)+.75*cos(a*29-u*16)+.42*sin(v*42+a*22)
    const c=white.clone().lerp(soot,smoothstep(patch+grain*11,-.12,.14))
    const saddle=Math.hypot((u+.13)*.92,(a-.022)*1.41)
    return c.lerp(ginger,1-smoothstep(saddle+grain,.105,.125)).lerp(white,1-smoothstep(v,.044,.09))
  })
  mesh(body,torso,fur)
  const paws:T.BufferGeometry[]=[],toes:T.BufferGeometry[]=[]
  for(const side of [-1,1]){
    const ax=.127+.052*side
    paws.push(branch([new V(ax,.126,.022),new V(ax-.019,.059,.078),new V(ax-.088,.04,.133)],.041,.036,10,11))
    for(let i=-1;i<=1;i++){
      toes.push(new T.SphereGeometry(1,12,8).scale(.022,.022,.036).translate(ax-.097+i*.021,.032,.144))
    }
  }
  join(cat,paws,ivory);join(cat,toes,ivory)
  const face=coat([
    [-.122,0,.002,.002,.002],[-.112,.005,.002,.047,.046],
    [-.092,.004,.001,.078,.068],[-.067,.008,0,.096,.084],
    [-.04,.009,0,.102,.093],[-.015,.007,0,.106,.097],
    [0,.007,0,.106,.099],[.015,.007,0,.106,.097],
    [.04,.009,0,.102,.093],[.067,.008,0,.096,.084],
    [.092,.004,.001,.078,.068],[.112,.005,.002,.047,.046],[.122,0,.002,.002,.002]
  ],(u,v,a)=>{
    const crown=v+abs(u)*.8-.055+sin(a*63+u*85)*.009
    return white.clone().lerp(u<-.022?soot:ginger,smoothstep(crown,-.012,.011))
  })
  mesh(head,face,fur)
  const cheeks:T.BufferGeometry[]=[],whiskers:T.BufferGeometry[]=[],brows:T.BufferGeometry[]=[]
  const ears:T.Mesh[]=[]
  const irises:T.BufferGeometry[]=[],pupils:T.BufferGeometry[]=[],glints:T.BufferGeometry[]=[]
  for(const s of [-1,1]){
    const ear=new T.Shape()
    ear.moveTo(-.047,-.01)
    ear.quadraticCurveTo(-.026,.074,.006,.103)
    ear.bezierCurveTo(.022,.118,.049,.046,.046,-.013)
    ear.lineTo(-.047,-.01)
    const g=new T.ExtrudeGeometry(ear,{depth:.025,bevelEnabled:true,bevelSegments:3,bevelSize:.006,bevelThickness:.009})
    const e=mesh(head,g,s===-1?ink:w.mat('plain',0xbf6032))
    e.position.set(s*.064,.062,-.025)
    e.rotation.set(-.17,s*.34,-s*.29)
    const inside=new T.Mesh(new T.ShapeGeometry(ear),pink)
    inside.scale.set(.61,.71,1); inside.position.set(0,.013,.035)
    e.add(inside);ears.push(e)
    cheeks.push(new T.SphereGeometry(1,16,10).scale(.039,.03,.036).translate(s*.023,-.027,.085))
    const ex=s*.053
    irises.push(new T.SphereGeometry(1,16,12).scale(.023,.019,.012).rotateY(s*.35).translate(ex,.007,.088))
    pupils.push(new T.SphereGeometry(1,16,12).scale(.012,.018,.008).rotateY(s*.35).translate(ex,.007,.096))
    glints.push(new T.SphereGeometry(.0043,8,6).translate(ex-.005,.016,.103))
    brows.push(branch([new V(s*.028,.006,.101),new V(ex,.013,.097),new V(s*.079,.008,.078)],.0023,.0015,8,5))
    for(let i=0;i<4;i++) {
      whiskers.push(branch([new V(s*.031,-.021-.006*i,.11),new V(s*.102,-.011-.012*i,.133),new V(s*(.177-i*.009),-.013-.019*i,.116)],.0014,.00025,7,4))
    }
  }
  join(head,cheeks,ivory);join(head,whiskers,ivory);join(head,brows,ink)
  join(eyes,irises,amber);join(eyes,pupils,ink);join(eyes,glints,shine)
  const nose=mesh(head,new T.SphereGeometry(1,11,8),pink)
  nose.position.set(0,-.014,.118);nose.scale.set(.014,.009,.007)
  const tailGeometry=branch([new V(),new V(-.076,-.042,.08),new V(-.061,-.06,.18),new V(.046,-.066,.244),new V(.148,-.056,.238),new V(.218,-.04,.213)],.038,.021,36,10)
  const stripes:number[]=[]
  for(let i=0;i<=36;i++)for(let j=0;j<=10;j++){
    const tint=i>31?white:i%11<4?soot:ginger
    tint.toArray(stripes,stripes.length)
  }
  tailGeometry.setAttribute('color',new T.Float32BufferAttribute(stripes,3))
  mesh(tail,tailGeometry,fur)
  tail.position.set(-.217,.115,-.016)
  let attention=0, lastPurr=-10, pat=-10
  const visitor=new V()
  w.interact(x,y+.16,z,'轻抚三花猫',()=>{
    pat=w.time
    w.sound('purr',x,y+.19,z);lastPurr=w.time
    w.notify('它眯起眼睛，把额头轻轻凑了过来。')
  },2.18)
  w.tick((time,dt)=>{
    const distance=Math.hypot(w.player.x-x,w.player.z-z)
    cat.visible=distance<45
    if(!cat.visible)return
    const pet=exp(-1.46*(time-pat))
    attention=damp(attention,1-smoothstep(distance,1.9,3.7),3.35,dt)
    if(distance<2.4 && time-lastPurr>7.4){w.sound('purr',x,y+.16,z,.63);lastPurr=time}
    visitor.copy(w.player);cat.worldToLocal(visitor)
    const breath=sin(time*2.54)
    body.scale.y=1+.021*breath
    head.position.set(.143,.155+.104*attention+.006*breath+.019*pet,.087)
    const follow=clamp(atan2(visitor.x-.143,visitor.z-.087),-1.13,1.13)
    head.rotation.set(.42-.87*attention,-.36*(1-attention)+attention*follow,.11*sin(time*.94)+.28*pet)
    const blink=1-Math.pow(Math.max(0,cos(time*1.95)),105)
    eyes.scale.y=.024+.97*attention*blink*(1-smoothstep(pet,.03,.15))
    for(let i=0;i<2;i++)ears[i].rotation.x=-.174+.31*sin(time*12+i)*Math.max(0,cos(time*.91+i))**22
    tail.rotation.y=.078*sin(time*1.46)+.191*attention*sin(time*3.45)
    tail.rotation.x=-.076-.081*sin(time*2.1)-.082*attention
  })
}
