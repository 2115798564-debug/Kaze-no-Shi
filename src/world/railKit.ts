import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type Mat = T.Material
export type XYZ = [number, number, number]
const up = new T.Vector3(0, 1, 0)
const clean = new T.Quaternion()

/** Compact repeated details into instanced draws, including relative parts of animated groups. */
export class Stock {
  readonly root: T.Object3D
  private boxShape = new T.BoxGeometry()
  private postShape = new T.CylinderGeometry(1, 1, 1, 10)
  private rayShape = new T.CylinderGeometry(1, 1, 1, 5)
  private planeShape = new T.PlaneGeometry()
  private rounded = new Map<string, T.BufferGeometry>()
  private buckets = new Map<T.BufferGeometry, Map<Mat, T.Matrix4[]>>()
  constructor(root: T.Object3D) { this.root = root }

  place(g: T.BufferGeometry, m: Mat, xyz: XYZ, size: XYZ = [1,1,1], rot: XYZ | T.Quaternion = [0,0,0]) {
    const q = Array.isArray(rot) ? new T.Quaternion().setFromEuler(new T.Euler(...rot)) : rot
    const matrix = new T.Matrix4().compose(new T.Vector3(...xyz), q, new T.Vector3(...size))
    let bin = this.buckets.get(g)
    if (!bin) this.buckets.set(g, bin = new Map())
    const list = bin.get(m)
    if (list) list.push(matrix)
    else bin.set(m, [matrix])
  }

  box(m: Mat, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0, roll = 0, pitch = 0) {
    this.place(this.boxShape, m, [x,y,z], [sx,sy,sz], [pitch,yaw,roll])
  }

  round(m: Mat, x: number, y: number, z: number, sx: number, sy: number, sz: number, radius: number, yaw = 0) {
    const id = [sx,sy,sz,radius].join(',')
    let g = this.rounded.get(id)
    if (!g) {
      g = new RoundedBoxGeometry(sx, sy, sz, 2, radius)
      this.rounded.set(id, g)
    }
    this.place(g,m,[x,y,z], [1,1,1], [0,yaw,0])
  }

  panel(m: Mat, x: number, y: number, z: number, sx: number, sy: number, yaw = 0, pitch = 0) {
    this.place(this.planeShape,m,[x,y,z],[sx,sy,1],[pitch,yaw,0])
  }

  rod(m: Mat, a: XYZ, b: XYZ, radius: number, cable = false) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a))
    const d = dir.length()
    if (d < .00001) return
    const q = new T.Quaternion().setFromUnitVectors(up, dir.normalize())
    this.place(cable ? this.rayShape : this.postShape,m,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[radius,d,radius],q)
  }

  post(m: Mat, x: number, y: number, z: number, radius: number, height: number) {
    this.place(this.postShape,m,[x,y+height/2,z],[radius,height,radius],clean)
  }

  finish() {
    for (const [g, mats] of this.buckets) for (const [m, list] of mats) {
      let object: T.Mesh
      if (list.length === 1) {
        object = new T.Mesh(g,m)
        list[0].decompose(object.position,object.quaternion,object.scale)
      } else {
        const mesh = new T.InstancedMesh(g,m,list.length)
        list.forEach((v,i) => mesh.setMatrixAt(i,v))
        object = mesh
      }
      object.castShadow = !m.transparent && g !== this.rayShape && g !== this.planeShape
      object.receiveShadow = true
      this.root.add(object)
    }
    this.buckets.clear()
    this.rounded.clear()
  }
}

export function illustrated(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void, lit = 0) {
  const c = document.createElement('canvas')
  c.width = width; c.height = height
  const ctx = c.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  paint(ctx)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({map, roughness:.57, emissive:lit ? 0xffffff : 0, emissiveMap: lit ? map : null, emissiveIntensity:lit})
}

export function paint(color: number, metalness = 0, roughness = .66) {
  return new T.MeshStandardMaterial({color,metalness,roughness})
}

export function glow(color: number, intensity = 1) {
  return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.33})
}

