import * as T from 'three'
import type {World} from '../engine/World'
import { railway,utilityLine } from '../world/rail'
import { Stock,paint,glow,illustrated,type XYZ } from '../world/railKit'
import { finishCraft } from '../world/craft'
import { summerVisitors } from '../world/visitors'
import { summerMarket, openLane, garden } from '../world/seasideVillage'
import { asphalt, enodenGlass, laneFlowers } from '../world/seasideStreet'
import { seafront } from '../world/seasideBeach'
import {coastalDrive,west} from '../world/seasideDrive'
import {schoolHill} from '../world/seasideHill'
import {teaDeck,volleyball} from '../world/seasideTerrace'
import {seaWash} from '../world/seasideTide'
import {shonanSkyline} from '../world/seasideSkyline'

const {sin,cos,abs,PI,hypot}=Math
const {smoothstep:smooth,lerp}=T.MathUtils
const east=PI/2
const grade=3.31
const pierZ=-27
const shore=(z:number)=>34+2.94*sin(z*.052)+.93*sin(z*.145)
const roadTop=(x:number)=>grade+smooth(-x,3.8,76)*16.48+smooth(-x,79,139)*6.2
const terraces=[[-17.28,-8.76,4.14],[-9.38,-9.15,2.8],[-21.976,8.61,4.18],[-12.83,5.62,2.32]]

function land(x:number,z:number) {
  if(x>5) {
    const s=shore(z), slope=smooth(x,14,s)
    const bank=grade+(sin(z*1.29+x*.96)*.037+.096*sin(z*.48+x*.37)-grade+.058)*slope
    const tidal=.012+.014*sin(z*.887)+.065*(s-x)-.327*Math.max(0,x-s)
    const y=lerp(tidal,bank,smooth(s-x,2.35,5.175))
    const court=(1-smooth(abs(x-25.461),4.43,6.18))*(1-smooth(abs(z+46.798),6.99,10.43))
    return lerp(y,.679,court)
  }
  const dunes=sin(x*.085+z*.145)*1.07+cos(x*.141-z*.127)*.92+sin(z*.41+x*.29)*.164
  const hills=smooth(-x,7,67)*smooth(abs(z),5,35)
  let h=roadTop(x)+(dunes+smooth(abs(z),33,130)*8.57)*hills*smooth(abs(z-west),4,18)
  // Terraces carved into the hillside behind the sloping shopfront steps.
  if(x< -4&&x> -28&&abs(z)<15)for(const [a,b,r] of terraces){
    const blend=(1-smooth(abs(x-a),r,r+.72))*(1-smooth(abs(z-b),b===5.62?1.32:3.71,b===5.62?2.3:5.27))
    h=lerp(h,roadTop(a),blend)
  }
  return h
}

// Beach sand continues beneath the sea. Inland grass and asphalt share the same grade samples.
function ribbon(w:World,x0:number,x1:number,z0:number,z1:number,y:(x:number,z:number)=>number,
                mat:T.Material,subX:number,subZ:number,road=false) {
  const g=new T.PlaneGeometry(x1-x0,z1-z0,subX,subZ).rotateX(-east)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+(x1+x0)*.5,z=p.getZ(i)+(z1+z0)*.5
    p.setXYZ(i,x,y(x,z),z)
    if(road)g.attributes.uv.setXY(i,(z-z0)/(z1-z0),(x-x0)/(x1-x0))
  }
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;w.scene.add(mesh)
}

function gradeRoad(w:World,p:Stock) {
  const grass=w.mat('grass',0xe0e7a7,31,61)
  const stone=w.mat('stone',0xefede2,1,4)
  const curb=w.mat('stone',0xe8e3d7,1,1),stripe=paint(0xe7b15f)
  const iron=paint(0x515961,.63)
  const white=paint(0xf0e9cf,.4)
  const top=(x:number)=>roadTop(x)+.096
  ribbon(w,-166,-4,-166,166,(x,z)=>land(x,z)+.027,grass,162,332)
  ribbon(w,-165,-2.355,-2.924,2.924,top,w.mat('road',0xf0ede8,1,27),220,2,true)
  for(let k=0;k<78;k++) {
    const x=-5.34-k*2.01,b=top(x),pitch=Math.atan2(top(x+1)-top(x-1),2)
    for(const side of [-1,1]){
      p.box(curb,x,b+.019,side*3.064,2.01,.172,.263,0,pitch)
      if(k%2===0){
        const u=x-.39
        p.box(iron,u,top(u)+.009,side*2.782,.556,.018,.224,0,pitch)
        for(let j=0;j<6;j++)p.box(curb,u-.221+.086*j,top(u-.221+.086*j)+.018,side*2.782,.021,.014,.209,0,pitch)
      }
    }
    if(k%2===0&&k>2)p.box(stripe,x,b+.022,0,1.34,.02,.071,0,pitch)
  }
  p.box(white,-5.221,top(-5.221)+.021,-1.319,.349,.019,2.418)
  const stop=illustrated(192,512,c=>{
    c.clearRect(0,0,192,512);c.fillStyle='#f8f4dc';c.font='bold 137px sans-serif'
    ;['止','ま','れ'].forEach((t,i)=>c.fillText(t,96,82+i*169))
  },.11)
  stop.alphaTest=.48
  ribbon(w,-10.58,-6.73,-2.191,-.63,x=>top(x)+.022,stop,10,1,true)
  const street:XYZ[]=[]
  for(let i=0;i<8;i++){
    const x=-7.69-i*19.42
    street.push([x,roadTop(x),-3.56])
  }
  utilityLine(w,street,7.23)
  for(const side of [-1,1]){
    for(let i=0;i<49;i++){
      const x=-6.976-i*2.62
      if(openLane(x,side))continue
      const z=side*3.79
      const y=land(x,z)
      const slope=Math.atan2(roadTop(x+1.31)-roadTop(x-1.31),2.62)
      p.box(stone,x,y+.294,z,2.665,.746,.37,0,slope)
      p.box(curb,x,y+.705,z,2.64,.102,.411,0,slope)
      w.wall(x,z,2.62,.366)
      if(i<4) {
        p.post(white,x,y,z-.44*side,.052,1.014)
        p.box(white,x,y+.843,z-.48*side,2.689,.177,.081,0,slope)
        p.box(stripe,x,y+.861,z-.531*side,.09,.067,.025,0,slope)
      }
    }
  }
  w.walk((x,z)=>x< -4.1?land(x,z)+.031:undefined,'grass')
  w.walk((x,z)=>x< -2.35&&abs(z)<3.254?top(x):undefined,'road')
  asphalt(w,top)
}

function directionSign(w:World,p:Stock,x:number,z:number) {
  const y=roadTop(x)
  const blue=paint(0x235aa4,.26),white=paint(0xd3d5ca,.36),silver=paint(0xa5acb1,.74)
  const face=illustrated(1024,560,c=>{
    c.fillStyle='#155b9b';c.fillRect(0,0,1024,560);c.lineWidth=12;c.strokeStyle='#fff8de'
    c.strokeRect(17,17,990,526)
    c.fillStyle='#fff8de'
    c.font='bold 96px sans-serif';c.fillText('七里ヶ浜',500,109)
    c.font='48px sans-serif';c.fillText('Shichirigahama',500,193)
    c.font='bold 78px sans-serif';c.fillText('鎌 倉',206,348);c.fillText('江の島',794,348)
    c.font='43px sans-serif';c.fillText('Kamakura',206,432);c.fillText('Enoshima',794,432)
    c.beginPath();c.moveTo(524,487);c.lineTo(524,298);c.lineTo(364,298);c.moveTo(524,298);c.lineTo(663,298);c.stroke()
    c.beginPath();c.moveTo(399,265);c.lineTo(363,298);c.lineTo(399,331);c.moveTo(628,265);c.lineTo(664,298);c.lineTo(628,331);c.stroke()
  },.178)
  p.post(silver,x,y,z,.073,3.6)
  p.post(white,x,y,z,.113,.424)
  p.round(blue,x,y+3.46,z,.169,1.209,2.221,.068)
  p.panel(face,x-.088,y+3.46,z,2.166,1.164,-east)
  for(const off of [-.431,.39])p.box(silver,x+.098,y+3.46+off,z,.046,.046,1.856)
  w.block(x,z,.126)
}

function roadMirror(w:World,p:Stock,x:number,z:number) {
  const y=roadTop(x)
  const orange=paint(0xe86624,.21),steel=paint(0x6a7275,.7)
  p.post(orange,x,y,z,.063,2.83)
  p.post(steel,x,y,z,.099,.207)
  p.rod(steel,[x,y+2.53,z],[x-.117,y+2.76,z-.211],.038)
  const housing=new T.Group()
  housing.position.set(x-.139,y+2.783,z-.214)
  housing.rotation.set(.045,-east-.178,0,'YXZ');w.scene.add(housing)
  const rim=new T.Mesh(new T.TorusGeometry(.571,.047,10,44),orange)
  const hood=new T.Mesh(new T.CylinderGeometry(.607,.607,.221,36,1,true,-1.27,2.54).rotateX(-east),orange)
  hood.position.z=.086
  const back=new T.Mesh(new T.SphereGeometry(.57,28,14).scale(1,1,.14),steel)
  back.position.z=-.063
  housing.add(rim,hood,back)
  // A small, wide-angle rear view. Update on approach, using the same atmosphere and objects as the main camera.
  const reflection=new T.WebGLRenderTarget(196,196)
  const wide=new T.PerspectiveCamera(122,1,.091,410)
  const cap=new T.CircleGeometry(.557,54)
  const surface=new T.Mesh(cap,new T.ShaderMaterial({
    uniforms:{ rear:{value:reflection.texture} },
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D rear;varying vec2 q;
      void main(){
        float r=dot(q,q);
        vec2 uv=.5+vec2(-q.x,q.y)*(.291+.208*r);
        vec3 light=texture2D(rear,uv).rgb;
        gl_FragColor=vec4(light*vec3(.86,.91,.96)+.056+.12*r,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  surface.position.z=.034;housing.add(surface)
  const normal=new T.Vector3(0,0,1).applyQuaternion(housing.quaternion)
  const sight=new T.Vector3(),previous=new T.Vector3(Infinity,Infinity,Infinity)
  let rendered=-1
  cap.addEventListener('dispose',()=>reflection.dispose())
  surface.onBeforeRender=(renderer,scene,camera)=>{
    if(camera===wide||scene.overrideMaterial||scene!==w.scene)return
    const d=camera.position.distanceToSquared(housing.position)
    if(rendered>=0&&(d>1000||w.time-rendered<.14||(w.time-rendered<2.3&&camera.position.distanceToSquared(previous)<.018)))return
    rendered=w.time
    previous.copy(camera.position)
    wide.position.copy(housing.position)
    sight.subVectors(housing.position,camera.position).normalize().reflect(normal).add(housing.position)
    wide.lookAt(sight)
    const target=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate
    housing.visible=false;renderer.shadowMap.autoUpdate=false
    try{
      renderer.setRenderTarget(reflection)
      renderer.clear()
      renderer.render(scene,wide)
    } finally {
      renderer.setRenderTarget(target)
      renderer.shadowMap.autoUpdate=shadows;housing.visible=true
    }
  }
  w.block(x,z,.124)
}

function neighborhood(w:World,p:Stock){
  const wood=w.mat('wood',0x876e5b,2,1),slats=w.mat('wood',0xc2af97,3,1),roof=w.mat('tile',0x678083,3,3)
  const walls=[0xfff1da,0xadc9c6,0xc3d6e0,0xebe8d8].map(c=>paint(c))
  const windows=[0x7593a3,0x658491,0x49656c].map(c=>{
    const glass=paint(c,.46,.2);glass.emissive.set(0xffbf77);w.light(glass,1.85,0);return glass
  })
  const footing=w.mat('stone',0xcdd0c9,3,1),steel=paint(0x486366,.53)
  const air=paint(0xdfdfd2,.22),grille=paint(0x6b7772,.58)
  const gable=new T.Shape()
  gable.moveTo(-3.37,0);gable.lineTo(0,1.084);gable.lineTo(3.37,0);gable.closePath()
  const siding=new T.ShapeGeometry(gable)
  const sidingMat=w.mat('wood',0xa19885,2,1)
  sidingMat.side=T.DoubleSide
  function home(x:number,z:number,side:number,id:number) {
    const y=land(x,z),h=5.51+w.rng()*.93
    const facade=z+side*2.92
    p.box(footing,x,y-.89,z,7.08,2.12,6.11)
    p.box(walls[id%walls.length],x,y+h*.5,z,6.91,h,5.781)
    p.box(wood,x,y+2.98,z,7.065,.186,5.991)
    for(const s of [-1,1]){
      p.place(siding,sidingMat,[x+s*3.474,y+h-.043,z],[1,1,1],[0,east,0])
      p.box(roof,x,y+h+.448,z+s*1.76,7.86,.159,3.705,0,0,s*.293)
      p.box(wood,x,y+h-.132,z+s*3.526,7.94,.192,.127)
      p.box(wood,x+s*3.432,y+h*.5,facade,.157,h,.148)
      for(const floor of [1.56,4.346]){
        const center=x+s*1.57
        p.box(wood,center,y+floor,facade,2.42,1.68,.146)
        p.box(windows[(id+(s>0?1:0))%3],center,y+floor,facade+side*.082,2.256,1.527,.054)
        for(let i=-1;i<=1;i++)p.box(slats,center+i*.564,y+floor,facade+side*.135,.048,1.55,.042)
        p.box(wood,center,y+floor+.831,facade+side*.183,2.62,.105,.55)
        p.box(windows[id%3],x+s*3.47,y+floor,z,.078,1.426,2.731)
        p.box(wood,x+s*3.544,y+floor+.745,z,.272,.109,3.027)
        p.box(wood,x+s*3.544,y+floor-.748,z,.156,.076,2.786)
        for(let j=0;j<3;j++)p.box(wood,x+s*3.518,y+floor,z+(j-1)*.86,.084,1.492,.071)
      }
    }
    const acZ=z+1.926*side
    p.box(air,x+3.698,y+2.807,acZ,.43,.664,.912)
    p.rod(grille,[x+3.914,y+2.807,acZ],[x+3.937,y+2.807,acZ],.262)
    for(let i=-2;i<=2;i++)p.box(air,x+3.943,y+2.807+i*.083,acZ,.02,.024,.53)
    p.rod(air,[x+3.553,y+2.887,acZ+.527],[x+3.553,y+4.961,acZ+.527],.053)
    for(const t of [-1,1])p.post(steel,x+3.557,y,z+t*2.83,.048,h)
    p.rod(wood,[x-3.987,y+h+.984,z],[x+3.987,y+h+.984,z],.138)
    p.box(slats,x,y+3.03,facade+side*.544,6.486,.16,1.131)
    for(let j=0;j<20;j++)p.box(steel,x-3.046+j*.32,y+3.577,facade+side*1.083,.032,.933,.045)
    p.box(steel,x,y+4.064,facade+side*1.083,6.262,.056,.064)
    garden(w,x,y,z,side,id)
    for(const up of [0,.21])p.rod(steel,[x+2.661,y+h+1.693+up,z-.482],[x+2.661,y+h+1.693+up,z+.482],.021)
    p.post(steel,x+2.661,y+h+.41,z,.028,1.636)
    w.wall(x,z,7.06,6.132)
  }
  for(const s of [-1,1]){
    home(-13.76,15.86*s,-s,s>0?4:7)
    home(-26.74,14.25*s,-s,s>0?3:2)
    for(let i=0;i<10;i++){
      const x=-14.63-i*11.65+(s>0?1.1:-1.1)
      if(i===6||i<2)continue
      home(s>0&&i===2?-41.12:x,(10.71+w.rng()*2.91)*s,-s,i+(s>0?1:3))
    }
    for(let i=0;i<9;i++){
      const z=(31.74+i*11.66)*s
      const x=-10.66-w.rng()*7.5
      if(abs(z-west)>13)home(x,z,-s,i)
    }
    for(let j=0;j<95;j++){
      const x=-6.18-j*(.85+w.rng()*.098),z=(4.13+w.rng()*1.01)*s
      if(openLane(x,s)||x> -6.43||w.rng()<.14)continue
      const h=.56+w.rng()*.56+.32*(1+cos(x*.53+s))
      w.tree('hydrangea',x,land(x,z)+.135,z,h)
      if(j%7===0){
        const high=4.1+w.rng()*3.76
        if(s<0||abs(x+35)>4.52)w.tree('oak',x-.206,land(x,z+2*s),z+2*s,high)
      }
    }
  }
  for(let i=0;i<287;i++){
    const x=-6-w.rng()*149,z=298*w.rng()-149
    if(abs(z)<17.547||abs(z)<31&&x> -18||abs(z-west)<14||z>9&&z<west&&abs(x+35)<3.82)continue
    w.tree(i%5===0?'pine':'oak',x,land(x,z)-.071,z,4.81+w.rng()*7.64)
    w.block(x,z,.183)
  }
  for(const [x,z,s] of [[-12.61,west-8.43,1],[-24.38,west-9.217,1],[-44.54,west-8.69,1],[-57.283,west+8.661,-1],[-73.42,west-8.032,1],[-79.11,west+8.143,-1]])home(x,z,s,abs(Math.floor(x))%6)
  for(const [x,z] of [[-27,-5.9],[-56,6.4],[-89,58]])w.sound('cicada',x,land(x,z)+2.14,z,.46)
}

function boardwalk(w:World,p:Stock){
  const h=grade+.152
  const timber=w.mat('wood',0xbaa88a,3,1),warm=w.mat('wood',0xe4ccaa,3,1),pale=paint(0xe1e4d8,.36)
  const bolts=paint(0x575b4e,.62),support=w.mat('wood',0x6b625a)
  const x=15.191
  const n=501
  for(let i=-n;i<=n;i++){
    const z=i*.28
    p.box(i%5===1?warm:timber,x,h-.101,z,4.61,.197,.269)
    if(abs(z)<55)for(const s of [-1,1])p.post(bolts,x+1.882*s,h-.021,z,.018,.022)
  }
  p.box(support,x+2.16,h-.346,0,.217,.356,280.38)
  for(let i=-48;i<=48;i++){
    const z=i*2.834
    const opening=(b:number)=>abs(b-pierZ)<3.31||abs(b+14.552)<7.1||abs(b-28*Math.round(b/28))<1.57
    if(opening(z))continue
    const dx=x+2.119
    p.post(support,dx,h-.991,z,.098,1.868);p.post(pale,dx,h+.851,z,.111,.063)
    if(opening(z+2.834)||opening(z+1.417))continue
    for(const height of [.352,.762]){
      const start:XYZ=[dx,h+height,z],end:XYZ=[dx,h+height,z+2.834],mid:XYZ=[dx,h+height-.112,z+1.417]
      p.rod(timber,start,mid,.032);p.rod(timber,mid,end,.032)
    }
    w.wall(dx,z+1.417,.063,2.833)
  }
  for(let i=-6;i<=6;i++){
    const z=i*20+11.48
    for(const off of [-1,1]){
      p.post(bolts,x-1.51,h,z+off*1.038,.054,.47)
      p.post(bolts,x-1.91,h,z+off*1.038,.055,.98)
    }
    for(let j=0;j<4;j++)p.box(warm,x-1.889+.136*j,h+.461,z,.125,.086,2.487)
    for(let j=0;j<3;j++)p.box(warm,x-1.984,h+.61+j*.163,z,.077,.147,2.492)
    w.seat(x-1.644,h+.52,z,43,1,z-7.63,1.9)
  }
  w.walk((a,b)=>abs(a-x)<2.318&&abs(b)<140.39?h:undefined,'wood')
  const lamps=[0xffc985,0xffca84,0xffdf9a].map(c=>{
    const m=glow(c);w.light(m,2.86,0);return m
  })
  for(let j=-8;j<=8;j++){
    const z=j*15.63+4.594
    p.post(bolts,13.173,h,z,.065,3.41)
    p.post(bolts,13.173,h,z,.134,.423)
    p.rod(bolts,[13.173,h+3.36,z],[13.833,h+3.641,z],.051)
    p.box(bolts,13.989,h+3.612,z,.448,.135,.222)
    p.box(lamps[(j+9)%3],13.989,h+3.533,z,.391,.052,.208)
    w.block(13.173,z,.126)
  }
  for(let i=-4;i<=4;i++){
    const z=i*28
    if(i===-1)continue
    const drop=(h-land(23.716,z))/12.5
    for(let j=0;j<13;j++){
      const dx=17.62+j*.488
      p.box(timber,dx,h-drop*j-.122,z,.521,.242,2.716)
    }
    w.walk((a,b)=>a>17.483&&a<23.714&&abs(b-z)<1.392?h-drop*(a-17.62)/.488:undefined,'wood')
  }
}

function lighthouse(w:World,p:Stock){
  const z=pierZ,x=79.4,h=grade+.15
  const chalk=paint(0xfffaf1,.07,.61),trim=paint(0x465a66,.57,.38),glass=paint(0x5087a0,.55,.17)
  const edge=w.mat('stone',0xd0ccba,2,2),face=w.mat('stone',0xfdfaf2,15,1)
  const ochre=paint(0xc27c3e,.65),red=paint(0xc93e35,.29)
  const rubble=new T.DodecahedronGeometry(1,0)
  p.box(face,47.655,h-2.316,z,60.417,4.631,5.826)
  for(let j=0;j<22;j++){
    const xx=17.51+j*2.811
    for(const s of [-1,1]){
      p.box(edge,xx,h+.113,z+s*2.75,2.796,.229,.327)
      p.post(trim,xx,h,z+2.749*s,.047,.912)
      p.rod(trim,[xx,h+.9,z+2.749*s],[xx+2.811,h+.9,z+2.749*s],.042)
      p.rod(trim,[xx,h+.51,z+2.749*s],[xx+2.811,h+.51,z+2.749*s],.027)
      for(let k=0;k<2;k++){
        const side=3.129+w.rng()*.782
        p.place(rubble,edge,[xx+k*1.405,.186+w.rng()*.656,z+side*s],[1.75,1.17,1.235],[w.rng(),w.rng(),w.rng()])
      }
    }
  }
  p.post(edge,x,-1.82,z,6.21,h+1.833)
  p.post(face,x,h-.123,z,6.327,.208)
  const mold=(coordinates:[number,number][],m:T.Material)=>{
    const g=new T.LatheGeometry(coordinates.map(([a,b])=>new T.Vector2(a,b)),52)
    p.place(g,m,[x,h,z])
  }
  mold([[2.971,0],[2.971,.42],[2.747,.52],[2.716,.82],[2.49,1.04],[2.392,1.87],[1.556,13.114],[1.61,13.421],[1.89,13.61],[2.256,14.02],[2.264,14.26]],chalk)
  mold([[2.27,14.235],[2.32,14.395],[1.385,14.423],[1.385,14.915],[1.227,15.026]],trim)
  mold([[1.388,16.81],[1.551,16.861],[1.39,17.027],[1.27,17.397],[.971,17.73],[.452,17.967],[.153,18.049],[.064,18.162]],chalk)
  p.post(trim,x,h+18,z,.065,1.824)
  p.post(red,x,h+19.785,z,.083,.123)
  for(let i=0;i<24;i++){
    const a=2*PI*i/24
    p.post(trim,x+2.201*cos(a),h+14.36,z+2.201*sin(a),.026,.976)
    if(i%2===0)p.post(trim,x+1.276*cos(a),h+14.973,z+1.276*sin(a),.044,1.935)
  }
  const rail=new T.TorusGeometry(2.201,.037,7,46).rotateX(east)
  for(const hh of [14.76,15.338])p.place(rail,trim,[x,h+hh,z])
  p.post(ochre,x,h+14.995,z,.578,.296)
  const lens=glow(0xffdf95);w.light(lens,7,1.39)
  p.post(lens,x,h+15.26,z,.756,1.237)
  for(let i=0;i<5;i++)p.post(ochre,x,h+15.31+i*.227,z,.781,.038)
  p.post(trim,x,h+16.796,z,1.401,.143)
  for(let j=0;j<4;j++){
    const side=j%2?1:-1
    const dz=(j<2?0:1)
    const d=2.361-.206*j
    const xx=x+d*side*(1-dz),zz=z+d*side*dz
    const yaw=dz?0:east
    p.box(trim,xx,h+3.98+j*2.472,zz,.714,1.14,.294,yaw)
    p.box(glass,xx+.157*side*(1-dz),h+3.98+j*2.472,zz+.157*side*dz,.539,.986,.054,yaw)
  }
  p.round(trim,x-2.586,h+1.168,z,.461,2.246,1.451,.16)
  p.round(ochre,x-2.833,h+1.134,z,.086,2.019,1.222,.043)
  for(let i=-3;i<=3;i++)p.box(trim,x-2.884,h+1.096,z+i*.153,.014,1.897,.016)
  p.box(trim,x-2.98,h+2.382,z,1.019,.153,1.997)
  w.block(x,z,2.958)
  w.walk((a,b)=>a>=17.489&&a<x&&abs(b-z)<=2.944||hypot(a-x,b-z)<6.265?h+.093:undefined,'stone')
  const beacon=new T.SpotLight(0xffdda1,0,65,.162,.717,1.08)
  beacon.position.set(x,h+15.826,z);w.scene.add(beacon,beacon.target)
  w.tick(t=>{
    beacon.intensity=w.night*158
    beacon.target.position.set(x+35*cos(.867*t),h+3.6,z+35*sin(.867*t))
  })
  w.memory(x+4.316,h+.093,z-1.097,'灯塔守着地平线，等一帆夏天归航。','夏の帆を　待つ灯台や　海の果て')
}

function coast(w:World,p:Stock){
  const rock=w.mat('stone',0x857a71),teak=w.mat('wood',0xe4c799),steel=paint(0xa3a9a3,.63)
  const canvas=paint(0xf6ebda),turquoise=paint(0x409ea3),red=paint(0xdf563b)
  const crag=new T.DodecahedronGeometry(1,0)
  for(let j=0;j<312;j++){
    const z=w.rng()*306-153
    if(abs(z)<52&&abs(z-32)>3.4)continue
    const x=shore(z)+w.rng()*4.48-1.118
    const s=.434+w.rng()*1.465
    p.place(crag,rock,[x,-.219,z],[s*.982,s*.736,s*1.114],[w.rng()*.53,j,.136])
  }
  const cloth=new T.CylinderGeometry(.046,1.433,.418,4,1,true,0,PI/4+.004)
  for(const m of [canvas,turquoise,red]){m.side=T.DoubleSide;m.shadowSide=T.DoubleSide}
  for(let j=0;j<12;j++){
    const x=24.71+w.rng()*2.577,z=13.122+j*5.45,y=land(x,z)
    p.post(teak,x,y,z,.031,2.074)
    for(let k=0;k<8;k++){
      const a=k*PI/4,dx=cos(a),dz=sin(a)
      p.rod(steel,[x,y+1.978,z],[x+dx*1.361,y+1.674,z+dz*1.361],.009)
      p.place(cloth,k%2===0?canvas:j%3===0?red:turquoise,[x,y+1.867,z],[1,1,1],[0,a,0])
    }
    p.box(j%2===0?turquoise:red,x,y+.049,z,1.774,.039,.968,0,Math.atan2(land(x+.88,z)-land(x-.88,z),1.76))
    w.seat(x,y+.099,z,42,.16,z+8.65,1.824)
  }
  // A green offshore promontory and the white lateen sails of a handful of small boats.
  const hill=new T.PlaneGeometry(114,174,63,96).rotateX(-east)
  const pos=hill.attributes.position
  const summit=(x:number,z:number)=>24.71*(1-(x/49)**2-(z/72)**2)+1.916*sin(x*.29)+2.611*sin(z*.16)+.476*sin(x+z)
  for(let i=0;i<pos.count;i++)pos.setY(i,summit(pos.getX(i),pos.getZ(i)))
  hill.computeVertexNormals()
  const island=new T.Mesh(hill,w.mat('grass',0x719762,22,32))
  island.position.set(196,0,145);w.scene.add(island)
  for(let j=0;j<172;j++){
    const u=w.rng()*93-46,v=w.rng()*138-69,hh=summit(u,v)
    if(hh<.46)continue
    w.tree(j%2===0?'pine':'oak',196+u,hh-.129,145+v,2.423+w.rng()*5.975)
  }
  shonanSkyline(w)
  const sail=new T.Shape()
  sail.moveTo(0,0);sail.quadraticCurveTo(1.8,-.021,3.172,.176);sail.quadraticCurveTo(1.15,2.611,0,5.309);sail.closePath()
  const rig=new T.ShapeGeometry(sail)
  canvas.side=T.DoubleSide
  const hull=new T.LatheGeometry([new T.Vector2(.631,0),new T.Vector2(1,.638),new T.Vector2(.889,.796),new T.Vector2(.123,.157)],16)
  for(let j=0;j<6;j++){
    const x=87+j*21.21,z=-83+j*27.533
    p.place(hull,j%2===0?turquoise:canvas,[x,-.183,z],[.93,.948,3.812],[0,j*.315,0])
    p.post(steel,x,.113,z,.051,6.575)
    p.place(rig,canvas,[x,.824,z],[1,1,1],[0,east+j*.315,0])
  }
  for(let j=0;j<1116;j++){
    const x=18.2+w.rng()*4.317,z=w.rng()*272-136
    if(abs(z-28*Math.round(z/28))<1.65||abs(z+14.552)<7.241||abs(z+27)<4||abs(z+46.79)<7.2&&x>21.39)continue
    w.grass(x,land(x,z)-.038,z,.36,.268+w.rng()*.538,j%2===0?0xaca451:0x819a52)
  }
  w.sound('sea',31,.243,-5,.81)
  w.sound('sea',33,.243,39,.73)
  w.sound('sea',73,.243,pierZ,.77)
  w.animal('gull',48,10,8,36)
}

export default function kamakura(w: World) {
  w.hour=15.6;w.azimuth=1.16
  w.terrain(land,'sand',0xffe5a7,332,332)
  w.water(235,0,0,458,816,'sea')
  const p=new Stock(w.scene)
  gradeRoad(w,p)
  neighborhood(w,p)
  directionSign(w,p,-16.16,-3.125)
  roadMirror(w,p,-24.819,3.226)
  railway(w,grade,0,false)
  enodenGlass(w)
  schoolHill(w,grade)
  coastalDrive(w,grade)
  boardwalk(w,p)
  lighthouse(w,p)
  coast(w,p)
  summerMarket(w,roadTop)
  laneFlowers(w,roadTop)
  seafront(w,shore)
  teaDeck(w,grade)
  volleyball(w)
  const tracks=seaWash(w,shore)
  const base=w.scene.children.length
  finishCraft(w)
  summerDetails(w,base)
  p.finish()
  w.memory(-68.183,roadTop(-68.183)+.096,-2.589,'风翻过紫阳花，旧电车沿着夏日驶来。','紫陽花の　坂を横切る　夏電車')
  w.memory(29.739,land(29.739,36.74),36.74,'潮水一次次读出，我们写在沙上的名字。','砂の名を　寄せては返す　青い波')
  w.spawn(-31.683,roadTop(-31.683)+1.735,.171,22.67,2.694,-.23)
  summerVisitors(w,shore,tracks)
}

// Keep the wide silhouettes at all distances. Remove only small, local
// accessories once they occupy a few pixels, including in the roadside mirror.
function summerDetails(w:World,start:number){
  for(const mesh of w.scene.children.slice(start)){
    if(!(mesh instanceof T.InstancedMesh))continue
    mesh.computeBoundingSphere()
    const bounds=mesh.boundingSphere!
    const tiny=/cup-ear|barefoot|scallop|scooter-guard|bubble|bicycle-rim|bucket-handle/.test(mesh.name)
    if(bounds.radius>28&&!tiny)continue
    const lod=new T.LOD()
    lod.position.copy(bounds.center)
    mesh.position.sub(bounds.center)
    lod.addLevel(mesh,0)
    lod.addLevel(new T.Object3D(),bounds.radius+(tiny?16:57),.14)
    w.scene.add(lod)
  }
}
