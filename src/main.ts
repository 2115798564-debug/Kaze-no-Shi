import './style.css'
import * as T from 'three'
import {Journey,type Card} from './engine/Journey'
import {Soundscape} from './engine/Audio'
import {AssetManager} from './engine/AssetManager'
import {places,routes,read,save} from './catalog'
import {mount,group,slider,ticket,icon} from './ui'

mount()
const $=<E extends HTMLElement=HTMLElement>(q:string)=>document.querySelector<E>(q)!
const val=(id:string)=>Number($<HTMLInputElement>('#'+id).value)
const canvas=$<HTMLCanvasElement>('#land'),loading=$('#loading')
const audio=new Soundscape(),assets=new AssetManager()
const touch=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)
function failure(msg:string){
  loading.classList.remove('out');$('#loading p').textContent=msg;$('#loading small').textContent='点此重新载入'
  loading.onclick=()=>location.reload()
}
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
if(!gl){failure('此浏览器未启用 WebGL 2，请开启硬件加速或换用支持的浏览器。');throw Error('WebGL2 unavailable')}
const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false,antialias:false})
const gpu=gl.getExtension('WEBGL_debug_renderer_info')
const gpuName=gpu?String(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL)):''
const limited=touch&&(/Mali-4|Adreno.*[34]\d\d|PowerVR Rogue/i.test(gpuName)||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)
const pref=read('settings',{quality:touch?(limited?0:1):3,bob:!matchMedia('(prefers-reduced-motion:reduce)').matches,anime:false,volume:70,music:43,muted:false})
const cards=read<Card[]>('cards',[])
let journey:Journey, busy=true,lost=false,title=true,photo=false,pure=false,modal='',preview=false
let last=performance.now(),toastId=0,photoURL='',capturing=false,generation=0
const hidden=(q:string,flag:boolean)=>$(q).hidden=flag
const found=(id:string)=>cards.some(c=>c.id===id)
const count=(scene:number)=>cards.filter(c=>c.scene===scene).length
const escapeText=(s:string)=>{const e=document.createElement('span');e.textContent=s;return e.innerHTML}
function toast(msg:string){
  const box=$('#toast');box.textContent=msg;box.classList.add('show')
  clearTimeout(toastId);toastId=window.setTimeout(()=>box.classList.remove('show'),2700)
}
function collect(card:Card){
  if(found(card.id))return
  // Keep a small print of the actual sky, season, hour and viewpoint of discovery.
  try{
    journey.graphics.render(.001,journey.time)
    const paper=document.createElement('canvas')
    paper.width=560;paper.height=245
    const scale=Math.max(paper.width/canvas.width,paper.height/canvas.height)
    const w=canvas.width*scale,h=canvas.height*scale
    paper.getContext('2d')!.drawImage(canvas,(paper.width-w)/2,(paper.height-h)/2,w,h)
    card.image=paper.toDataURL('image/jpeg',.8)
  }catch{toast('未能冲印风景，已保留诗句')}
  cards.push(card);if(!save('cards',cards))toast('浏览器未允许存档，记忆将保留至本次漫步结束')
  dialog('book',card)
}
function applySound(){
  audio.volume=pref.volume/100;audio.music=pref.muted?0:pref.music/100
}
applySound()
const unlock=()=>audio.unlock()
document.addEventListener('pointerdown',unlock,{capture:true})
document.addEventListener('keydown',unlock,{capture:true})
document.addEventListener('touchend',unlock,{passive:true})
let film=0,scale=1,sampleSeconds=0,sampleFrames=0,fastWindows=0
function resize(high=false){
  if(!journey||lost)return
  const q=pref.quality
  const ratio=Math.min(devicePixelRatio,touch?1.5:2)*[.64,.82,1,1][q]*(photo?1:scale)
  const hi=Math.min(touch?1.5:3,Math.max(ratio,1920/Math.max(innerWidth,innerHeight)))
  journey.graphics.resize(innerWidth,innerHeight,high?hi:ratio,q)
  lens()
}
// Skip compilation, menus and stills. Two sustained fast samples are required to raise resolution.
function adapt(dt:number){
  if(!touch||title||modal||photo||journey.time<2)return
  sampleSeconds+=dt;sampleFrames++
  if(sampleSeconds<2.4)return
  const fps=sampleFrames/sampleSeconds
  sampleSeconds=sampleFrames=0
  fastWindows=fps>49?fastWindows+1:0
  const next=fps<26?Math.max(.7,scale-.1):fastWindows>=2?Math.min(1,scale+.1):scale
  if(Math.abs(next-scale)>.05){scale=next;fastWindows=0;resize()}
}
const forecasts:number[]=places.map((_,i)=>i===0?4:i===3?0:1)
const symbols=['sun','wind','rain','mist','snow'] as const
function skies(){
  const p=places[journey.index]
  const names=['晴',p.weather,'雨','薄雾','雪']
  const buttons=(journey.index===0?[0,2,4,3]:[0,2,4,3,1]).map(i=>
    `<button data-opt="weather" data-value="${i}">${icon(symbols[i])}${names[i]}</button>`).join('')
  return `<div class="setting">天气</div><div id="weather" class="choices">${buttons}</div>
    <div class="setting">光线</div>${group('hour',['清晨','正午','黄昏','深夜'])}`
}
function showForecast(open:boolean){
  if(open&&document.pointerLockElement)document.exitPointerLock()
  if(open){clearTimeout(toastId);$('#toast').classList.remove('show')}
  const box=$('#forecast')
  box.hidden=!open;box.classList.toggle('left',photo)
  box.innerHTML=open?skies():''
  for(const b of document.querySelectorAll('[data-act=climate]'))b.setAttribute('aria-expanded',String(open))
  if(open)highlight()
}
function weatherIcon(){
  const mode=journey.weather.mode
  for(const b of document.querySelectorAll('[data-act=climate]')){
    b.innerHTML=icon(symbols[mode])
    const label='天气与光线 · R　当前'+['晴',places[journey.index].weather,'雨','薄雾','雪'][mode]
    b.setAttribute('aria-label',label);b.setAttribute('title',label)
  }
}
function settings(){
  const p=places[journey.index]
  return `${skies()}
    <div class="setting">画质</div>${group('quality',['流畅','均衡','高','极高'])}
    ${slider('volume','环境音',0,100,pref.volume)}${slider('music','钢琴声',0,100,pref.music)}
    <div class="row"><button class="pill" data-act="mute">${icon('sound')}钢琴${pref.muted?'关':'开'}</button>
    <button class="pill" data-act="bob">镜头起伏${pref.bob?'开':'关'}</button>
    <button class="pill" data-act="style">${pref.anime?'动漫':'写实'}画风</button></div>
    <p>${p.route}</p>
    <p>${touch?'左半屏推动摇杆，推至外圈慢跑。右半屏拖动环顾，轻点画面可起身或退出纯享。点天气图标可切换天气和光线。':'WASD 或方向键移动，Shift 慢跑，空格跳跃，C 蹲下。拖动环顾，L 锁定，Esc 解锁。E 互动或起身，Tab 切换画风，R 天气与光线，H 纯享，P 拍照，M 图鉴，T 车票。'}</p>
    <div class="row"><button class="pill" data-act="trips">${icon('ticket')}换乘</button>
    <button class="pill" data-act="reset">返回起点</button><button class="pill" data-act="home">${icon('home')}标题</button></div>`
}
const times=[6.65,12,17.95,22.4]
function highlight(){
  for(const el of document.querySelectorAll<HTMLButtonElement>('[data-opt]')){
    const id=el.dataset.opt
    const option=id==='stock'?film:id==='quality'?pref.quality:id==='weather'?journey.weather.mode:times.reduce((a,t,i)=>Math.abs(t-journey.hour)<Math.abs(times[a]-journey.hour)?i:a,0)
    el.classList.toggle('on',option===Number(el.dataset.value))
    el.setAttribute('aria-pressed',String(el.classList.contains('on')))
  }
}
function dialog(name:string,newCard?:Card){
  showForecast(false)
  modal=name
  if(!name){sync();return}
  const isTrip=name==='trips',isBook=name==='book'
  $('#eyebrow').textContent=isTrip?'FIVE STOPS · 乗車券':isBook?'POSTCARDS    '+cards.length+' / 15':'KAZE NO SHI'
  $('h2').textContent=isTrip?'下一站，去哪里':isBook?(newCard?'收到一封风的来信':'微风记忆'):'漫步设置'
  const p=$('#panel')
  if(isTrip)p.innerHTML=places.map((_,i)=>ticket(i,count(i),journey.index===i)).join('')
  else if(isBook){
    p.replaceChildren()
    const order=places.map((_,i)=>i)
    if(newCard)order.unshift(...order.splice(newCard.scene,1))
    for(const i of order){
      const h=document.createElement('h3');h.textContent=places[i].name+'　'+count(i)+' / 3';p.append(h)
      const all=cards.filter(c=>c.scene===i).reverse()
      for(const c of all){
        const photo=c.image&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(c.image)?`<img src="${c.image}" alt="${places[i].name}的记忆">`:''
        p.insertAdjacentHTML('beforeend',`<div class="card">${photo}<small>${places[i].romaji}　·　${places[i].season}</small><p>${escapeText(c.cn)}</p><div>${escapeText(c.ja)}</div></div>`)
      }
      if(all.length<3)p.insertAdjacentHTML('beforeend','<div class="locked">◇　'+(3-all.length)+' 封来信仍在风里</div>')
    }
  }else{p.innerHTML=settings();highlight()}
  $('article').scrollTop=0;sync()
}
function lens(){
  const g=journey.graphics,c=journey.camera
  const seated=journey.walkControl.seated
  const fov=photo?val('fov'):64+12*(1-T.MathUtils.smoothstep(c.aspect,.46,1.05))
  if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix()}
  g.dof(photo||seated,photo?val('focus'):9,photo?val('aperture')/100:.21)
  g.grade=photo?val('grade')/100:0
  g.film(photo?film:0,photo?val('exposure'):0)
}
function sync(){
  if(!$('#forecast').hidden)showForecast(false)
  const w=journey.walkControl,p=places[journey.index]
  w.enabled=!busy&&!title&&!modal&&!preview;w.still=photo;w.bob=pref.bob
  journey.graphics.anime=pref.anime
  hidden('#title',!title||!!modal||busy)
  hidden('#hud',busy||title||photo||pure||w.seated||!!modal)
  hidden('#photo',!photo||preview||!!modal||busy)
  hidden('#dialog',!modal);hidden('#preview',!preview)
  $('#firstPlace').textContent='0'+(journey.index+1)+'　/　'+p.romaji
  $('.vertical').textContent=p.poem.split('　').slice(-1)[0]+'の風景'
  $('#season').textContent=p.season
  $('#placeText').innerHTML=p.name+'<small>'+p.romaji+'</small>'
  $('[data-act=style]').classList.toggle('chosen',pref.anime)
  $('[data-act=crouch]').classList.toggle('chosen',journey.crouch)
  if(!busy)lens()
}
async function load(index:number,stayTitle=false){
  const request=++generation
  busy=true;modal='';preview=false;photo=false;pure=false;title=stayTitle
  const place=places[index]
  loading.onclick=null;loading.classList.remove('out');$('#loading p').textContent=place.poem;$('#loading small').textContent=place.name+'　·　'+place.stop
  if(journey?.walkControl)sync()
  await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
  try{
    const module=await routes['./scenes/'+place.id+'.ts']()
    if(request!==generation||lost)return
    journey?.dispose();audio.reset(index)
    const created=journey=new Journey(index,renderer,audio,{notify:toast,collect,found})
    created.weather.mode=forecasts[index]
    weatherIcon()
    module.default(journey)
    await created.finish(place.id,assets)
    if(request!==generation||lost){created.dispose();return}
    sampleFrames=sampleSeconds=fastWindows=0
    resize()
    journey.graphics.anime=pref.anime
    journey.advance(.016,title)
    last=performance.now();busy=false;sync()
    loading.classList.add('out')
  }catch(err){console.error(err);failure('风景加载中断，点击重试')}
}
function use(){
  if(journey.walkControl.seated){journey.walkControl.stand();sync();return}
  if(!photo){journey.closest()?.action();sync();if(journey.walkControl.seated)toast('轻点画面或按 E 起身')}
}
async function capture(){
  if(!photo||capturing||preview)return
  capturing=true
  try{
    audio.shutter();resize(true);journey.graphics.render(.016,journey.time)
    const shot=new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG 保存失败')),'image/png'))
    const blob=await shot
    if(photo){
      if(photoURL)URL.revokeObjectURL(photoURL)
      photoURL=URL.createObjectURL(blob)
      $<HTMLImageElement>('#preview img').src=photoURL
      $('figcaption').textContent=places[journey.index].name+'　·　'+(touch?'长按图片保存至相册':'照片已生成，右键可另存')
      if(!touch){
        const link=document.createElement('a');link.href=photoURL;link.download='kaze-'+places[journey.index].id+'-'+Date.now()+'.png';link.click()
      }
      preview=true;sync()
    }
  }catch(e){console.warn(e);toast('照片生成失败，请调低画质后重试')}
  finally{resize();capturing=false}
}
function action(act:string,el?:HTMLElement){
  if(busy||lost)return
  const w=journey.walkControl
  switch(act){
    case 'climate':showForecast($('#forecast').hidden);return
    case 'start':title=false;journey.camera.position.copy(journey.player);toast(touch?'左侧移动，右侧环顾。靠近圆点即可互动。':places[journey.index].route);break
    case 'home':void load(journey.index,true);return
    case 'reset':void load(journey.index);return
    case 'go':void load(Number(el?.dataset.place));return
    case 'settings':case 'trips':case 'book':dialog(act);return
    case 'close':dialog('');return
    case 'camera':photo=!photo;highlight();if(touch&&scale<1)resize();break
    case 'dismiss':preview=false;break
    case 'grid':$('#grid').hidden=!$('#grid').hidden;break
    case 'capture':void capture();return
    case 'jump':w.jump();break
    case 'crouch':w.toggleCrouch();el?.classList.toggle('chosen',journey.crouch);break
    case 'lock':if(w.locked)document.exitPointerLock();else void w.lock();break
    case 'hide':pure=!pure;if(pure)toast('轻点画面或按 H 恢复界面');break
    case 'use':use();return
    case 'style':pref.anime=!pref.anime;toast(pref.anime?'动漫　·　水彩映色':'写实　·　胶片光影');break
    case 'bob':pref.bob=!pref.bob;break
    case 'mute':pref.muted=!pref.muted;applySound();break
  }
  if(['style','bob','mute'].includes(act)){
    save('settings',pref)
    if(modal==='settings'){const scroll=$('article').scrollTop;dialog('settings');$('article').scrollTop=scroll}
  }
  sync()
}
document.addEventListener('click',event=>{
  const el=(event.target as Element).closest<HTMLElement>('button')
  if(busy)return
  if(el?.dataset.act)action(el.dataset.act,el)
  if(event.target===$('#dialog'))dialog('')
  if(el?.dataset.opt){
    const n=Number(el.dataset.value)
    switch(el.dataset.opt){
      case 'hour':journey.hour=times[n];break
      case 'weather':forecasts[journey.index]=journey.weather.mode=n;weatherIcon();break
      case 'quality':pref.quality=n;scale=1;sampleSeconds=sampleFrames=fastWindows=0;resize();save('settings',pref);break
      case 'stock':film=n;lens();break
    }
    highlight()
  }
})
let down:T.Vector2|undefined
canvas.addEventListener('pointerdown',e=>{
  down=new T.Vector2(e.clientX,e.clientY)
  if(!$('#forecast').hidden)showForecast(false)
})
canvas.addEventListener('pointerup',e=>{
  if(!busy&&down&&down.distanceTo(new T.Vector2(e.clientX,e.clientY))<6){
    if(journey.walkControl.seated&&!photo)use()
    else if(pure&&!photo)action('hide')
  }
  down=undefined
})
document.addEventListener('input',e=>{
  const el=e.target as HTMLInputElement
  if(el.type!=='range'||busy)return
  el.nextElementSibling!.textContent=el.value
  if(el.id==='volume'||el.id==='music'){
    pref[el.id]=Number(el.value);applySound();save('settings',pref)
  }else lens()
})
document.addEventListener('keydown',e=>{
  if(busy||lost||e.repeat||e.metaKey||e.altKey||e.ctrlKey)return
  const key=e.code
  if(key==='Escape'&&!$('#forecast').hidden){showForecast(false);return}
  if(key==='Escape'){
    if(preview)action('dismiss')
    else if(modal)dialog('')
    else if(photo)action('camera')
    else if(journey.walkControl.seated)use()
    else if(pure)action('hide')
    else if(!journey.walkControl.locked)dialog('settings')
    return
  }
  if(modal||title||preview)return
  if(key==='KeyR'&&!pure&&!journey.walkControl.seated){e.preventDefault();action('climate');return}
  const shortcut:Record<string,string>={Tab:'style',KeyP:'camera',KeyE:'use',KeyH:'hide',KeyL:'lock',KeyM:'book',KeyT:'trips'}
  if(photo&&['Space','Enter'].includes(key)){e.preventDefault();action('capture');return}
  if(photo&&!['Tab','KeyP'].includes(key))return
  if(shortcut[key]){e.preventDefault();action(shortcut[key])}
})
window.addEventListener('resize',()=>{if(!busy)resize()})
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true;generation++
  // Release renderer bindings before the browser creates a new WebGL context.
  journey?.dispose()
  audio.reset(journey?.index??0)
  loading.classList.remove('out');$('#loading p').textContent='正在等候图形设备恢复';$('#loading small').textContent='记忆已保留'
})
canvas.addEventListener('webglcontextrestored',()=>{lost=false;void load(journey?.index??0,title)})
window.addEventListener('pagehide',e=>{if(!e.persisted){assets.dispose();if(photoURL)URL.revokeObjectURL(photoURL)}})
function loop(now:number){
  const dt=Math.max(.001,Math.min(.12,(now-last)/1000));last=now
  if(!busy&&!lost&&!document.hidden&&!preview&&!capturing){
    adapt(dt)
    journey.advance(dt,title)
    const near=journey.closest()
    hidden('#use',!near)
    if(near&&$('#use span').textContent!==near.label)$('#use span').textContent=near.label
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
void load(0,true)
