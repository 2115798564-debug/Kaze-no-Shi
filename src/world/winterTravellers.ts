import * as T from 'three'
import {canvas} from '../engine/Textures'
import type {World} from '../engine/World'
import {Enamel} from './visitors'
import type {XYZ} from './railKit'

const {sin,cos,PI}=Math
const cream=0xf6e3c5,skin=0xedb692,hair=0x413239,leather=0x5c3632,black=0x292635
const color=(v:number,t:number)=>new T.Color(v).multiplyScalar(t).getHex()

function umbrella(w:World,chest:T.Group,colour:number) {
  // Raise the folded umbrella away from the face, then extend its curved ribs.
  const handle=new T.Group()
  handle.position.set(.186,.319,.248)
  chest.add(handle)
  const metal=new Enamel()
  metal.rod(0x463b37,[0,-.105,0],[0,.217,0],.017)
  metal.rod(0x6a676b,[0,.201,0],[0,.987,0],.007)
  metal.rod(0x2c343a,[0,.954,0],[0,1.013,0],.012)
  metal.model(w,handle)
  const panels=new Enamel()
  for(let i=0;i<10;i++){
    const sheet=new T.PlaneGeometry(1,1,6,6)
    const pos=sheet.attributes.position
    const radius=(t:number)=>.539*t
    const sag=(t:number)=>-.25*t**1.97
    for(let k=0;k<pos.count;k++){
      const u=pos.getX(k)+.5,v=pos.getY(k)+.5
      const a=(i+u)*PI*.2
      const r=radius(v)-.016*sin(u*PI)*v**4
      pos.setXYZ(k,r*cos(a),sag(v)+.021*sin(u*PI)*v,r*sin(a))
    }
    sheet.computeVertexNormals()
    panels.put(sheet,i%2?colour:color(colour,.84),[0,0,0])
    const at=(t:number):XYZ=>[radius(t)*cos(i*PI*.2),sag(t)-.005,radius(t)*sin(i*PI*.2)]
    for(let j=0;j<6;j++)panels.rod(black,at(j/6),at((j+1)/6),.003)
    panels.rod(0xb8b6ad,[0,-.171,0],at(.55),.0023)
    panels.smooth(black,at(1),.007,.009,.007)
  }
  const cover=panels.model(w,handle)
  cover.position.y=.945
  return (t:number)=>{
    const rain=w.weather.rain
    const lift=T.MathUtils.smoothstep(rain,.06,.579)
    const open=T.MathUtils.smoothstep(rain,.596,.932)
    handle.rotation.x=2.897-(3.087*lift)+.033*cos(1.66*t)
    handle.rotation.z=.03+.043*sin(t*.52)
    cover.scale.set(.092+.908*open,2.67-open*1.67,.092+.908*open)
  }
}

// A felt coat and ribbed cap, wind-swept fringe, boots and a leather satchel.
// Scale from the hips so the hem can clear both knees during a stride.
function traveller(w:World,coat:number,wool:number,long:boolean,cup:boolean){
  const person=new T.Group(),chest=new T.Group()
  person.add(chest);w.scene.add(person)
  const body=new Enamel()
  body.lathe(coat,[0,0,0],[[0,-.172],[.242,-.17],[.238,-.143],[.193,.076],[.164,.197],[.194,.374],[.209,.451],[.184,.483],[.092,.525],[0,.53]],.727,undefined,22)
  body.lathe(color(coat,.62),[0,0,0],[[.24,-.156],[.238,-.142]],.734)
  body.lathe(skin,[0,.49,0],[[.057,0],[.055,.14]],.92)
  for(const s of [-1,1]){
    body.rod(color(coat,.78),[.121*s,.047,.116],[.17*s,.126,.063],.016)
    body.rod(color(coat,1.24),[.105*s,.487,.096],[.002*s,.324,.137],.026)
  }
  for(let i=0;i<5;i++){
    const v=-.085+i*.104
    const depth=[.165,.151,.134,.129,.146][i]
    body.rod(leather,[.032,v,depth-.016],[.032,v,depth+.006],.013)
    body.rod(0xd1a465,[.032,v,depth+.006],[.032,v,depth+.009],.007)
  }
  body.box(0x875035,[-.226,.037,-.059],[.147,.242,.295],undefined,.042)
  body.box(leather,[-.282,.078,-.056],[.061,.131,.303],undefined,.029)
  body.box(0xc38a40,[-.319,.014,-.036],[.013,.051,.041])
  for(const s of [-1,1]){
    body.rod(leather,[-.25,.129,.113*s],[-.088,.314,.152*s],.015)
    body.rod(leather,[-.088,.314,.152*s],[.035,.399,.162*s],.015)
    body.rod(leather,[.035,.399,.162*s],[.146,.48,.114*s],.015)
    body.rod(leather,[.146,.48,.114*s],[.137,.51,0],.016)
  }
  body.lathe(wool,[0,.486,0],[[.115,-.039],[.15,-.033],[.143,.025],[.126,.083],[.083,.103]],.965,[.055,.004,-.084])
  body.ring(color(wool,.82),[0,.526,0],.134,.011,[1.56,.048,0])
  body.ring(color(wool,1.21),[0,.49,0],.135,.016,[1.56,-.113,0])
  body.box(wool,[-.109,.405,-.11],[.106,.316,.05],[.066,.114,-.177],.017)
  for(let i=0;i<9;i++)body.rod(wool,[-.179+.011*i,.253,-.127],[-.184+.011*i,.221+.017*sin(i),-.137],.0034)
  body.model(w,chest)

  const face=new Enamel()
  face.lathe(skin,[0,0,.01],[[0,-.128],[.051,-.116],[.082,-.081],[.1,-.034],[.106,.028],[.092,.078],[.037,.11],[0,.123]],1.042,undefined,18)
  face.smooth(hair,[0,.036,-.027],.116,.116,.113)
  if(long){
    face.smooth(hair,[0,-.075,-.116],.11,.178,.064,[.266,.01,.04])
    for(const s of [-1,1])face.smooth(hair,[s*.103,-.076,-.009],.03,.148,.064,[.132,-.028,.041*s])
  }
  for(const s of [-1,1]){
    face.smooth(hair,[s*.047,.052,.064],.052,.029,.046,[.132,.16,.454*s])
    face.smooth(skin,[s*.102,-.015,.002],.018,.031,.014)
    face.smooth(hair,[s*.041,-.019,.109],.008,.013,.006)
    face.smooth(cream,[s*.04,-.014,.114],.0026,.0026,.0015)
    face.rod(hair,[s*.023,.009,.12],[s*.057,.011,.105],.003)
    face.smooth(0xe59280,[s*.058,-.049,.084],.022,.009,.004,[0,s*.58,0])
  }
  face.smooth(0xdca081,[0,-.046,.109],.009,.014,.011)
  for(const s of [-1,1])face.rod(0x994b4b,[.024*s,-.076,.098],[0,-.082,.101],.0033)
  const knit=long?cream:wool
  face.lathe(knit,[0,.049,0],[[.121,-.019],[.133,-.009],[.131,.052],[.085,.103],[.044,.12],[0,.124]],1.07,[-.11,.016,.093],22)
  face.ring(color(knit,.81),[0,.057,0],.125,.014,[1.502,.123,.021])
  for(let i=0;i<24;i++){
    const a=i*PI/12
    const h=.056+.013*sin(a)+.011*cos(a)
    face.rod(color(knit,.927),[.127*cos(a),h-.019,.134*sin(a)],[.125*cos(a),h+.021,.13*sin(a)],.0046)
  }
  if(long)face.smooth(knit,[-.016,.178,-.019],.036,.042,.039)
  const head=face.model(w,chest)
  head.position.set(0,.666,.027)

  const pants=long?0x393243:0x273847
  const limbs=[-1,1].map(s=>{
    const leg=new Enamel(),knee=new Enamel()
    leg.rod(pants,[0,.021,0],[0,-.414,0],.096,.071,12)
    leg.smooth(pants,[0,-.399,0],.071,.073,.071)
    const thigh=leg.model(w,person)
    knee.rod(pants,[0,0,0],[0,-.341,0],.07,.054,11)
    knee.rod(leather,[0,-.264,0],[0,-.435,0],.073,.06,12)
    knee.rod(long?cream:black,[0,-.253,0],[0,-.282,0],.076,.075,12)
    knee.smooth(leather,[0,-.421,.049],.061,.058,.124)
    knee.box(black,[0,-.459,.045],[.123,.028,.236],undefined,.012)
    const shin=knee.model(w,thigh);shin.position.y=-.412
    const arm=new Enamel()
    const hand:XYZ=cup?[-.151*s,-.081,.247]:s>0?[-.011,-.113,.248]:[-.006*s,-.526,.091]
    const elbow:XYZ=cup||s>0?[s*.031,-.268,.094]:[s*.039,-.277,-.014]
    arm.smooth(coat,[0,0,0],.083,.085,.083)
    arm.rod(coat,[0,.011,0],elbow,.082,.075,12)
    arm.smooth(coat,elbow,.08,.079,.081)
    arm.rod(coat,elbow,hand,.079,.057,12)
    const cuff=(v:number):XYZ=>[0,1,2].map(i=>elbow[i]*(1-v)+hand[i]*v) as XYZ
    arm.rod(color(coat,.71),cuff(.729),cuff(.818),.067,.064,12)
    arm.smooth(black,hand,.054,.053,.063)
    const sleeve=arm.model(w,chest)
    sleeve.position.set(.197*s,.432,0)
    return {s,thigh,shin,sleeve}
  })
  const steam=new T.Vector3(0,.47,.254)
  if(cup){
    const drink=new Enamel()
    drink.lathe(0xad472d,[0,.276,.254],[[.041,0],[.052,.134],[.051,.149]],1)
    drink.lathe(cream,[0,.276,.254],[[.046,.041],[.051,.079]],1)
    drink.rod(cream,[0,.41,.254],[0,.422,.254],.056)
    drink.rod(black,[0,.422,.254],[0,.434,.254],.051,.044)
    drink.model(w,chest)
  }
  const shelter=cup?null:umbrella(w,chest,long?0x456c83:0xb95e30)
  let pulse=-1
  const update=(t:number,amount:number)=>{
    shelter?.(t)
    const stride=sin(t*4.381)
    const height=.884+.031*Math.abs(stride)*amount
    chest.position.y=height+.006*sin(t*1.7)
    chest.rotation.y=.093*amount*stride
    chest.rotation.z=.014*cos(t*1.8)
    head.rotation.x=.023+.054*sin(t*1.643)+(cup?.124*(.5+.5*sin(t*.641)):0)
    head.rotation.y=.307*sin(t*.532)+.138*cos(t*.362)
    for(const {s,thigh,shin,sleeve} of limbs){
      thigh.position.set(s*.091,height-.009,0)
      thigh.rotation.x=-s*stride*.392*amount-.043
      thigh.rotation.z=s*.047
      shin.rotation.x=.087+.462*Math.max(0,-s*cos(t*4.381))*amount
      if(!cup&&s<0)sleeve.rotation.x=.267*amount*s*stride-.036
    }
    if(cup&&t>pulse&&w.player.distanceToSquared(person.position)<21*21){
      pulse=t+1.08
      steam.set(0,.44,.254)
      chest.localToWorld(steam)
      w.burst(steam.x,steam.y,steam.z,'steam')
    }
  }
  return {person,update}
}

export function winterTravellers(w:World){
  const tea=traveller(w,0xc49362,0xaf2a27,true,true)
  tea.person.scale.setScalar(.962)
  tea.person.position.set(-4.075,4.729,6.921)
  tea.person.rotation.y=2.217
  w.block(-4.075,6.921,.161)
  const shade=canvas(96)
  const grad=shade.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'#12112c9e');grad.addColorStop(.59,'#292b583f');grad.addColorStop(1,'#29275800')
  shade.fillStyle=grad;shade.fillRect(0,0,96,96)
  const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade.canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1.1})
  const patch=new T.PlaneGeometry(.978,.661).rotateX(-PI/2)
  const visitor=traveller(w,0x3b5369,0xc19c64,false,false)
  visitor.person.position.set(8.59,4.717,-4.819)
  visitor.person.rotation.y=-2.06
  w.block(8.59,-4.819,.163)
  const walker=traveller(w,0x943931,0xe3dec7,true,false)
  walker.person.scale.setScalar(.923)
  walker.person.position.set(7.6,4.718,11)
  visitor.person.add(new T.Mesh(patch,contact));walker.person.add(new T.Mesh(patch,contact))
  const commuters=[tea,visitor,walker]
  let last=-1
  w.tick(t=>{
    if(t-last<.021)return
    last=t
    for(const {person} of commuters)person.visible=w.player.distanceToSquared(person.position)<68*68
    if(tea.person.visible)tea.update(t,0)
    if(visitor.person.visible)visitor.update(t+7.33,0)
    const phase=t*.076+.537
    const z=13.199+13.262*sin(phase)
    walker.person.position.z=z
    walker.person.position.x=7.016+.203*cos(phase)
    walker.person.rotation.y=Math.atan2(-.203*sin(phase),13.262*cos(phase))
    if(walker.person.visible)walker.update(t,Math.abs(cos(phase)))
  })
}
