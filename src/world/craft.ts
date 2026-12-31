import * as T from 'three'
import type { World } from '../engine/World'

// Use a local joiner's frame for each assembly. All copies that share a tool
// profile and a finish use the same instanced draw, including across buildings.
type Stock = {
  shape: T.BufferGeometry
  rows: Map<T.Material, { transform: T.Matrix4, color: T.Color }[]>
}
type Workshop = { stock: Map<string, Stock>, paints: Map<string, T.MeshStandardMaterial> }
const workshops = new WeakMap<World, Workshop>()

function shop(w: World) {
  let ws = workshops.get(w)
  if (!ws) {
    ws = { stock: new Map(), paints: new Map() }
    workshops.set(w, ws)
  }
  return ws
}

// Scenes can have many glowing windows. Independent groups switch on at
// slightly different hours without paying for a new material per window.
export function paint(w: World, key: string, create: () => T.MeshStandardMaterial) {
  const paints = shop(w).paints
  let p = paints.get(key)
  if (!p) {
    p = create()
    paints.set(key, p)
  }
  return p
}

export function lamp(w: World, group = 0, torch = false) {
  return paint(w, 'lamp-' + group + '-' + torch, () => {
    const m = w.mat('paper').clone()
    m.color.set([0xf9d5a1, 0xffd9a8, 0xffd6bf, 0xffefcb][group % 4])
    m.emissive.set([0xff9c49, 0xffbf72, 0xff9864, 0xffdb92][group % 4])
    w.light(m, torch ? 2.9 : 1.5, torch ? .48 : .055)
    if (torch) w.tick(t => {
      m.emissive.g = .33 + .028 * Math.sin(9 * t + group) + .032 * Math.sin(18.8 * t)
    })
    return m
  })
}

export function finishCraft(w: World) {
  const ws = workshops.get(w)
  if (!ws) return
  for (const [name, { shape, rows }] of ws.stock) {
    for (const [material, copies] of rows) {
      const obj = new T.InstancedMesh(shape, material, copies.length)
      obj.name = name
      obj.castShadow = !name.startsWith('distant')
      obj.receiveShadow = true
      copies.forEach(({ transform, color }, i) => {
        obj.setMatrixAt(i, transform)
        obj.setColorAt(i, color)
      })
      w.scene.add(obj)
    }
  }
  workshops.delete(w)
}

type Vec = [number, number, number]
type Pigment = T.Material | number
export class Craft {
  private basis: T.Matrix4
  constructor(readonly w: World, x=0, y=0, z=0, yaw=0, readonly scale=1) {
    this.basis = new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(scale, scale, scale))
    this.basis.setPosition(x, y, z)
  }
  point(x:number, y:number, z:number): Vec {
    const p = new T.Vector3(x, y, z).applyMatrix4(this.basis)
    return [p.x, p.y, p.z]
  }
  add(key: string, geometry: () => T.BufferGeometry, mat: Pigment, center: Vec,
    size: Vec, rotation?: T.Quaternion | Vec, tint=0xffffff) {
    const stock = shop(this.w).stock
    let record = stock.get(key)
    if (!record) {
      record = {shape: geometry(), rows: new Map()}
      stock.set(key, record)
    }
    const material = typeof mat === 'number' ? this.w.mat('plain') : mat
    let list = record.rows.get(material)
    if (!list) {
      list = []
      record.rows.set(material, list)
    }
    const q = rotation instanceof T.Quaternion ? rotation :
      new T.Quaternion().setFromEuler(new T.Euler(...(rotation ?? [0,0,0] as Vec)))
    const transform = new T.Matrix4().compose(new T.Vector3(...center), q, new T.Vector3(...size))
    list.push({ transform: transform.premultiply(this.basis), color: new T.Color(typeof mat === 'number' ? mat : tint) })
  }
  box(mat: Pigment, x: number, y: number, z: number, dx: number, dy: number, dz: number,
    rotation?: T.Quaternion | Vec, tint=0xffffff) {
    this.add('joinery', () => new T.BoxGeometry(), mat, [x,y,z], [dx,dy,dz], rotation, tint)
  }
  column(mat: Pigment, x: number, y: number, z: number, radius: number, height: number,
    ratio=1, sides=12, rot?: T.Quaternion | Vec, tint=0xffffff) {
    this.add('turned-'+ratio+'-'+sides, () => new T.CylinderGeometry(ratio, 1, 1, sides),
      mat, [x,y,z], [radius,height,radius], rot, tint)
  }
  lathe(key: string, profile: [number,number][], mat: Pigment, x:number, y:number, z:number,
    scale=1, sides=18, tint=0xffffff) {
    this.add(key, () => new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)), sides),
      mat, [x,y,z], [scale,scale,scale], undefined, tint)
  }
  beam(mat: Pigment, start: Vec, end: Vec, diameter: number, depth?: number) {
    const a = new T.Vector3(...start), b = new T.Vector3(...end)
    const mid = a.clone().lerp(b, .5)
    const length = a.distanceTo(b)
    const rot = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), b.sub(a).normalize())
    if (depth) this.box(mat, mid.x, mid.y, mid.z, diameter, length, depth, rot)
    else this.column(mat, mid.x, mid.y, mid.z, diameter*.5, length, 1, 12, rot)
  }
}
