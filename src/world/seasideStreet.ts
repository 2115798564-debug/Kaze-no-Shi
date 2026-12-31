import * as T from 'three'
import type {World} from '../engine/World'
import {Craft,lamp,paint} from './craft'
import {illustrated} from './railKit'
import {random} from '../engine/Textures'

const {PI,cos,sin,abs}=Math
const east=PI*.5,eggshell=0xfff3de,iron=0x3b4b53,metal=0x929e9d

/** The train's illustrated passenger panels are the only instanced emissive
 * planes on the moving carriage. Keep the silhouettes visible through the glass. */
export function enodenGlass(w:World){
  for(const train of w.scene.children){
    if(!(train instanceof T.Group)||!train.children.some(a=>a instanceof T.SpotLight))continue
    for(const panel of train.children){
      if(!(panel instanceof T.InstancedMesh)||!(panel.geometry instanceof T.PlaneGeometry))continue
      const glass=panel.material
      if(!(glass instanceof T.MeshStandardMaterial)||!glass.emissiveMap||glass.emissiveMap.image.height!==256)continue
      glass.roughness=.19
      glass.customProgramCacheKey=()=>'shonan-reflection'
      glass.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 ray=normalize(kWorld-cameraPosition);
          float v=vMapUv.y+ray.y*.391;
          float z=kWorld.z*.62+ray.z*3.6;
          float skyMix=smoothstep(.406,.44,v);
          vec3 sky=mix(vec3(.68,1.,1.26),vec3(.067,.38,.9),smoothstep(.414,1.,v));
          float cloud=sin(z*.73-v*6.+kTime*.054)+.6*cos(z*1.28+v*9.)+.19*sin(z*3.17-v*16.);
          sky=mix(sky,vec3(.91,1.,1.14),smoothstep(.68,1.52,cloud)*.87);
          vec3 sea=mix(vec3(.025,.58,.637),vec3(.017,.18,.421),smoothstep(.03,.431,v));
          float shine=cos(v*91.+z*1.31+kTime*1.98)+.89*cos(v*66.-z*4.72)+.48*sin(z*26.+kTime);
          sea+=vec3(.67,1.,1.1)*smoothstep(1.43,2.17,shine);
          float fresh=smoothstep(.086,.47,diffuseColor.r);
          float opacity=(.19+.412*fresh+.15*abs(ray.z))*(1.-kNight);
          outgoingLight=mix(outgoingLight,mix(sea,sky,skyMix),opacity);
          #include <opaque_fragment>
        `)
      }
    }
  }
}

/** The thin overlay follows the elevation of the same ribbon as the street. */
function streetFilm(w:World,top:(x:number)=>number,m:T.Material,x:number,z:number,length:number,width:number,offset:number){
  const g=new T.PlaneGeometry(width,length,2,Math.ceil(length*2.5)).rotateX(-east).rotateY(-east)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=x+p.getX(i)
    p.setXYZ(i,u,top(u)+offset,z+p.getZ(i))
  }
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.renderOrder=2;w.scene.add(mesh)
}

export function asphalt(w:World,top:(x:number)=>number){
  const rng=random(8421)
  const diamond=illustrated(384,1024,d=>{
    d.strokeStyle='#fff6df';d.lineWidth=37
    d.beginPath();d.moveTo(192,61);d.lineTo(342,512);d.lineTo(192,963);d.lineTo(42,512);d.closePath();d.stroke()
    d.globalCompositeOperation='destination-out'
    for(let i=0;i<5400;i++)d.fillRect(rng()*384,rng()*1024,1+4*rng(),3+6*rng())
  })
  diamond.alphaTest=.44;diamond.roughness=.95
  for(const x of [-26.65,-46.3,-81.32])streetFilm(w,top,diamond,x,-1.24,4.54,1.37,.029)
  const ages=illustrated(768,1536,d=>{
    for(let i=0;i<4;i++){
      d.fillStyle=i%2?'#131d2919':'#e3dec615'
      d.fillRect(75+rng()*425,120+rng()*1200,68+rng()*100,120+rng()*127)
    }
    for(let k=0;k<13;k++){
      d.strokeStyle='#17141461';d.lineWidth=1.68
      let a=45+rng()*682,b=59+rng()*1313
      d.beginPath();d.moveTo(a,b)
      for(let i=0;i<14;i++){a+=rng()*35-17;b+=12*rng();d.lineTo(a,b)}
      d.stroke()
    }
    for(let j=0;j<4;j++){
      const x=98+167*j,g=d.createLinearGradient(x-23,0,x+23,0)
      g.addColorStop(0,'#120e0a00');g.addColorStop(.5,'#120e0a29');g.addColorStop(1,'#120e0a00')
      d.fillStyle=g;d.fillRect(x-23,0,46,1536)
    }
    for(let i=0;i<2550;i++){
      const x=rng()*127
      d.fillStyle=rng()>.49?'#c8a3539c':'#32312766';d.fillRect(i%2?x:768-x,rng()*1536,1+rng()*3,2+rng()*6)
    }
  })
  ages.transparent=true;ages.depthWrite=false
  for(const x of [-12.1,-25.9,-39.7,-53.5,-67.3])streetFilm(w,top,ages,x,0,13.81,5.51,.015)
  // Loose shadow groups from the overhanging hedge span the curb, not the vanishing point.
  const dapple=illustrated(768,1024,d=>{
    d.fillStyle='#1b3247'
    d.strokeStyle='#152f44';d.lineWidth=8;d.lineCap='round'
    for(let j=0;j<22;j++){
      const ax=(.7+.13*sin(j))*768,ay=86+rng()*851
      const reach=(ax-104)*(.3+.7*rng())
      d.beginPath();d.moveTo(ax,ay)
      d.quadraticCurveTo(ax-reach*.39,ay+64,ax-reach,ay+23);d.lineWidth=2+5*rng();d.stroke()
      for(let i=0;i<211;i++){
        const r=Math.sqrt(rng()),a=rng()*PI*2
        d.beginPath()
        d.ellipse(ax-reach*.77+175*r*cos(a),ay+88*r*sin(a),4+rng()*9,17+rng()*14,rng()*PI,0,PI*2)
        d.fill()
      }
    }
    d.globalCompositeOperation='destination-in'
    const edge=d.createRadialGradient(458,512,100,458,512,446)
    edge.addColorStop(0,'#fff');edge.addColorStop(.7,'#fff9');edge.addColorStop(1,'#fff0');d.fillStyle=edge;d.fillRect(0,0,768,1024)
  })
  dapple.transparent=true;dapple.opacity=.26;dapple.depthWrite=false
  const map=dapple.map!
  w.tick(t=>{
    dapple.opacity=.038+.255*(1-w.night)
    map.offset.set(.011*cos(.53*t)+.006*sin(t*1.49),.008*sin(.746*t))
  })
  for(const x of [-27.2,-56.2,-70.63,-91.83])streetFilm(w,top,dapple,x,0,9.71,5.786,.037)
  const cap=illustrated(512,512,d=>{
    d.fillStyle='#34434b';d.beginPath();d.arc(256,256,253,0,2*PI);d.fill()
    d.strokeStyle='#a2aaa1';d.lineWidth=5
    for(const r of [75,86,217,232,249]){d.beginPath();d.arc(256,256,r,0,PI*2);d.stroke()}
    d.translate(256,256)
    d.font='bold 46px serif';d.fillStyle='#d4c99b';d.fillText('鎌倉',0,0)
    for(let i=0;i<23;i++){
      d.rotate(2*PI/23)
      for(let j=0;j<3;j++){
        d.beginPath();d.ellipse(0,112+39*j,7+j*2,14,.33*(j%2?1:-1),0,PI*2);d.stroke()
      }
    }
  })
  cap.metalness=.33;cap.alphaTest=.5
  for(const [x,z] of [[-29.1,1.384],[-12.74,-1.9],[-41.37,-2.19],[-66.767,1.884]])streetFilm(w,top,cap,x,z,.81,.807,.043)
}
function summerVending(w:World,x:number,z:number){
  const c=new Craft(w,x,w.floor(x,z)+.057,z,-.576)
  c.box(w.mat('stone',0xd8d6c7),0,-.186,0,1.101,.374,.819)
  c.box(0x187ba7,0,.94,0,1.044,1.88,.761)
  c.box(eggshell,0,1.294,.39,.973,1.016,.047)
  const face=illustrated(512,512,d=>{
    d.fillStyle='#faf2ce';d.fillRect(0,0,512,512);d.fillStyle='#006396';d.font='bold 44px serif';d.fillText('つ め た 〜 い',256,32)
    for(let j=0;j<3;j++)for(let i=0;i<9;i++){
      const x=17+i*54,y=78+j*143
      d.fillStyle=['#3786aa','#90c4dd','#63804b','#b73626','#f7c043'][(i+j)%5]
      d.fillRect(x,y,39,81);d.fillStyle='#eee9c6';d.fillRect(x-1,y+5,41,13)
      d.font='bold 24px serif';d.fillText(['水','茶','炭','海'][i%4],x+20,y+44)
      d.fillStyle='#355472';d.fillRect(x,y+88,39,21);d.font='12px Georgia';d.fillStyle='#fff';d.fillText('¥130',x+20,y+99)
    }
  },.63)
  c.add('drinks',()=>new T.PlaneGeometry(1,1),face,[0,1.292,.417],[.926,.953,1])
  c.box(lamp(w,2),0,1.818,.404,.98,.04,.066)
  c.box(iron,0,.277,.389,.811,.226,.081)
  c.box(metal,0,.195,.456,.776,.033,.063)
  c.box(0x174963,.233,.597,.411,.416,.207,.106)
  c.box(metal,.268,.614,.465,.19,.031,.019)
  w.interact(x,w.floor(x,z)+1.02,z,'挑选冰汽水',()=>{
    w.sound('can',x,w.floor(x,z)+.23,z);w.notify('瓶盖轻响，耳边只剩下蝉声。')
  },1.96)
  w.wall(x,z,1.087,.81,-.576)
}
function crossing(w:World){
  for(const s of [-1,1]){
    const x=-5.139,z=s*3.67,y=w.floor(x,z)
    const c=new Craft(w,x,y,z),dark=0x313c43
    c.box(0x73838a,0,.864,0,.562,1.596,.831)
    c.box(0xc2cac4,-.291,.903,0,.037,1.45,.739)
    c.box(0xb7bdaf,0,1.664,0,.643,.113,.927)
    c.box(dark,-.332,.902,.225,.057,.306,.059)
    for(let k=0;k<7;k++)c.box(dark,-.32,.362+k*.042,0,.026,.019,.457)
    for(let j=0;j<3;j++){
      const dx=.8+j*1.77
      c.column(dark,dx,.464,.485*s,.072,.95)
      for(let n=0;n<3;n++)c.column(0xffb327,dx,.223+n*.27,.485*s,.074,.127)
      for(const h of [.413,.85])c.beam(0xffc450,[dx,h,.485*s],[dx+1.771,h,.485*s],.064)
    }
    const caution=paint(w,'summer-hazard',()=>illustrated(512,288,d=>{
      d.fillStyle='#f6cf58';d.fillRect(0,0,512,288)
      d.lineWidth=12;d.strokeStyle='#151e21';d.strokeRect(13,13,486,262)
      d.fillStyle='#922c24';d.font='bold 84px sans-serif';d.fillText('踏切注意',256,103)
      d.fillStyle='#243540';d.font='bold 44px sans-serif';d.fillText('一 時 停 止',256,204)
    },.18))
    c.add('hazard',()=>new T.PlaneGeometry(),caution,[-.326,1.261,0],[.631,.362,1],[0,-east,0])
    w.wall(x,z,.59,.854)
  }
  const stone=w.mat('stone')
  const p=new Craft(w)
  for(let i=-24;i<=24;i++){
    const z=i*2.567
    if(abs(z)<4.29)continue
    const h=w.floor(-2.93,z)
    p.column(0x797d77,-2.861,h+.551,z,.062,1.138)
    p.box(stone,-2.861,h+.055,z,.222,.217,.198)
    if(i===-2||i===24)continue
    for(const y of [.461,.928])p.beam(0x646e74,[-2.861,h+y,z],[-2.861,h+y,z+2.567],.055)
  }
}

function villageStop(w:World,x:number,z:number){
  const c=new Craft(w,x,w.floor(x,z),z,-east)
  c.column(iron,0,1.403,0,.038,2.8)
  c.column(metal,0,.107,0,.222,.202)
  c.column(eggshell,0,2.677,0,.389,.111,1,24,[east,0,0])
  const plate=illustrated(384,384,d=>{
    d.beginPath();d.arc(192,192,187,0,2*PI);d.fillStyle='#ffefcb';d.fill()
    d.lineWidth=17;d.strokeStyle='#a03226';d.stroke()
    d.fillStyle='#b84734';d.font='bold 47px sans-serif';d.fillText('江の島行',192,107)
    d.fillStyle='#244759';d.font='bold 57px serif';d.fillText('七里ヶ浜',192,190)
    d.font='bold 33px Georgia';d.fillText('BUS STOP',192,273)
  },.15)
  plate.alphaTest=.47
  c.add('stop-plate',()=>new T.PlaneGeometry(),plate,[0,2.677,.059],[.751,.751,1])
  c.box(eggshell,0,1.608,.058,.567,1.043,.08)
  for(let i=0;i<10;i++)c.box(i%3?0x647279:0x984032,0,1.966-i*.077,.107,.425,.017,.02)
  w.block(x,z,.18)
  const post=new Craft(w,x-1.34,w.floor(x-1.34,z),z,-2.214)
  post.column(0xa73121,0,.78,0,.212,1.498)
  post.column(0xd0432f,0,1.073,0,.252,.889)
  post.lathe('mail-cap',[[0,0],[.287,0],[.287,.063],[.182,.118],[0,.146]],0xb63323,0,1.494,0)
  post.box(iron,0,1.27,.247,.248,.076,.048)
  post.box(eggshell,0,1.359,.24,.268,.037,.035)
  post.box(eggshell,0,1.112,.236,.156,.024,.063)
  post.box(eggshell,0,1.05,.236,.156,.024,.063)
  post.box(eggshell,0,.98,.236,.023,.133,.053)
  w.block(x-1.34,z,.299)
}
function sunflower(c:Craft,x:number,y:number,z:number,h:number){
  const lean=.178*sin(x*2+z)
  c.beam(0x537b32,[x,y,z],[x+lean,y+h,z],.029)
  const face=-1.73+.39*sin(z*3+x*.63)
  const flower=paint(c.w,'sunflower',()=>illustrated(256,256,d=>{
    d.translate(128,128);d.fillStyle='#fabc23'
    for(let k=0;k<21;k++){
      d.rotate(2*PI/21);d.fillStyle=k%2?'#ffcf31':'#ffb019';d.beginPath();d.ellipse(0,76,11,45,.069,0,PI*2);d.fill()
    }
    d.fillStyle='#663820';d.beginPath();d.arc(0,0,49,0,PI*2);d.fill()
    d.fillStyle='#c5841e'
    for(let j=0;j<110;j++){const r=Math.sqrt(j)*4.39;d.beginPath();d.arc(cos(j*2.399)*r,sin(j*2.399)*r,1.946,0,2*PI);d.fill()}
  },.093))
  flower.alphaTest=.33;flower.side=T.DoubleSide;flower.userData.wind=.046
  c.add('sun-disk',()=>new T.PlaneGeometry(1,1,2,2),flower,[x+lean,y+h,z],[.34,.34,1],[-.31,face,.29])
  const leaf=paint(c.w,'sunleaf',()=>{
    const m=c.w.mat('leaf').clone();m.userData.wind=.095;return m
  })
  for(let j=0;j<4;j++)c.add('sun-leaf',()=>new T.PlaneGeometry().translate(0,.5,0),leaf,[x+lean*.6,y+h*(.391+j*.086),z],[.411,.52,1],
    new T.Quaternion().setFromEuler(new T.Euler(1.047,j*2.399+x,0,'YXZ')),j%2?0x549942:0x3b853e)
}

export function laneFlowers(w:World,roadTop:(x:number)=>number){
  const c=new Craft(w)
  const flowers=paint(w,'sea-bloom',()=>{
    const m=w.mat('petal').clone();m.userData.wind=.116;return m
  })
  const leaf=paint(w,'sea-morning-glory',()=>{
    const m=w.mat('leaf').clone();m.userData.wind=.09;return m
  })
  const rng=random(6602)
  for(const [u,s] of [[-28.74,1],[-25.91,-1],[-8.12,1],[-45.28,-1],[-58.639,1],[-76.1,-1],[-5.39,-1],[-27.28,1]]){
    const z=3.74*s
    for(let j=0;j<12;j++){
      const x=u+(rng()-.5)*1.98,b=z+s*rng()*.68
      sunflower(c,x,w.height(x,b)+.29,b,1.269+1.094*rng())
    }
  }
  for(const side of [-1,1]){
    // Layer blue and lavender flower heads between the curb and the taller sunflowers.
    for(let j=0;j<13;j++){
      const x=-31.52+j*.464,z=side*(3.63+.164*cos(j*2.4))
      if(side===1&&x> -27.2)continue
      const y=w.height(x,z)+.86+.079*sin(j*1.68)
      for(let k=0;k<6;k++){
        const u=x+.17*cos(k*2.4),v=z+.18*sin(k*2.4),r=.54+.089*sin(k*.7+j)
        const rot=new T.Quaternion().setFromEuler(new T.Euler(.54+.14*k,k*2.396+j*.48,.12,'YXZ'))
        c.add('summer-flowers',()=>new T.PlaneGeometry().translate(0,.5,0),leaf,[u,y-.24,v],[r*1.51,r,1],rot,0x34714e)
        c.add('summer-flowers',()=>new T.PlaneGeometry().translate(0,.5,0),flowers,[u,y,v],[r,r*.819,1],rot,
          [0x769dff,0xa48aff,0xffc6d6,0x9ca4ff][(j+Number(side>0))%4])
      }
    }
    for(let j=0;j<197;j++){
      const x=-5.69-rng()*80.73,z=side*(3.61+.293*rng()),h=w.height(x,z)
      if((x> -26.72&&x< -6.6)||[-35,-51,-81,-115].some(a=>abs(a-x)<1.46))continue
      const size=.23+.65*rng(),y=h+.664+size*.42
      const tint=[0xfcfaf5,0x9ab4f8,0xa196f6,0xff85ba,0xc6b7ff,0xbfc8ec][j%6]
      for(let q=0;q<4;q++){
        const rot=new T.Quaternion().setFromEuler(new T.Euler(1.42,q*2.358+x,.08,'YXZ'))
        c.add('summer-flowers',()=>new T.PlaneGeometry().translate(0,.5,0),flowers,[x,y,z],[size,size*.72,1],rot,tint)
        c.add('summer-flowers',()=>new T.PlaneGeometry().translate(0,.5,0),leaf,[x,y-.196,z],[size*1.27,size*1.05,1],rot,j%2?0x39824f:0x416c3f)
      }
      w.grass(x,h+.006,side*3.301,.31,.28,0xb6bd65)
    }
  }
  for(const [x,z,h] of [[-26.171,-5.94,7.44],[-26.791,5.921,6.981],[-31.26,-6.65,8.677],[-32.719,6.87,7.86],[-6.226,8.46,6.31],[-8.127,-13.142,8.53]]){
    w.tree('pine',x,w.height(x,z),z,h)
  }
  // Morning glory climbs a slim cedar screen at the entrance to the side lane.
  for(const side of [-1,1]){
    const x=-33.63,z=3.36*side
    for(let i=0;i<4;i++){
      const px=x+i*.42,y=roadTop(px)
      c.column(0x957245,px,y+1.153,z,.038,2.301)
      for(let j=0;j<7;j++){
        const a=px+.159*sin(j*2.3),b=y+.654+j*.239
        c.add('summer-flowers',()=>new T.PlaneGeometry().translate(0,.5,0),leaf,[a,b,z],[.61,.523,1],[0,i*.5,1.43*j],0x477d36)
        c.lathe('morning-glory',[[0,0],[.024,.037],[.089,.081],[.088,.084],[.026,.047],[0,.026]],j%3===0?0xf9def2:0x7e78df,a,b,z-.072*side,1,9)
      }
    }
  }
  crossing(w)
  summerVending(w,-22.42,-3.9)
  villageStop(w,-12.206,3.351)
}
