import * as T from 'three'
import type { Ground, World } from './World'

const { clamp, damp, smoothstep, lerp } = T.MathUtils
const eyeHeight = 1.65
const pitchLimit = Math.PI * .484
const moveKeys = new Set([
  'KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'ShiftLeft','ShiftRight','Space','KeyC'
])

interface Pose {
  pos: T.Vector3
  yaw: number
  pitch: number
}
interface Ride {
  path: T.CubicBezierCurve3
  from: Pose
  to: Pose
  duration: number
  elapsed: number
}

/** One controller owns exactly one world's input listeners and touch overlay. */
export class Walk {
  bob = true
  private active = true
  private stopped = false
  private readonly events = new AbortController()
  private readonly keys = new Set<string>()
  private readonly velocity = new T.Vector2()
  private readonly stick = new T.Vector2()
  private readonly stickOrigin = new T.Vector2()
  private stickId: number | null = null
  private radius = 48
  private disc: HTMLDivElement | null = null
  private thumb: HTMLDivElement | null = null
  private dragId: number | null = null
  private readonly prev = new T.Vector2()
  private yaw: number
  private pitch: number
  private targetYaw: number
  private targetPitch: number
  private roll = 0
  private foot: number
  private level: number
  private verticalSpeed = 0
  private airborne = false
  private gait = 0
  private traveled = .21
  private sway = 0
  private breath = 0
  private back: Pose | null = null
  private ride: Ride | null = null

  constructor(
    private readonly w: World,
    private readonly camera: T.PerspectiveCamera,
    private readonly canvas: HTMLCanvasElement,
    private readonly collide: (x:number,z:number)=>boolean,
    private readonly step: (x:number,y:number,z:number,yaw:number,ground:Ground)=>void
  ) {
    const e = new T.Euler().setFromQuaternion(camera.quaternion,'YXZ')
    this.targetYaw = this.yaw = e.y
    this.targetPitch = this.pitch = e.x
    this.foot = w.floor(camera.position.x,camera.position.z)
    this.level = camera.position.y - this.foot
    this.w.player.copy(camera.position)
    const options = { signal:this.events.signal }
    window.addEventListener('keydown',this.keydown,options)
    window.addEventListener('keyup',this.keyup,options)
    window.addEventListener('blur',this.release,options)
    document.addEventListener('visibilitychange',this.visibility,options)
    document.addEventListener('pointerlockchange',this.lockChanged,options)
    document.addEventListener('mousemove',this.lockedMove,options)
    canvas.addEventListener('pointerdown',this.pointerDown,options)
    canvas.addEventListener('pointermove',this.pointerMove,options)
    canvas.addEventListener('pointerup',this.pointerEnd,options)
    canvas.addEventListener('pointercancel',this.pointerEnd,options)
    canvas.addEventListener('lostpointercapture',this.pointerEnd,options)
  }

  get locked() { return document.pointerLockElement === this.canvas }
  get seated() { return this.back !== null }
  get enabled() { return this.active }
  set enabled(value:boolean) {
    if(this.active === value) return
    this.active = value
    if(!value) this.release()
  }
  get still() { return this.stopped }
  set still(value:boolean) {
    if(value === this.stopped) return
    this.stopped = value
    this.release()
  }
  private get canMove() { return this.active && !this.stopped && !this.back && !this.ride }

  private keydown = (e:KeyboardEvent) => {
    if(!this.canMove || e.altKey || e.ctrlKey || e.metaKey || !moveKeys.has(e.code)) return
    if(e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches('input,textarea,select'))) return
    e.preventDefault()
    if(e.repeat) return
    this.keys.add(e.code)
    if(e.code==='KeyC') this.toggleCrouch()
    if(e.code==='Space') this.jump()
  }
  private keyup = (e:KeyboardEvent) => { this.keys.delete(e.code) }
  private visibility = () => { if(document.hidden) this.release() }
  private release = () => {
    this.keys.clear()
    this.velocity.set(0,0)
    this.w.running=false
    this.sway = 0
    this.roll = 0
    this.targetYaw=this.yaw
    this.targetPitch=this.pitch
    for(const id of [this.stickId,this.dragId]) {
      if(id!==null && this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id)
    }
    this.dropStick()
    this.dragId=null
    if(this.locked) document.exitPointerLock()
  }

  async lock() {
    if(!this.active || this.locked) return
    try {
      if(typeof this.canvas.requestPointerLock!=='function') throw new Error('Pointer Lock unavailable')
      await this.canvas.requestPointerLock()
    } catch {
      if(!this.events.signal.aborted) this.w.notify('当前浏览器无法锁定视角，按住画面拖动即可环顾。')
    }
  }
  private lockChanged = () => {
    this.dragId=null
    if(this.locked && !this.active) document.exitPointerLock()
  }
  private turn(dx:number,dy:number,gain:number) {
    const scale=gain*clamp(this.camera.fov/68,.34,1.35)
    this.targetYaw-=dx*scale
    this.targetPitch=clamp(this.targetPitch-dy*scale,-pitchLimit,pitchLimit)
  }
  private lockedMove = (e:MouseEvent) => {
    if(this.active && !this.ride && this.locked) this.turn(e.movementX,e.movementY,.00225)
  }

  private makeStick(e:PointerEvent) {
    const r=this.canvas.getBoundingClientRect()
    const size=Math.min(r.width,r.height)
    this.radius=Math.min(clamp(size*.126,35,69),size*.224)
    const pad=this.radius+7
    const left=clamp(e.clientX,r.left+pad,r.right-pad)
    const top=clamp(e.clientY,r.top+pad,r.bottom-pad)
    this.stickOrigin.set(e.clientX,e.clientY)
    this.stickId=e.pointerId
    this.disc=document.createElement('div')
    this.disc.id='joystick'
    this.disc.setAttribute('aria-hidden','true')
    Object.assign(this.disc.style,{
      position:'fixed', zIndex:'12', pointerEvents:'none', boxSizing:'border-box',
      left:left+'px', top:top+'px', transform:'translate(-50%,-50%)',
      width:this.radius*2+'px', height:this.radius*2+'px', borderRadius:'50%',
      border:'1px solid rgba(255,249,233,.55)',
      background:'radial-gradient(circle, #252b381a 60%, #faf6e926 61%, #faf6e914 69%)',
      boxShadow:'0 4px 18px #10182022, inset 0 1px 8px #24344522',
    })
    this.thumb=document.createElement('div')
    Object.assign(this.thumb.style,{
      position:'absolute', left:'31%', top:'31%', width:'38%',height:'38%',
      borderRadius:'50%', background:'rgba(255,249,232,.67)',
      boxShadow:'0 3px 7px #322d2544', border:'1px solid #fff9', boxSizing:'border-box'
    })
    this.disc.append(this.thumb)
    document.body.append(this.disc)
  }
  private dropStick() {
    this.disc?.remove()
    this.disc=this.thumb=null
    this.stickId=null
    this.stick.set(0,0)
  }
  private pointerDown = (e:PointerEvent) => {
    if(!this.active || this.locked || this.ride || e.button!==0) return
    const r=this.canvas.getBoundingClientRect()
    if(e.pointerType==='touch' && this.canMove && e.clientX<r.left+r.width*.5) {
      if(this.stickId!==null) return
      this.makeStick(e)
    } else {
      if(this.dragId!==null) return
      this.dragId=e.pointerId
      this.prev.set(e.clientX,e.clientY)
    }
    e.preventDefault()
    this.canvas.setPointerCapture(e.pointerId)
  }
  private pointerMove = (e:PointerEvent) => {
    if(!this.active || this.locked || this.ride) return
    if(e.pointerId===this.stickId) {
      this.stick.set(e.clientX,e.clientY).sub(this.stickOrigin).multiplyScalar(1/this.radius)
      this.stick.clampLength(0,1)
      const span=this.radius*.82
      if(this.thumb) this.thumb.style.transform='translate('+this.stick.x*span+'px,'+this.stick.y*span+'px)'
    } else if(e.pointerId===this.dragId) {
      const gain=e.pointerType==='touch'?2.18/Math.max(295,Math.min(this.canvas.clientHeight,this.canvas.clientWidth)):.0042
      this.turn(e.clientX-this.prev.x,e.clientY-this.prev.y,gain)
      this.prev.set(e.clientX,e.clientY)
    }
  }
  private pointerEnd = (e:PointerEvent) => {
    if(e.pointerId===this.stickId) this.dropStick()
    if(e.pointerId===this.dragId) this.dragId=null
  }

  toggleCrouch() {
    if(this.canMove) this.w.crouch=!this.w.crouch
  }
  jump() {
    if(!this.canMove || this.airborne) return
    this.w.crouch=false
    this.airborne=true
    this.verticalSpeed=4.32
  }

  private pose():Pose {
    return {pos:this.camera.position.clone(),yaw:this.yaw,pitch:this.pitch}
  }
  private travel(to:Pose,duration:number) {
    this.release()
    const from=this.pose()
    const a=from.pos.clone().lerp(to.pos,.33)
    const b=from.pos.clone().lerp(to.pos,.77)
    a.y=Math.max(from.pos.y,to.pos.y)+.095
    b.y=lerp(from.pos.y,to.pos.y,.69)+.126
    this.ride={path:new T.CubicBezierCurve3(from.pos,a,b,to.pos),from,to,duration,elapsed:0}
  }
  sit(eye:T.Vector3,target:T.Vector3) {
    if(!this.canMove) return
    this.back=this.pose()
    this.back.pos.y=this.w.floor(this.back.pos.x,this.back.pos.z)+(this.w.crouch?.946:eyeHeight)
    this.airborne=false
    this.verticalSpeed=0
    const dir=target.clone().sub(eye).normalize()
    this.travel({pos:eye.clone(),yaw:Math.atan2(-dir.x,-dir.z),pitch:Math.asin(dir.y)},1.19)
  }
  stand() {
    if(!this.back) return
    this.travel(this.back,.76)
    this.back=null
  }
  private travelFrame(ride:Ride,dt:number) {
    ride.elapsed+=dt
    const f=smoothstep(ride.elapsed,0,ride.duration)
    const delta=ride.to.yaw-ride.from.yaw
    this.targetYaw=this.yaw=ride.from.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*f
    this.targetPitch=this.pitch=lerp(ride.from.pitch,ride.to.pitch,f)
    ride.path.getPoint(f,this.camera.position)
    if(f===1) {
      this.ride=null
      this.foot=this.w.floor(this.camera.position.x,this.camera.position.z)
      this.level=this.camera.position.y-this.foot
    }
  }

  // Fade only the outward component. A walker near the edge can always
  // follow the contour or return at full speed.
  private taper(p:number,delta:number) {
    return p*delta>0 ? delta*(1-smoothstep(Math.abs(p),130,145)) : delta
  }
  private footfall(x:number,h:number,z:number) {
    this.step(x,h,z,this.yaw,this.w.surface(x,z))
    this.traveled=0
  }
  private move(dt:number) {
    const w=this.w,p=this.camera.position,v=this.velocity
    const has=(key:string)=>Number(this.keys.has(key))
    const strafe=has('KeyD')+has('ArrowRight')-has('KeyA')-has('ArrowLeft')+this.stick.x
    const forward=has('KeyS')+has('ArrowDown')-has('KeyW')-has('ArrowUp')+this.stick.y
    const magnitude=Math.hypot(strafe,forward)
    const run=!w.crouch && (!!has('ShiftLeft') || !!has('ShiftRight') || this.stick.lengthSq()>.73)
    const target=w.crouch?1.24:run?5.83:2.68
    const speed=magnitude>.093 ? target*(Math.min(1,magnitude)-.093)/(.907*magnitude) : 0
    const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw)
    const accel=this.airborne?3.4:speed>0?9.6:12.3
    v.x=damp(v.x,(strafe*cos+forward*sin)*speed,accel,dt)
    v.y=damp(v.y,(forward*cos-strafe*sin)*speed,accel,dt)
    if(v.lengthSq()<.00001) v.set(0,0)
    const x=p.x,z=p.z
    const dx=this.taper(x,v.x*dt),dz=this.taper(z,v.y*dt)
    // Split axes so fences and the waterline guide the walker along their edge.
    if(dx!==0 && !this.collide(x+dx,z)) p.x=x+dx
    if(dz!==0 && !this.collide(p.x,z+dz)) p.z=z+dz
    const dist=Math.hypot(p.x-x,p.z-z)
    const ground=w.floor(p.x,p.z)
    w.running=dist>3.28*dt
    const stride=w.crouch?.552:w.running?1.334:.919
    if(this.airborne) {
      this.verticalSpeed-=11.92*dt
      this.foot+=this.verticalSpeed*dt
      if(this.foot<=ground && this.verticalSpeed<0) {
        this.foot=ground
        this.airborne=false
        this.verticalSpeed=0
        this.footfall(p.x,ground,p.z)
      }
    } else {
      this.foot=clamp(damp(this.foot,ground,17.9,dt),ground-.18,ground+.26)
      this.traveled+=dist
      this.gait+=dist/stride*Math.PI
      if(this.traveled>=stride) this.footfall(p.x,ground,p.z)
    }
    this.level=damp(this.level,w.crouch?.946:eyeHeight,9.4,dt)
    this.sway=damp(this.sway,this.airborne?0:Math.min(1.45,dist/Math.max(.0001,2.68*dt)),8,dt)
    const bounce=Math.sin(this.gait*2)*this.sway*.0125
    const inhale=Math.sin(this.breath)*.0065
    p.y=this.foot+this.level+(this.bob?bounce+inhale:0)
  }

  update(dt:number) {
    if(!this.active) return
    const duration=clamp(dt,0,.14)
    this.breath+=duration*1.63
    if(this.ride) this.travelFrame(this.ride,duration)
    else {
      const oldYaw=this.yaw
      this.yaw=damp(this.yaw,this.targetYaw,26,duration)
      this.pitch=damp(this.pitch,this.targetPitch,26,duration)
      const lean=clamp((this.yaw-oldYaw)*.0056/Math.max(.001,duration),-.021,.021)
      this.roll=this.bob && this.canMove ? damp(this.roll,lean,9.6,duration) : 0
      if(this.canMove) {
        // Stable collision and gravity even on a slow mobile frame.
        const n=Math.ceil(duration*60)
        for(let i=0;i<n;i++) this.move(duration/n)
      }
    }
    this.camera.rotation.set(this.pitch,this.yaw,this.roll,'YXZ')
    this.w.player.copy(this.camera.position)
  }

  dispose() {
    this.active=false
    this.release()
    this.events.abort()
  }
}
