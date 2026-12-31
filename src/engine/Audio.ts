import * as T from 'three'
import type { Ground,Sound } from './World'

type Location=[number,number,number]
type Source={node:AudioScheduledSourceNode,stop:number}
type Bed={name:Sound|AudioBuffer,point:Location,volume:number}
export class Soundscape {
  private ctx?:AudioContext
  private mix!:GainNode
  private piano!:GainNode
  private space!:ConvolverNode
  private noise!:AudioBuffer
  private sources=new Set<Source>()
  private beds:Bed[]=[]
  private volumeNodes:{gain:GainNode,kind:Bed['name']}[]=[]
  private musicAt=0
  private climate?:{rain:GainNode,wind:GainNode,low:BiquadFilterNode}
  private dropAt=0
  private hush=0
  private chord=0
  private scene=0
  volume=.7
  music=.43
  seated=false
  unlock(){
    if(!this.ctx){
      const c=this.ctx=new AudioContext()
      const limiter=c.createDynamicsCompressor(); limiter.threshold.value=-12;limiter.ratio.value=4
      limiter.connect(c.destination)
      this.mix=c.createGain();this.piano=c.createGain()
      this.mix.gain.value=this.volume;this.piano.gain.value=this.music
      this.mix.connect(limiter);this.piano.connect(limiter)
      const reverb=this.space=c.createConvolver(),ir=c.createBuffer(2,c.sampleRate*3,c.sampleRate)
      for(let ch=0;ch<2;ch++){
        const s=ir.getChannelData(ch)
        for(let i=0;i<s.length;i++)s[i]=(2*Math.random()-1)*Math.pow(1-i/s.length,3.8)*(i>950?1:.16)
      }
      reverb.buffer=ir; const send=c.createGain();send.gain.value=.38;reverb.connect(send).connect(limiter)
      this.piano.connect(reverb);this.mix.connect(reverb)
      this.noise=c.createBuffer(1,4*c.sampleRate,c.sampleRate)
      const s=this.noise.getChannelData(0)
      for(let i=0;i<s.length;i++)s[i]=2*Math.random()-1
      this.beds.forEach(b=>this.startBed(b))
    }
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>undefined)
  }
  reset(scene:number){
    for(const {node} of this.sources){node.stop();node.disconnect()}
    this.sources.clear();this.beds=[];this.volumeNodes=[];this.scene=scene
    this.climate=undefined;this.dropAt=0;this.hush=0
    this.chord=0;this.musicAt=(this.ctx?.currentTime??0)+1
  }
  private play(node:AudioScheduledSourceNode,to:AudioNode,at:number,duration=Infinity){
    node.connect(to);const source={node,stop:at+duration}
    this.sources.add(source);node.onended=()=>{node.disconnect();this.sources.delete(source)}
    node.start(at)
    if(isFinite(duration))node.stop(at+duration)
  }
  private spatial([x,y,z]:Location,volume:number,far=false){
    const c=this.ctx!,gain=c.createGain(),p=c.createPanner()
    p.refDistance=far?9:2.7;p.rolloffFactor=1.3;p.maxDistance=150;p.panningModel='equalpower'
    p.setPosition(x,y,z);gain.gain.value=volume;gain.connect(p).connect(this.mix)
    return gain
  }
  private tone(to:AudioNode,f:number,v:number,len:number,delay=0,type:OscillatorType='sine',end=f){
    const c=this.ctx!,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len*.82)
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.012,len*.18));g.gain.exponentialRampToValueAtTime(.00001,t+len)
    g.connect(to);this.play(o,g,t,len+.016)
  }
  private rustle(to:AudioNode,f:number,v:number,len:number,delay=0,q=.86){
    const c=this.ctx!,t=c.currentTime+delay,src=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain()
    src.buffer=this.noise;src.loop=true
    filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q
    filter.connect(g).connect(to);g.gain.value=v
    if(isFinite(len)){
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+len*.16);g.gain.exponentialRampToValueAtTime(.0001,t+len)
    }
    this.play(src,filter,t,len)
  }
  private startBed({name,volume,point}:Bed){
    const c=this.ctx!,g=this.spatial(point,volume,true)
    this.volumeNodes.push({gain:g,kind:name})
    if(typeof name!=='string'){
      const src=c.createBufferSource();src.buffer=name;src.loop=true;this.play(src,g,c.currentTime)
    }else if(name==='sea'){this.rustle(g,164,.58,Infinity);this.rustle(g,980,.12,Infinity)}
    else if(name==='brook'){this.rustle(g,1280,.13,Infinity);this.rustle(g,375,.18,Infinity)}
    else this.rustle(g,5850,.06,Infinity,0,21)
  }
  bed(name:Bed['name'],point:Location,volume=.6){
    const b={name,point,volume};this.beds.push(b)
    if(this.ctx)this.startBed(b)
  }
  sound=(kind:Sound,x:number,y:number,z:number,volume=1)=>{
    if(kind==='sea'||kind==='brook'||kind==='cicada'){this.bed(kind,[x,y,z],volume);return}
    if(!this.ctx)return
    const g=this.spatial([x,y,z],volume,kind==='train')
    switch(kind){
      case 'purr':for(let i=0;i<15;i++)this.tone(g,74,.048,.12,.065*i,'triangle',53);this.rustle(g,160,.09,1.4);break
      case 'train':this.rustle(g,135,.73,1.58);this.rustle(g,1600,.08,1.32);for(const t of [0,.14,.5,.64])this.tone(g,155,.08,.18,t,'triangle',54);break
      case 'can':this.rustle(g,450,.22,.7);for(const t of [.21,.47,.59])this.tone(g,511,.14,.21,t,'triangle',173);break
      case 'bamboo':
        this.rustle(g,1460,.092,.067)
        this.tone(g,418,.184,.21,0,'sine',385)
        this.tone(g,1008,.078,.135,.004,'sine',968)
        this.tone(g,197,.064,.26,.012,'triangle',169)
        break
      case 'deer':this.tone(g,720,.041,.54,0,'sine',450);break
      case 'splash':this.rustle(g,890,.19,.48);this.tone(g,310,.043,.13,0,'sine',550);break
      default:{
        const f=kind==='bell'?391:kind==='crossing'?832:1540
        ;[1,2.71,4.12,1.009,5.81].forEach((r,i)=>this.tone(g,f*r,.103/(1+i),kind==='crossing'?.69:3.83/(1+i*.4),i*.006))
        if(kind!=='crossing')this.tone(g,f*1.494,.042,2.73,.184)
      }
    }
  }
  weather(rain:number,snow:number,inside:boolean){
    const c=this.ctx
    if(!c||c.state!=='running')return
    this.hush=Math.min(1,rain+snow)
    if(!this.climate){
      if(this.hush<.002)return
      const low=c.createBiquadFilter(),wind=c.createGain(),drops=c.createGain()
      wind.gain.value=drops.gain.value=0
      low.type='lowpass';low.frequency.value=6200
      drops.connect(low).connect(this.mix);wind.connect(this.mix)
      this.rustle(drops,3160,.085,Infinity,0,.52)
      this.rustle(drops,580,.105,Infinity,.07,.61)
      this.rustle(wind,169,.186,Infinity,.32,1.12)
      this.rustle(wind,612,.041,Infinity,.04,.87)
      this.climate={rain:drops,wind,low}
    }
    const t=c.currentTime,g=this.climate
    g.low.frequency.setTargetAtTime(inside?970:7300,t,.17)
    g.rain.gain.setTargetAtTime(rain*(inside?.57:1)*(.88+.12*Math.sin(t*.67)),t,.12)
    g.wind.gain.setTargetAtTime((.76*snow+.42*rain)*(inside?.22:.86)*(.76+.24*Math.sin(t*.83)),t,.26)
    if(rain>.1&&t>this.dropAt){
      const p=c.createStereoPanner();p.pan.value=Math.random()*1.9-.95;p.connect(this.mix)
      this.rustle(p,(inside?940:2750)*(1+Math.random()),rain*(inside?.042:.019),.048+Math.random()*.093)
      this.dropAt=t+.045+Math.random()*.16
    }
  }
  step(ground:Ground){
    if(!this.ctx)return
    const p=1+Math.random()*.17
    if(ground==='snow'){this.rustle(this.mix,1320*p,.14,.32);this.rustle(this.mix,270,.18,.245);this.tone(this.mix,486*p,.009,.089,.04,'sine',858)}
    else if(ground==='water'){this.rustle(this.mix,630*p,.19,.32);this.tone(this.mix,216,.035,.149,0,'sine',480)}
    else{
      const soft=ground==='grass'||ground==='sand',wood=ground==='wood'
      this.tone(this.mix,(wood?192:soft?87:136)*p,soft?.026:.053,wood?.23:.12,0,'triangle',wood?106:54)
      this.rustle(this.mix,(soft?2400:ground==='road'?970:1710)*p,.065,soft?.24:.105)
    }
  }
  shutter(){if(this.ctx){this.rustle(this.mix,2210,.19,.078);this.rustle(this.mix,1150,.13,.063,.087)}}
  update(camera:T.Camera,night:number){
    const c=this.ctx;if(!c||c.state!=='running')return
    const f=camera.getWorldDirection(new T.Vector3()),p=camera.position,t=c.currentTime
    c.listener.setPosition(p.x,p.y,p.z);c.listener.setOrientation(f.x,f.y,f.z,0,1,0)
    this.mix.gain.setTargetAtTime(this.volume,t,.045)
    this.piano.gain.setTargetAtTime(this.music*(this.seated?1.55:1),t,.48)
    this.volumeNodes.forEach(({gain,kind},i)=>{
      const swash=kind==='sea'?.65+.28*Math.cos(1.09*t+i):kind==='cicada'?(.57+.42*Math.sin(12*t))*(1-.94*night):.87+.12*Math.cos(t*.8)
      gain.gain.setTargetAtTime(this.beds[i].volume*swash*(kind==='cicada'?1-.96*this.hush:1-.14*this.hush),t,.08)
    })
    if(t<this.musicAt||this.music===0)return
    const root=[50,48,53,55,50][this.scene]-(night>.72?12:0)
    const steps=this.scene===1||night>.68?[0,1,5,7,8]:[0,2,4,7,9]
    const degree=(n:number)=>steps[n%5]+12*Math.floor(n/5)
    const chord=[0,3,1,4,2,0,4][this.chord++%7]
    const phrase=[chord-5,chord+2,chord+4+Math.floor(Math.random()*2),chord+6+Math.floor(Math.random()*3)]
    phrase.forEach((n,i)=>{
      if(i===3&&Math.random()<.34)return
      const f=440*2**((root+degree(n+5)-12-69)/12),delay=[0,.11,.32,1.48+Math.random()][i]
      ;[1,2.001,3.004,4.011,5.018,1.002].forEach((r,k)=>{
        this.tone(this.piano,f*r,[.115,.049,.017,.009,.003,.027][k]*(1-i*.13),[5.4,3,1.3,.8,.61,4.2][k],delay)
      })
      this.rustle(this.piano,410,.016,.062,delay)
    })
    this.musicAt=t+3.8+Math.random()*2.7+night
  }
}
