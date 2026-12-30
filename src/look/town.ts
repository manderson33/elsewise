import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Kit } from './kit'
import { BRIDGE_Z, bridgeDeck, bridgeX, COURT, height, RISE, riverX, WATER_Y } from './terrain'

export const C = {
  porcelain: '#efe9dc', cream: '#e6d9bd', stone: '#b9b3a5', stoneDark: '#8f8b80', timber: '#6d4c35', timberPale: '#a98258',
  terracotta: '#a4614a', terracottaPale: '#b88064', sage: '#8fa287', forest: '#2f5140', honey: '#dca44a', blue: '#6d8ea3', charcoal: '#2a3240', slate: '#5d6b70',
}
export interface Town { solid: THREE.BufferGeometry; glass: THREE.BufferGeometry; smoke: THREE.Vector3[]; lamps: THREE.Vector3[]; wheel: THREE.Vector3; footprints: [number, number, number][] }

interface HouseSpec { x: number; z: number; ry?: number; w?: number; d?: number; h?: number; pitch?: number; roof?: string; wall?: string; trim?: string; chimney?: boolean; timbered?: boolean; upper?: boolean; door?: boolean; y?: number }

export function buildTown(): Town {
  const k = new Kit(11), glass = new Kit(5)
  const smoke: THREE.Vector3[] = [], lamps: THREE.Vector3[] = [], footprints: [number, number, number][] = []
  const toWorld = (x: number, z: number, y: number, ry: number, l: [number, number, number]) => new THREE.Vector3(...l).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(x, y, z))
  const pane = (w: number, h: number, d: number, x: number, y: number, z: number) => glass.box(w, h, d, x, y, z, '#ffffff', 0, 0, 0, 0.45)

  /** Window on the +z face at local x, or on a side wall when side is set. */
  const win = (x: number, y: number, z: number, w = 0.34, h = 0.46, trim = C.porcelain, shutters?: string) => {
    pane(w, h, 0.05, x, y, z)
    k.box(w + 0.12, 0.06, 0.12, x, y + h / 2 + 0.03, z + 0.02, trim)
    k.box(w + 0.18, 0.06, 0.18, x, y - h / 2 - 0.03, z + 0.04, trim)
    for (const s of [-1, 1]) k.box(0.05, h, 0.1, x + (s * (w + 0.05)) / 2, y, z + 0.02, trim)
    k.box(0.03, h, 0.07, x, y, z + 0.01, trim); k.box(w, 0.03, 0.07, x, y + h * 0.1, z + 0.01, trim)
    if (shutters) for (const s of [-1, 1]) k.box(w * 0.48, h + 0.04, 0.05, x + s * (w * 0.78 + 0.05), y, z + 0.03, shutters)
  }
  const roofSlope = (len: number, run: number, rise: number, y: number, color: string, side: 1 | -1, tile = 0.3) => {
    const L = Math.hypot(run, rise), a = Math.atan2(rise, run)
    k.box(len - 0.04, 0.06, L, 0, y + rise / 2 + 0.03, (side * run) / 2, C.timber, side * a) // boards beneath, so no wall shows between tiles
    const rows = Math.ceil(L / 0.27), cols = Math.max(2, Math.round(len / tile)), cw = len / cols
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const t = (r + 0.5) / rows
      k.box(cw * 0.95, 0.09, (L / rows) * 1.34, -len / 2 + (c + 0.5) * cw, y + rise * (1 - t) + 0.085 + k.rng() * 0.018, side * run * t, color, side * (a + 0.07), 0, 0, 0.13)
    }
  }
  const house = (s: HouseSpec) => {
    const { x, z, ry = 0, w = 2.4, d = 1.8, h = 1.35, pitch = 1, roof = C.terracotta, wall = C.porcelain, trim = C.timber, chimney = true, timbered = false, upper = false, door = true } = s
    const y = s.y ?? Math.min(...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].map(([a, b]) => { const p = toWorld(x, z, 0, ry, [(a * w) / 2, 0, (b * d) / 2]); return height(p.x, p.z) })) + 0.08
    footprints.push([x, z, Math.max(w, d) * 0.62])
    k.at(x, y, z, ry, () => glass.at(x, y, z, ry, () => {
      const H = upper ? h * 1.85 : h
      k.box(w + 0.16, 0.9, d + 0.16, 0, -0.27, 0, C.stone)
      k.box(w, H, d, 0, 0.18 + H / 2, 0, wall)
      const top = 0.18 + H, ov = 0.26
      k.shape([[-d / 2, 0], [d / 2, 0], [0, pitch]], w, 0, top, 0, wall, Math.PI / 2)
      const run = d / 2 + ov, rise = pitch * (run / (d / 2))
      for (const side of [1, -1] as const) roofSlope(w + ov * 2, run, rise, top + pitch - rise, roof, side)
      for (let i = 0; i < Math.round(w / 0.3) + 2; i++) k.box(0.29, 0.1, 0.2, -w / 2 - ov + 0.14 + i * ((w + 2 * ov - 0.28) / (Math.round(w / 0.3) + 1)), top + pitch + 0.14, 0, roof, 0, 0, 0, 0.12)
      for (const e of [-1, 1]) for (const side of [1, -1]) k.box(0.07, 0.12, Math.hypot(run, rise), e * (w / 2 + ov), top + pitch - rise / 2 - 0.03, (side * run) / 2, trim, side * Math.atan2(rise, run))
      if (timbered) {
        for (const f of [-1, 1]) {
          for (let i = 0; i <= 4; i++) k.box(0.09, H, 0.05, -w / 2 + 0.045 + (i * (w - 0.09)) / 4, 0.18 + H / 2, f * (d / 2 + 0.015), trim)
          k.box(w, 0.09, 0.05, 0, top - 0.05, f * (d / 2 + 0.02), trim); k.box(w, 0.09, 0.05, 0, 0.18 + H * 0.5, f * (d / 2 + 0.02), trim)
        }
        for (const e of [-1, 1]) { k.box(0.05, 0.09, d, e * (w / 2 + 0.015), top - 0.03, 0, trim); k.box(0.05, pitch * 0.9, 0.09, e * (w / 2 + 0.015), top + pitch * 0.45, 0, trim) }
      }
      const shutter = [C.sage, C.blue, C.forest][Math.floor(k.rng() * 3)]
      const n = Math.max(2, Math.round(w / 1.05))
      for (const f of [0, 1]) k.at(0, 0, 0, f * Math.PI, () => glass.at(0, 0, 0, f * Math.PI, () => {
        const doorAt = door && f === 0 ? Math.floor(n / 2) : -1
        for (let i = 0; i < n; i++) {
          const wx = -w / 2 + ((i + 0.5) * w) / n
          if (i === doorAt) {
            k.box(0.48, 0.88, 0.08, wx, 0.6, d / 2 + 0.02, C.forest); k.box(0.62, 0.08, 0.16, wx, 1.08, d / 2 + 0.05, trim)
            k.box(0.7, 0.12, 0.36, wx, 0.12, d / 2 + 0.2, C.stone); k.box(0.86, 0.1, 0.56, wx, 0.0, d / 2 + 0.3, C.stoneDark)
            k.box(0.9, 0.06, 0.5, wx, 1.22, d / 2 + 0.24, roof, 0.35)
          } else win(wx, 0.18 + h * 0.56, d / 2 + 0.02, 0.34, 0.46, C.porcelain, shutter)
          if (upper) win(wx, 0.18 + h * 1.42, d / 2 + 0.02, 0.32, 0.42, C.porcelain, shutter)
        }
      }))
      for (const e of [1, -1]) k.at(0, 0, 0, (e * Math.PI) / 2, () => glass.at(0, 0, 0, (e * Math.PI) / 2, () => { win(0, top + pitch * 0.3, w / 2 + 0.03, 0.26, 0.32); win(0, 0.18 + h * 0.56, w / 2 + 0.03) }))
      if (chimney) {
        const cx = w * 0.28, cy = top + pitch * 0.75
        k.box(0.36, 1.05, 0.36, cx, cy, -d * 0.16, C.stone); k.box(0.46, 0.1, 0.46, cx, cy + 0.54, -d * 0.16, C.stoneDark)
        k.cyl(0.09, 0.12, 0.2, cx, cy + 0.68, -d * 0.16, C.terracotta)
        smoke.push(toWorld(x, z, y, ry, [cx, cy + 0.85, -d * 0.16]))
      }
    }))
  }
  const barrel = (x: number, z: number, y = height(x, z)) => { k.cyl(0.15, 0.15, 0.4, x, y + 0.2, z, C.timberPale, 9); k.cyl(0.165, 0.165, 0.04, x, y + 0.1, z, C.charcoal, 9); k.cyl(0.165, 0.165, 0.04, x, y + 0.31, z, C.charcoal, 9) }
  const crate = (x: number, z: number, s = 0.34, y = height(x, z)) => { const r = k.rng(); k.box(s, s, s, x, y + s / 2, z, C.timberPale, 0, r); k.box(s * 1.06, 0.05, s * 1.06, x, y + s * 0.86, z, C.timber, 0, r) }
  const lamp = (x: number, z: number, y = height(x, z)) => {
    k.cyl(0.035, 0.055, 1.35, x, y + 0.67, z, C.charcoal, 6); k.cyl(0.02, 0.15, 0.14, x, y + 1.6, z, C.charcoal, 6)
    glass.box(0.15, 0.2, 0.15, x, y + 1.43, z, '#ffffff', 0, 0, 0, 0); lamps.push(new THREE.Vector3(x, y + 1.43, z))
  }

  // ---- Homes ----
  house({ x: 19.6, z: 12.6, ry: -2.75, w: 2.7, roof: C.terracotta, timbered: true })
  house({ x: 23.4, z: 11.8, ry: -2.2, roof: C.terracottaPale, wall: C.cream })
  house({ x: 23.2, z: 6.6, ry: -1.35, roof: C.terracotta, upper: true, w: 2.3 })
  house({ x: 18.8, z: 6.2, ry: -0.2, roof: C.slate, wall: C.porcelain, timbered: true, w: 2.2 })
  house({ x: 12.4, z: 16.4, ry: -1.9, roof: C.terracottaPale, w: 2.6 })
  house({ x: 5.9, z: 14.6, ry: 1.35, roof: C.terracotta, wall: C.cream, timbered: true, w: 2.2 })
  house({ x: 22.4, z: 1.2, ry: -1.1, roof: C.terracotta, w: 2.5, timbered: true })
  house({ x: -9.6, z: 13.2, ry: 1.2, roof: C.terracotta, timbered: true })
  house({ x: -5.4, z: 16.4, ry: 2.9, roof: C.slate, wall: C.cream, w: 2.2 })
  house({ x: -13.2, z: 17, ry: 0.6, roof: C.terracottaPale, w: 2.4 })
  // Barn above the terraces
  house({ x: -21.6, z: -4.6, ry: 1.25, w: 3.6, d: 2.4, h: 1.5, pitch: 1.35, roof: C.terracotta, wall: C.timberPale, chimney: false, timbered: true })
  house({ x: -18.6, z: 8.4, ry: 1.7, w: 1.9, d: 1.5, h: 1.1, roof: C.slate, wall: C.stone })

  // ---- Workshop courtyard: L-shaped shop, forge and mill ----
    house({ x: 15.9, z: 4.9, ry: -Math.PI / 2, w: 4.6, d: 2.1, h: 1.5, roof: C.terracotta, timbered: true })
  const mill = { x: riverX(1) + 5.3, z: 0.9 }
  house({ x: mill.x, z: mill.z, ry: 0, w: 2.6, d: 2.5, h: 1.45, pitch: 1.45, roof: C.slate, wall: C.stone, upper: true, trim: C.timber })
  const wheel = new THREE.Vector3(mill.x - 1.95, 1.2, mill.z)
  k.box(1.4, 0.2, 0.24, mill.x - 1.7, 1.2, mill.z, C.timber); k.box(0.24, 2.1, 0.24, mill.x - 2.45, 0.2, mill.z, C.timber)
  // Open forge with a warm hearth
  const fy = height(10.9, 1.5)
  k.at(10.9, fy, 1.4, 0.05, () => glass.at(10.9, fy, 1.4, 0.05, () => {
    for (const [a, b] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) k.box(0.13, 1.5, 0.13, a, 0.75, b, C.timber)
    k.box(2.2, 1.4, 0.12, 0, 0.7, -0.75, C.stone)
    for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) k.box(0.31, 0.06, 0.4, -1.12 + c * 0.32, 1.95 - r * 0.09, -0.95 + r * 0.37, C.slate, 0.24, 0, 0, 0.12)
    k.box(0.8, 0.6, 0.55, -0.4, 0.3, -0.4, C.stoneDark); glass.box(0.5, 0.08, 0.32, -0.4, 0.63, -0.4, '#ffffff', 0, 0, 0, 0); k.box(0.5, 1.5, 0.35, -0.4, 1.5, -0.6, C.stone)
    k.box(0.36, 0.14, 0.16, 0.5, 0.5, 0.05, C.charcoal); k.cyl(0.13, 0.17, 0.42, 0.5, 0.21, 0.05, C.timber, 8)
  }))
  // Paving, well, timber yard
  const setts: [number, number][] = []
  for (let i = 0; i < 2600; i++) {
    const a = k.rng() * Math.PI * 2, r = Math.sqrt(k.rng()) * 3.7
    const x = COURT.x + Math.cos(a) * r * 1.15, z = COURT.z + Math.sin(a) * r * 0.95
    if (setts.some(([p, q]) => Math.hypot(p - x, q - z) < 0.27)) continue
    setts.push([x, z])
    k.box(0.25 + k.rng() * 0.08, 0.05, 0.2 + k.rng() * 0.06, x, 1.025, z, k.rng() > 0.35 ? C.stone : C.cream, 0, k.rng() * 0.5, 0, 0.12)
  }
  k.cyl(0.52, 0.56, 0.5, COURT.x, 1.25, COURT.z - 0.4, C.stone, 14); k.cyl(0.4, 0.4, 0.02, COURT.x, 1.51, COURT.z - 0.4, C.charcoal, 14)
  for (const s of [-1, 1]) k.box(0.08, 1.2, 0.08, COURT.x + s * 0.48, 1.9, COURT.z - 0.4, C.timber)
  k.box(1.1, 0.07, 0.07, COURT.x, 2.2, COURT.z - 0.4, C.timber)
  for (const s of [1, -1]) k.box(1.3, 0.06, 0.55, COURT.x, 2.6, COURT.z - 0.4 + s * 0.22, C.terracotta, s * 0.65)
  for (let l = 0; l < 4; l++) for (let i = 0; i < 5 - l; i++) k.cyl(0.12, 0.12, 1.9, 12.6, 1.13 + l * 0.2, 7.8 + i * 0.25 + l * 0.125, i % 2 ? C.timberPale : C.timber, 8, 0, 0, Math.PI / 2)
  for (let i = 0; i < 6; i++) k.box(1.7, 0.06, 0.22, 9.2, 1.06 + i * 0.07, 8.3, C.timberPale, 0, 0.05 * (i % 2))
  for (const [x, z] of [[14.5, 2.5], [14.2, 2.7], [12.3, 1.5], [12.2, 1.9], [14.6, 7.5]]) barrel(x, z)
  for (const [x, z] of [[10.9, 8.2], [11.2, 8.5], [14.3, 5.9], [14.4, 3.6]]) crate(x, z)
  crate(11.05, 8.35, 0.3, height(11, 8.3) + 0.35)
  // Handcart
  k.at(9.1, 1.06, 3.4, 0.7, () => { k.box(1.1, 0.08, 0.6, 0, 0.42, 0, C.timberPale); for (const s of [-1, 1]) { k.box(1.1, 0.22, 0.05, 0, 0.55, s * 0.3, C.timber); k.cyl(0.3, 0.3, 0.06, 0.1, 0.3, s * 0.38, C.timber, 12, Math.PI / 2); k.box(0.8, 0.05, 0.05, -0.9, 0.42, s * 0.22, C.timber) } k.ball(0.24, 0.1, 0.62, 0, C.honey, 0.7); k.ball(0.2, -0.25, 0.58, 0.05, C.honey, 0.7) })

  // ---- School and library on the rise ----
  const ry0 = height(RISE.x, RISE.z)
  house({ x: 10.7, z: -8.6, ry: 0.22, w: 4.6, d: 2.3, h: 1.7, pitch: 1.35, roof: C.terracotta, wall: C.porcelain, trim: C.porcelain, y: ry0 })
  k.at(10.7, ry0, -8.6, 0.22, () => { // bell tower
    k.box(0.95, 1.5, 0.95, 0, 3.35, 0, C.porcelain); k.box(1.15, 0.12, 1.15, 0, 4.1, 0, C.stone)
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.13, 0.75, 0.13, a * 0.38, 4.5, b * 0.38, C.porcelain)
    k.cyl(0.08, 0.2, 0.3, 0, 4.5, 0, C.honey, 10); k.cyl(0.02, 0.82, 0.95, 0, 5.35, 0, C.terracotta, 4, 0, Math.PI / 4); k.ball(0.07, 0, 5.9, 0, C.honey)
  })
  const lib = { x: 18.4, z: -10 }
  footprints.push([10.9, 1.4, 2], [lib.x, lib.z, 3.4], [10.7, -8.6, 3.2], [mill.x, mill.z, 2.4])
  k.at(lib.x, ry0, lib.z, -0.35, () => glass.at(lib.x, ry0, lib.z, -0.35, () => {
    k.cyl(2.35, 2.45, 0.5, 0, 0.1, 0, C.stone, 32); k.cyl(1.85, 1.85, 2.3, 0, 1.45, 0, C.porcelain, 32)
    k.cyl(2.2, 2.2, 0.18, 0, 2.66, 0, C.porcelain, 32); k.cyl(2.28, 2.28, 0.08, 0, 2.8, 0, C.stone, 32)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      k.cyl(0.09, 0.11, 2.2, Math.sin(a) * 2.1, 1.45, Math.cos(a) * 2.1, C.porcelain, 8)
      const b = a + Math.PI / 16
      k.at(0, 0, 0, b, () => glass.at(0, 0, 0, b, () => {
        if (i === 0) { k.box(0.6, 1.4, 0.08, 0, 1.05, 1.84, C.forest); return }
        glass.box(0.36, 1.3, 0.06, 0, 1.45, 1.83, '#ffffff', 0, 0, 0, 0.3)
        k.box(0.03, 1.3, 0.08, 0, 1.45, 1.84, C.porcelain); for (const yy of [1.1, 1.55, 1.95]) k.box(0.36, 0.03, 0.08, 0, yy, 1.84, C.porcelain)
        k.box(0.5, 0.07, 0.14, 0, 0.78, 1.84, C.stone)
      }))
    }
    k.cyl(1.5, 1.5, 0.55, 0, 3.05, 0, C.porcelain, 24)
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; glass.box(0.3, 0.32, 0.06, Math.sin(a) * 1.5, 3.08, Math.cos(a) * 1.5, '#ffffff', 0, a, 0, 0.2) }
    const dome = new THREE.SphereGeometry(1.62, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2)
    k.add(dome, C.sage, new THREE.Matrix4().makeScale(1, 0.82, 1).setPosition(0, 3.32, 0))
    for (let i = 0; i < 14; i++) k.at(0, 3.32, 0, (i / 14) * Math.PI * 2, () => { for (let j = 0; j < 7; j++) { const t = ((j + 0.5) / 7) * (Math.PI / 2); k.box(0.05, 0.05, 0.38, 0, Math.sin(t) * 1.35, Math.cos(t) * 1.65, C.forest, t) } })
    k.cyl(0.3, 0.34, 0.45, 0, 4.8, 0, C.porcelain, 12); k.cyl(0.02, 0.42, 0.4, 0, 5.2, 0, C.sage, 12); k.ball(0.08, 0, 5.45, 0, C.honey)
  }))
  // Stone stair up the rise
  for (let i = 0; i < 22; i++) { const z = 0.4 - i * 0.3; const x = 13.75 - Math.max(0, i - 10) * 0.02; k.box(1.15, 0.22, 0.36, x, height(x, z) + 0.02, z, C.stone, 0, (k.rng() - 0.5) * 0.05) }

  // ---- Bridge ----
  const span = 5.2, half = 0.95
  const outline: [number, number][] = []
  for (let i = 0; i <= 28; i++) { const x = -span + (i / 28) * span * 2; outline.push([x, bridgeDeck(bridgeX + x) - 0.06]) }
  const arch = (cx: number, r: number, base: number) => { const out: [number, number][] = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; out.push([cx + Math.cos(a) * r, base + Math.sin(a) * r]) } return out }
  const arches = [{ cx: 1.45, r: 1.12 }, { cx: -1.45, r: 1.12 }]
  const under: [number, number][] = [[span, -0.6]]
  for (const a of arches) under.push([a.cx + a.r, -1], ...arch(a.cx, a.r, 0.18), [a.cx - a.r, -1])
  under.push([-span, -0.6])
  k.shape([...outline, ...under], half * 2, bridgeX, 0, BRIDGE_Z, C.stone)
  for (const f of [-1, 1]) {
    for (const a of arches) for (let i = 0; i < 13; i++) { const t = ((i + 0.5) / 13) * Math.PI; k.box(0.2, 0.26, 0.1, bridgeX + a.cx + Math.cos(t) * (a.r + 0.12), 0.18 + Math.sin(t) * (a.r + 0.12), BRIDGE_Z + f * (half + 0.03), C.porcelain, 0, 0, t - Math.PI / 2, 0.12) }
    for (let i = 0; i < 30; i++) { const x = bridgeX - span + 0.17 + i * ((span * 2 - 0.34) / 29); const y = bridgeDeck(x); k.box(0.35, 0.4, 0.2, x, y + 0.16, BRIDGE_Z + f * (half - 0.06), C.stone, 0, 0, 0, 0.12); k.box(0.36, 0.08, 0.28, x, y + 0.4, BRIDGE_Z + f * (half - 0.06), C.porcelain, 0, 0, 0, 0.06) }
    k.cyl(0.02, 0.42, 1.0, bridgeX, 0.35, BRIDGE_Z + f * (half + 0.05), C.stoneDark, 4, 0, Math.PI / 4)
  }
  for (let i = 0; i < 40; i++) for (let j = 0; j < 5; j++) { const x = bridgeX - span + 0.13 + i * 0.262; k.box(0.24, 0.05, 0.3, x, bridgeDeck(x), BRIDGE_Z - 0.62 + j * 0.31, C.cream, 0, 0, 0, 0.12) }
  for (const s of [-1, 1]) for (const f of [-1, 1]) lamp(bridgeX + s * 5.3, BRIDGE_Z + f * 1.05)

  // ---- Terrace walls, hedges, fences, jetty ----
  for (let z = -17; z < 17; z += 0.3) {
    let last = 0
    for (let x = -5.6; x > -26.5; x -= 0.04) {
      const level = Math.floor((height(x, z) - 1) / 0.8 + 0.12)
      if (level > last) { for (let j = 0; j < 3; j++) k.box(0.24, 0.27, 0.32, x + 0.1 - j * 0.03, 1 + last * 0.8 + 0.12 + j * 0.27, z + k.rng() * 0.08, k.rng() > 0.5 ? C.stone : C.stoneDark, 0, (k.rng() - 0.5) * 0.4, 0, 0.14); last = level }
    }
  }
  const fence = (pts: [number, number][]) => pts.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.55), ang = -Math.atan2(bz - az, bx - ax)
    for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = height(x, z); k.box(0.07, 0.55, 0.07, x, y + 0.24, z, C.timberPale); for (const h of [0.2, 0.4]) k.box(L / n, 0.05, 0.04, x, y + h, z, C.timberPale, 0, ang) }
  })
  fence([[16.6, 14.6], [21, 15.6], [25.4, 14.6]]); fence([[20, 3.6], [25.2, 3.8], [25.4, 9]]); fence([[7.6, 17.6], [10.4, 18.4], [14.6, 18.2]])
  for (const [x, z] of [[14.7, 0.6], [12.6, -4.9], [15.8, -6.6], [16.6, 9.9], [7.3, 11], [-7.9, 10.6], [13.9, 3.2]]) lamp(x, z)
  const jz = 12, jx = riverX(jz) + 3.1
  for (let i = 0; i < 9; i++) k.box(0.2, 0.06, 0.95, jx - 1.9 + i * 0.24, 0.62, jz, C.timberPale)
  for (const [a, b] of [[-1.8, -0.4], [-1.8, 0.4], [-0.6, -0.4], [-0.6, 0.4]]) k.cyl(0.06, 0.06, 1.6, jx + a, 0.1, jz + b, C.timber, 6)
  k.at(jx - 2.7, WATER_Y, jz + 0.3, 0.25, () => { // rowing boat
    k.add(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), C.blue, new THREE.Matrix4().makeScale(0.36, 0.3, 0.95).setPosition(0, 0.24, 0), 0)
    k.add(new THREE.TorusGeometry(1, 0.05, 5, 22).rotateX(Math.PI / 2), C.porcelain, new THREE.Matrix4().makeScale(0.36, 0.7, 0.95).setPosition(0, 0.25, 0), 0)
    k.add(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), C.timber, new THREE.Matrix4().makeScale(0.34, 1, 0.92).setPosition(0, 0.2, 0), 0)
    for (const z of [-0.35, 0.3]) k.box(0.62, 0.04, 0.16, 0, 0.27, z, C.timberPale)
    k.box(0.04, 0.04, 1.6, 0.12, 0.32, 0, C.timberPale, 0.03, 0.25)
  })
  // Washing line, scarecrow, market awning, beehives
  k.at(21.2, height(21.2, 9), 9, 0.3, () => { for (const s of [-1, 1]) k.box(0.06, 1.1, 0.06, s * 1.1, 0.55, 0, C.timber); k.box(2.2, 0.02, 0.02, 0, 1.04, 0, C.charcoal); [C.porcelain, C.blue, C.terracottaPale, C.porcelain, C.honey].forEach((c, i) => k.box(0.3, 0.42, 0.03, -0.8 + i * 0.4, 0.82, 0, c)) })
  k.at(-14.4, height(-14.4, -1.4), -1.4, 0.6, () => { k.box(0.07, 1.3, 0.07, 0, 0.65, 0, C.timber); k.box(0.95, 0.07, 0.07, 0, 0.95, 0, C.timber); k.box(0.42, 0.5, 0.2, 0, 0.82, 0, C.blue); k.ball(0.15, 0, 1.25, 0, C.cream); k.cyl(0.02, 0.24, 0.22, 0, 1.42, 0, C.honey, 10) })
  k.at(8.1, 1.05, 4.0, 1.3, () => { for (const [a, b] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) k.box(0.06, 1.15, 0.06, a, 0.57, b, C.timber); for (let i = 0; i < 6; i++) k.box(0.27, 0.04, 1.15, -0.68 + i * 0.27, 1.2, 0, i % 2 ? C.porcelain : C.terracotta, 0.2); k.box(1.4, 0.08, 0.6, 0, 0.5, 0, C.timberPale); for (let i = 0; i < 9; i++) k.ball(0.09, -0.5 + (i % 5) * 0.25, 0.6, i > 4 ? 0.15 : -0.1, [C.terracotta, C.honey, C.sage][i % 3]) })
  for (let i = 0; i < 4; i++) { const x = -23.8 + i * 0.6, z = 3.4, y = height(x, z); k.box(0.36, 0.4, 0.36, x, y + 0.35, z, i % 2 ? C.honey : C.porcelain); k.box(0.44, 0.06, 0.44, x, y + 0.58, z, C.slate) }
  return { solid: k.build(), glass: glass.build(), smoke, lamps, wheel, footprints }
}

export function buildWheel() {
  const k = new Kit(3), R = 1.3
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.box(0.09, 0.14, 0.54, s * 0.32, Math.cos(a) * R, Math.sin(a) * R, C.timber, a) }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; for (const s of [-1, 1]) k.box(0.06, R * 2, 0.08, s * 0.32, 0, 0, C.timberPale, a) }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; k.box(0.62, 0.36, 0.05, 0, Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02), C.timberPale, a + 0.35) }
  k.cyl(0.14, 0.14, 0.8, 0, 0, 0, C.charcoal, 10, 0, 0, Math.PI / 2)
  return k.build()
}

export function buildPerson(tunic: string, hat: string | null, load: boolean) {
  const k = new Kit(tunic.length + (hat ? 3 : 0))
  k.cyl(0.1, 0.15, 0.36, 0, 0.26, 0, tunic, 9); k.ball(0.1, 0, 0.44, 0, tunic, 0.7); k.ball(0.085, 0, 0.58, 0, '#c99872')
  for (const s of [-1, 1]) { k.cyl(0.035, 0.035, 0.12, s * 0.05, 0.05, 0, C.charcoal, 6); k.box(0.05, 0.22, 0.06, s * 0.14, 0.34, 0.02, tunic, 0.2, 0, s * 0.15) }
  if (hat) { k.cyl(0.17, 0.17, 0.02, 0, 0.62, 0, hat, 12); k.cyl(0.07, 0.09, 0.08, 0, 0.67, 0, hat, 10) } else k.ball(0.09, 0, 0.605, -0.015, '#4a3428')
  if (load) { k.box(0.2, 0.15, 0.16, 0, 0.36, 0.17, C.timberPale); k.ball(0.07, 0, 0.45, 0.17, C.honey) }
  return k.build()
}
export function buildSheep() {
  const k = new Kit(9)
  k.ball(0.2, 0, 0.27, 0, C.porcelain, 0.85); k.ball(0.17, 0, 0.29, -0.14, C.porcelain, 0.9); k.box(0.11, 0.12, 0.16, 0, 0.32, 0.23, C.charcoal, 0.3)
  for (const [a, b] of [[-0.08, -0.12], [0.08, -0.12], [-0.08, 0.1], [0.08, 0.1]]) k.box(0.04, 0.18, 0.04, a, 0.09, b, C.charcoal)
  return k.build()
}

/** Tree templates: 0-1 broadleaf, 2 conifer, 3 poplar, 4 fruit tree. Crowns are dark cores covered in small leaf cards. */
export function buildTree(kind: number, leaves = 1) {
  const k = new Kit(kind + 20), r = k.rng
  const ramp = [['#36563a', '#5a7c4a', '#8fae6b'], ['#4d6d43', '#769456', '#a9bd7c'], ['#26463a', '#38604a', '#5f8560'], ['#3d6344', '#62885a', '#90ad78'], ['#456a40', '#739050', '#a3b771']][kind]
  const shade = (t: number) => { const f = Math.max(0, Math.min(1.999, t * 2)); return new THREE.Color(ramp[Math.floor(f)]).lerp(new THREE.Color(ramp[Math.floor(f) + 1]), f % 1) }
  const pos: number[] = [], nor: number[] = [], col: number[] = []
  const leaf = (p: THREE.Vector3, n: THREE.Vector3, size: number, t: number) => {
    const dir = n.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.1)).normalize()
    const u = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(dir).normalize().multiplyScalar(size), v = dir.clone().cross(u).multiplyScalar(0.62)
    const c = shade(t + (r() - 0.5) * 0.35), q = [p.clone().add(u), p.clone().add(v), p.clone().sub(u), p.clone().sub(v)]
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i].toArray()); nor.push(...n.toArray()); col.push(c.r, c.g, c.b) }
  }
  const top = [2.35, 2.0, 2.7, 3.1, 1.6][kind], bottom = [0.95, 0.75, 0.4, 0.5, 0.55][kind]
  const crown = (x: number, y: number, z: number, rad: number, sy: number, count: number, size: number) => {
    k.ball(rad * 0.84, x, y, z, shade((y - bottom) / (top - bottom) - 0.35), sy)
    const total = Math.round(count * leaves)
    for (let i = 0; i < total; i++) {
      const cy = 1 - 2 * ((i + 0.5) / total), a = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - cy * cy)), n = new THREE.Vector3(Math.cos(a) * s, cy, Math.sin(a) * s)
      const p = n.clone().multiplyScalar(rad * (0.86 + r() * 0.24)); p.y *= sy; p.add(new THREE.Vector3(x, y, z))
      leaf(p, n.clone().add(new THREE.Vector3(x, y - (bottom + top) / 2, z).multiplyScalar(0.8)).normalize(), size, (p.y - bottom) / (top - bottom))
    }
  }
  if (kind === 2) {
    k.cyl(0.05, 0.1, 0.6, 0, 0.3, 0, C.timber, 6)
    for (let i = 0; i < 7; i++) {
      const y = 0.55 + i * 0.32, R = 0.78 - i * 0.1
      k.cyl(0.04, R * 0.85, 0.55, 0, y + 0.1, 0, shade(i / 9 - 0.1), 9, 0, r() * 3)
      for (let j = 0; j < (46 - i * 5) * leaves; j++) { const a = r() * 6.283, q = 0.55 + r() * 0.5, n = new THREE.Vector3(Math.cos(a), 0.55, Math.sin(a)).normalize(); leaf(new THREE.Vector3(Math.cos(a) * R * q, y + 0.3 - q * 0.45, Math.sin(a) * R * q), n, 0.1, i / 8 + (q - 0.7) * 0.4) }
    }
  } else {
    k.cyl(0.06, 0.12, bottom + 0.5, 0, (bottom + 0.5) / 2, 0, C.timber, 7)
    if (kind === 3) for (let i = 0; i < 7; i++) crown((r() - 0.5) * 0.12, 0.75 + i * 0.34, (r() - 0.5) * 0.12, [0.3, 0.38, 0.4, 0.37, 0.31, 0.24, 0.15][i], 1.2, 46, 0.085)
    else {
      const wide = [0.55, 0.5, 0, 0, 0.3][kind], n = [8, 7, 0, 0, 5][kind], R = [0.44, 0.4, 0, 0, 0.3][kind], mid = (top + bottom) / 2
      crown(0, mid + 0.12, 0, R * 1.35, 0.95, 90, 0.1)
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.5, q = wide * (0.75 + r() * 0.35); crown(Math.cos(a) * q, mid + (r() - 0.55) * 0.5, Math.sin(a) * q, R * (0.75 + r() * 0.4), 0.85, 58, 0.095) }
    }
    if (kind === 4) for (let i = 0; i < 14; i++) { const a = r() * 6.3; k.ball(0.05, Math.cos(a) * 0.56, 0.8 + r() * 0.5, Math.sin(a) * 0.56, C.terracotta) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return mergeGeometries([k.build(), g])
}
