import * as T from 'three'
import type { World } from '../engine/World'
import { Craft, finishCraft, lamp } from '../world/craft'
import { torii, stoneLantern, paperLantern } from '../world/shrine'
import { honden, chozu, ema, shide } from '../world/temple'
import { skyline } from '../world/town'
import { dedication, kitsune, sanctuary } from '../world/sanctuary'
import { woodland } from '../world/cedars'
import { mapleCreek, mapleShape } from '../world/mapleCreek'
import { clearing, forkEdge, inariPass, pass, spread } from '../world/inari'

const {sin,cos,PI,abs,hypot}=Math
const {smoothstep,clamp,lerp}=T.MathUtils
const trail=(z:number)=>7.2*(1-cos((z-89)*.062))*cos((z-89)*.029)-3.1*sin((z-89)*.08)
const grade=(z:number)=>2+.212*clamp(89-z,0,24)+.235*clamp(33-z,0,49)+.238*clamp(-38-z,0,54)
const creek=(x:number)=>48+sin(.086*x)*2.166
const streamY=grade(48)-.861
const summit=grade(-96)

function terrain(x:number,z:number){
  const roughness=sin(.123*x+.074*z)*cos(.144*z)+.4*sin(.33*x-.18*z)+.16*sin(.65*z+.29*x)
  const lateral=abs(x-trail(z))
  const grove=smoothstep(lateral-spread(z),3.45,15.91)
  const courtyard=(1-smoothstep(abs(z+26),10.7,13.63))*(1-smoothstep(abs(x-3),32,39))
  const valley=1-smoothstep(z,-146,-103)
  const crag=12+9.86*sin(.043*z+.039*x)*cos(.037*x)+3.17*roughness
  const ridges=smoothstep(abs(x),42,116)*(crag+7.68*valley)
  const deck=1-smoothstep(abs(x-trail(-96)),8.714,14.834)
  const spur=(1-smoothstep(Math.min(abs(z-35.3),abs(z-61.8)),1.604,4.137))*
    (1-smoothstep(abs(x+12),24,32))
  const mount=grade(z)-29*valley+grove*(1-courtyard)*(1-spur)*(1-deck*smoothstep(-z,92,96))*
    (roughness*1.86+1.49)+ridges
  const d=abs(z-creek(x))
  const bottom=streamY-1.004+.219*roughness+smoothstep(d,1.42,5.48)*1.865
  const dry=lerp(bottom,mount,smoothstep(d,5.71,13))
  const flat=1-smoothstep(abs(x+21.37),1.884,4.753)
  const hillside=lerp(dry,grade(z),flat*smoothstep(d,5.7,8.7)*(1-smoothstep(abs(z-48),13,17)))
  return lerp(hillside,grade(12),clearing(x,z))
}

function promenade(w:World) {
  const c=new Craft(w), steps=w.mat('stone',0xdbdfd1,2.4,.573)
  const curb=w.mat('stone',0x918e7d)
  for(let i=0;i<391;i++) {
    const z=99-.5*i,x=trail(z),y=grade(z)+.106
    if(z>37.7&&z<60.1||pass(z))continue
    const width=z>87?5.117:3.617
    const join=(sin(i*2.39)*.23+.09)*width
    for(const s of [-1,1]) {
      const side=s*width*.5
      c.box(steps,x+(join+side)*.5,y-.244,z,abs(side-join)-.013,.488,.493,undefined,
        i%3===0?0xf2f1d6:0xffffff)
      if(z<-38 || z>-16&&z<33 || z>65) {
        c.box(curb,x+side,y-.173,z,.224,.463,.503)
        if(i%3===0)w.seat(x+.854*s,y+.048,z,trail(z+8),grade(z+8)+1.95,z+8,1.73)
      }
    }
  }
  w.walk((x,z)=>z>=-96.25&&z<99.25&&(z<=-13.75||z>=36.75&&z<=37.74||z>=60.1)&&abs(x-trail(z))<(z>87?2.56:1.84)?
    grade(z)+.106:undefined,'stone')
  let n=0
  for(const [first,last,count] of [[87,61,18],[37,-14,35],[-39,-94,38]]) {
    for(let i=0;i<count;i++){
      if(first===37&&i!==0&&i!==count-1)continue
      const z=lerp(first,last,i/(count-1)),x=trail(z)
      const yaw=Math.atan(trail(z+.5)-trail(z-.5))
      const major=i===0||i===count-1
      const scale=major?1.247:i%9===3?.997:.914
      const y=grade(z)+.09
      torii(w,x,y,z,yaw,scale)
      const frame=new Craft(w,x,y,z,yaw,scale)
      dedication(frame,n)
      if(major)shide(frame,3.048,.173,1.948)
      if(i%3===1 || major) {
        const s=n%2===0?1:-1
        paperLantern(w,...frame.point(1.584*s,3.398,.176),.628*scale)
      }
      n++
    }
  }
  for(const z of [93,89.2,62,37,-14,-38,-96]){
    for(const s of [-1,1]){
      const x=trail(z)+s*3.217
      stoneLantern(w,x,w.height(x,z),z,z===89.2?1.115:.848)
    }
  }
  const a=trail(81.6)+1.116
  w.animal('cat',a,w.floor(a,81.6)+.051,81.6)
  for(const side of [-1,1])kitsune(w,trail(89.45)+side*2.116,grade(89.45)+.11,89.45,side,1.049)
}

function bridge(w:World,x:number,main:boolean) {
  const c=new Craft(w,x,0,48)
  const wood=w.mat('wood',0xc28b5b,3,1), dark=w.mat('wood',0x765045),iron=0x303239
  const y0=grade(48)+.109
  const curve=(v:number)=>y0+.772*cos(v*PI/24)
  const wide=main?1.716:1.273
  const bend=(v:number)=>main?trail(48+v)-x:0
  for(let i=0;i<96;i++){
    const v=-11.875+i*.25
    c.box(wood,bend(v),curve(v)-.079,v,wide*2,.158,.244,undefined,i%4===0?0xdbc7ac:0xfff2d4)
  }
  for(let i=0;i<=12;i++){
    const v=-12+i*2,p=curve(v)
    for(const s of [-1,1]){
      const a=s*(wide-.127)+bend(v)
      c.box(dark,a,p+.424,v,.143,1.299,.135)
      c.box(iron,a,p+1.111,v,.169,.084,.151)
      if(i%3===0){
        c.column(lamp(w,i%4,true),a,p+1.283,v,.118,.287)
        c.column(iron,a,p+1.452,v,.155,.076)
        if(i>0&&i<12)c.column(dark,a,p-1.792,v,.143,3.586)
      }
      if(i===12)continue
      const b=s*(wide-.127)+bend(v+2)
      for(const h of [-.213,.583,.948]) c.beam(h<0?dark:wood,[a,p+h,v],[b,curve(v+2)+h,v+2],
        h<0?.227:.116,h<0?.305:.123)
      const angle=Math.atan2(b-a,2)
      w.wall(x+(a+b)*.5,49+v,.117,hypot(b-a,2),angle)
    }
  }
  w.walk((u,v)=>abs(v-48)<=12&&abs(u-x-bend(v-48))<=wide?curve(v-48):undefined,'wood')
}

function branches(w:World) {
  const c=new Craft(w)
  const paving=w.mat('stone',0xdedad3)
  for(const [start,end,z] of [[-33,trail(61.8),61.8],[-35,trail(35.3),35.3],[-27,29,-19.15]]){
    const y=grade(z)
    for(let i=start;i<end;i+=.78){
      for(const s of [-1,1])c.box(paving,i+.386,y+.017,z+s*.618,.771,.203,1.203)
    }
    w.walk((a,b)=>a>=start&&a<=end+.23&&abs(b-z)<1.216?y+.119:undefined,'stone')
  }
  // Grade and soil are continuous below the mossy stones of each cross path.
  w.water(0,48,streamY,322,18,'river')
  bridge(w,trail(48),true)
  bridge(w,-21.37,false)
  w.sound('brook',trail(48),streamY,48,.73)
  w.sound('brook',-21.37,streamY,46,.62)
  for(const x of [-21.37,trail(48)])for(const s of [-1,1])
    stoneLantern(w,x+s*2.336,w.height(x+s*2.336,60.55),60.55,.786)
  for(let i=0;i<300;i++) {
    const x=-88+w.rng()*176,z=creek(x)+(i%2===0?-1:1)*(1.46+w.rng()*3.824)
    if(abs(x-trail(z))<2.154||abs(x+21.37)<1.587||abs(x+15.467)<1.38||abs(x+9.86)<3.122&&z<46)continue
    const size=.218+w.rng()**2*1.196
    c.add('river-boulders',()=>new T.DodecahedronGeometry(1),w.mat('stone',0x878a75),
      [x,w.height(x,z)-.06,z],[size,.66*size,.87*size],[w.rng(),w.rng()*PI,w.rng()])
  }
  w.memory(-30.936,w.floor(-30.936,38.43),38.43,'溪声很轻，一片红叶也能打断。','水の音、ひとひらの紅葉に途切れた。')
  mapleCreek(w,creek,streamY,trail)
  const base=grade(-26)
  c.box(w.mat('gravel',0xffe4c6,9,5),13.431,base-.113,-26.21,31.54,.309,17.53)
  w.walk((x,z)=>abs(x-13.431)<15.75&&abs(z+26.21)<8.731?base+.042:undefined,'stone')
  honden(w,20,base+.042,-29.4)
  chozu(w,3.48,base+.042,-27.154)
  ema(w,10.367,base+.042,-26.193)
  stoneLantern(w,15.317,base+.042,-22.046)
  stoneLantern(w,24.683,base+.042,-22.046)
  w.memory(26.94,base+.042,-32.84,'山风回到铃里，等下一个愿望。','風は鈴に帰り、次の願いを待つ。')
  w.animal('deer',-17.21,base,-22.7)
  sanctuary(w,base)
  for(const [x,z] of [[-17,-24.1],[-27,-18.33],[-21.37,35.25]])torii(w,x,grade(z)+.03,z,0,1.02)
}

function overlook(w:World) {
  const x=trail(-96), y=summit+.156
  const c=new Craft(w,x,y,-101)
  const cedar=w.mat('wood',0xcb9b6f,4,1),dark=w.mat('wood',0x6f503e)
  for(let i=-20;i<=20;i++) c.box(cedar,0,-.081,.253*i,16.332,.162,.249)
  for(let i=-5;i<=5;i++) {
    c.box(dark,i*1.571,.258,-4.971,.17,1.682,.17)
    c.column(lamp(w,(i+5)%4),i*1.571,1.052,-4.971,.109,.166)
  }
  for(const h of [.463,.943]) c.box(dark,0,h,-4.971,15.81,.127,.14)
  w.wall(x,-105.971,15.84,.169)
  w.walk((u,v)=>abs(u-x)<8.16&&abs(v+101)<5.19?y:undefined,'wood')
  for(const s of [-1,1]) {
    for(const k of [-1,1])c.box(dark,s*4.664+k,.173,0,.169,.423,.411)
    c.box(cedar,s*4.664,.432,0,2.32,.145,.537)
    w.seat(x+s*4.664,y+.502,-101,0,y-7,-164,1.854)
  }
  w.memory(x+6.921,y,-104.54,'山下千盏灯，山上一轮月。','麓には千の灯、峰にはひとつの月。')
  skyline(w,0,4,-155,PI,.736,false)
}

function forest(w:World) {
  for(let i=0;i<314;i++) {
    const z=110-w.rng()*246
    const x=i<194?trail(z)+(i%2?-1:1)*(4.417+w.rng()*11.28):(w.rng()-.5)*264
    if(abs(x-trail(z))<4.28+spread(z)||clearing(x,z)>.001||abs(z-creek(x))<5.523||
      ((abs(z-61.8)<1.81||abs(z-35.3)<1.927)&&x<10&&x>-36)||
      (abs(z+26)<11.5&&x<30&&x>-30)||(z<-94&&abs(x)<13))continue
    const h=6.8+w.rng()*8.6
    const framing=abs(z-89)<8.4&&abs(x)<11
    const waterline=abs(z-42)<5&&abs(x+10)<6
    const kind=i%7===4&&!framing&&!waterline?'pine':'maple'
    w.tree(kind,x,w.height(x,z),z,h)
    w.block(x,z,.024*h)
  }
  for(let i=0;i<5200;i++){
    const z=113-w.rng()*240,x=trail(z)+(i%2?-1:1)*(2.248+w.rng()**1.42*26.33)
    if(abs(x-trail(z))<forkEdge(z)+.269||clearing(x,z)>.004||
      (z>87&&abs(x-trail(z))<3.15)||abs(z-creek(x))<4.127||
      abs(z-61.8)<1.442||abs(z-35.3)<1.414||abs(z+19.15)<1.58||
      abs(z+26)<10.44&&x<30&&x>-3.348||z<-94&&abs(x)<13)continue
    w.grass(x,w.height(x,z),z,.428+w.rng(),.211+w.rng()*.429,[0x878c36,0x9a9e49,0xc78645][i%3])
  }
  const c=new Craft(w)
  // On tiered paths, leaf litter sits on the physical tread, not the smoothed
  // camera surface. Keep it low enough not to float above a riser.
  for(let i=0;i<1750;i++) {
    const step=Math.floor(w.rng()*390)
    const center=99-.5*step
    if(center>37.7 && center<60.1||pass(center))continue
    const z=center+(w.rng()-.5)*.28
    const x=trail(center)+(i%2===0?1:-1)*(1.648-w.rng()**2*1.64)
    const size=.044+w.rng()*.084
    c.add('momiji',mapleShape,[0xaa3017,0xde5523,0xf99d2d,0xcc3214][i%4],[x,grade(center)+.114+w.rng()*.006,z],
      [size,size,1],[-PI*.5,0,w.rng()*2*PI])
  }
  const mist=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{clock:{value:0},twilight:{value:1}},
    vertexShader:`
      varying vec2 q;
      varying float depth;
      uniform float clock;
      void main(){
        q=uv;
        vec4 v=instanceMatrix*vec4(position,1.);
        v.x+=2.7*sin(clock*.13+v.y*.45);
        vec4 view=modelViewMatrix*v;
        depth=-view.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float clock,twilight;
      varying float depth;
      varying vec2 q;
      void main(){
        vec2 p=q-.5;
        p.y+=sin(q.x*13.4+clock*.26)*.061;
        float veil=1.-smoothstep(.04,.48,length(p));
        gl_FragColor=vec4(vec3(.886,.84,.742)*twilight,.145*veil*smoothstep(.7,7.,depth));
      }`
  })
  for(let i=0;i<42;i++) {
    const z=w.rng()*191-98,x=trail(z)+(i%2===1?-1:1)*(8+w.rng()*24)
    c.add('mountain-haze',()=>new T.PlaneGeometry(1,1,8,2),mist,[x,w.height(x,z)+1.412,z],
      [22+w.rng()*28,2.381+w.rng()*3,1],[0,w.rng()*PI,0])
  }
  w.tick(t=>{mist.uniforms.clock.value=t;mist.uniforms.twilight.value=1-.821*w.night})
  const beams=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0},light:{value:1}},
    vertexShader:`
      varying vec2 v;
      uniform float clock;
      void main(){
        v=uv;
        vec4 p=instanceMatrix*vec4(position,1.);
        p.x+=.431*sin(clock*.33+p.z*.57);
        p.z+=.272*sin(clock*.29+p.x*.27);
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float clock,light;
      void main(){
        float x=abs(v.x-.5);
        float beam=exp(-x*x*21.)*(.76+.23*sin(v.x*32.+clock*.7));
        float tip=smoothstep(0.,.28,v.y)*(1.-smoothstep(.71,1.,v.y));
        gl_FragColor=vec4(vec3(1.,.71,.314),beam*tip*light);
      }`
  })
  for(const z of [88.7,86.21,81.987,73.561,63.23,53.48,42.86,25.66,22.19,-4.166,-45.442,-67.148]){
    c.add('shaft',()=>new T.PlaneGeometry(),beams,[trail(z)+.827,grade(z)+2.173,z],
      [1.82,15.5,1],[0,.648,-1.15])
  }
  w.tick(t=>{
    beams.uniforms.clock.value=t
    beams.uniforms.light.value=(1-w.night)*.189*(1-smoothstep(w.sun.y,.24,.84))*
      (1-.85*smoothstep(w.weather.rain,0,1))*(1-.55*w.weather.snow)
  })
}

export default function kyoto(w:World) {
  w.hour=17.46
  w.azimuth=.622
  w.terrain(terrain,'grass',0xada477,350,417)
  promenade(w)
  branches(w)
  overlook(w)
  forest(w)
  woodland(w,trail,grade)
  inariPass(w,trail,grade)
  finishCraft(w)
  w.spawn(trail(95),grade(95)+1.756,95,trail(84.83),grade(84.83)+2.426,84.83)
}
