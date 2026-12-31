import {places} from './catalog'
const paths={
 rain:'<path d="M6 14a4.5 4.5 0 0 1-.3-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 1 1 18 14H6ZM8 17l-2 4m7-4-2 4m7-4-2 4"/>',
 snow:'<path d="M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4m12-14-1 4 4 1"/>',
 mist:'<path d="M5 5h13M1 10h13m4 0h4M3 15h4m4 0h10M5 20h13"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
 gear:'<path d="M7 3v18M17 3v18"/><circle cx="7" cy="9" r="3" fill="currentColor"/><circle cx="17" cy="15" r="3" fill="currentColor"/>',
 ticket:'<path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 5v2m0 4v2m0 4v2"/>',
 eye:'<path d="M2 12Q12-2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3.5"/>',
 style:'<circle cx="12" cy="12" r="9"/><path d="M12 3v18A9 9 0 0 0 12 3Z" fill="currentColor"/>',
 jump:'<path d="M12 18V3M5 10l7-7 7 7M5 21h14"/>',
 crouch:'<path d="M12 3v14M5 10l7 7 7-7M5 21h14"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
 next:'<path d="M2 12h19l-6-6"/>',
 wind:'<path d="M3 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.3-3.6M5 16h10a2.5 2.5 0 1 1-2.4 3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
 lock:'<circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
 sound:'<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
 action:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
 home:'<path d="M2 11 12 3 22 11M5 9v12h14V9M10 21v-7h4v7"/>'
}
export const icon=(i:keyof typeof paths)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[i]}</svg>`
const btn=(action:string,i:keyof typeof paths,label:string,cls='')=>`<button type="button" data-act="${action}" title="${label}" aria-label="${label}" class="round ${cls}">${icon(i)}</button>`
export const group=(id:string,options:string[])=>`<div class="choices" id="${id}">${options.map((o,i)=>`<button data-opt="${id}" data-value="${i}">${o}</button>`).join('')}</div>`
export const slider=(id:string,name:string,min:number,max:number,value:number,step=1)=>`<label class="slider">${name}<input type="range" id="${id}" min="${min}" max="${max}" value="${value}" step="${step}"><output>${value}</output></label>`
export function mount(){
  document.querySelector('#ui')!.innerHTML=`
  <section id="title">
    <div class="title-top"><span>${icon('wind')} 風の詩</span><span>四季漫游纪</span></div>
    <div class="wordmark">
      <div class="cap">KAZE <i>no</i> SHI</div>
      <h1>微风与<br>四季之诗<em>旅</em></h1>
      <p>风里有信，寄自四季。</p>
      <button class="begin" data-act="start">开始漫步 ${icon('next')}</button>
    </div>
    <div class="title-end"><span class="vertical">雪明かりの駅</span><div class="rule"></div><small id="firstPlace"></small></div>
    <div class="title-tools">${btn('trips','ticket','选择风景')}${btn('settings','gear','漫步设置')}</div>
  </section>
  <section id="hud" hidden>
    <button class="place" data-act="trips"><span id="season"></span><span id="placeText"></span>${icon('ticket')}</button>
    <div class="toptools">${btn('climate','sun','天气与光线 · R')}${btn('style','style','画风切换 · Tab')}${btn('camera','camera','拍照 · P')}${btn('book','book','微风记忆 · M')}${btn('hide','eye','纯享 · H')}${btn('settings','gear','设置 · Esc')}</div>
    <div class="desktop hint"><span>W A S D</span> 漫步　<span>⇧</span> 慢跑　<span>C</span> 蹲下　<span>空格</span> 跳跃　<span>拖动</span> 环顾</div>
    <div class="desktop lock">${btn('lock','lock','锁定视角 · L')}</div>
    <div class="mobile pad">${btn('crouch','crouch','蹲下')}${btn('jump','jump','跳跃')}</div>
    <button id="use" data-act="use" hidden>${icon('action')} <span></span><kbd class="desktop">E</kbd></button>
  </section>
  <section id="photo" hidden>
    <div id="grid"></div>
    <div class="photo-tools">${btn('camera','close','离开拍照')}${btn('climate','sun','天气与光线 · R')}<button data-act="grid" class="pill">九宫格</button></div>
    <div class="lens">${group('stock',['原色','冬晴','琥珀','青空','樱雾'])}${slider('fov','视角',24,85,54)}${slider('focus','焦点',.5,120,10,.5)}${slider('aperture','虚化',0,100,32)}${slider('grade','色调',-100,100,0)}${slider('exposure','曝光',-1.5,1.5,0,.1)}</div>
    <button class="shutter" data-act="capture" aria-label="按下快门"></button>
  </section>
  <aside id="forecast" hidden aria-label="天气与光线"></aside>
  <div id="dialog" hidden><article><header><div><small id="eyebrow"></small><h2></h2></div>${btn('close','close','关闭')}</header><section id="panel"></section></article></div>
  <div id="preview" hidden><figure><img alt="拍摄的风景"><figcaption></figcaption></figure>
  <button data-act="dismiss" class="pill">继续拍摄</button></div>
  <div id="toast" role="status"></div>
  `
}
export function ticket(i:number,total:number,active:boolean){
  const place=places[i]
  return `<button class="ticket ${active?'active':''}" style="--tint:${place.tint}" data-act="go" data-place="${i}">
    <strong>0${i+1}</strong><span><small>${place.romaji}</small><b>${place.name}</b>${place.stop}</span>
    <span class="stub">${place.season}<small>${total} / 3</small></span>
  </button>`
}
