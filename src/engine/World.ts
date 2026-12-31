import type * as T from 'three'
export type Finish = 'paint'|'wood'|'stone'|'tile'|'paper'|'bark'|'snow'|'road'|'leaf'|'petal'|'sand'|'grass'|'gravel'
export type Ground = 'snow'|'stone'|'wood'|'water'|'road'|'grass'|'sand'
export type Tree = 'birch'|'pine'|'maple'|'cherry'|'oak'|'bamboo'|'bare'|'hydrangea'
export type Sound = 'train'|'crossing'|'bell'|'chime'|'can'|'purr'|'splash'|'sea'|'brook'|'cicada'|'deer'|'bamboo'
export type Height = (x:number,z:number)=>number
export interface World {
  scene:T.Scene
  rng:()=>number
  time:number
  night:number
  player:T.Vector3
  running:boolean
  crouch:boolean
  sun:T.Vector3
  hour:number
  azimuth:number
  readonly weather:{rain:number,snow:number,covered:(x:number,y:number,z:number)=>boolean}
  shelter:(x:number,z:number,width:number,depth:number,roofY:number,yaw?:number)=>void
  spawn:(x:number,y:number,z:number,lookX:number,lookY:number,lookZ:number)=>void // eye and target
  terrain:(height:Height,finish:Finish,color:T.ColorRepresentation, size?:number,segments?:number)=>void // centered at origin; default size 320, 320 segments
  height:Height // raw terrain
  floor:Height // walkable, incl steps and decks
  surface:(x:number,z:number)=>Ground
  walk:(fn:(x:number,z:number)=>number|undefined,kind:Ground)=>void // last wins
  block:(x:number,z:number,radius:number)=>void
  wall:(x:number,z:number,width:number,depth:number,yaw?:number,active?:()=>boolean)=>void
  water:(x:number,z:number,y:number,width:number,depth:number,kind:'sea'|'lake'|'river',shore?:Height)=>void // shore=depth in metres (default y-height)
  ripple:(x:number,z:number)=>void
  mat:(finish:Finish|'plain',color?:T.ColorRepresentation,repeatX?:number,repeatY?:number)=>T.MeshStandardMaterial // cached white tint, warm natural maps
  tree:(kind:Tree,x:number,y:number,z:number,height:number)=>void
  grass:(x:number,y:number,z:number,width:number,height:number,color:T.ColorRepresentation)=>void // single tuft of grass
  tick:(fn:(time:number,dt:number)=>void)=>void
  light:(material:T.MeshStandardMaterial,intensity?:number,always?:number)=>void // auto emissiveIntensity=always+intensity*night, per-material delay
  seat:(x:number,y:number,z:number,lookX:number,lookY:number,lookZ:number,radius?:number)=>void // y seat surface
  interact:(x:number,y:number,z:number,label:string,action:()=>void,radius?:number)=>T.Vector3
  memory:(x:number,y:number,z:number,cn:string,ja:string)=>void // y at ground level
  sound:(kind:Sound,x:number,y:number,z:number,volume?:number)=>void // sea,brook,cicada loop
  notify:(message:string)=>void
  burst:(x:number,y:number,z:number,kind:'steam'|'gold'|'snow'|'splash')=>void
  animal:(kind:'cat'|'deer'|'gull'|'koi'|'firefly',x:number,y:number,z:number,radius?:number)=>void // radius for gull/koi/firefly group
}
