import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {World} from '../engine/World'

const {PI,sin,cos,hypot}=Math, V=T.Vector3
type P=[number,number,number]
const up=new V(0,1,0)
const skin=0xe4ad86,hair=0x2d2429,denim=0x27394d,straw=0xe6b36c,linen=0xfff3d6,leather=0x774337
// Each rigid assembly shares one color attribute and one draw. Local forward is +Z.
export class Enamel{
  private pieces:T.BufferGeometry[]=[]
  put(g:T.BufferGeometry,color:number,at:P,rot?:P|T.Quaternion){
    const b=g.index?g.toNonIndexed():g
    if(g!==b)g.dispose()
    b.deleteAttribute('uv');b.clearGroups()
    const tint=new T.Color(color),a=new Float32Array(b.attributes.position.count*3)
    for(let i=0;i<a.length;i+=3)tint.toArray(a,i)
    b.setAttribute('color',new T.BufferAttribute(a,3))
    if(rot)b.applyQuaternion(rot instanceof T.Quaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot)))
    b.translate(...at);this.pieces.push(b)
  }
  lathe(color:number,at:P,profile:[number,number][],depth=1,rot?:P,sides=14){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),sides)
    this.put(g.scale(1,1,depth),color,at,rot)
  }
  smooth(c:number,p:P,x:number,y:number,z:number,rot?:P){
    this.put(new T.SphereGeometry(1,10,7).scale(x,y,z),c,p,rot)
  }
  box(c:number,p:P,size:P,rot?:P,bevel=0){
    this.put(bevel?new RoundedBoxGeometry(...size,1,bevel):new T.BoxGeometry(...size),c,p,rot)
  }
  rod(c:number,a:P,b:P,r:number,end=r,sides=7){
    const mid=new V(...a).lerp(new V(...b),.5),v=new V(...b).sub(new V(...a))
    this.put(new T.CylinderGeometry(end,r,v.length(),sides),c,mid.toArray(),new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  }
  ring(c:number,p:P,r:number,t:number,rot:P=[0,0,0],steps=18){
    this.put(new T.TorusGeometry(r,t,5,steps),c,p,rot)
  }
  model(w:World,parent:T.Object3D){
    const m=w.mat('plain',0xfaf9fa).clone()
    m.vertexColors=true;m.roughness=.68;m.side=T.DoubleSide
    const obj=new T.Mesh(mergeGeometries(this.pieces),m)
    this.pieces.forEach(g=>g.dispose());this.pieces.length=0
    obj.castShadow=true;obj.receiveShadow=true;parent.add(obj)
    return obj
  }
}
type Role='cycle'|'camera'|'walk'|'fish'|'surf'|'wait'|'rest'
// Each rib follows the canopy's circular section. Fold the panels a little
// between the ribs so that the outer edge catches the skylight in scallops.
function parasol(w:World,body:T.Group,shirt:number,hat:boolean){
  const parts=new Enamel()
  const silk=hat?0xa42940:0x294663,edge=hat?0xe99777:0x74b1c0
  const pole:P=[-.16,.385,.213]
  parts.rod(shirt,[-.2,.431,0],[-.216,.194,.032],.08,.068)
  parts.smooth(shirt,[-.196,.433,0],.081,.084,.082)
  parts.rod(skin,[-.216,.2,.032],pole,.053,.037)
  parts.smooth(skin,pole,.052,.056,.048)
  parts.rod(0x5c5351,[-.16,.306,.213],[-.041,1.178,.015],.009)
  parts.rod(leather,[-.16,.301,.213],[-.146,.425,.186],.018)
  const center:P=[-.045,1.129,.022],hub:P=[-.066,.972,.071]
  for(let i=0;i<10;i++){
    const point=(u:number,k:number):P=>{
      const a=(i+u)*PI/5,r=.628*k
      return [center[0]+r*cos(a),center[1]-.256*k*k+.024*sin(u*PI)*k,center[2]+r*sin(a)]
    }
    const pts:number[]=[]
    for(let j=0;j<4;j++){
      const left=j/4,right=(j+1)/4
      parts.rod(edge,point(left,1),point(right,1),.007)
      for(let k=0;k<4;k++){
        const a=point(left,k/4),b=point(left,(k+1)/4),c=point(right,(k+1)/4),d=point(right,k/4)
        pts.push(...a,...c,...b)
        if(k>0)pts.push(...a,...d,...c)
      }
      parts.rod(0x544542,point(0,j/4),point(0,(j+1)/4),.006)
    }
    parts.rod(0x644730,hub,point(0,.64),.004)
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.computeVertexNormals();parts.put(g,i%2?silk:hat?0xc44251:0x3b6076,[0,0,0])
  }
  parts.smooth(leather,center,.034,.03,.034)
  const model=parts.model(w,body)
  model.visible=false
  return model
}
export function citizen(w:World,role:Role,shirt:number,hat:boolean,tall=1){
  const root=new T.Group(),body=new T.Group()
  root.scale.setScalar(tall);w.scene.add(root);root.add(body)
  const swimmer=role==='surf',riding=role==='cycle',seated=role==='fish'||role==='rest'
  const shorts=swimmer||seated,slacks=shorts?0x254659:role==='walk'?0xc79664:denim
  const top=new Enamel()
  top.lathe(slacks,[0,0,0],[[.01,-.055],[.157,-.04],[.171,.071],[.145,.145],[.01,.15]],.7)
  top.lathe(shirt,[0,0,0],[[0,.043],[.181,.052],[.179,.072],[.148,.211],[.181,.371],[.193,.453],[.166,.492],[.068,.529],[0,.532]],.664)
  top.lathe(shirt,[0,.085,0],[[.174,-.012],[.177,.007],[.166,.028]],.67)
  top.lathe(skin,[0,.51,0],[[.058,0],[.053,.14]],.93)
  top.ring(linen,[0,.523,0],.073,.011,[PI/2,0,0])
  if(riding||role==='wait'){
    top.box(0xae6336,[0,.271,-.151],[.276,.33,.149],[.025,0,0],.038)
    top.box(leather,[0,.224,-.233],[.215,.146,.058],undefined,.016)
    top.box(0xcc913f,[0,.253,-.268],[.189,.009,.006])
    for(const s of [-1,1]){
      top.rod(leather,[s*.121,.527,0],[s*.092,.14,.119],.018)
      top.rod(leather,[s*.121,.527,0],[s*.109,.384,-.18],.018)
    }
  }
  const crook=role==='camera'
  if(crook){
    top.box(0x232732,[0,.617,.238],[.194,.122,.087],undefined,.012)
    top.box(0x59656b,[0,.666,.238],[.204,.021,.1])
    top.rod(0x182533,[0,.617,.27],[0,.617,.386],.054,.063,12)
    top.rod(0x326596,[0,.617,.381],[0,.617,.389],.046)
    for(const s of [-1,1])top.rod(leather,[s*.069,.528,0],[s*.094,.586,.258],.006)
  }
  if(role==='walk'){
    for(let i=0;i<5;i++)top.lathe(linen,[0,.253+i*.043,0],[[.157+i*.009,0],[.159+i*.009,.011]],.683)
  }
  if(!swimmer&&!riding&&!crook&&role!=='walk'){
    for(let k=0;k<4;k++)top.smooth(linen,[0,.24+.072*k,.113+.003*k],.008,.008,.005)
    for(const s of [-1,1])top.rod(shirt,[0,.453,.129],[.098*s,.504,.069],.015,.035)
  }
  top.model(w,body)
  const h=new Enamel()
  h.lathe(skin,[0,0,.012],[[0,-.127],[.048,-.125],[.086,-.077],[.102,-.006],[.105,.052],[.076,.102],[0,.127]],1.05,undefined,18)
  h.smooth(hair,[0,.037,-.025],.113,.118,.106)
  h.smooth(hair,[.039,.086,.04],.083,.035,.077,[.12,-.18,-.3])
  h.smooth(hair,[-.064,.065,.049],.057,.04,.068,[0,0,.49])
  if(hat&&!seated)h.smooth(hair,[0,-.043,-.092],.099,.155,.058,[-.18,0,0])
  for(const s of [-1,1]){
    h.smooth(skin,[.102*s,-.015,.002],.018,.031,.014)
    h.smooth(hair,[.039*s,-.018,.109],.008,.009,.005)
    h.rod(hair,[.019*s,.004,.115],[.056*s,.007,.103],.003)
  }
  h.smooth(0xd79870,[0,-.042,.11],.011,.019,.015)
  h.rod(0x944747,[-.016,-.083,.096],[.016,-.083,.096],.003)
  if(hat){
    h.lathe(straw,[0,.067,0],[[0,-.013],[.218,-.036],[.207,-.024],[.127,.006],[.109,.09],[.069,.104],[0,.105]],1.02,undefined,19)
    h.lathe(0x883f32,[0,.067,0],[[.128,.006],[.122,.036]])
  }else if(!swimmer){
    h.lathe(shirt,[0,.042,0],[[.12,0],[.119,.053],[.074,.111],[0,.121]])
    h.smooth(shirt,[0,.044,.103],.109,.012,.094)
  }
  const head=h.model(w,body);head.position.set(0,.667,.018)
  const limbs=[-1,1].map(s=>{
    const arm=new Enamel()
    arm.rod(shirt,[0,.015,0],[0,-.177,0],.082,.076)
    arm.rod(skin,[0,-.162,0],[0,-.3,0],.054,.045)
    arm.smooth(shirt,[0,0,0],.083,.08,.082)
    const elbow:P=crook?[-s*.108,-.222,.222]:riding?[s*.023,-.527,.147]:seated?[-s*.133,-.394,.219]:swimmer?[.13*s,-.524,.052]:[0,-.553,.105]
    arm.rod(skin,[0,-.287,0],elbow,.048,.033)
    arm.smooth(skin,elbow,.042,.055,.054)
    const upper=arm.model(w,body);upper.position.set(.198*s,.437,0)
    if(crook)upper.rotation.x=-1.41
    if(riding)upper.rotation.x=-.17
    if(seated)upper.rotation.x=-.88
    const thigh=new Enamel()
    thigh.rod(slacks,[0,.04,0],[0,-.416,0],.099,.073,10)
    thigh.smooth(slacks,[0,-.407,0],.07,.072,.073)
    const hip=thigh.model(w,root)
    const shin=new Enamel()
    shin.rod(shorts?skin:slacks,[0,0,0],[0,-.385,0],.071,.05,10)
    shin.rod(swimmer?skin:linen,[0,-.365,0],[0,-.426,0],.046)
    shin.smooth(swimmer?skin:linen,[0,-.432,.047],.061,.056,.128)
    if(!swimmer)shin.box(0x333442,[0,-.467,.042],[.117,.03,.239],undefined,.014)
    const knee=shin.model(w,hip);knee.position.y=-.411
    return {hip,knee,upper,s}
  })
  const height=seated?.463:riding?.956:swimmer?.79:.895
  const canopy=role==='walk'||role==='wait'?parasol(w,body,shirt,hat):null
  if(riding)body.rotation.x=.4
  if(seated)body.rotation.x=.146
  if(swimmer)body.rotation.x=.258
  const update=(t:number,swing:number)=>{
    const breathe=.006*sin(t*1.8)
    const lift=-.046*sin(t*5)**2*swing
    if(canopy){
      const p=root.position
      canopy.visible=w.weather.rain+w.weather.snow>.44&&!w.weather.covered(p.x,p.y+1.7,p.z)
      limbs[0].upper.visible=!canopy.visible
    }
    body.position.y=height+breathe+lift
    body.rotation.y=sin(5*t)*swing*.074
    head.rotation.y=.28*sin(.67*t)
    head.rotation.x=.06*sin(.97*t)-body.rotation.x
    for(const {hip,knee,upper,s} of limbs){
      hip.position.set(s*(swimmer?.18:.091),height+lift-.01,0)
      const step=s*sin(t*5)
      if(riding){
        const a=5.5*t+(s===1?0:PI)
        const y=.956-.342-.16*cos(a),z=.113+.16*sin(a)
        const bend=Math.acos(T.MathUtils.clamp(hypot(y,z)/.82,0,1))
        hip.rotation.x=-Math.atan2(z,y)-bend;knee.rotation.x=2*bend
      }else if(seated){hip.rotation.x=-1.52;knee.rotation.x=1.49+.096*sin(t*1.6+s)}
      else if(swimmer){hip.rotation.x=-.59;knee.rotation.x=.946;hip.rotation.z=s*.35;upper.rotation.z=s*(.96+sin(t+s)*.29)}
      else{
        const recovery=Math.max(0,s*cos(t*5))
        knee.rotation.x=.066+swing*.76*recovery*recovery
        hip.rotation.x=-step*.36*swing-.5*knee.rotation.x;hip.rotation.z=s*.044
        if(!crook)upper.rotation.x=.31*step*swing-.065
      }
    }
  }
  return {root,update}
}
function bicycle(w:World,parent:T.Group){
  const blue=0x11858e,metal=0xd7dfda
  const parts=new Enamel()
  for(const z of [-.45,.59]){
    parts.ring(0x182432,[0,.322,z],.306,.023,[0,PI/2,0],32)
    parts.ring(metal,[0,.322,z],.279,.009,[0,PI/2,0],32)
    for(let j=0;j<12;j++)parts.rod(metal,[0,.322,z],[0,.322+.281*cos(j*PI/6),z+.281*sin(j*PI/6)],.004)
  }
  const a:P=[0,.315,.08],b:P=[0,.826,-.035],c:P=[0,.803,.443],d:P=[0,.322,.59],e:P=[0,.322,-.45]
  for(const [from,to] of [[a,b],[a,c],[a,e],[b,c],[b,e],[c,d]])parts.rod(blue,from,to,.018)
  parts.ring(metal,[0,.315,.08],.087,.01,[0,PI/2,0]);parts.smooth(leather,[0,.853,0],.081,.036,.134)
  parts.rod(metal,c,[0,1.064,.486],.015)
  parts.rod(metal,[-.25,1.064,.486],[.25,1.064,.486],.016)
  for(const s of [-1,1])parts.rod(leather,[s*.194,1.064,.486],[s*.225,.978,.35],.021)
  for(let i=0;i<4;i++)parts.box(straw,[0,.783+.054*i,.64],[.321,.024,.204])
  for(const x of [-.14,0,.14])parts.rod(leather,[x,.77,.744],[x,.962,.744],.011)
  parts.model(w,parent)
}
export function summerVisitors(w:World,shore:(z:number)=>number,tracks:(actor:number,x:number,z:number)=>void){
  const schedule=(role:Role,shirt:number,hat:boolean,x:number,z:number,yaw:number,scale:number,move?:(root:T.Group,t:number)=>void)=>{
    const {root,update}=citizen(w,role,shirt,hat,scale)
    root.position.set(x,w.floor(x,z),z);root.rotation.y=yaw
    if(role==='cycle')bicycle(w,root)
    if(role==='fish'){
      const p=new Enamel()
      p.box(0x417482,[0,.196,0],[.467,.383,.392],undefined,.051)
      p.box(linen,[0,.402,0],[.49,.057,.42],undefined,.021)
      p.rod(0x342f2e,[0,.42,.23],[.14,1.61,2.82],.021,.005)
      p.rod(0xc0eaff,[.14,1.61,2.82],[.17,-3.86,3],.0016)
      p.ring(0xe1b041,[.02,.532,.55],.056,.013,[0,PI/2,0])
      p.model(w,root)
    }
    if(role==='surf'){
      const p=new Enamel()
      p.smooth(shirt,[0,-.035,0],.313,.058,1.17)
      p.smooth(linen,[0,-.011,.012],.291,.051,1.12)
      p.box(0xe7aa40,[0,.04,0],[.059,.008,1.913])
      p.model(w,root)
    }
    let last=-1
    w.tick(t=>{
      const d=w.player.distanceTo(root.position)
      if(t-last<(d>70?.26:d>28?.08:.015))return
      last=t
      if(move)move(root,t)
      root.visible=d<110&&w.night<.97
      if(root.visible)update(t+z*.062,role==='walk'?1:0)
    })
  }
  schedule('cycle',0xe56635,false,-19,-1.36,PI/2,1,(o,t)=>{
    const s=(t+12.6)%33,u=Math.min(1,s/16.4)
    const x=-82+76*u*u*(3-2*u)
    o.position.set(x,w.floor(x,-1.36),-1.36)
    o.rotation.x=0;o.rotation.order='YXZ'
    o.rotation.x=-Math.atan((w.floor(x+.28,-1.36)-w.floor(x-.28,-1.36))/.56)
    o.scale.setScalar(Math.max(.0001,Math.min(1,s*2,(16.4-s)*2)))
  })
  schedule('wait',0x649dbc,false,-5.8,2.17,1.72,1.013)
  schedule('camera',0xf2ae48,true,15.77,-2.81,1.36,.96)
  schedule('rest',0xe48983,true,13.545,12.18,PI/2,1,o=>{o.position.y=3.962-.424})
  schedule('camera',0xe09a6a,true,-5.52,65.292,1.41,.938)
  schedule('walk',0x598da8,false,15.64,36,0,1,(o,t)=>{
    const a=.052*t
    o.position.z=37+21.57*sin(a)
    o.position.x=15.08+.438*cos(a)
    o.rotation.y=Math.atan2(-.438*sin(a),21.57*cos(a))
  })
  schedule('fish',0xf1ddaf,true,51,-24.53,.02,1)
  for(let i=0;i<2;i++){
    const z0=7.3+i*7.6
    schedule('surf',i?0xea8663:0x326184,false,45,z0,-PI/2,1,(o,t)=>{
      const x=46+6*sin(t*.14+i*2),z=z0+1.8*sin(t*.34+i)
      o.position.set(x,.105+.094*sin(.86*(x*.91+z*.42)+1.12*t),z)
      o.rotation.z=.12*sin(t*1.38+i)
    })
    schedule('walk',i?0xe7b07e:0x659a96,!!i,31+i*.94,0,0,i?.92:1,(o,t)=>{
      const phase=(t+.52*i)*.082
      const z=-2.16+13.73*sin(phase),x=shore(z)-3.167+1.286*i+.233*cos(phase)
      const dz=13.73*cos(phase),dx=(shore(z+.5)-shore(z-.5))*dz-.233*sin(phase)
      o.position.set(x,w.floor(x,z),z);o.rotation.y=Math.atan2(dx,dz)
      if(w.night<.97)tracks(i+1,x,z)
    })
  }
}
