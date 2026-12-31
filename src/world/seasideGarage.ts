import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {World} from '../engine/World'
import {Craft} from './craft'
const {PI,cos,sin}=Math
type Vec=[number,number,number]
const porcelain=0xfff1ca,steel=0xc7d0d0,tyre=0x252a35,leather=0x713e30,cyan=0x4ab0ad

function rounded(c:Craft,color:number,position:Vec,scale:Vec,rotation?:Vec){
  c.add('car-body',()=>new RoundedBoxGeometry(1,1,1,1,.103),color,position,scale,rotation)
}
function hub(c:Craft,x:number,y:number,z:number,r:number,spoked=false){
  c.add('tyre',()=>new T.TorusGeometry(.81,.19,7,24),tyre,[x,y,z],[r,r,r])
  c.add('bicycle-rim',()=>new T.TorusGeometry(.68,.056,6,24),steel,[x,y,z],[r,r,r])
  c.column(steel,x,y,z,r*(spoked?.107:.611),r*.449,1,14,[PI/2,0,0])
  if(spoked){
    for(let i=0;i<12;i++){
      const a=i*PI/6
      c.beam(steel,[x,y,z],[x+.702*r*cos(a),y+.702*r*sin(a),z],.009)
    }
  }else for(const s of [-1,1]){
    c.column(0xe4d6b9,x,y,z+s*.206*r,.481*r,r*.122,1,14,[PI/2,0,0])
    c.column(tyre,x,y,z+s*.264*r,.282*r,r*.085,1,12,[PI/2,0,0])
  }
}
export function surfboard(c:Craft,x:number,y:number,z:number,n:number,onRoof=false){
  const shape=()=>{
    const s=new T.Shape()
    s.moveTo(0,1.13);s.bezierCurveTo(-.32,.94,-.335,-.65,-.153,-1.097)
    s.lineTo(.153,-1.097);s.bezierCurveTo(.335,-.65,.32,.94,0,1.13)
    return new T.ExtrudeGeometry(s,{steps:1,depth:.043,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:12}).translate(0,0,-.022)
  }
  const tint=[0xf49841,0xfaf2d2,0x36a29e,0xff6a51][n%4]
  const rotation:Vec=onRoof?[PI*.5,0,PI*.5]:[-.191,0,.092]
  c.add('surf-board',shape,tint,[x,y,z],[1,1,1],rotation)
  if(onRoof){
    c.box(tyre,x,y+.037,z,2.146,.005,.025)
    c.box(tint,x+.83,y+.097,z,.168,.139,.023,[0,0,.44])
  }else{
    c.box(tyre,x,y+.008,z+.039,.022,2.135,.01,rotation)
    for(let j=0;j<2;j++)c.box(porcelain,x+.045+j*.011,y-.472-j*.132,z+.132+j*.026,.483,.064,.012,rotation)
    c.column(porcelain,x-.067,y+.712,z-.093,.091,.014,1,16,[PI/2-.191,0,0])
  }
}

export function surfBus(w:World,x:number,z:number){
  const y=w.floor(x,z)+.027
  const c=new Craft(w,x,y,z,.112)
  const glass=0x2c4d5a
  c.box(w.mat('stone'),0,-.309,0,4.82,.573,3.258)
  rounded(c,cyan,[0,.713,0],[4.12,.816,1.827])
  rounded(c,porcelain,[0,1.381,0],[4.057,.969,1.807])
  rounded(c,porcelain,[0,1.897,0],[4.182,.15,1.93])
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      hub(c,k*1.273,.331,s*.892,.353)
      c.add('tyre-arch',()=>new T.TorusGeometry(.39,.044,6,21,PI),porcelain,[k*1.273,.356,s*.925],[1,1,1])
      c.column(0xfac562,k*1.997,.842,s*.855,.073,.144,1,12,[PI/2,0,0])
    }
    c.box(steel,0,.956,s*.911,3.913,.067,.048)
    c.box(steel,0,1.808,s*.923,4.087,.045,.064)
    c.box(steel,0,.389,s*.931,1.739,.081,.117)
    for(let j=0;j<4;j++){
      const px=-1.483+j*.969
      rounded(c,glass,[px,1.408,s*.894],[.882,.641,.081])
      c.box(0x5e7784,px,1.615,s*.936,.801,.083,.012)
      if(j!==3)c.box(steel,px+.448,1.086,s*.916,.026,1.352,.025)
    }
    c.box(tyre,-1.17,.98,s*.947,.211,.069,.068)
    c.column(glass,0,1.29,s*.921,.21,.077,1,20,[PI/2,0,0])
    c.box(porcelain,.014,1.292,s*.966,.259,.028,.013,[0,0,.411])
    c.box(steel,s*2.063,.374,0,.161,.174,1.776)
    rounded(c,glass,[s*2.001,1.394,0],[.138,.646,1.595])
    c.box(porcelain,s*2.077,1.392,0,.049,.657,.072)
    c.column(steel,-2.069,.732,s*.657,.161,.076,1,18,[0,0,PI/2])
    c.column(0xffdfa3,-2.125,.732,s*.657,.129,.074,1,18,[0,0,PI/2])
    c.beam(steel,[-1.897,1.383,s*.809],[-1.967,1.42,s*1.104],.038)
    rounded(c,0x3f5360,[-1.968,1.465,s*1.082],[.072,.242,.17])
    c.beam(porcelain,[-2.071,.95,s*.826],[-2.071,.581,0],.071)
    for(const q of [-1,1])c.box(tyre,.64*s,2.006,.666*q,.127,.166,.111)
    c.box(steel,s*.64,2.078,0,.12,.061,1.783)
    surfboard(c,-.126*s,2.166,s*.298,s+1,true)
    c.box(leather,s*.689,2.217,0,.043,.028,1.35)
  }
  c.column(porcelain,-2.112,.778,0,.154,.084,1,18,[0,0,PI/2])
  c.box(porcelain,-2.159,.431,0,.017,.139,.351)
  for(let j=0;j<4;j++)c.box(tyre,-2.17,.438,(j-1.5)*.063,.016,.068,.035)
  w.wall(x,z,4.196,1.955,.112)
}
export function bicycle(w:World,x:number,z:number){
  const c=new Craft(w,x,w.floor(x,z)+.035,z,PI*.5-.213)
  const seat:Vec=[-.19,.849,0],pedal:Vec=[0,.329,0],head:Vec=[.395,.878,0]
  for(const side of [-1,1]){
    const wheel:Vec=[side*.571,.339,0]
    hub(c,...wheel,.323,true)
    c.beam(0x8c3925,wheel,side<0?seat:head,.033)
    if(side<0)c.beam(steel,wheel,pedal,.034)
    c.beam(steel,[0,.327,0],[.113*side,.416,side*.148],.033)
    c.box(tyre,.113*side,.415,side*.153,.128,.029,.057)
  }
  c.beam(0xb94d33,pedal,seat,.046)
  c.beam(0xb94d33,pedal,head,.054)
  c.beam(0xb94d33,seat,head,.045)
  c.beam(steel,head,[.322,1.045,0],.038)
  c.beam(tyre,[.322,1.045,-.249],[.322,1.045,.249],.03)
  c.beam(steel,seat,[-.224,.944,0],.036)
  rounded(c,leather,[-.229,.949,0],[.26,.058,.126])
  for(let i=0;i<6;i++)c.box(0xbc8a50,.603,.761+i*.042,0,.262+i*.017,.031,.303+i*.015)
  for(const s of [-1,1])c.box(leather,.653,.864,s*.173,.051,.284,.029)
  w.wall(x,z,.479,1.797)
}
export function scooter(w:World,x:number,z:number){
  const y=w.floor(x,z)+.352
  const c=new Craft(w,x,y,z,-3.02)
  const stone=w.mat('stone',0xd8d6c7)
  const base=new Craft(w,x,y,z)
  base.box(stone,0,-.361,-.014,2.046,.716,.811)
  w.walk((a,b)=>Math.abs(a-x)<1.023&&Math.abs(b-z)<.405?y:undefined,'stone')
  const coral=0xcc452b
  for(const s of [-1,1]){
    hub(c,s*.612,.21,0,.21)
    c.beam(steel,[.655,.92,.167*s],[.745,1.257,.259*s],.016)
    c.column(steel,.74,1.263,.259*s,.062,.023,1,12,[0,0,PI*.5])
  }
  rounded(c,coral,[-.37,.447,0],[.816,.368,.48])
  rounded(c,leather,[-.329,.71,0],[.824,.148,.414])
  c.box(tyre,.204,.265,0,.487,.085,.385)
  rounded(c,coral,[.483,.599,0],[.166,.625,.452],[0,0,-.12])
  c.beam(steel,[.613,.217,0],[.569,1.026,0],.062)
  c.beam(tyre,[.561,1.039,-.312],[.561,1.039,.312],.047)
  c.column(coral,.591,1.035,0,.118,.217,1,14,[0,0,PI*.5])
  c.column(porcelain,.706,1.035,0,.091,.028,1,14,[0,0,PI*.5])
  c.add('scooter-guard',()=>new T.TorusGeometry(.243,.036,6,21,PI),coral,[.612,.237,0],[1,1,1])
  w.wall(x,z,1.689,.518,-3.02)
}
