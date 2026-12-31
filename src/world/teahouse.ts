import * as T from 'three'
import type {World} from '../engine/World'
import {Craft,lamp} from './craft'
import {paperLantern} from './shrine'

const {sin,cos,PI}=Math
type Point=[number,number,number]

export function umbrella(w:World,x:number,z:number,scale:number){
  const y=w.height(x,z),c=new Craft(w,x,y,z,0,scale)
  w.shelter(x,z,2.12*scale,2.12*scale,y+2.03*scale)
  const paper=w.mat('paper',0xff2937).clone()
  paper.emissive.set(0x931822);w.light(paper,.75,.04);paper.side=T.DoubleSide
  c.column(0x443334,0,1.33,0,.035,2.66)
  c.column(0x706455,0,.095,0,.31,.19)
  c.column(0xd8a75f,0,2.17,0,.064,.32)
  const step=PI/20
  const spoke=(i:number,r:number):Point=>[r*cos(i*step),2.61-.46*r,r*sin(i*step)]
  for(let k=0;k<40;k++){
    c.beam(0x65322a,[0,2.596,0],spoke(k,1.45),.019)
    if(k%2===0)c.beam(0xb48851,[0,1.79,0],spoke(k,.82),.014)
    c.beam(0xf3c680,spoke(k,1.26),spoke(k+1,1.26),.025)
    c.beam(0x41202e,spoke(k,1.441),spoke(k+1,1.441),.021)
  }
  c.lathe('wagasa',[[1.44,1.959],[0,2.621]],paper,0,0,0,1,40)
  c.column(0x352d34,0,2.639,0,.123,.12)
  c.column(0xd5a035,0,2.743,0,.063,.129)
  const bench=new Craft(w,x+.17,y,z+.69)
  bench.box(0x592c2c,0,.424,0,1.77,.13,.54)
  bench.box(0xc12836,0,.505,0,1.8,.05,.567)
  for(const s of [-1,1]){
    bench.box(0x473535,s*.69,.196,0,.13,.47,.425)
    bench.box(0xd3995a,s*.85,.533,0,.012,.008,.564)
  }
  w.block(x,z,.082)
  w.seat(x,y+.53,z+.69,0,2.9,z-6,1.43)
}
function fountain(w:World,x:number,y:number,z:number){
  const c=new Craft(w,x,y,z),stone=w.mat('stone',0x9eaea8),reed=0x98a03c
  for(const a of [-1,1]){
    c.column(reed,0,.41,a*.17,.05,.88)
    for(let n=1;n<5;n++)c.column(0x626733,0,.17*n,a*.17,.057,.026)
    c.column(0x362e2b,0,.71,a*.17,.06,.11)
  }
  c.beam(0x382820,[0,.72,-.28],[0,.72,.28],.043)
  c.column(reed,-.67,.7,0,.083,1.43)
  c.beam(reed,[-.67,1.3,0],[.43,1.2,0],.104)
  for(let i=0;i<3;i++)c.column(0x5d6736,-.67,.41+i*.37,0,.093,.036)
  c.lathe('tsukubai',[[.36,0],[.45,.23],[.438,.32],[.33,.32],[.286,.23],[0,.17]],stone,.85,0,0,1,15)
  c.column(0x416879,.85,.265,0,.329,.015,1,20)
  c.add('striker',()=>new T.DodecahedronGeometry(.23),stone,[-.43,.26,0],[1.14,1.04,1.35])
  const pivot=new T.Group()
  pivot.position.set(x,y+.72,z)
  const tube=new T.Mesh(new T.LatheGeometry([[0,-.48],[.073,-.48],[.073,.76],[.053,.76],[.053,.085],[0,.085]]
    .map(([a,b])=>new T.Vector2(a,b)),14),w.mat('plain',0xbec35d))
  tube.rotation.z=-PI/2;tube.castShadow=true;pivot.add(tube)
  for(const u of [-.34,.09,.45]){
    const joint=new T.Mesh(new T.CylinderGeometry(.079,.079,.031,14),w.mat('plain',0x777532))
    joint.position.x=u;joint.rotation.z=PI/2;pivot.add(joint)
  }
  const drop=w.mat('plain',0xaddfeb).clone()
  drop.transparent=true;drop.opacity=.68;drop.emissive.set(0x345e99)
  const flow=new T.Mesh(new T.CylinderGeometry(.014,.01,1,7),drop)
  const pour=new T.Mesh(new T.CylinderGeometry(.037,.013,1,8),drop)
  w.scene.add(pivot,flow,pour)
  let previous=0
  w.tick(t=>{
    const sec=t%8.2
    const a=.424-.075*sec/8.2-.865*T.MathUtils.smoothstep(sec,6.91,7.36)+.94*T.MathUtils.smoothstep(sec,7.84,8.2)
    pivot.rotation.z=a
    const h=.72+.43*Math.tan(a)+.07
    flow.position.set(x+.43,y+(1.21+h)/2,z);flow.scale.y=1.21-h
    pour.visible=a<-.11
    if(pour.visible){
      const top=.72+.76*sin(a)
      pour.position.set(x+.76*cos(a)+.025,y+(top+.268)/2,z)
      pour.scale.y=top-.268
    }
    if(w.player.distanceToSquared(pivot.position)<320){
      if(previous>sec)w.sound('bamboo',x,y+.5,z,.84)
      if(previous<7.24&&sec>=7.24)w.sound('splash',x+.8,y+.3,z,.61)
    }
    previous=sec
  })
  w.block(x,z,.28)
}
export function teaCeremony(w:World,x:number){
  const z=-88,floor=w.height(x,z)+.38*1.41,c=new Craft(w,x,floor,z)
  const cedar=w.mat('wood',0x965944,2,2),mat=w.mat('sand',0xe6df98,1,5)
  const lacquer=0x722829,porcelain=0xc4d8c0
  for(let i=-3;i<=3;i++){
    for(const s of [-1,1])c.box(mat,i,.018,s*1.03,.965,.033,2.051)
    c.box(0x183938,i+.485,.027,0,.043,.026,4.134)
    for(let k=0;k<42;k++)c.box(0x958157,i+.485,.041,1.99-k*.097,.021,.003,.034)
  }
  for(const s of [-1,1]){
    const u=s*3.88
    c.box(lamp(w,3),u,1.72,0,.06,3.27,4.7)
    w.wall(x+u,z,.079,4.84)
    for(const i of [-1,1])for(const k of [0,.285,.622,.964,1.36])
      c.box(cedar,u-i*.053,k*2+.25,0,.047,.047,4.8)
    for(let i=-8;i<=8;i++)c.box(cedar,u,1.67,i*.282,.17,3.36,.049)
    c.box(cedar,u,.27,0,.154,.53,4.8)
    for(let i=-2;i<=2;i++)c.box(cedar,u,1.66,i*1.128,.202,3.32,.071)
    for(const a of [-1,1])paperLantern(w,...c.point(s*3.14,3.78,a*2.67),.93)
  }
  // Low lacquer tables sit just forward of the three seating positions.
  for(let j=-1;j<=1;j++){
    const a=2.007*j,b=-1.06
    for(const s of [-1,1])c.box(0x372024,a+s*.465,.18,b,.066,.31,.49)
    c.box(lacquer,a,.343,b,1.25,.077,.67)
    c.box(0xc68847,a,.383,b,1.217,.008,.633)
    c.box(0x401a1c,a,.391,b,1.196,.01,.617)
    for(let k=-1;k<=0;k++){
      const u=a+.311*k
      c.column(lacquer,u,.409,b+.09,.123,.022)
      c.lathe('tea-bowl',[[.037,0],[.044,.021],[.078,.045],[.088,.114],[.08,.11],[.066,.047],[0,.03]],porcelain,u,.418,b+.09)
      c.column(0x8e9b36,u,.507,b+.09,.078,.003)
    }
    c.lathe('teapot',[[0,0],[.107,0],[.146,.056],[.138,.159],[.094,.205],[.104,.219],[.023,.23],[.032,.261],[0,.274]],0x663128,a+.296,.398,b-.082)
    c.beam(0x663128,[a+.206,.456,b-.082],[a+.067,.598,b-.082],.057)
    c.add('handle',()=>new T.TorusGeometry(.148,.012,6,21,3.6),0x17191b,[a+.296,.55,b-.082],[1,1,1],[0,0,-.23])
    c.column(porcelain,a-.239,.409,b-.158,.121,.027)
    for(let k=0;k<3;k++)c.add('mochi',()=>new T.SphereGeometry(1,9,6),[0xf3a888,0xfff8d2,0xaec284][k],[a-.298+.06*k,.441,b-.158],[.032,.031,.037])
  }
  const vase=2.72
  c.lathe('urn',[[.14,0],[.254,.162],[.23,.439],[.131,.572],[.126,.74],[.16,.793]],0x215369,vase,.038,-1.82)
  for(let j=0;j<9;j++){
    const u=vase+.51*cos(j*2.41),h=1.32+sin(3.62*j)*.44,v=-1.82+.292*sin(2.41*j)
    c.beam(0x537349,[vase,.65,-1.82],[u,h,v],.014)
    for(let k=0;k<9;k++){
      const a=k*2.4,r=.067*Math.sqrt(k)
      c.add('ume',()=>new T.IcosahedronGeometry(.044),k%3?0xf0769a:0xffebe1,[u+r*cos(a),h+.11*sin(k),v+r*sin(a)],[1,1,1])
    }
  }
  c.lathe('censer',[[.103,0],[.177,.09],[.127,.153],[.126,.198],[.058,.225]],0x9d7846,-2.78,.045,-1.31)
  for(const a of [-1,0,1])c.beam(0x4a2a22,[-2.78,.19,-1.31],[-2.78+a*.064,.49,-1.31],.01)
  let next=0
  w.tick(t=>{
    if(t>next&&Math.hypot(w.player.x-x,w.player.z-z)<9){
      const j=Math.floor(t/2.5)%4
      if(j===3)w.burst(...c.point(-2.78,.5,-1.31),'steam')
      else w.burst(...c.point((j-1)*2.007+.08,.59,-1.14),'steam')
      next=t+2.51
    }
  })
  fountain(w,x-2.74,w.height(x-2.74,-91.71),-91.71)
  umbrella(w,x+6.29,-83.83,1.18)
}
