import * as T from 'three'
import type { World } from '../engine/World'
import { random } from '../engine/Textures'
import { Craft, lamp, paint } from './craft'

const { sin, cos, abs, PI, exp } = Math
const lake=13.25
// The promontories define the waterline as well as the positions of
// the moorings, houses and reeds. Keep the approach to the jetty level.
export function shoreRadius(a:number) {
  const point=(center:number,width:number)=>exp((cos(a-center)-1)/width)
  return 42+(1-point(PI/2,.075))*(2.1*sin(3*a)+1.37*cos(5*a)
    +.94*sin(7*a)-13.5*point(-2.39,.023)-8.2*point(2.57,.033)-6.2*point(-.95,.014))
}

type Mooring=[number,number,number]
function reflections(w:World, points:Mooring[]){
  // Each source casts a broken ribbon towards the eye. Stretch it at
  // grazing angles and keep the ripples in world units as the eye moves.
  const g=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(1,1)
  g.setIndex(quad.index)
  g.setAttribute('position',quad.attributes.position)
  g.setAttribute('uv',quad.attributes.uv)
  g.setAttribute('site',new T.InstancedBufferAttribute(new Float32Array(points.flat()),3))
  g.instanceCount=points.length
  const m=new T.ShaderMaterial({
    uniforms:{t:{value:0},intensity:{value:0}},
    vertexShader:`
      varying vec2 p;
      varying float id;
      attribute vec3 site;
      void main(){
        vec2 delta=cameraPosition.xz-site.xy;
        vec2 n=normalize(delta+vec2(.0001));
        float len=min(length(delta)*.48,17.5)*site.z;
        p=vec2(uv.x-.5,uv.y);
        id=site.y;
        vec2 point=site.xy+n*p.y*len+vec2(n.y,-n.x)*p.x*(1.+5.1*p.y)*site.z;
        gl_Position=projectionMatrix*viewMatrix*vec4(point.x,13.303,point.y,1.);
      }`,
    fragmentShader:`
      uniform float t,intensity;
      varying vec2 p;
      varying float id;
      void main(){
        float stripe=p.y*77.-t*.75+.29*sin(6.*p.x+id+t);
        float a=sin(id*8.+floor(stripe)*17.1+t*2.);
        float dx=abs(p.x+.21*a);
        float core=1.-smoothstep(.05,.23,dx);
        float v=fract(stripe);
        float wave=smoothstep(.04,.24,v)*(1.-smoothstep(.25,.75,v));
        float falloff=pow(1.-p.y,1.48)*smoothstep(.0,.029,p.y);
        float glint=wave*core*max(.0,.44+sin(floor(stripe)*2.41+id-t*1.7));
        gl_FragColor=vec4(vec3(2.2,.79,.17)*(glint+.072*core)*falloff*intensity,1.);
      }`,
    transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false
  })
  m.forceSinglePass=true
  const light=new T.Mesh(g,m)
  light.frustumCulled=false
  light.renderOrder=2
  light.name='湖岸の灯'
  w.scene.add(light)
  w.tick(t=>{
    m.uniforms.t.value=t
    m.uniforms.intensity.value=.26+w.night*1.14
  })
}

function hamlet(w:World,points:Mooring[]){
  const rng=random(912), wood=w.mat('wood'), roof=w.mat('tile'), stone=w.mat('stone')
  const angles=[-1.06,-.907,-.76,-.624,-.36,-.187,-.037,.256,.412,.574,1.114,1.262]
  const depths=[1.67,1.06,3.32,1.71,1.387,2.046,1.08,1.589,2.587,1.543,1.29,2.413]
  angles.forEach((offset,i)=>{
    const a=PI+offset, r=shoreRadius(a)+depths[i]
    const x=sin(a)*r,z=cos(a)*r-30
    const y=Math.max(w.height(x,z),lake)+.67
    const c=new Craft(w,x,y,z,a-PI)
    const wide=2.86+rng()*1.67, h=[0,2,5,7,8,11].includes(i)?4.56+rng()*.463:2.34+rng()*.62
    const tile=[0x5c526c,0x565573,0x884743,0x363d59][i%4]
    const timber=0x5d443e
    c.box(stone,0,-1.49,0,wide,2.87,3.29,undefined,0x6e677b)
    c.box(wood,0,h*.5-.12,0,wide,h,3.21,undefined,[0xffdbbf,0x88604f,0xc8abad,0x6f5b56][i%4])
    w.wall(x,z,wide,3.27,a-PI)
    w.shelter(x,z,wide+.717,3.998,y+h-.247,a-PI)
    for(const s of [-1,1]){
      c.box(roof,0,h+.32,s*.966,wide+.78,.17,2.37,[s*.491,0,0],tile)
      c.box(timber,0,h-.25,s*2.01,wide+.83,.157,.19)
      c.box(timber,s*(wide*.5-.09),h*.5,1.62,.155,h,.16)
      c.box(i%3===2&&s<0?0x43495c:lamp(w,(i+Number(s>0))%4),s*wide*.224,1.23,1.63,wide*.351,1.41,.063)
      if(i%2===0)c.box(timber,s*wide*.224,1.417,1.677,wide*.399,.081,.043)
      c.box(timber,s*wide*.224,1.23,1.672,.062,1.58,.043)
      c.box(timber,s*wide*.5,1.16,0,.066,1.14,1.94)
      c.box(i%3===1?0x3f4157:lamp(w,i%4),s*(wide*.5+.042),1.16,0,.036,1,1.76)
      c.box(timber,s*(wide*.5+.076),1.16,0,.076,1.11,.063)
      c.add('lakeside-gable',()=>{
        const shape=new T.Shape()
        shape.moveTo(-1.69,-.13);shape.lineTo(0,.91);shape.lineTo(1.69,-.13);shape.closePath()
        return new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}).translate(0,0,-.06)
      },wood,[s*wide*.5,h,0],[1,1,1],[0,PI*.5,0],0x845441)
      if(i%3===1)c.box(wood,s*.621,.681,1.976,.799,1.285,.049,undefined,0xa56939)
    }
    c.box(tile,0,h+.96,0,wide+.866,.24,.24)
    if(i%3===2){
      c.column(0x765f54,wide*.287,h+.97,.412,.125,1.976)
      c.column(0x353744,wide*.287,h+1.98,.412,.181,.127)
    }
    if(h>4){
      c.box(lamp(w,(i+2)%4),0,3.23,1.64,wide*.75,1.03,.048)
      c.box(roof,0,2.335,1.95,wide+.455,.125,.948,[.325,0,0],tile)
      for(const px of [-1,0,1]) c.box(timber,px*.8,3.22,1.69,.088,1.283,.081)
      if(i===2||i===7){
        c.box(wood,0,2.847,1.894,wide+.024,.162,.731)
        c.box(0x3b2d39,0,3.321,2.243,wide,.095,.067)
        for(let k=-5;k<=5;k++)c.box(0x3b2d39,k*wide*.096,3.117,2.242,.046,.465,.052)
      }
    }
    c.box(wood,0,-.069,1.994,wide+.32,.175,1.16)
    const [bx,,bz]=c.point(-wide*.42,0,2.35)
    points.push([bx,bz,1+rng()*.589])
    for(const s of [-1,1]){
      c.column(wood,s*wide*.415,-2.04,2.35,.092,5.77)
      c.box(lamp(w,i%4,true),s*wide*.415,1.012,2.35,.24,.33,.235)
      c.box(timber,s*wide*.415,1.22,2.35,.29,.086,.282)
    }
    if([1,3,6,9,10].includes(i)){
      const [dx,,dz]=c.point(0,0,4.34)
      c.box(wood,0,-.07,4.34,1.2,.16,3.8)
      for(const s of [-1,1]){
        c.column(wood,.508*s,-2.51,6.12,.094,6.32)
        c.box(lamp(w,i%4),.508*s,.7,6.12,.19,.2,.19)
      }
      w.walk((x,z)=>{
        const u=x-dx,v=z-dz
        return abs(u*cos(a)-v*sin(a))<.6&&abs(u*sin(a)+v*cos(a))<1.9?y:undefined
      },'wood')
      points.push([dx-sin(a)*2,dz-cos(a)*2,.74])
    }
    const [fx,,fz]=c.point(0,0,2.074)
    w.walk((x,z)=>{
      const u=x-fx,v=z-fz
      return abs(u*cos(a)-v*sin(a))<wide*.5+.16&&abs(u*sin(a)+v*cos(a))<.562?y:undefined
    },'wood')
    // The houses climb the slope in pairs near each cove.
    if([0,2,4,5,7,11].includes(i)){
      const [ax,,az]=c.point(i%2===1?1.86:-1.442,0,-6.38)
      const b=new Craft(w,ax,w.height(ax,az),az,a-PI+.216)
      b.box(stone,0,-1.71,0,4.391,4.416,3.448,undefined,0x776878)
      b.box(wood,0,2.071,0,4.209,3.086,3.366,undefined,0xe3b37a)
      for(const side of [-1,1]){
        b.box(roof,0,3.849,side*.995,4.752,.153,2.24,[side*.354,0,0],0x4a5369)
        b.box(lamp(w,(i+1)%4),side*.989,2.1,1.716,1.611,1.174,.088)
        b.box(timber,side*.989,2.1,1.782,.083,1.189,.046)
      }
      b.box(roof,0,2.922,1.91,4.648,.164,.807,[.238,0,0])
      w.wall(ax,az,4.293,3.436,a-PI+.216)
    }
    for(let k=0;k<4;k++){
      const [px,,pz]=c.point(-2.76+rng()*5.98,0,-9.269-rng()*3.41)
      w.tree(k%3?'pine':'oak',px,w.height(px,pz),pz,5.82+rng()*6)
      w.block(px,pz,.216)
    }
  })
  // A timber fire watch on the narrow western spit.
  const angle=PI+.753,radius=shoreRadius(angle)+2.719
  const x=sin(angle)*radius,z=cos(angle)*radius-30,y=w.height(x,z)+.141
  const high=new Craft(w,x,y,z,.406)
  const dark=0x583f39
  high.box(stone,0,-.78,0,3.673,1.857,3.67)
  high.box(wood,0,4.974,0,3.452,.327,3.452)
  high.box(wood,0,6.267,0,2.452,2.271,2.452,undefined,0x78483b)
  high.box(lamp(w,1,true),0,6.457,0,2.544,1.159,2.544)
  high.column(0x3b4658,0,8.231,0,3.174,1.873,.027,4,[0,PI*.25,0])
  high.column(0xbda574,0,9.278,0,.089,1.089)
  for(const i of [-1,1]){
    high.box(dark,0,5.778,i*1.602,3.328,.083,.087)
    high.box(dark,i*1.602,5.778,0,.097,.083,3.328)
    high.box(dark,i*1.298,6.457,0,.067,1.219,.087)
    high.box(dark,0,6.457,i*1.298,.067,1.219,.087)
    for(const j of [-1,1]){
      high.box(dark,i*1.237,3.801,j*1.237,.263,7.606,.269)
      high.box(dark,i*1.603,5.414,j*1.603,.086,.896,.083)
      high.beam(dark,[i*1.237,.567,j*1.237],[i*1.237,4.897,-j*1.237],.149,.147)
      high.beam(dark,[i*1.237,.567,j*1.237],[-i*1.237,4.897,j*1.237],.149,.147)
    }
  }
  w.wall(x,z,3.676,3.676,.406)
  points.push([sin(angle)*(radius-3.016),cos(angle)*(radius-3.016)-30,1.831])
}

// A ribbon of silver grass with a central culm and feathered seed heads.
function susuki(){
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[]
  function strip(a:number,h:number,width:number,from:number,to:number,scale:number) {
    let j=vertices.length/3
    for(let i=0;i<=5;i++){
      const t=i/5,k=from+t*(to-from),q=scale*k*k
      for(const side of [-1,1]){
        const b=width*side*(.077+.923*sin(t*PI))
        vertices.push(q*sin(a)+b*cos(a),h*k-.15*q,q*cos(a)-b*sin(a))
        uv.push(.5+side*.5,k)
      }
      if(i<5)indices.push(j,j+1,j+2,j+1,j+3,j+2)
      j+=2
    }
  }
  for(let i=0;i<4;i++){
    const a=i*3.72,h=1.06+.28*sin(i*7.4),s=.18+i*.071
    strip(a,h,.009,0,1,s)
    strip(a,h,.041,.735,1,s)
    strip(a+PI*.43,h,.026,.746,.98,s)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function silverGrass(c:Craft,x:number,y:number,z:number,width:number,h:number,angle:number,color:number){
  const w=c.w
  const plumes=paint(w,'susuki',()=>{
    const mat=w.mat('plain').clone()
    mat.side=T.DoubleSide
    mat.userData.wind=.29
    return mat
  })
  c.add('distant-silvergrass',susuki,plumes,[x,y,z],[width,h,width],[0,angle,0],color)
}
function meadow(w:World){
  const rng=random(432),c=new Craft(w)
  for(let i=0;i<141;i++){
    const a=rng()*PI*2,r=i%2?55+rng()*2.5:shoreRadius(a)-.455+rng()*1.57
    const x0=sin(a)*r,z0=cos(a)*r-30
    for(let j=0;j<8;j++){
      const x=x0-1.4+rng()*2.8,z=z0-1.24+rng()*2.48,y=w.height(x,z)
      if(y<lake-.515||x>25&&abs(z+30)<2.55||z>15&&abs(x)<16) continue
      const size=.694+.714*rng()
      w.grass(x,y,z,.96,size*.73,0xb1a141)
      if(j<4)silverGrass(c,x,y-.115,z,size,size,rng()*PI*2,i%3===0?0xffdf8c:0xffefc8)
    }
  }
  // Tightly grouped clumps in the foreground keep the skyline readable.
  for(let i=0;i<55;i++){
    const a=i*.526, r=55.84+rng()*1.684
    for(let k=0;k<12;k++){
      const x=sin(a)*r+rng()*1.6,z=cos(a)*r-30+rng()*1.5,y=w.height(x,z)
      if(z>15&&abs(x)<16||x>25&&abs(z+30)<2.5)continue
      const h=.245+.476*rng()
      c.column(0x6c7832,x,y+h*.45,z,.011,h*1.1,1,4)
      c.add('distant-wildflowers',()=>new T.IcosahedronGeometry(),[0xff912e,0xe87584,0xfdfbdd,0xb890fa][i%4],
        [x,y+h,z],[.081,.047,.086],[rng()*.54,0,rng()*.7])
    }
  }
}

function skiffs(w:World,points:Mooring[]){
  // A pinched bow, flared gunwales and a curved keel give the boats an
  // actual freeboard. Keep the lantern and both oars in the rocking frame.
  const vertices:number[]=[],indices:number[]=[],uv:number[]=[]
  const section=[[-1,1],[-.65,0],[.65,0],[1,1],[.86,1],[.62,.497],[-.62,.497],[-.86,1]]
  for(let i=0;i<=18;i++){
    const t=i/9-1,beam=.787*(1-.96*t*t)
    for(let j=0;j<section.length;j++){
      const [x,h]=section[j]
      vertices.push(x*beam,-.244+h*.566+t*t*.391,t*2.873)
      uv.push(j*.25,i/18)
      if(i===18)continue
      const k=i*8+j,next=i*8+(j+1)%8
      indices.push(k,next,k+8,next,next+8,k+8)
    }
  }
  const hull=new T.BufferGeometry()
  hull.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  hull.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  hull.setIndex(indices)
  hull.computeVertexNormals()
  const wood=w.mat('wood',0x814e36,1,4).clone()
  wood.side=T.DoubleSide
  const berths=[[-12.5,-23.8,1.987,1.095],[14.7,-49.8,-1.264,.837],[26.8,-24.511,2.19,.786]]
  const craft=new T.InstancedMesh(hull,wood,berths.length)
  const lanterns=new T.InstancedMesh(new T.CylinderGeometry(.116,.116,.33,12),lamp(w,0,true),berths.length)
  const timbers=new T.InstancedMesh(new T.BoxGeometry(),w.mat('wood'),berths.length*10)
  const planks=[
    [0,.252,0,1.436,.057,.361,0,0],[0,.328,1.41,1.074,.062,.352,0,0],
    [0,.328,-1.41,1.074,.062,.352,0,0],[0,1.089,2.014,.069,1.365,.071,0,0],
    [0,1.748,1.822,.081,.081,.695,0,0],[0,1.667,1.556,.286,.058,.256,0,0],
    [0,1.289,1.556,.262,.073,.235,0,0],[.721,.399,0,.059,.053,3.075,.201,.155],
    [.978,.082,-1.437,.131,.069,.633,.201,.155],[-.467,.401,.067,.061,.063,2.991,-.073,.142]
  ]
  const matrix=new T.Matrix4(),local=new T.Matrix4(),euler=new T.Euler(),size=new T.Vector3()
  const color=new T.Color()
  for(let i=0;i<berths.length;i++){
    const [x,z,a,s]=berths[i]
    points.push([x+sin(a)*1.556*s,z+cos(a)*1.556*s,.761*s])
    for(let j=0;j<planks.length;j++)timbers.setColorAt(i*10+j,color.set(j<3?0xd39d61:j<7?0x4c3543:0xab7d52))
  }
  for(const mesh of [craft,lanterns,timbers]){
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    w.scene.add(mesh)
  }
  let previous=0
  w.tick(t=>{
    for(let i=0;i<berths.length;i++){
      const [x,z,a,s]=berths[i],phase=t*1.751+i*1.49
      matrix.makeRotationFromEuler(euler.set(.015*sin(phase),a+.043*sin(phase*.296),.028*cos(phase)))
      matrix.scale(size.setScalar(s)).setPosition(x,lake+.038*sin(phase),z)
      craft.setMatrixAt(i,matrix)
      lanterns.setMatrixAt(i,local.makeTranslation(0,1.469,1.556).premultiply(matrix))
      for(let j=0;j<planks.length;j++){
        const [u,v,d,dx,dy,dz,rx,ry]=planks[j]
        local.makeRotationFromEuler(euler.set(rx,ry,0)).scale(size.set(dx,dy,dz)).setPosition(u,v,d)
        timbers.setMatrixAt(i*10+j,local.premultiply(matrix))
      }
      if(t-previous>2.73)w.ripple(x+sin(a)*s*2.214,z+cos(a)*s*2.214)
    }
    if(t-previous>2.73)previous=t
    craft.instanceMatrix.needsUpdate=lanterns.instanceMatrix.needsUpdate=timbers.instanceMatrix.needsUpdate=true
  })
}

function stargazer(w:World){
  const c=new Craft(w,32.3,lake+.57,-30.56,-PI*.568)
  const graphite=0x292438, brass=0xb77937
  for(let i=0;i<3;i++){
    const a=2*PI*i/3
    c.beam(graphite,[sin(a)*.456,.023,cos(a)*.456],[0,1.151,0],.047)
    c.beam(brass,[sin(a)*.285,.444,cos(a)*.285],[0,.487,0],.023)
  }
  c.column(brass,0,1.13,0,.084,.361)
  c.beam(graphite,[0,1.182,-.371],[0,1.578,.392],.119)
  c.beam(0xe7dfbc,[0,1.257,-.226],[0,1.552,.341],.165)
  c.beam(brass,[0,1.524,.286],[0,1.546,.332],.178)
  c.beam(0x344677,[0,1.57,.38],[0,1.581,.398],.102)
  c.beam(graphite,[0,1.18,-.374],[0,1.245,-.416],.069)
  c.beam(0xfaf4e3,[.048,1.421,-.186],[.048,1.506,-.014],.038)
  w.block(32.3,-30.56,.274)
  const p=new Craft(w,34.255,lake+.57,-27.811,.192)
  p.box(0xf5e9cf,0,.013,0,2.19,.021,1.291)
  for(let j=-6;j<=6;j++){
    p.box(0xce6b63,j*.157,.026,0,.063,.005,1.29)
    if(abs(j)<=3)p.box(0xca4c4e,0,.03,j*.172,2.19,.005,.07)
  }
  const satchel=w.mat('wood',0xa5612b)
  p.box(satchel,.57,.315,.109,.513,.546,.277,[.082,0,0])
  p.box(0xca8b48,.57,.277,-.051,.424,.313,.109)
  p.box(0x8c4933,.57,.404,-.127,.453,.091,.053)
  p.box(brass,.57,.388,-.157,.066,.084,.035)
  p.beam(graphite,[.477,.593,.149],[.477,.653,.149],.027)
  p.beam(graphite,[.477,.653,.149],[.664,.653,.149],.027)
  p.beam(graphite,[.664,.593,.149],[.664,.653,.149],.027)
  for(const side of [-1,1]){
    p.box(0x714332,.567+side*.16,.51,-.039,.046,.169,.04)
    p.box(0xffefd6,-.271+side*.115,.062,-.134,.227,.041,.325,[0,0,side*.047])
    for(let i=0;i<8;i++)p.box(0x77585b,-.271+side*.111,.091,-.241+i*.027,.163,.003,.007)
  }
  p.column(lamp(w,0,true),-.782,.242,.294,.092,.229)
  p.column(0x274644,-.782,.101,.294,.117,.125)
  p.column(0x294142,-.782,.386,.294,.139,.118,.32)
  p.column(0x9a4024,.103,.144,-.114,.069,.2)
  p.column(0x41251b,.103,.246,-.114,.06,.014)
}
export function lakeside(w:World){
  const points:Mooring[]=[[31.21,-33.27,.81],[31.21,-26.73,.83]]
  hamlet(w,points)
  meadow(w)
  skiffs(w,points)
  reflections(w,points)
  stargazer(w)
}
