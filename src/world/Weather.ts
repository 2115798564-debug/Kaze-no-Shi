import * as T from 'three'
import type {World} from '../engine/World'
import {canvas,random} from '../engine/Textures'
import {gust} from '../shaders/foliageWindShader'
type Burst='steam'|'gold'|'snow'|'splash'
type Flake='snow'|'rain'|'maple'|'sakura'|'dust'|'mist'
function stamp(kind:Flake|'foot'){
  const c=canvas(128)
  c.translate(64,64);c.fillStyle='white';c.strokeStyle='white';c.lineCap='round'
  if(kind==='snow'){
    c.lineWidth=6
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-56)
      c.moveTo(-14,-44);c.lineTo(0,-29);c.lineTo(14,-44);c.stroke()
    }
    c.beginPath();c.arc(0,0,16,0,Math.PI*2);c.fill()
  }else if(kind==='sakura'){
    c.rotate(-.7);c.beginPath();c.moveTo(0,61);c.bezierCurveTo(-78,-12,-25,-66,-2,-43);c.bezierCurveTo(22,-70,71,-7,0,61);c.fill()
  }else if(kind==='maple'){
    c.beginPath();c.moveTo(0,50)
    for(let i=-3;i<=3;i++){
      const a=i*.59;c.lineTo(19*Math.sin(a-.29),-19*Math.cos(a-.29));c.lineTo(62*Math.sin(a),-62*Math.cos(a))
    }
    c.lineTo(0,10);c.lineTo(2,60);c.fill()
  }else if(kind==='rain'){
    c.rotate(.135)
    const rain=c.createLinearGradient(0,-64,0,64)
    rain.addColorStop(0,'#fff0');rain.addColorStop(.76,'#fff');rain.addColorStop(1,'#ffffffe6')
    c.fillStyle=rain;c.fillRect(-2.45,-64,4.9,128)
  }else if(kind==='foot'){
    for(const side of [-1,1]){
      const s=c.createRadialGradient(3,side*25,2,0,side*24,33)
      s.addColorStop(0,'#6e82a1');s.addColorStop(.59,'#51678c');s.addColorStop(.82,'#d6e4fa');s.addColorStop(1,'#ffffff00')
      c.fillStyle=s;c.fillRect(-35,side*24-33,70,66)
    }
    c.fillStyle='#202e5255'
    for(let i=0;i<6;i++)c.fillRect(-14,-37+i*14,28,4)
  }else{
    const g=c.createRadialGradient(0,0,0,0,0,63)
    g.addColorStop(0,'#fff');g.addColorStop(.23,'#ffffffb0');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(-64,-64,128,128)
  }
  const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;return t
}
const names:Flake[]=['snow','maple','dust','dust','sakura']
// Heights in quarter metres. The same field masks ground accumulation and flying particles.
const side=1024
const offset=(x:number,z:number)=>(Math.floor(z*4)+512)*side+Math.floor(x*4)+512
export class Weather {
  mode=1
  mist=0
  rain=0
  snow=0
  cover=0
  readonly roofs=new Uint8Array(side*side)
  shelter(x:number,z:number,width:number,depth:number,roofY:number,yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw),r=Math.hypot(width,depth)*.5
    const h=Math.min(255,Math.round((roofY+8)*4))
    for(let i=Math.max(-512,Math.floor((x-r)*4));i<Math.min(512,(x+r)*4);i++)
      for(let j=Math.max(-512,Math.floor((z-r)*4));j<Math.min(512,(z+r)*4);j++){
        const u=(i+.5)*.25-x,v=(j+.5)*.25-z
        if(Math.abs(u*c-v*s)>width*.5||Math.abs(u*s+v*c)>depth*.5)continue
        const k=(j+512)*side+i+512
        this.roofs[k]=Math.max(this.roofs[k],h)
      }
  }
  covered=(x:number,y:number,z:number)=>Math.abs(x)<128&&Math.abs(z)<128&&this.roofs[offset(x,z)]>4*(y+8)
  private rng=random(8850)
  private prints:{mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>,at:number,permanent:boolean}[]=[]
  private footIndex=0
  private motes:{at:number,sprite:T.Sprite,v:T.Vector3,kind:Burst}[]=[]
  private cursor=0
  private map=stamp('dust')
  constructor(private w:World,scene:number,waterAt:(x:number,z:number)=>number|undefined){
    const flake=names[scene]
    w.tick((time,dt)=>{
      const approach=(from:number,to:number,speed:number)=>time<=dt+.00001?to:T.MathUtils.damp(from,to,speed,dt)
      this.rain=approach(this.rain,this.mode===2?1:0,1.8)
      this.snow=approach(this.snow,this.mode===4?1:0,1.6)
      this.cover=approach(this.cover,this.mode===4?1:0,this.mode===4?.34:.67)
      this.mist=approach(this.mist,this.mode===3?1:this.mode===2?.54:this.mode===4?(scene===0?.084:.31):this.mode===1&&scene===1?.28:0,1.52)
    })
    const layers:[Flake,number,number,number,number][]=[
      ['snow',1350,23,.097,.95],['snow',1780,53,.136,1.27],
      ['rain',4200,25,.46,11],['mist',40,99,16,.01]]
    if(scene!==0)layers.push([flake,960,28,.137,1],[flake,1450,61,.14,1.37])
    for(const [kind,count,area,size,speed] of layers){
      const geo=new T.BufferGeometry(),array=new Float32Array(count*3)
      const color={snow:0xfffaff,maple:0xff6937,sakura:0xffcadc,dust:0xffdd89,rain:0xb2ceef,mist:0xb6cddd}[kind]
      const mat=new T.PointsMaterial({color,map:stamp(kind),transparent:true,size,depthWrite:false,blending:kind==='dust'?T.AdditiveBlending:T.NormalBlending})
      if(kind!=='mist'){
        // Fade out the last arm's length rather than stretching a single
        // drop across the lens, particularly when the phone is vertical.
        mat.onBeforeCompile=shader=>{
          shader.vertexShader='varying float proximity;\n'+shader.vertexShader.replace('#include <project_vertex>',`
            #include <project_vertex>
            proximity=smoothstep(.45,1.72,-mvPosition.z);
          `)
          shader.fragmentShader='varying float proximity;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            diffuseColor.a*=proximity;
          `)
        }
      }
      const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;cloud.renderOrder=3;w.scene.add(cloud)
      geo.setAttribute('position',new T.BufferAttribute(array,3).setUsage(T.DynamicDrawUsage))
      let initialized=0
      const height=kind==='mist'?4.5:19
      const wrap=(x:number,center:number,range:number)=>center+T.MathUtils.euclideanModulo(x-center+range/2,range)-range/2
      w.tick((time,dt)=>{
        const active=this.mode===(kind==='rain'?2:kind==='mist'?3:kind==='snow'?4:1)
        const alpha=kind==='mist'?.18:kind==='rain'?.68:.91
        mat.opacity=time<=dt+.00001&&active?alpha:T.MathUtils.damp(initialized?mat.opacity:0,active?alpha:0,2.3,dt)
        cloud.visible=mat.opacity>.002
        if(!cloud.visible)return
        const player=w.player
        const n=Math.floor(count*([.52,.74,1,1][w.scene.userData.quality]??1))
        geo.setDrawRange(0,n)
        for(let i=0;i<n*3;i+=3){
          if(i>=initialized){
            array[i]=player.x+(this.rng()-.5)*area;array[i+2]=player.z+(this.rng()-.5)*area
            array[i+1]=player.y+(this.rng()-.25)*height
          }
          const wind=gust(array[i],array[i+2],time)
          const fall=kind==='dust'?.18*Math.cos(time+i):speed*(.73+.26*Math.sin(i))
          array[i]=wrap(array[i]+(wind+.23*Math.sin(i+time*1.7))*dt,player.x,area)
          array[i+2]=wrap(array[i+2]+Math.sin(i+time)*dt*.32,player.z,area)
          const last=array[i+1]
          array[i+1]=wrap(last-fall*dt,player.y+height*.24,height)
          if(this.covered(array[i],array[i+1],array[i+2]))array[i+1]=player.y+height*.73
          if((kind==='sakura'||kind==='maple')&&i%15===0){
            const h=waterAt(array[i],array[i+2])
            if(h!==undefined&&last>=h&&array[i+1]<h)w.ripple(array[i],array[i+2])
          }
        }
        initialized=n*3;geo.attributes.position.needsUpdate=true
      })
    }
    {
      const geo=new T.PlaneGeometry(.24,.34).rotateX(-Math.PI/2),map=stamp('foot')
      for(let i=0;i<58;i++){
        const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
        mesh.visible=false;this.prints.push({mesh,at:-20,permanent:false});w.scene.add(mesh)
      }
    }
    for(let i=0;i<72;i++){
      const sprite=new T.Sprite(new T.SpriteMaterial({map:this.map,transparent:true,depthWrite:false}))
      sprite.visible=false;w.scene.add(sprite)
      this.motes.push({sprite,v:new T.Vector3(),kind:'gold',at:-12})
    }
    w.tick((time,dt)=>{
      for(const {mesh,at,permanent} of this.prints){
        mesh.visible=time-at<15&&(permanent||this.cover>.02);mesh.material.opacity=.68*(permanent?1:this.cover)*(1-T.MathUtils.smoothstep(time-at,6,15))
      }
      for(const {sprite,v,kind,at} of this.motes){
        const steam=kind==='steam',age=time-at,t=age/(steam?1.74:kind==='gold'?1.43:.52)
        sprite.visible=t>=0&&t<1
        if(!sprite.visible)continue
        sprite.position.addScaledVector(v,dt)
        if(!steam)v.y-=dt*(kind==='gold'?1.1:4.3)
        sprite.material.opacity=(1-t)*(steam?.45:.95);sprite.scale.setScalar(steam?.12+.29*t:.083+.02*Math.sin(age*7))
      }
    })
  }
  footprint(x:number,y:number,z:number,yaw:number,permanent=true){
    if(!this.prints.length)return
    const p=this.prints[this.footIndex++%this.prints.length],s=this.footIndex%2?.088:-.088
    const h=this.w.floor,dx=(h(x+.1,z)-h(x-.1,z))*5,dz=(h(x,z+.1)-h(x,z-.1))*5
    p.mesh.position.set(x+s*Math.cos(yaw),y+.021+s*(dx*Math.cos(yaw)-dz*Math.sin(yaw)),z-s*Math.sin(yaw))
    p.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-dx,1,-dz).normalize())
    p.mesh.rotateY(yaw);p.at=this.w.time;p.permanent=permanent
    this.burst(x,y,z,'snow')
  }
  burst=(x:number,y:number,z:number,kind:Burst)=>{
    for(let i=0;i<(kind==='snow'?8:kind==='splash'?12:32);i++){
      const m=this.motes[this.cursor++%this.motes.length],steam=kind==='steam'
      m.at=this.w.time+(steam?i*.059:0);m.kind=kind
      m.sprite.position.set(x,y+.03,z);m.v.set(this.rng()-.5,.4+this.rng(),this.rng()-.5).multiplyScalar(steam?.47:1.35)
      m.sprite.material.color.set(kind==='gold'?0xffbd48:0xe4f0ff).multiplyScalar(kind==='gold'?3:1)
    }
  }
}
