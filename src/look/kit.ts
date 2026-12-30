import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createRng } from '../engine/rng'

const cache = new Map<string, THREE.BufferGeometry>()
const unit = (key: string, make: () => THREE.BufferGeometry) => {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)!
}

/** Collects many small coloured parts and merges them into one mesh, so detail stays cheap to draw. */
export class Kit {
  private parts: THREE.BufferGeometry[] = []
  private frame = new THREE.Matrix4()
  readonly rng
  constructor(seed = 1) { this.rng = createRng(seed) }

  at(x: number, y: number, z: number, ry: number, build: () => void) {
    const saved = this.frame.clone()
    this.frame.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z))
    build()
    this.frame = saved
  }
  add(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, m: THREE.Matrix4, vary = 0.05) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone()
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.frame, m))
    const c = new THREE.Color(color).multiplyScalar(1 + (this.rng() - 0.5) * 2 * vary)
    const n = g.attributes.position.count
    const col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(col, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    this.parts.push(g)
  }
  private m(x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0) {
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))
  }
  /** Box centred at x,y,z. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation, rx = 0, ry = 0, rz = 0, vary = 0.05) {
    this.add(unit('box', () => new THREE.BoxGeometry(1, 1, 1)), color, this.m(x, y, z, w, h, d, rx, ry, rz), vary)
  }
  cyl(rTop: number, rBot: number, h: number, x: number, y: number, z: number, color: THREE.ColorRepresentation, seg = 10, rx = 0, ry = 0, rz = 0) {
    const k = rTop / Math.max(rBot, 1e-4)
    this.add(unit(`cyl${k.toFixed(2)}-${seg}`, () => new THREE.CylinderGeometry(k, 1, 1, seg)), color, this.m(x, y, z, rBot, h, rBot, rx, ry, rz))
  }
  ball(r: number, x: number, y: number, z: number, color: THREE.ColorRepresentation, sy = 1) {
    this.add(unit('ball', () => new THREE.IcosahedronGeometry(1, 1)), color, this.m(x, y, z, r, r * sy, r))
  }
  shape(points: [number, number][], depth: number, x: number, y: number, z: number, color: THREE.ColorRepresentation, ry = 0) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), { depth, bevelEnabled: false })
    g.translate(0, 0, -depth / 2)
    this.add(g, color, this.m(x, y, z, 1, 1, 1, 0, ry, 0))
  }
  build() { return mergeGeometries(this.parts) }
}
