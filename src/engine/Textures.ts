import * as T from 'three'
import { createNoise2D } from 'simplex-noise'
import type { Finish } from './World'

export function random(seed:number){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function canvas(size:number,h=size) {
  const el=document.createElement('canvas')
  el.width=size; el.height=h
  return el.getContext('2d')!
}
const N=1024, n=256
const swatches:Record<Finish, number[]>={
  paint:[197,54,27], wood:[195,156,115],stone:[161,163,151],tile:[82,94,103],paper:[254,232,190],
  bark:[126,95,74],snow:[246,250,255],road:[83,88,92],leaf:[242,251,226],petal:[255,239,244],
  sand:[238,202,146],grass:[170,187,108],gravel:[145,139,133]
}
// A toroidal distance field stores both the nearest cell and its boundary.
function noiseAtlas(){
  const rng=random(680), simplex=createNoise2D(rng)
  const cells=Array.from({length:256},()=>[rng(),rng(),rng()])
  const cloud=new Float32Array(n*n),rock=new Float32Array(n*n)
  const tile=(x:number,y:number,k:number)=>{
    const u=x*x*(3-2*x),v=y*y*(3-2*y)
    return (1-v)*((1-u)*simplex(x*k,y*k)+u*simplex((x-1)*k,y*k))+
      v*((1-u)*simplex(x*k,(y-1)*k)+u*simplex((x-1)*k,(y-1)*k))
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n,y=j/n,p=j*n+i
    cloud[p]=tile(x,y,3)*.63+tile(x,y,9)*.28+tile(x,y,21)*.12
    let a=9,b=9,h=0
    for(let r=Math.floor(y*16)-1;r<=Math.floor(y*16)+1;r++)for(let q=Math.floor(x*16)-1;q<=Math.floor(x*16)+1;q++){
      const c=cells[(q&15)+(r&15)*16],d=(x*16-q-c[0])**2+(y*16-r-c[1])**2
      if(d<a){b=a;a=d;h=c[2]}else if(d<b)b=d
    }
    rock[p]=Math.min(1,(b-a)*7)*(.6+.4*h)-.6
  }
  return {cloud,rock}
}
function sample(field:Float32Array,x:number,y:number){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  const a=(j&255)*n,b=((j+1)&255)*n
  return (1-v)*(field[a+(i&255)]*(1-u)+field[a+((i+1)&255)]*u)+v*(field[b+(i&255)]*(1-u)+field[b+((i+1)&255)]*u)
}
function leaves(flower:boolean,rng:()=>number){
  const c=canvas(N)
  c.lineCap='round'
  for(let b=0;b<(flower?21:12);b++){
    const a=b*2.39996, l=205+222*rng()
    c.save();c.translate(512,949);c.rotate(Math.cos(a)*.66)
    c.strokeStyle='#76503e';c.lineWidth=7
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-60,-230,0,-l*1.75);c.stroke()
    for(let i=0;i<26;i++){
      const t=.08+.92*i/26,x=(i%2?1:-1)*rng()*123*Math.sin(t*Math.PI)-20
      c.save();c.translate(x,-t*l*1.8);c.rotate(Math.sin(i*2)*1.1)
      const s=(.42+rng()*.7)*(flower?.39:.79);c.scale(s,s)
      const v=Math.round(73+rng()*26)
      c.fillStyle='hsl('+(flower?'345,83%,'+Math.min(99,v+2):'75,38%,'+v)+'%)'
      for(let j=0;j<(flower?5:1);j++){
        c.rotate(Math.PI*.4*(flower?1:0)); c.beginPath()
        c.moveTo(0,0);c.bezierCurveTo(-44,-45,-19,-77,0,flower?-61:-107)
        c.bezierCurveTo(29,-73,31,-32,0,0);c.fill()
        c.strokeStyle=flower?'#e8998f':'#aeb381';c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.lineTo(0,flower?-30:-85);c.stroke()
      }
      if(flower){c.fillStyle='#db9a73';c.beginPath();c.arc(0,0,9,0,2*Math.PI);c.fill()}
      c.restore()
    }
    c.restore()
  }
  return c
}
type Maps = {map:T.Texture,normalMap:T.Texture,roughnessMap:T.Texture,aoMap:T.Texture}
const atlas=noiseAtlas()
function generate(f:Finish):Maps{
  const rng=random(f.charCodeAt(0)+37), base=swatches[f]
  const petals=f==='leaf'||f==='petal', col=petals?leaves(f==='petal',rng):canvas(N)
  const normal=canvas(N), packed=canvas(N)
  const A=col.getImageData(0,0,N,N),B=normal.createImageData(N,N),C=packed.createImageData(N,N)
  const d=A.data,e=B.data,g=C.data,h=new Float32Array(N*N)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const p=j*N+i,k=p*4, x=i*.25,y=j*.25, a=sample(atlas.cloud,x,y), fine=rng()-.5
    const b=sample(atlas.rock,x+a*3,y+a*3)
    let relief=.3*a+.14*fine, lum=1+.14*a+.14*fine,rough=195, moss=0, stripe=0
    switch(f){
      case 'wood': case 'paint': case 'bark': {
        const t=f==='bark'?x:y,along=f==='bark'?y:x, grain=sample(atlas.cloud,along*2,t*13+a*15)
        const vein=Math.cos(t*Math.PI*.75+a*8+grain*4)
        const crack=grain<-.54&&vein<0?1:0
        relief=.12*vein+.2*grain+.06*fine-crack*.8
        lum=1+.14*a+.2*grain+.066*vein-.38*crack+fine*.08
        if(f==='paint'){rough=119+60*crack;lum+=crack*.36; stripe=crack*.19}
        if(f==='bark'){relief*=2;lum+=b*.28}break
      }
      case 'stone': case 'gravel': {
        const pits=sample(atlas.rock,x*5+a*8,y*5+a*7)
        relief+=b*(f==='stone'?.19:1.3)+pits*.43
        lum+=b*(f==='stone'?.21:.44)+pits*.23
        moss=f==='stone'?Math.max(0,a+.12*pits-.21)*1.27:0
        break
      }
      case 'tile': {const curve=Math.cos(i*Math.PI/64);relief=curve*1.6+fine*.04-(j%256<6?.6:0);lum=.9+.12*curve+(j%256<6?-.46:0)+a*.08;rough=115;break}
      case 'paper':relief*=.2;lum=1+.05*a+fine*.06-((i%6===0||j%7===0)?.035:0);break
      case 'road': {
        const fleck=sample(atlas.rock,x*8,y*8)
        stripe=(i>62&&i<86||i>938&&i<962)&&fine>-.46-a*.1?.93:0
        lum+=fleck*.3+.09*sample(atlas.cloud,x*3,y*3)-.1*Math.cos(8*Math.PI*i/N)**12
        relief+=.3*fine+.32*fleck;rough=174+46*a
        break
      }
      case 'snow': lum=1+.091*a+.058*fine;relief=.18*a+.084*fine;rough=fine>.445?40:197;break
      case 'grass':{
        const thatch=sample(atlas.cloud,x*8+a*6,y*21)
        lum+=.29*a+.27*thatch+.16*fine;relief+=.35*thatch
        moss=Math.max(0,.22-1.2*a+.33*thatch)*.59
        break
      }
      case 'sand':{
        const tide=Math.sin(j*Math.PI/32+a*4)
        lum+=.12*a+.034*tide+.08*sample(atlas.rock,x*7,y*7);relief+=.19*tide;break
      }
      case 'leaf':case 'petal': relief=d[k+3]?d[k+1]/255:.39;rough=159;break
    }
    if(!petals){
      for(let t=0;t<3;t++)d[k+t]=base[t]*lum*(1-stripe)*(1-moss)+stripe*241+moss*[71,96,35][t]
      d[k+3]=255
    }
    h[p]=relief;g[k]=255-Math.max(0,-relief)*78;g[k+1]=rough+fine*42;g[k+2]=0;g[k+3]=255
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const p=j*N+i,k=p*4
    const sx=h[j*N+((i-1)&1023)]-h[j*N+((i+1)&1023)],sy=h[((j+1)&1023)*N+i]-h[((j-1)&1023)*N+i]
    const nz=127.5/Math.sqrt(sx*sx+sy*sy+1)
    e[k]=128+sx*nz;e[k+1]=128+sy*nz;e[k+2]=128+nz;e[k+3]=255
  }
  col.putImageData(A,0,0);normal.putImageData(B,0,0);packed.putImageData(C,0,0)
  function tex(c:CanvasRenderingContext2D){
    const t=new T.CanvasTexture(c.canvas)
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
    return t
  }
  const map=tex(col), orm=tex(packed)
  map.colorSpace=T.SRGBColorSpace
  return {map,normalMap:tex(normal),roughnessMap:orm,aoMap:orm}
}
export class Textures {
  private maps=new Map<Finish,Maps>()
  private materials=new Map<string,T.MeshStandardMaterial>()
  mat=(finish:Finish|'plain',color:T.ColorRepresentation=0xffffff,u=1,v=1)=>{
    const key=finish+'-'+new T.Color(color).getHexString()+'-'+u+'-'+v
    let m=this.materials.get(key)
    if(!m){
      m=new T.MeshStandardMaterial({color,roughness:1})
      if(finish!=='plain'){
        if(!this.maps.has(finish))this.maps.set(finish,generate(finish))
        const source=this.maps.get(finish)!
        for(const slot of Object.keys(source) as (keyof Maps)[]){
          const map=source[slot].clone();map.repeat.set(u,v);m[slot]=map
        }
        m.normalScale.setScalar(finish==='snow'?.48:.78)
        m.aoMapIntensity=.63
        m.userData.snow=finish==='snow'
        m.userData.wettable=['wood','stone','paint','road','tile','gravel'].includes(finish)
        m.userData.catchesSnow=finish==='grass'||finish==='bark'
        if(finish==='leaf'||finish==='petal'){m.alphaTest=.38;m.side=T.DoubleSide;m.userData.leaf=true;m.userData.wind=.14}
      }
      this.materials.set(key,m)
    }
    return m
  }
  dispose(){
    for(const maps of this.maps.values())for(const t of Object.values(maps))t.dispose()
    for(const m of this.materials.values()){
      for(const t of Object.values(m))if(t instanceof T.Texture)t.dispose()
      m.dispose()
    }
    this.maps.clear();this.materials.clear()
  }
}
