export const places=[
  {id:'hokkaido',name:'北海道',stop:'朝里 · 雪国小站',romaji:'HOKKAIDO',season:'冬',tint:'#92b5c9',poem:'雪明かり　海へと続く　無人駅',weather:'初雪',route:'身后的天桥能看见海湾和列车。前方道口通向海边，山侧的白桦林尽头藏着一棵树。'},
  {id:'kyoto',name:'京都',stop:'稻荷 · 千本鸟居',romaji:'KYOTO',season:'秋',tint:'#c67856',poem:'山深く　鳥居を染める　紅葉かな',weather:'红叶',route:'循朱红鸟居上山，在分岔的小径寻找狐面绘马。沿溪听水，再往高处看灯火。'},
  {id:'twilight',name:'黄昏之时',stop:'山城 · 暮色湖畔',romaji:'TASOGARE',season:'暮',tint:'#9e8abb',poem:'星ひとつ　夕べの湖に　ほどけゆく',weather:'光尘',route:'先回望长阶尽头的灯海，再登上山脊。沿环湖小路向东，到木台上看彗星。'},
  {id:'kamakura',name:'镰仓',stop:'七里滨 · 江之电',romaji:'KAMAKURA',season:'夏',tint:'#54a6ad',poem:'夏の海　踏切の音　風に乗る',weather:'光尘',route:'沿绣球花坡道下海。过斑马线后往右走，去第二处道口看电车，往左走去灯塔。'},
  {id:'arashiyama',name:'岚山',stop:'渡月 · 夜樱竹林',romaji:'ARASHIYAMA',season:'春',tint:'#d1929e',poem:'花の夜　水に小さな　月ひとつ',weather:'樱吹雪',route:'朱桥前右转，沿河去渡月桥放河灯。直行过朱桥，穿过竹林便是临水茶亭。'}
]
export const routes=import.meta.glob<{default:(w:import('./engine/World').World)=>void}>('./scenes/*.ts')
export function read<T>(key:string,fallback:T):T{
  try{return JSON.parse(localStorage.getItem('kaze.1.'+key)??'null')??fallback}catch{return fallback}
}
export function save(key:string,value:unknown){
  try{localStorage.setItem('kaze.1.'+key,JSON.stringify(value));return true}catch{return false}
}

