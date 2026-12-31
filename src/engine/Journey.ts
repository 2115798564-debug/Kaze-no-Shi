import * as T from 'three'
import type {World,Finish,Ground,Height} from './World'
import {Rendering} from './Rendering'
import {Textures,random} from './Textures'
import {Grove} from '../world/grove'
import {cat} from '../world/cat'
import {deer} from '../world/deer'
import {gulls} from '../world/gulls'
import {koi} from '../world/koi'
import {fireflies} from '../world/fireflies'
import {butterflies} from '../world/butterflies'
import {Weather} from '../world/Weather'
import {makeWater} from '../shaders/waterShader'
import type {Soundscape} from './Audio'
import {Walk} from './Walk'
import type {AssetManager} from './AssetManager'

export type Card={id:string,cn:string,ja:string,scene:number,image?:string}
type Interaction={point:T.Vector3,label:string,radius:number,action:()=>void,enabled:()=>boolean}
type Events={notify:(msg:string)=>void,collect:(card:Card)=>void,found:(id:string)=>boolean}
const V=T.Vector3
type WalkingArea={height:(x:number,z:number)=>number|undefined,kind:Ground}
export class Journey implements World {
  readonly scene=new T.Scene()
  readonly camera=new T.PerspectiveCamera(64,1,.083,680)
  readonly graphics:Rendering
  readonly player=new V()
  readonly textures=new Textures()
  readonly mat=this.textures.mat
  readonly grove:Grove=new Grove(this)
  readonly tree=this.grove.tree
  readonly grass=this.grove.grass
  readonly rng:()=>number
  readonly weather:Weather
  readonly waters:ReturnType<typeof makeWater>[]=[]
  readonly sound:World['sound']
  readonly notify:Events['notify']
  readonly sun:T.Vector3
  private areas:WalkingArea[]=[]
  private blocked:((x:number,z:number)=>boolean)[]=[]
  private animations:((time:number,dt:number)=>void)[]=[]
  private interactions:Interaction[]=[]
  private sequence=0
  private disposed=false
  private terrainKind:Ground='grass'
  private home=new V()
  private target=new V()
  private lampsRandom=random(101)
  private lights:{m:T.MeshStandardMaterial,intensity:number,always:number,delay:number}[]=[]
  walkControl!:Walk
  time=0
  night=0
  hour=12
  azimuth=.45
  running=false
  crouch=false
  height:Height=()=>0
  constructor(public index:number,private renderer:T.WebGLRenderer,private audio:Soundscape,private events:Events){
    this.rng=random(88192+77*index)
    this.graphics=new Rendering(renderer,this.scene,this.camera)
    this.sun=this.graphics.sun
    this.sound=audio.sound;this.notify=events.notify
    this.weather=new Weather(this,index,this.waterAt)
    this.weather.mode=index===0?4:index===3?0:1
  }
  shelter:World['shelter']=(...a)=>this.weather.shelter(...a)
  spawn:World['spawn']=(x,y,z,lx,ly,lz)=>{
    this.player.set(x,y,z);this.home.copy(this.player);this.target.set(lx,ly,lz)
    this.camera.position.copy(this.home);this.camera.lookAt(this.target)
  }
  terrain:World['terrain']=(height,finish,color,size=320,segments=320)=>{
    this.height=height
    const surface:Partial<Record<Finish,Ground>>={wood:'wood',grass:'grass',snow:'snow',road:'road',stone:'stone',sand:'sand'}
    this.terrainKind=surface[finish]??'grass'
    const g=new T.PlaneGeometry(size,size,segments,segments).rotateX(-Math.PI/2)
    const p=g.attributes.position
    const colors=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);p.setY(i,height(x,z))
      const patch=Math.sin(.17*x+.29*z)+.57*Math.cos(.5*x-.17*z)+.4*Math.cos(.63*x+.37*z)
      const tone=.94+(finish==='snow'?.04:.083)*patch
      if(finish==='grass'){
        const umber=Math.max(0,.36+.28*Math.sin(.39*x+.12*z)-.18*patch)
        colors.set([tone*(.86+.2*umber),tone*(1.08-.31*umber),tone*(.79-.2*umber)],3*i)
      }else if(finish==='sand'){
        const wet=1-T.MathUtils.smoothstep(p.getY(i),-.2,.53)
        colors.set([tone-.53*wet,tone+.018-.49*wet,tone+.03-.32*wet],3*i)
      }else colors.set([tone,tone+.015,tone+.025],3*i)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals()
    const material=this.mat(finish,color,size/5,size/5).clone();material.vertexColors=true
    material.userData.beach=finish==='sand'
    const land=new T.Mesh(g,material);land.receiveShadow=true;land.castShadow=true;this.scene.add(land)
  }
  water:World['water']=(x,z,y,width,depth,kind,shore)=>{
    this.waters.push(makeWater(this,this.graphics.skyColor,x,z,y,width,depth,kind,shore))
  }
  private waterAt=(x:number,z:number)=>this.waters.find(w=>w.at(x,z))?.y
  ripple=(x:number,z:number)=>this.waters.forEach(w=>{if(w.at(x,z))w.ripple(x,z)})
  walk:World['walk']=(height,kind)=>this.areas.unshift({height,kind})
  floor:Height=(x,z)=>{
    for(const a of this.areas){const y=a.height(x,z);if(y!==undefined)return y}
    return this.height(x,z)
  }
  surface=(x:number,z:number):Ground=>{
    for(const a of this.areas)if(a.height(x,z)!==undefined)return a.kind
    return this.waterAt(x,z)!==undefined?'water':this.terrainKind
  }
  block=(x:number,z:number,r:number)=>this.blocked.push((a,b)=>(x-a)**2+(z-b)**2<(r+.19)**2)
  wall:World['wall']=(x,z,width,depth,yaw=0,active)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw)
    this.blocked.push((a,b)=>Math.abs((a-x)*c-(b-z)*s)<width/2+.18&&Math.abs((a-x)*s+(b-z)*c)<depth/2+.18&&(!active||active()))
  }
  private collide=(x:number,z:number)=>{
    const water=this.waterAt(x,z)
    return water!==undefined&&water-this.floor(x,z)>.71||this.blocked.some(f=>f(x,z))
  }
  tick=(fn:(time:number,dt:number)=>void)=>this.animations.push(fn)
  light:World['light']=(m,intensity=2,always=.045)=>{
    if(!m.emissive.getHex())m.emissive.set(0xffc480)
    this.lights.push({m,intensity,always,delay:this.lampsRandom()*.24})
  }
  seat:World['seat']=(x,y,z,lx,ly,lz,radius=2.1)=>{
    this.interact(x,y+.49,z,'坐下听风',()=>{
      this.walkControl.sit(new V(x,y+.85,z),new V(lx,ly,lz));this.audio.seated=true
    },radius)
  }
  interact:World['interact']=(x,y,z,label,action,radius=2.5)=>{
    const point=new V(x,y,z)
    this.interactions.push({point,label,action,radius,enabled:()=>true})
    return point
  }
  memory:World['memory']=(x,y,z,cn,ja)=>{
    const id=this.index+'-'+this.sequence++
    if(this.events.found(id))return
    const group=new T.Group();group.position.set(x,y+1.16,z)
    const paper=new T.Mesh(new T.BoxGeometry(.34,.22,.014),this.mat('paper',0xfffbe4))
    const seal=new T.Mesh(new T.CircleGeometry(.043,14),new T.MeshBasicMaterial({color:0xa53c2b,side:T.DoubleSide}))
    seal.position.set(.101,.045,.008)
    const halo=new T.Mesh(new T.TorusGeometry(.277,.005,5,48),new T.MeshBasicMaterial({color:new T.Color(2.9,1.73,.48)}))
    group.add(paper,seal,halo);this.scene.add(group)
    this.tick(t=>{
      group.position.y=y+1.23+.106*Math.sin(t*1.85);group.rotation.y=t*.87
      halo.rotation.x=t*.67;halo.rotation.z=t*.23
    })
    this.interactions.push({point:new V(x,y+1.16,z),radius:2.7,enabled:()=>group.visible,label:'拾起微风记忆',action:()=>{
      group.visible=false;this.burst(x,y+1,z,'gold');this.sound('chime',x,y+1,z)
      this.events.collect({id,cn,ja,scene:this.index})
    }})
  }
  closest(){
    let pick:Interaction|undefined,score=Infinity
    for(const item of this.interactions){
      const gap=Math.abs(this.player.y-item.point.y)
      const dy=item.label==='坐下听风'?Math.max(0,gap-1.25):gap
      const d=Math.hypot(this.player.x-item.point.x,this.player.z-item.point.z,dy)
      const pet=/猫|鹿/.test(item.label)
      const weight=item.label==='坐下听风'?1.36:item.label.includes('记忆')?.4:pet?.59:1
      if(d<item.radius&&d*weight<score&&item.enabled()){score=d*weight;pick=item}
    }
    return pick
  }
  burst:World['burst']=(...args)=>this.weather.burst(...args)
  animal:World['animal']=(kind,x,y,z,r=5)=>{
    if(kind==='cat')cat(this,x,y,z)
    if(kind==='deer')deer(this,x,y,z)
    if(kind==='gull')gulls(this,x,y,z,r)
    if(kind==='koi')koi(this,x,y,z,r)
    if(kind==='firefly')fireflies(this,x,y,z,r)
  }
  async finish(id:string,assets:AssetManager){
    this.graphics.roofs(this.weather.roofs)
    this.grove.flush()
    if(this.index>0&&this.index<4)butterflies(this,this.index)
    const environment=await assets.attach(id,this,this.audio,()=>!this.disposed)
    if(this.disposed){environment?.dispose();return}
    this.graphics.hdr=environment
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh){
        const m:T.Material[]=Array.isArray(o.material)?o.material:[o.material]
        for(const mat of m)if(mat instanceof T.MeshStandardMaterial)this.graphics.apply(mat)
      }
    })
    this.graphics.hour=this.hour;this.graphics.azimuth=this.azimuth
    this.walkControl=new Walk(this,this.camera,this.renderer.domElement,this.collide,(x,y,z,yaw,kind)=>{
      const outside=!this.weather.covered(x,y+.2,z)
      const powder=kind==='snow'||(outside&&kind!=='water'&&this.weather.cover>.36)
      this.audio.step(powder?'snow':kind)
      if(powder)this.weather.footprint(x,y,z,yaw,kind==='snow')
      if(outside&&kind!=='water'&&this.weather.rain>.45)this.weather.burst(x,y,z,'splash')
      if(kind==='water'){this.ripple(x,z);this.burst(x,y,z,'splash')}
    })
  }
  advance(dt:number,title:boolean){
    this.time+=dt
    const w=this.walkControl,cam=this.camera,t=this.time
    if(title){
      cam.position.copy(this.home).add(new V(.36*Math.sin(.123*t),.17+.14*Math.cos(.19*t),.66*Math.sin(.21*t)))
      if(this.index===0){
        cam.position.x-=.18;cam.position.z+=3.85
        cam.lookAt(this.target.x-1.1,this.target.y+.22,this.target.z)
      }else cam.lookAt(this.target)
    }else w.update(dt)
    this.night=this.graphics.night
    for(const {m,intensity,always,delay} of this.lights){
      const target=always+intensity*T.MathUtils.smoothstep(this.night,.18+delay,.48+delay)
      m.emissiveIntensity=t<.1?target:T.MathUtils.damp(m.emissiveIntensity,target,3,dt)
    }
    this.scene.userData.quality=this.graphics.detail
    for(const f of this.animations)f(t,dt)
    this.scene.userData.anime=this.graphics.anime
    this.graphics.mist=this.weather.mist
    this.graphics.precipitation(this.weather.rain,this.weather.snow,this.weather.cover)
    this.audio.weather(this.weather.rain,this.weather.snow,this.weather.covered(cam.position.x,cam.position.y,cam.position.z))
    this.graphics.hour=T.MathUtils.damp(this.graphics.hour,this.hour,1.54,dt)
    this.audio.seated=w.seated;this.audio.update(cam,this.night)
    if(this.index===4||this.index===2)for(const water of this.waters)water.reflect(this.renderer,cam,this.graphics.detail)
    this.graphics.render(dt,t)
  }
  dispose(){
    if(this.disposed)return
    this.disposed=true
    this.walkControl?.dispose();this.graphics.hdr?.dispose();this.graphics.dispose()
    const used=new Set<T.Material>(),textures=new Set<T.Texture>(),geo=new Set<T.BufferGeometry>()
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line||o instanceof T.Sprite){
        geo.add(o.geometry)
        for(const m of Array.isArray(o.material)?o.material:[o.material])used.add(m)
      }
      if(o instanceof T.InstancedMesh||o instanceof T.Light)o.dispose()
      if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
    })
    for(const m of used){
      for(const t of Object.values(m))if(t instanceof T.Texture)textures.add(t)
      if(m instanceof T.ShaderMaterial)for(const u of Object.values(m.uniforms))if(u.value instanceof T.Texture)textures.add(u.value)
      m.dispose()
    }
    geo.forEach(g=>g.dispose());textures.forEach(t=>t.dispose())
    this.textures.dispose();this.scene.clear()
    this.interactions.length=this.areas.length=this.blocked.length=this.animations.length=this.lights.length=this.waters.length=0
  }
}

