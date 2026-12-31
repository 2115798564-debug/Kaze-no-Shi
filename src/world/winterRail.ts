import * as T from 'three'
import type {World} from '../engine/World'
import {random} from '../engine/Textures'
import {Stock,paint,glow,illustrated,type XYZ} from './railKit'
import {consolidate} from './winterStation'

const {sin,cos,PI,abs}=Math
const half=PI/2
const level=4.71

// A light steel gantry serves both tracks. Messenger sags between supports,
// whereas the contact wire stays level just above the two collector shoes.
export function overhead(w:World,grade:number){
  const p=new Stock(w.scene)
  const post=paint(0x566467,.47), dark=paint(0x353943,.57)
  const ceramic=paint(0xe2dac7,.03,.21), wire=paint(0x29293a,.33), snow=w.mat('snow')
  for(let i=-7;i<=7;i++){
    const span=i===0?27.114:24
    const z=i*24+(i<1?-5.634:-2.52)
    const h=grade+6.09
    for(const s of [-1,1]){
      const x=s<0?-3.63:7.78
      p.post(post,x,grade,z,.111,6.96)
      p.post(dark,x,grade,z,.158,1.279)
      p.post(snow,x,grade+6.92,z,.138,.113)
      for(const y of [h-1.42,h,h+.44])p.post(dark,x,y,z,.144,.11)
      p.rod(dark,[x,h-1.31,z],[x-1.53*s,h,z],.044)
      for(const y of [h+.47,h+.65])p.post(ceramic,x,y,z,.086,.061)
      w.block(x,z,.151)
    }
    for(const y of [h,h+.402])p.box(post,2.075,y,z,11.6,.076,.132)
    for(let k=0;k<18;k++){
      const x=-3.63+k*.634
      p.rod(post,[x,h+.408*(k%2),z],[x+.634,h+.408*(1-k%2),z],.026,true)
    }
    for(const x of [0,4.15]){
      p.post(dark,x,h-.38,z,.035,.396)
      for(let k=0;k<4;k++)p.post(ceramic,x,h-.317+.062*k,z,.097,.038)
      const u=x===0?-1:1
      p.rod(post,[x+u*3.62,h-.948,z],[x,h-1.107,z],.031)
      p.rod(post,[x+u*3.62,h-.37,z],[x+u*.944,h-1.052,z],.029)
    }
    if(i===7)break
    for(const [x,y,drop] of [[0,h-.38,.328],[4.15,h-.38,.328],[-3.63,h+.65,.53],[7.78,h+.65,.53]]){
      const rail=x===0||x===4.15
      if(rail)p.rod(wire,[x,h-1.107,z],[x,h-1.107,z+span],.014,true)
      let from:XYZ=[x,y,z]
      for(let k=1;k<=12;k++){
        const dz=k*span/12
        const v=y-drop*(Math.cosh(1)-Math.cosh(k/6-1))/(Math.cosh(1)-1)
        const to:XYZ=[x,v,z+dz]
        p.rod(wire,from,to,.014,true)
        if(rail&&k%2===1)p.rod(wire,to,[x,h-1.107,z+dz],.009,true)
        from=to
      }
    }
  }
  // Keep both loading gauges free. The crossing remains the only passage
  // at rail level. The elevated passage has independent collision planes.
  const atGrade=()=>w.player.y<9.62
  const crossing=-15
  for(const [start,end] of [[-160,crossing-2.67],[crossing+2.67,160]]){
    w.wall(2.075,(start+end)/2,7.85,end-start,0,atGrade)
  }
  for(const [start,end] of [[-136.5,-17.67],[39,145]]){
    for(const x of [-1.864,6.014]){
      const n=Math.ceil((end-start)/3.25)
      for(let i=0;i<=n;i++){
        const z=start+(end-start)*i/n
        p.post(post,x,grade,z,.041,.931)
        p.post(snow,x,grade+.908,z,.057,.077)
      }
      for(const h of [.462,.857])p.rod(dark,[x,grade+h,start],[x,grade+h,end],.022,true)
    }
  }
  p.finish()
}

function seasideHall(w:World,p:Stock){
  const siding=paint(0xf4f0e1,.014,.68), decking=w.mat('wood',0xcda185),wood=w.mat('wood',0xb89f89)
  const cedar=w.mat('wood',0x8b634c), dark=paint(0x27525c,.25)
  const roof=paint(0x355564,.31,.48),snow=w.mat('snow')
  const amber=glow(0xffbd70),cream=glow(0xffebbf)
  w.light(amber,1.53,.21);w.light(cream,1.88,.49)
  const x=10.79,y=level,z=10.86
  const tag=illustrated(720,180,c=>{
    c.fillStyle='#f7f2dc';c.fillRect(0,0,720,180)
    c.fillStyle='#1b3441';c.font='bold 89px serif';c.fillText('朝　里　駅',360,63)
    c.font='31px Georgia';c.fillText('A S A R I　 S T A T I O N',360,142)
    c.strokeStyle='#2b4e4b';c.lineWidth=6;c.strokeRect(8,8,704,164)
  },.29)
  const number=illustrated(432,192,c=>{
    c.fillStyle='#1b414d';c.fillRect(0,0,432,192)
    c.font='bold 132px sans-serif';c.fillStyle='#fff4d8';c.fillText('2',71,98)
    c.font='bold 44px serif';c.fillText('札幌方面',269,67)
    c.font='29px Georgia';c.fillText('for Sapporo',269,126)
  },.35)
  const glass=illustrated(192,256,c=>{
    const tone=c.createLinearGradient(0,0,0,256)
    tone.addColorStop(0,'#835646');tone.addColorStop(.35,'#ffc267');tone.addColorStop(.7,'#ffd991');tone.addColorStop(1,'#c5b9a6')
    c.fillStyle=tone;c.fillRect(0,0,192,256)
    const rng=random(941)
    for(let i=0;i<2400;i++){
      c.fillStyle='#fffbedd1';c.globalAlpha=.73*rng()
      c.fillRect(rng()*192,256-69*rng()**3,1+rng()*2,1+4*rng())
    }
  },.53)
  w.light(glass,1.01,.36)
  const peak=new T.Shape([new T.Vector2(-3.065,2.84),new T.Vector2(3.065,2.84),new T.Vector2(0,4.486)])
  const gable=new T.ExtrudeGeometry(peak,{depth:.11,bevelEnabled:false})
  for(const s of [-1,1]){
    const side=x+s*1.84
    p.place(gable,siding,[side,y,z],[1,1,1],[0,half,0])
    p.box(dark,side,y+2.915,z,.251,.158,6.158)
    p.box(cedar,side,y+3.622,z,.239,1.533,.131)
    p.box(dark,side+s*.781,y+2.796,z,.13,.581,2.407)
    p.panel(tag,side+s*.853,y+2.796,z,2.282,.539,s*half)
    for(const dz of [-.972,.972])p.rod(dark,[side+s*.116,y+3.011,z+dz],[side+s*.76,y+2.907,z+dz],.024)
    p.box(roof,side+s*.372,y+2.383,z,.946,.133,2.69,0,-.073*s)
    p.box(snow,side+s*.372,y+2.49,z,.942,.11,2.718,0,-.073*s)
    const rz=z+s*1.716
    p.box(roof,x,y+3.564,rz,4.78,.172,3.947,0,0,.493*s)
    p.box(snow,x,y+3.721,rz,4.838,.19,3.95,0,0,.493*s)
    p.box(dark,x,y+2.595,z+s*3.451,4.81,.136,.133)
    for(let i=0;i<14;i++){
      const u=x-2.29+.352*i
      p.box(dark,u,y+3.435,rz,.084,.136,3.9,0,0,.493*s)
    }
    // Two flanking ticket rooms leave a clear line all the way to the road.
    const wing=z+2.061*s
    w.wall(x,wing,3.799,2.034)
    p.box(siding,x,y+1.409,wing,3.78,2.909,2.046)
    p.box(cedar,x,y+.293,wing,3.86,.57,2.1)
    for(const face of [-1,1]){
      const xx=x+face*1.934
      p.box(dark,xx,y+1.514,z+3.047*s,.117,3.096,.129)
      p.box(cedar,xx,y+1.411,z+1.034*s,.166,2.874,.117)
      for(let j=0;j<16;j++)p.box(siding,xx-.023*face,y+.627+.144*j,wing,.047,.133,1.963)
      p.box(dark,xx+face*.036,y+1.515,wing,.079,1.489,1.544)
      p.panel(glass,xx+face*.083,y+1.515,wing,1.455,1.39,face*half)
      for(const v of [-.365,0,.365])p.box(dark,xx+face*.113,y+1.515,wing+v,.049,1.435,.037)
      p.box(dark,xx+face*.113,y+1.676,wing,.052,.045,1.447)
      p.box(cedar,xx+face*.102,y+.767,wing,.32,.088,1.71)
      p.box(snow,xx+face*.163,y+.833,wing,.184,.064,1.67)
      p.rod(dark,[x+2.337*face,y+4.447,z],[x+2.337*face,y+2.575,z+3.456*s],.081)
    }
    const inner=z+1.012*s
    p.box(dark,x,y+1.589,inner,2.324,1.246,.089)
    p.box(amber,x,y+1.589,inner-s*.053,2.217,1.146,.034)
    for(let i=-2;i<=2;i++)p.box(cedar,x+i*.376,y+1.589,inner-s*.088,.071,1.146,.063)
    p.box(cedar,x,y+.965,inner-s*.121,2.41,.111,.368)
    p.box(cedar,x,y+1.844,inner-s*.083,2.328,.063,.069)
    p.box(dark,x,y+1.473,z+s*3.114,2.192,1.386,.11)
    p.box(amber,x,y+1.473,z+s*3.178,2.096,1.274,.032)
    for(let i=-2;i<=2;i++)p.box(cedar,x+i*.351,y+1.473,z+s*3.216,.057,1.277,.074)
    p.box(cedar,x,y+1.731,z+s*3.201,2.17,.057,.073)
    p.box(snow,x,y+.724,z+s*3.202,2.271,.118,.238)
    p.post(dark,x+s*1.182,y+2.323,z,.022,.347)
    p.post(cream,x+s*1.182,y+2.291,z,.18,.105)
  }
  p.box(cedar,x,y+2.651,z,3.914,.139,2.131)
  p.box(cedar,x,y+.016,z,3.951,.079,2.14)
  for(let i=0;i<16;i++)p.box(i%3?decking:wood,x-1.83+i*.242,y+.055,z,.235,.016,2.13)
  w.walk((u,v)=>abs(u-x)<1.97&&abs(v-z)<1.06?y+.069:undefined,'wood')
  w.shelter(x,z,4.79,6.9,y+2.78)
  w.shelter(x,z,5.341,2.69,y+2.361)
  p.box(dark,8.799,y+2.68,8.161,.658,.323,.069)
  for(const s of [-1,1])p.panel(number,8.799,y+2.68,8.161+s*.038,.629,.287,s===1?0:PI)
}


function harbourWorkshop(w:World,p:Stock){
  const wood=w.mat('wood',0xb78c68,2,1), clapboard=paint(0x91b4b2,.216,.61)
  const snow=w.mat('snow')
  const pine=paint(0x39515a,.34),felt=paint(0x363039,.14), rope=paint(0xbe854b)
  const glass=paint(0x527078,.61,.107),cream=paint(0xf6e8d1,.21),amber=glow(0xffbf6b)
  w.light(amber,1.83,.173)
  const x=10.326,z=-34.282,y=3.905
  // A low storehouse for the fishing fleet set back from the road.
  p.box(wood,x,y+1.157,z,4.616,2.54,6.663)
  p.box(pine,x,y+.141,z,4.751,.294,6.794)
  const pediment=new T.Shape([new T.Vector2(-2.31,2.41),new T.Vector2(2.31,2.41),new T.Vector2(0,3.47)])
  const top=new T.ExtrudeGeometry(pediment,{depth:.105,bevelEnabled:false})
  for(const s of [-1,1]){
    const front=z+3.331*s
    p.place(top,clapboard,[x,y,front-.052])
    p.box(pine,x+s*1.36,y+2.906,z,3.038,.119,7.383,0,-.427*s)
    p.box(snow,x+s*1.36,y+3.074,z,3.082,.252,7.561,0,-.427*s)
    for(let j=0;j<19;j++){
      p.box(clapboard,x+s*2.33,y+.311+.117*j,z,.087,.11,6.668)
      p.box(clapboard,x,y+.311+.117*j,front,4.647,.11,.087)
    }
    for(const v of [-1,1])p.box(pine,x+s*2.303,y+1.184,z+v*3.32,.166,2.411,.137)
    const u=x+s*2.381
    for(const v of [-1.416,1.263]){
      p.box(pine,u,y+1.473,z+v,.134,1.126,2.023)
      p.box(amber,u+s*.084,y+1.473,z+v,.034,.945,1.887)
      for(let i=-2;i<=2;i++)p.box(pine,u+s*.115,y+1.473,z+v+.316*i,.041,1.076,.046)
      p.box(pine,u+s*.122,y+1.601,z+v,.07,.051,1.961)
      p.box(snow,u+s*.132,y+.868,z+v,.249,.11,2.146)
    }
    p.box(wood,x+s*.69,y+1.083,z+3.393,1.362,2.174,.127)
    for(let i=0;i<8;i++)p.box(pine,x+s*(.089+.167*i),y+1.119,z+3.458,.027,2.112,.028)
    p.box(pine,x+s*.711,y+1.63,z+3.487,1.302,.749,.052)
    p.box(amber,x+s*.711,y+1.63,z+3.521,1.233,.669,.032)
    for(let i=-1;i<=1;i++)p.box(pine,x+s*.71+.317*i,y+1.63,z+3.55,.032,.677,.051)
    p.post(felt,x+s*.121,y+.851,z+3.531,.024,.343)
  }
  p.box(pine,x,y+2.202,z+3.498,2.952,.139,.198)
  p.post(amber,x,y+2.178,z+3.652,.137,.217)
  p.post(pine,x,y+2.397,z+3.645,.189,.08)
  p.post(pine,x+.963,y+2.977,z-.755,.122,1.538)
  p.post(pine,x+.963,y+4.561,z-.755,.247,.101)
  p.post(snow,x+.963,y+4.668,z-.755,.261,.079)
  w.wall(x,z,4.81,6.846)
  w.shelter(x,z,5.597,7.497,y+2.631)
  // Hand-braided crab pots, stacked timber fish boxes and orange marker floats.
  const float=paint(0xe35531,.11),buoy=new T.SphereGeometry(1,10,7)
  const weave=new T.TorusGeometry(.419,.018,5,17).rotateX(half)
  for(let j=0;j<5;j++){
    const u=x-1.866+(j%2)*.831,v=z+4.371+.798*(j%2),h=y+Math.floor(j/2)*.396
    for(let k=0;k<4;k++)p.place(weave,pine,[u,h+.026+.112*k,v],[1-.128*k,1,1-.128*k])
    for(let i=0;i<16;i++){
      const a=i*PI/8
      p.rod(rope,[u+.421*cos(a),h+.026,v+.421*sin(a)],[u+.25*cos(a+.3),h+.37,v+.25*sin(a+.3)],.008,true)
    }
    p.place(buoy,float,[u+.121,h+.262,v-.061],[.113,.132,.114])
  }
  w.wall(x-1.422,z+4.721,1.477,1.475)
  const crate=(u:number,h:number,v:number)=>{
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        p.box(wood,u+side*.29,h+.066+.106*i,v,.048,.089,.447)
        p.box(wood,u,h+.066+.106*i,v+.247*side,.626,.089,.048)
      }
      for(const d of [-1,1])p.box(wood,u+.247*d,h+.173,v+.204*side,.066,.339,.049)
    }
  }
  // A narrow delivery truck with a high glazed cab is parked off the traffic lane.
  const tx=12.233,tz=-26.422
  const local=new T.Group(),truck=new Stock(local)
  local.position.set(tx,y,tz);local.rotation.y=.119;w.scene.add(local)
  const tyre=new T.TorusGeometry(.194,.068,8,22).rotateY(half)
  const body=paint(0x4c8a91,.28)
  const under=illustrated(160,256,c=>{
    c.clearRect(0,0,160,256)
    c.translate(80,128);c.scale(1,1.88)
    const grad=c.createRadialGradient(0,0,4,0,0,69)
    grad.addColorStop(0,'#111329ee');grad.addColorStop(.541,'#17243bb8')
    grad.addColorStop(.74,'#23325064');grad.addColorStop(1,'#22345100')
    c.fillStyle=grad;c.fillRect(-80,-69,160,138)
  })
  under.transparent=true;under.depthWrite=false;under.polygonOffset=true;under.polygonOffsetFactor=-1
  truck.panel(under,0,.007,0,2.91,4.88,0,-half)
  truck.round(felt,0,.357,0,1.327,.232,3.178,.101)
  truck.round(body,0,.657,.967,1.424,.594,1.218,.147)
  truck.round(glass,0,1.248,.923,1.344,.781,1.047,.133)
  truck.box(body,0,1.025,.416,1.406,1.289,.096)
  truck.box(felt,0,.421,-1.557,1.187,.152,.054)
  truck.round(cream,0,1.671,.897,1.447,.171,1.223,.071)
  truck.round(snow,0,1.795,.884,1.431,.141,1.216,.059)
  truck.round(cream,0,.402,1.555,1.416,.158,.194,.055)
  truck.box(felt,0,.669,1.572,.587,.155,.036)
  for(let i=0;i<4;i++)truck.box(pine,0,.621+i*.032,1.591,.556,.012,.009)
  truck.box(rope,0,.436,1.659,.312,.136,.027)
  const licence=illustrated(264,124,c=>{
    c.fillStyle='#f4be5b';c.fillRect(0,0,264,124);c.fillStyle='#35363c'
    c.font='bold 32px serif';c.fillText('札幌　４８０',132,26)
    c.font='bold 65px monospace';c.fillText('１２-２４',132,82)
  },.11)
  truck.panel(licence,0,.436,1.676,.299,.128)
  truck.panel(licence,0,.436,-1.588,.299,.128,PI)
  truck.box(body,0,.571,-.586,1.431,.144,1.95)
  for(const s of [-1,1]){
    for(const axle of [-.984,1.063]){
      truck.place(tyre,felt,[s*.648,.266,axle])
      truck.rod(felt,[s*.595,.266,axle],[s*.706,.266,axle],.153)
      truck.rod(cream,[s*.708,.266,axle],[s*.727,.266,axle],.108)
      truck.rod(pine,[s*.728,.266,axle],[s*.738,.266,axle],.047)
    }
    truck.box(body,s*.667,1.211,.421,.079,.849,.136)
    truck.rod(body,[s*.679,.911,1.427],[s*.612,1.658,1.373],.051)
    truck.box(cream,s*.469,.695,1.571,.271,.159,.042)
    truck.box(float,s*.612,.695,1.573,.054,.146,.039)
    truck.box(cream,s*.718,.37,.108,.056,.044,1.373)
    truck.box(float,s*.488,.599,-1.59,.198,.087,.029)
    truck.box(body,s*.692,.802,-.624,.059,.344,1.908)
    truck.rod(felt,[s*.684,1.012,1.29],[s*.89,1.199,1.318],.014)
    truck.round(felt,s*.893,1.257,1.313,.115,.153,.059,.019)
    truck.rod(felt,[s*.316-.214,.96,1.453],[s*.316+.18,1.113,1.449],.01)
    truck.box(cream,s*.717,.801,.65,.022,.041,.172)
  }
  truck.box(body,0,.83,-1.565,1.42,.332,.075)
  truck.finish();consolidate(local)
  for(const [u,v,h] of [[-.227,-.293,0],[.28,-.939,0],[.28,-.939,.331]])crate(tx+u,y+.633+h,tz+v)
  w.wall(tx,tz,1.511,3.248,.119)
  for(let i=0;i<5;i++){
    const u=tx-.41+.082*i,v=tz-1.128+.148*i
    p.place(buoy,i%2?cream:float,[u,y+.746,v],[.097,.123,.097])
  }
}

// At the street-facing side broad stairs connect the elevated platform
// with the ploughed lane along the water. Low ramps serve both platform ends.
export function stationAcross(w:World){
  const group=new T.Group(),p=new Stock(group);w.scene.add(group)
  const stone=w.mat('stone',0x847d7d,2,1), snow=w.mat('snow')
  const wood=w.mat('wood',0xa4785b,1,3), trim=paint(0x29484f,.43)
  const mustard=paint(0xecbd61,.06),frost=paint(0xe6eff7)
  const lamp=glow(0xffc375)
  w.light(lamp,3.32,.49)
  const y=level
  for(let i=0;i<44;i++){
    const z=i-7.5
    p.box(stone,9.35,y-.511,z,6.84,.981,.991)
    p.box(snow,9.351,y-.019,z,6.832,.05,1.003)
    p.box(mustard,6.271,y+.02,z,.255,.029,.997)
    for(const v of [-.402,-.201,0,.201,.402])p.post(mustard,6.238,y+.027,z+v,.023,.014)
    if(i%3===0)p.box(trim,5.911,y-.368,z,.047,.717,.084)
    if(i%2===0&&(z<5||z>21)){
      for(const dz of [-1,1])p.post(trim,12.36,y,z+dz,.052,1.032)
      for(const h of [.601,1.01])p.rod(trim,[12.36,y+h,z-1],[12.36,y+h,z+1],.043)
      p.rod(snow,[12.36,y+1.049,z-1],[12.36,y+1.049,z+1],.04)
      w.wall(12.36,z,.084,2)
    }
  }
  const angle=Math.atan(.81/3)
  for(const s of [-1,1]){
    const z=14+s*23.5
    p.box(stone,9.35,y-.792,z,6.841,.567,3.137,0,0,s*angle)
    p.box(snow,9.35,y-.479,z,6.841,.157,3.138,0,0,s*angle)
    for(const x of [6.065,12.46]){
      for(let i=0;i<3;i++)p.post(trim,x,y-.405*i,z+s*(i-1)*1.5,.044,.933)
      p.rod(trim,[x,y+.931,z-s*1.5],[x,y+.122,z+s*1.5],.045)
    }
  }
  for(let i=0;i<5;i++){
    const x=12.911+.283*i
    p.box(stone,x,y-.348-.162*i,13.47,.284,.657,15.94)
    p.box(snow,x,y-.023-.162*i,13.47,.283,.046,15.932)
  }
  w.walk((x,z)=>{
    if(x<5.908||x>14.182||z< -11||z>39)return
    const drop=Math.max(0,Math.min(1,(x-12.76)/1.43),(-8-z)/3,(z-36)/3)
    if(x>12.774&&(z<5.501||z>21.42))return
    return level-.81*drop
  },'snow')
  for(const z of [-6.36,3.52,15.96,25.93,34.72]){
    const x=11.871
    p.post(trim,x,y,z,.062,3.16);p.post(trim,x,y,z,.124,.318)
    p.post(frost,x,y+.39,z,.067,.052)
    p.rod(trim,[x,y+3.027,z],[x-.92,y+3.489,z],.051)
    p.rod(trim,[x-.92,y+3.489,z],[x-1.238,y+3.489,z],.051)
    p.post(trim,x-1.234,y+3.303,z,.137,.124)
    p.post(trim,x-1.234,y+3.264,z,.24,.052)
    p.post(lamp,x-1.234,y+3.116,z,.136,.148)
    p.post(snow,x-1.234,y+3.322,z,.211,.061)
    w.block(x,z,.131)
  }
  for(const z of [1.657,23.54]){
    const x=11.356
    for(const s of [-1,1]){
      p.box(trim,x,y+.191,z+s*.824,.507,.381,.067)
      p.post(trim,x+.252,y,z+s*.824,.042,.859)
    }
    for(let i=0;i<4;i++)p.box(wood,x-.21+i*.139,y+.407,z,.132,.069,2.462)
    for(let i=0;i<3;i++)p.box(wood,x+.25,y+.569+i*.133,z,.068,.128,2.466)
    p.round(snow,x,y+.454,z,.596,.071,2.47,.033)
    p.round(snow,x+.25,y+.915,z,.105,.069,2.464,.033)
    w.seat(x,y+.488,z,-6,y+1.061,z-5,1.87)
  }
  seasideHall(w,p)
  harbourWorkshop(w,p)
  // Tyre lines are subtly imprinted in old snow. A broken edge of icy crust
  // and reflected sky in the two wheel tracks keep the road from looking black.
  const lane=illustrated(192,1024,c=>{
    const rng=random(683)
    c.fillStyle='#d5dae7';c.fillRect(0,0,192,1024)
    for(let i=0;i<1024;i++){
      const t=i*PI/512
      for(const s of [-1,1]){
        const x=94+s*47+7*sin(t)+3*cos(t*2)
        c.fillStyle='#78819627';c.fillRect(x-8,i,16,1)
        c.fillStyle='#3f455933';c.fillRect(x-4,i,9,1)
        c.fillStyle='#f8fcff94';c.fillRect(x+6,i,1,1)
        if(i%4===2)c.fillRect(x-4,i,4,2)
      }
      for(let k=0;k<12;k++){
        c.fillStyle=rng()<.5?'#5198bf20':'#fff5'
        c.fillRect(rng()*192,i,1+rng()*2,1)
      }
    }
  })
  lane.map!.wrapT=T.RepeatWrapping;lane.map!.repeat.y=11
  p.panel(lane,15.431,3.913,0,2.786,255,0,-half)
  for(let i=-22;i<22;i++){
    const z=i*4.63+1.32
    if(abs(z+15)<4.43||abs(z+61)<4.37)continue
    p.box(snow,16.92,3.968,z,.263,.218,4.787)
    if(i%2===0){
      p.post(trim,16.926,3.907,z,.041,.49)
      p.post(mustard,16.926,4.354,z,.048,.082)
    }
  }
  p.finish()
  consolidate(group)
}

const top=10.54
const entrance=22.33
const landing=32.74
const length=landing-entrance
const rise=top-level
const stair=Math.atan2(rise,length)

export function overpass(w:World){
  const g=new T.Group(),p=new Stock(g)
  w.scene.add(g)
  const metal=paint(0x415967,.46,.54),steel=paint(0x769497,.37,.44)
  const white=paint(0xdce2d7,.16),dark=paint(0x374246,.4)
  const hand=w.mat('wood',0xa56847),snow=w.mat('snow')
  const decking=w.mat('wood',0xb59880,4,1)
  const lamp=glow(0xffdd96)
  w.light(lamp,1.42,.61)
  const surface=paint(0xcbdfe1,.12,.186)
  surface.transparent=true;surface.opacity=.079;surface.depthWrite=false
  const left=-5.80,right=8.923
  const width=2.43,edge=width/2
  const rear=landing+width
  const center=(left+right)/2
  const mid=landing+edge
  const run=right-left+width
  const span=Math.hypot(length,rise)
  const halfHeight=(top+level)/2
  const midZ=entrance+length/2
  const roof=top+2.526
  const upstairs=()=>w.player.y>top-.39
  // Each flight is solid below its stringers. The upper passage is a second
  // walking surface above the railway and can only be entered from its stairs.
  for(const x of [left,right]){
    const inner=x===left?x+edge:x-edge
    const outer=x===left?x-edge:x+edge
    const side=x===left?-1:1
    for(let i=0;i<33;i++){
      const y=level+rise*(i+1)/33
      const z=entrance+length*(i+.5)/33
      p.box(decking,x,y-.105,z,width,.215,length/33+.009)
      p.box(white,x,y-.012,z-length/66,.107+width,.024,.061)
      if(i%6===1)w.seat(x+.573*side,y+.031,z,x-.317,level+1.667,15,.712)
    }
    p.box(metal,x,halfHeight-.201,midZ,width,.181,span,0,0,-stair)
    for(const u of [inner,outer]){
      p.box(metal,u,halfHeight-.038,midZ,.18,.281,span+.18,0,0,-stair)
      p.box(white,u,halfHeight+.411,midZ,.086,.748,span+.031,0,0,-stair)
      p.box(surface,u,halfHeight+1.688,midZ,.042,1.595,span+.028,0,0,-stair)
      p.box(metal,u,halfHeight+.91,midZ,.162,.091,span+.11,0,0,-stair)
      p.box(metal,u,halfHeight+2.44,midZ,.172,.132,span+.144,0,0,-stair)
      const rail=u-Math.sign(u-x)*.104
      p.rod(hand,[rail,level+.891,entrance],[rail,top+.891,landing],.049)
      for(let i=0;i<=8;i++){
        const z=entrance+length*i/8,y=level+rise*i/8
        p.box(metal,u,y+1.178,z,.124,2.61,.113)
        if(i%2===0){
          p.box(steel,u,(level+y)/2-.067,z,.179,y-level+.122,.187)
          p.box(metal,u,level+.171,z,.28,.351,.281)
          p.box(white,u,y-.216,z,.19,.069,.215)
        }
      }
      w.wall(u,midZ,.154,length)
    }
    // Snow folded over both gutters of the sloping roof.
    p.box(steel,x,halfHeight+2.511,midZ,width+.36,.171,span+.25,0,0,-stair)
    p.box(snow,x,halfHeight+2.633,midZ,width+.389,.107,span+.224,0,0,-stair)
    for(let i=0;i<9;i++){
      const z=entrance+length*(i+.5)/9
      const h=level+rise*(i+.5)/9
      w.shelter(x,z,width+.207,length/9+.012,h+2.48)
      if(i%3===0){
        p.box(metal,x,h+2.379,z,width+.088,.094,.131)
        p.box(lamp,x,h+2.296,z,.84,.064,.101)
      }
    }
    for(const z of [landing,rear]){
      p.box(metal,x,top-.209,z,width+.161,.371,.184)
      for(const u of [outer,inner]){
        p.box(steel,u,(level+top)/2,z,.216,rise,.212)
        p.box(metal,u,level+.214,z,.326,.44,.317)
        p.rod(metal,[u,top-1.57,z],[x,top-.231,z],.068)
      }
    }
    p.box(white,outer,top+.462,mid,.134,.919,width)
    p.box(surface,outer,top+1.717,mid,.037,1.558,width)
    for(const z of [landing,mid,rear])p.box(metal,outer,top+1.217,z,.145,2.622,.146)
    for(const h of [.91,2.434])p.box(metal,outer,top+h,mid,.196,.133,width)
    w.wall(outer,mid,.141,width)
    // The underside is screened off along this end of the platform.
    w.wall(x,mid,width,width,0,()=>!upstairs())
    w.walk((u,v)=>{
      if(abs(x-u)>edge||v<entrance||v>rear)return
      if(v>landing+.061&&!upstairs())return
      return Math.min(top,level+(v-entrance)*rise/length+.064)
    },'wood')
  }
  // A narrow bench rests against the inland window wall of the bridge.
  for(const dx of [-1.14,1.14])p.box(metal,center+dx,top+.218,rear-.318,.068,.447,.48)
  for(let i=0;i<5;i++)p.box(hand,center,top+.446,rear-.532+i*.103,2.751,.061,.094)
  w.seat(center,top+.496,rear-.332,1.85,6.56,7.616,1.391)
  p.box(steel,center,top-.162,mid,run+.16,.244,width+.114)
  for(let i=0;i<11;i++)p.box(decking,center,top-.042,landing+width*(i+.5)/11,run,.084,width/11-.009)
  for(const z of [landing,rear]){
    const d=z===rear?run:run-2*width
    p.box(metal,center,top-.234,z,run+.089,.436,.147)
    p.box(white,center,top+.464,z,d,.963,.104)
    p.box(surface,center,top+1.712,z,d,1.544,.04)
    p.box(steel,center,top+.947,z,d,.083,.119)
    p.box(metal,center,top+2.449,z,d,.125,.156)
    p.box(hand,center,top+.984,z+Math.sign(mid-z)*.096,d,.047,.081)
    const count=z===rear?13:9
    for(let i=0;i<=count;i++){
      const x=center+d*(i/count-.5)
      p.box(metal,x,top+1.26,z,.088,2.584,.118)
      if(i<count){
        p.box(steel,x+d/count*.5,top+.472,z,.064,.853,.112)
        p.box(steel,x,top-.193,z,.12,.428,.177)
      }
    }
    w.wall(center,z,d,.155,0,upstairs)
  }
  p.box(steel,center,roof,mid,run+.46,.117,width+.54)
  p.box(snow,center,roof+.115,mid,run+.493,.162,width+.569)
  for(let i=-3;i<=3;i++){
    const x=center+i*run/7
    p.box(white,x,roof-.089,mid,.135,.123,width+.274)
    p.box(lamp,x,roof-.198,mid,.099,.085,1.08)
  }
  w.walk((x,z)=>upstairs()&&abs(x-center)<run/2&&z>=landing&&z<=rear?top:undefined,'wood')
  w.shelter(center,mid,run+.46,width+.54,roof)
  p.finish()
  consolidate(g)
}
