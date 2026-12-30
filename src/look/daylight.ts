import * as THREE from 'three'
import { clamp, mix } from './terrain'

/** One moment in the day. Colours and strengths are blended between neighbouring moments. */
interface Moment { t: number; label: string; clock: number; sun: [number, number, number]; sunColor: string; sunPower: number; sky: string; ground: string; ambient: number; back: string; low: string; mist: number; glow: number }
export const MOMENTS: Moment[] = [
  { t: 0, label: 'Dawn', clock: 6, sun: [30, 9, -10], sunColor: '#ffc896', sunPower: 2.4, sky: '#cbd5e0', ground: '#a09880', ambient: 1.6, back: '#c4cdd0', low: '#eadccb', mist: 1, glow: 0.35 },
  { t: 0.18, label: 'Morning', clock: 8.5, sun: [28, 20, 2], sunColor: '#ffe2b8', sunPower: 4, sky: '#d6e2ea', ground: '#a9a688', ambient: 1.55, back: '#c9d5d6', low: '#eee6d6', mist: 0.3, glow: 0 },
  { t: 0.42, label: 'Midday', clock: 12.5, sun: [12, 34, 14], sunColor: '#fff3dc', sunPower: 4.4, sky: '#dbe8ef', ground: '#adae8e', ambient: 1.55, back: '#c5d6d9', low: '#ece9dc', mist: 0, glow: 0 },
  { t: 0.7, label: 'Late afternoon', clock: 17, sun: [-26, 15, 16], sunColor: '#ffd3a0', sunPower: 3.9, sky: '#d3dce6', ground: '#a39a80', ambient: 1.35, back: '#cfcdc4', low: '#f0e0c6', mist: 0, glow: 0.05 },
  { t: 0.86, label: 'Dusk', clock: 19, sun: [-30, 6, 8], sunColor: '#f0a078', sunPower: 1.5, sky: '#a3b2d6', ground: '#75697a', ambient: 1.7, back: '#76839b', low: '#d9a184', mist: 0.12, glow: 0.8 },
  { t: 1, label: 'Night', clock: 21, sun: [16, 24, 12], sunColor: '#9db8e0', sunPower: 1.3, sky: '#7c93c4', ground: '#444d68', ambient: 1.25, back: '#222b3d', low: '#3a4660', mist: 0.2, glow: 1 },
]
const col = (a: string, b: string, f: number) => new THREE.Color(a).lerp(new THREE.Color(b), f)
export function daylight(t: number) {
  const i = Math.min(MOMENTS.length - 2, Math.max(0, MOMENTS.findIndex((m) => m.t > t) - 1 + (t >= 1 ? MOMENTS.length : 0)))
  const a = MOMENTS[i], b = MOMENTS[i + 1], f = clamp((t - a.t) / (b.t - a.t))
  // The sun sets and the moon rises between the last two moments: dip to nothing, then switch sides.
  const swap = i === MOMENTS.length - 2
  const sun = swap ? (f < 0.5 ? a.sun : b.sun) : (a.sun.map((v, k) => mix(v, b.sun[k], f)) as [number, number, number])
  return {
    sun: new THREE.Vector3(...sun), sunColor: swap ? new THREE.Color(f < 0.5 ? a.sunColor : b.sunColor) : col(a.sunColor, b.sunColor, f),
    sunPower: mix(a.sunPower, b.sunPower, f) * (swap ? Math.abs(1 - 2 * f) : 1),
    sky: col(a.sky, b.sky, f), ground: col(a.ground, b.ground, f), ambient: mix(a.ambient, b.ambient, f),
    back: col(a.back, b.back, f), low: col(a.low, b.low, f), mist: mix(a.mist, b.mist, f), glow: mix(a.glow, b.glow, f),
    label: (f < 0.5 ? a : b).label, clock: mix(a.clock, b.clock, f),
  }
}
