import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import dracoURL from 'three/examples/jsm/libs/draco/gltf/draco_decoder.js?url'
import type {World} from './World'
import type {Soundscape} from './Audio'
type Item={src:string,position?:[number,number,number],scale?:number,yaw?:number,volume?:number}
type Manifest=Record<string,{hdri?:string|null,models?:(Item|string)[],audio?:(Item|string)[]}>
export class AssetManager {
  private manager=new T.LoadingManager()
  private draco=new DRACOLoader(this.manager).setDecoderConfig({type:'js'})
  private models=new GLTFLoader(this.manager).setDRACOLoader(this.draco)
  private manifest?:Promise<Manifest>
  private audio=new T.AudioLoader()
  private local(path:string){
    const base=new URL('assets/',document.baseURI),url=new URL(path,base)
    if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))throw Error('素材须放在 public/assets 下')
    return url.href
  }
  constructor(){this.manager.setURLModifier(url=>url.endsWith('draco_decoder.js')?dracoURL:url)}
  async attach(id:string,w:World,sound:Soundscape,current:()=>boolean=()=>true){
    if(document.documentElement.hasAttribute('data-standalone'))return null
    this.manifest??=fetch(this.local('manifest.json')).then(r=>{
      if(!r.ok)throw Error('素材清单读取失败')
      return r.json() as Promise<Manifest>
    })
    let env:T.Texture|null=null
    try{
      const entry=(await this.manifest)[id]
      if(!entry||!current())return null
      const item=(a:Item|string)=>typeof a==='string'?{src:a}:a
      const tasks=[
        ...(entry.models??[]).map(async a=>{
          const {src,position=[0,0,0],scale=1,yaw=0}=item(a)
          const gltf=await this.models.loadAsync(this.local(src))
          if(!current()){
            gltf.scene.traverse(o=>{
              if(!(o instanceof T.Mesh))return
              o.geometry.dispose()
              for(const m of Array.isArray(o.material)?o.material:[o.material]){
                for(const t of Object.values(m))if(t instanceof T.Texture)t.dispose()
                m.dispose()
              }
              if(o instanceof T.SkinnedMesh)o.skeleton.dispose()
            })
            return
          }
          gltf.scene.position.set(...position);gltf.scene.rotation.y=yaw;gltf.scene.scale.setScalar(scale)
          gltf.scene.traverse(o=>{
            if(o instanceof T.Mesh){
              o.castShadow=o.receiveShadow=true
              const standard=(m:T.Material)=>m instanceof T.MeshStandardMaterial?m:new T.MeshStandardMaterial({
                color:(m as T.MeshBasicMaterial).color??0xffffff,map:(m as T.MeshBasicMaterial).map??null,
                opacity:m.opacity,transparent:m.transparent,side:m.side
              })
              o.material=Array.isArray(o.material)?o.material.map(standard):standard(o.material)
            }
          })
          w.scene.add(gltf.scene)
          if(gltf.animations.length){
            const mixer=new T.AnimationMixer(gltf.scene)
            mixer.clipAction(gltf.animations[0]).play();w.tick((_,dt)=>mixer.update(dt))
          }
        }),
        ...(entry.audio??[]).map(async a=>{
          const {src,position=[0,0,0],volume}=item(a)
          const buffer=await this.audio.loadAsync(this.local(src))
          if(current())sound.bed(buffer,position,volume)
        })
      ]
      if(entry.hdri){
        const file=entry.hdri
        tasks.push((async()=>{
          const t=await new RGBELoader().loadAsync(this.local(file));t.mapping=T.EquirectangularReflectionMapping;env=t
        })())
      }
      const results=await Promise.allSettled(tasks)
      for(const r of results)if(current()&&r.status==='rejected'){console.warn(r.reason);w.notify('部分自定义素材未加载，已保留原有风景')}
    }catch(e){console.warn(e);if(current())w.notify('已使用内置程序化风景')}
    return env as T.Texture|null
  }
  dispose(){this.draco.dispose()}
}
