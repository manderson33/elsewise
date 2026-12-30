// The shape of Eidra's valley. Everything else in the scene asks this file how high the ground is.
export const HALF_X = 27
export const HALF_Z = 20
export const WATER_Y = 0.12
export const BRIDGE_Z = 5
export const COURT = { x: 10.6, z: 5.4 }
export const RISE = { x: 14.5, z: -9 }

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
export function noise(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z)
  const u = smooth(0, 1, x - ix), v = smooth(0, 1, z - iz)
  return mix(mix(hash(ix, iz), hash(ix + 1, iz), u), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v)
}
export const riverX = (z: number) => 1.9 * Math.sin(z * 0.17 + 0.4) - z * 0.05 - 0.6
export const bridgeX = riverX(BRIDGE_Z)

/** Terrace coordinate: whole part is the level, fraction is the position across it. */
export function terrace(x: number, z: number) {
  const r = (-x - 6.4 + 2.6 * noise(z * 0.13 + 5, 1.7) + 0.05 * z) / 2.9
  return clamp(r, 0, 5.999) * (1 - 0.55 * smooth(9, 20, z))
}
export const TERRACE_STEP = 0.8

export function height(x: number, z: number) {
  const d = Math.abs(x - riverX(z))
  let land = 1 + (noise(x * 0.35, z * 0.35) - 0.5) * 0.22
  if (x < -5) {
    const t = terrace(x, z)
    land = mix(land, 1 + (Math.floor(t) + smooth(0.9, 1, t - Math.floor(t))) * TERRACE_STEP, smooth(-5, -6, x))
  } else if (x > 3) {
    const court = Math.hypot((x - COURT.x) / 1.25, z - COURT.z)
    land = mix(1, land, smooth(4.6, 6, court))
    const e = Math.hypot((x - RISE.x) / 1.3, z - RISE.z)
    land += smooth(9.4, 5.6, e + (noise(x * 0.4, z * 0.4) - 0.5)) * 3
  }
  const hills = smooth(-13, -20, z) * smooth(5, 10, d) * (0.8 + 1.6 * noise(x * 0.22, z * 0.22))
  return mix(-0.95, land + (x > -5 ? hills : hills * 0.4), smooth(1.9, 3.9, d + (noise(z * 0.9, x * 0.2) - 0.5) * 0.7))
}
export const bridgeDeck = (x: number) => 1.12 + 0.75 * Math.cos(clamp((x - bridgeX) / 5.2, -1, 1) * Math.PI * 0.5) ** 1.4

/** Footpaths, as [x, z] points. People follow these, and the ground is worn along them. */
export const PATHS: [number, number][][] = [
  [[-15, 7.5], [-11, 6.6], [-7, 5.4], [bridgeX - 5, BRIDGE_Z], [bridgeX, BRIDGE_Z], [bridgeX + 5, BRIDGE_Z], [8, 5.2], [11, 5]],
  [[11, 5], [13.2, 2], [13.8, -1], [13.4, -3.6], [13.6, -5.6]],
  [[11, 5], [13.9, 8.9], [18, 9.7], [22, 9.6]],
  [[8, 5.6], [7.4, 9], [8.4, 12.5], [10.4, 15.6]],
  [[-7, 5.4], [-7.4, 9], [-7, 13], [-8.6, 16.2]],
  [[13.6, -5.6], [17, -5.4], [19.6, -7]],
]
export function pathDistance(x: number, z: number) {
  let best = 99
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1]
    const dx = bx - ax, dz = bz - az
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return best
}
