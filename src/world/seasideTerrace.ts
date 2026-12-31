import * as T from 'three'
import type {World} from '../engine/World'
import {Craft,lamp} from './craft'
import {illustrated} from './railKit'
import {bistro,plant,awningGlass,hangingFlag} from './seasideVillage'
import {surfboard} from './seasideGarage'

const {abs,PI,cos,sin}=Math
const vanilla=0xfff5d9,ink=0x284052,teal=0x338e94,coral=0xeb6b4b

/** Deck follows the top of the retaining wall; a beam grid below reaches the sand. */
export function teaDeck(w:World,grade:number){
  const h=grade+.152
  const c=new Craft(w,20.999,h,-14.552,PI/2)
  const timber=w.mat('wood',0xd49e70,2,1),frame=w.mat('wood',0x855640),paper=lamp(w,2)
  for(let i=0;i<45;i++)c.box(i%4?timber:0xce9968,0,-.079,-3.358+i*.153,13.527,.157,.146)
  for(let i=-3;i<=3;i++){
    const x=i*2.163
    c.box(frame,x,-.277,0,.163,.259,6.879)
    for(const z of [-3.14,.47,3.141])c.column(frame,x,-1.774,z,.105,3.19)
    if(i===3)continue
    c.beam(frame,[x,-2.787,3.141],[x+2.163,-.272,3.141],.159,.191)
  }
  w.walk((x,z)=>x>17.511&&x<24.46&&abs(z+14.552)<6.77?h:undefined,'wood')
  // Two service counters leave a passage between the café and the rental racks.
  const glass=awningGlass(w,true)
  for(const s of [-1,1]){
    const u=s*3.893
    c.box(teal,u,1.178,-1.743,3.95,2.331,2.596)
    c.box(vanilla,u,2.414,-1.743,4.079,.186,2.821)
    c.box(timber,u,1.059,-1.752,4.046,2.105,2.638)
    for(let i=0;i<14;i++)c.box(0xb77942,u+i*.279-1.815,.441,-.401,.257,.819,.051)
    for(const side of [-1,1]){
      const f=-1.743+side*1.323
      c.box(ink,u,1.552,f,3.759,1.411,.058)
      for(let i=0;i<4;i++)c.box(glass,u+i*.878-1.318,1.556,f+side*.037,.839,1.259,.028)
      c.box(frame,u,.916,f+side*.156,3.864,.123,.498)
      for(let i=0;i<9;i++){
        const a=u-1.639+i*.412
        c.box(i%2?vanilla:s===1?teal:coral,a,2.622,f+side*.537,.414,.067,1.283,[side*.264,0,0])
        c.box(i%2?vanilla:s===1?teal:coral,a,2.378,f+side*1.131,.414,.191,.037)
      }
      for(let j=0;j<4;j++){
        const px=u+.964-j*.191
        c.column([0xffb340,0xc13b36,0x60baba,0xfceb95][j],px,1.103,f+side*.247,.073,.254,1.19)
        c.column(vanilla,px,1.244,f+side*.247,.091,.035)
        c.column(teal,px,1.303,f+side*.247,.009,.141)
      }
    }
    c.box(ink,u,2.943,-1.743,4.139,.148,3.373)
    for(const side of [-1,1]){
      c.box(ink,u+2.044*side,1.461,-1.741,.079,1.374,1.826)
      c.box(glass,u+2.093*side,1.461,-1.741,.037,1.246,1.705)
      c.box(vanilla,u+2.117*side,1.461,-1.741,.038,1.249,.047)
      c.box(vanilla,u+2.117*side,1.86,-1.741,.039,.05,1.709)
      c.box(frame,u+2.149*side,.739,-1.741,.367,.079,2.091)
      for(const edge of [-1,1])c.box(teal,u+2.044*side,1.35,-1.741+1.309*edge,.097,2.689,.103)
    }
    c.box(vanilla,u,3.038,-1.743,4.22,.073,3.446)
    for(const d of [-1,1]){
      const on=u+d*1.92
      c.column(teal,on,1.543,-1.743,.074,3.083)
      c.box(teal,on,3.41,-1.723,.089,.868,.122)
    }
    const title=illustrated(768,128,d=>{
      d.fillStyle=s===1?'#256b76':'#a7442c';d.fillRect(0,0,768,128)
      d.strokeStyle='#fff4d2';d.lineWidth=3;d.strokeRect(7,7,754,114)
      d.fillStyle='#fffae0';d.font='bold 58px serif';d.fillText(s===1?'貸しボード   /   SURF RENTAL':'海の家    ゆうなぎ   /   CAFÉ',384,65)
    },.25)
    c.box(teal,u,3.583,-1.723,4.147,.722,.127)
    for(const d of [-1,1])c.add('rental-sign',()=>new T.PlaneGeometry(),title,[u,3.583,-1.723+d*.068],[4.04,.663,1],[0,d===1?0:PI,0])
    w.shelter(19.251,-14.552-u,4.882,4.08,h+2.536)
    w.wall(19.251,-14.552-u,3.421,4.038)
    for(const k of [-1,1]){
      c.box(frame,k*6.583,.476,s*2.313,.101,.946,.098)
      c.box(frame,k*6.583,.924,s*2.313,.088,.1,2.11)
      c.box(frame,k*6.583,.467,s*2.313,.046,.05,2.11)
      w.wall(20.999+s*2.313,-14.552-k*6.583,2.11,.12)
    }
  }
  for(let j=0;j<4;j++)surfboard(c,4.591+j*.557,1.163,.498,j)
  w.wall(21.495,-19.81,.53,2.216)
  hangingFlag(w,17.825,-20.946,'波乗り','#178798')
  plant(c,-6.114,.04,-1.738,.941)
  plant(c,-6.247,.04,-2.413,.782)
  for(const u of [-4.597,-1.714,1.445])bistro(c,u,0,1.723)
  for(const u of [-6.042,3.133,6.027])plant(c,u,0,2.91,1.131)
  for(let j=0;j<39;j++)c.box(timber,-6.423+.337*j,.868,3.268,.316,.087,.396)
  for(let j=-4;j<=4;j++){
    c.box(frame,j*1.604,.401,3.226,.106,.826,.117)
    c.box(frame,j*1.604,.471,3.226,1.621,.057,.058)
  }
  w.wall(24.22,-14.552,.206,13.16)
  for(let j=0;j<3;j++){
    const u=-4.179+j*4.044
    c.column(teal,u,1.443,2.789,.052,2.882)
    c.column(teal,u,1.443,-.467,.052,2.882)
    c.box(frame,u,2.903,1.163,.134,.136,3.489)
  }
  const linen=w.mat('paper').clone();linen.side=T.DoubleSide;linen.userData.wind=.082
  for(let i=0;i<20;i++){
    c.add('billowing-canopy',()=>{
      const g=new T.PlaneGeometry(1,1,4,10).rotateX(-PI/2)
      const p=g.attributes.position
      for(let j=0;j<p.count;j++)p.setY(j,-.299*cos(p.getZ(j)*PI)+.024*cos(p.getX(j)*PI*2))
      g.computeVertexNormals();return g
    },linen,[-4.13+i*.421,2.871,1.162],[.423,1,3.267],undefined,i%2?0xffefd4:0xeca365)
  }
  w.shelter(22.161,-14.418,3.286,8.41,h+2.632)
  for(let i=0;i<24;i++){
    const u=-4.178+i*.334,a=2.666+.172*cos(i*PI/6)
    c.beam(ink,[u,a,2.836],[u+.334,2.666+.172*cos((i+1)*PI/6),2.836],.021)
    c.column(ink,u,a-.042,2.836,.024,.079)
    c.add('festoon-light',()=>new T.SphereGeometry(1,8,6),paper,[u,a-.103,2.836],[.044,.067,.044])
  }
  w.interact(20.919,h+1.073,-11.273,'点一杯柚子苏打',()=>{
    w.sound('can',20.919,h+.941,-11.273)
    w.notify('一颗冰块沉下去，杯壁冒出细小的气泡。')
    bubbles.visible=true;start=w.time
  },1.517)
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(.011,6,4),w.mat('plain',0xffffe5),26)
  let start=-5
  bubbles.position.set(20.835,h+1.25,-11.313)
  bubbles.frustumCulled=false;w.scene.add(bubbles)
  const m=new T.Matrix4()
  w.tick(t=>{
    const age=t-start
    bubbles.visible=age<2.43
    if(!bubbles.visible)return
    for(let i=0;i<26;i++){
      const u=(age*.73+i*.427)%1
      m.makeScale(1-u,1-u,1-u)
      m.setPosition(cos(i*2.4+age)*(.08+u*.147),u*.633,sin(i*2.4+age)*(.11+.16*u))
      bubbles.setMatrixAt(i,m)
    }
    bubbles.instanceMatrix.needsUpdate=true
  })
}

export function volleyball(w:World){
  const x=25.461,z=-46.798,h=w.floor(x,z)
  const c=new Craft(w,x,h,z)
  for(const side of [-1,1]){
    c.column(ink,side*3.382,1.286,0,.059,2.661)
    c.column(coral,side*3.382,1.093,0,.101,2.166)
    c.column(vanilla,side*3.382,2.511,0,.069,.151)
    c.box(0x2573a8,side*3.038,.023,0,.047,.022,11.749)
    c.box(0x2573a8,0,.023,side*5.864,6.084,.022,.047)
    w.block(x+side*3.382,z,.106)
  }
  const net=illustrated(1024,192,d=>{
    d.strokeStyle='#26374d';d.lineWidth=2;d.beginPath()
    for(let i=0;i<65;i++){d.moveTo(i*16,0);d.lineTo(i*16,192)}
    for(let j=0;j<13;j++){d.moveTo(0,j*16);d.lineTo(1024,j*16)}
    d.stroke();d.fillStyle='#fffbe4';d.fillRect(0,0,1024,14);d.fillRect(0,182,1024,10)
  })
  net.side=T.DoubleSide;net.alphaTest=.29;net.userData.wind=-.032
  c.add('volleyball-net',()=>{
    const g=new T.PlaneGeometry(6.769,1.122,28,6)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-.13*cos(p.getX(i)*.465))
    return g
  },net,[0,1.876,0],[1,1,1])
  w.wall(x,z,6.768,.02)
  const ball=new T.Group();w.scene.add(ball)
  for(let i=0;i<6;i++){
    const g=new T.SphereGeometry(.139,9,16,i*PI/3,PI/3)
    const p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const a=p.getY(j)*5.637
      p.setXYZ(j,p.getX(j)*cos(a)-p.getZ(j)*sin(a),p.getY(j),p.getX(j)*sin(a)+p.getZ(j)*cos(a))
    }
    g.computeVertexNormals()
    const patch=new T.Mesh(g,w.mat('plain',[0xffbc26,0x208bb3,0xfff7d8][i%3]))
    patch.castShadow=true;ball.add(patch)
  }
  let flight=-3,side=1
  ball.position.set(x-.68,h+.14,z+3.884)
  const hit=w.interact(x-.68,h+.19,z+3.884,'发一记沙滩排球',()=>{
    if(w.time-flight<2.372)return
    flight=w.time
    side*=-1
  },2.309)
  w.tick(t=>{
    const age=t-flight
    if(age>2.49)return
    const u=Math.min(1,age/1.671)
    const bounce=age-1.671
    const up=age<1.671?13.69*u*(1-u):.403*abs(sin(bounce*7.685))*Math.max(0,1-bounce*1.23)
    ball.position.set(x-(2*u-1)*.68*side,h+.14+up,z+3.884*(2*u-1)*side)
    ball.rotation.set(age*3.121,age*5.472,age*2.771)
    hit.copy(ball.position)
  })
}
