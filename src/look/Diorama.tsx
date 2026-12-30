import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, SMAA, TiltShift2, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { createRng } from '../engine/rng'
import { daylight } from './daylight'
import { BRIDGE_Z, bridgeDeck, bridgeX, clamp, HALF_X, HALF_Z, height, mix, noise, pathDistance, PATHS, RISE, riverX, smooth, terrace, WATER_Y } from './terrain'
import { buildPerson, buildSheep, buildTown, buildTree, buildWheel, C, type Town } from './town'

export interface DioramaProps { time: number; moving: boolean; quality: 'high' | 'low' }
const uTime = { value: 0 }

/** Moves the tops of plants in the wind; bases stay rooted. */
function swaying(m: THREE.MeshStandardMaterial, amount: number) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 at = instanceMatrix * vec4(0.,0.,0.,1.);
      float lift = max(position.y, 0.); 
      transformed.x += (sin(uTime*1.3 + at.x*.45 + at.z*.3) + .4*sin(uTime*3.1 + at.z)) * ${amount.toFixed(3)} * lift;
      transformed.z += cos(uTime*1.1 + at.x*.3) * ${(amount * 0.6).toFixed(3)} * lift;`)
  }
  m.customProgramCacheKey = () => `sway${amount}`
  return m
}

function groundColor(x: number, z: number, y: number, slope: number, out: THREE.Color) {
  const n = noise(x * 0.8, z * 0.8), fine = noise(x * 4.1, z * 4.1)
  const d = Math.abs(x - riverX(z))
  out.set('#7f9a63').lerp(new THREE.Color('#a3b077'), n * 0.8).lerp(new THREE.Color('#5f8156'), fine * 0.35)
  if (x < -5.4 && z > -16.5 && z < 15) {
    const t = terrace(x, z), level = Math.floor(t)
    if (level >= 1 || t > 0.35) {
      const crop = cropAt(x, z)
      const base = { wheat: '#cfa552', greens: '#7b6248', fallow: '#a9795a', pasture: '#8fa86c' }[crop]
      out.set(base).multiplyScalar(0.9 + fine * 0.2)
      if (crop !== 'pasture') out.multiplyScalar(1 + 0.13 * Math.sign(Math.sin(z * 9)))
    }
  }
  if (slope > 0.75 && x < -5.4) out.set(C.stoneDark)
  const bank = smooth(3.7, 2.9, d + (n - 0.5) * 0.9)
  out.lerp(new THREE.Color('#a58c67'), bank * 0.85)
  if (y < WATER_Y + 0.05) out.lerp(new THREE.Color('#5f6f62'), 0.7)
  const p = pathDistance(x, z)
  if (d > 3) out.lerp(new THREE.Color('#d3bc92'), smooth(0.75, 0.4, p + (fine - 0.5) * 0.25) * 0.9)
  const court = Math.hypot((x - 10.6) / 1.2, z - 5.4)
  out.lerp(new THREE.Color('#c9b48f'), smooth(4.4, 3.5, court + (n - 0.5)) * 0.9)
  const rise = Math.hypot((x - RISE.x) / 1.45, (z - RISE.z) / 0.9)
  if (rise < 4.6 && y > 3.6) out.lerp(new THREE.Color('#cfc3a2'), smooth(4.6, 3.8, rise + (fine - 0.5)) * 0.65)
}
type Crop = 'wheat' | 'greens' | 'fallow' | 'pasture'
function cropAt(x: number, z: number): Crop {
  const level = Math.floor(terrace(x, z)), strip = Math.floor((z + 17 + noise(level * 3.3, 1) * 5) / 6.2)
  return (['pasture', 'wheat', 'greens', 'wheat', 'fallow', 'wheat', 'greens', 'pasture'] as Crop[])[(level * 3 + strip * 5 + 1) % 8]
}

function useTerrain(low: boolean) {
  return useMemo(() => {
    const step = low ? 0.27 : 0.16, nx = Math.round((HALF_X * 2) / step), nz = Math.round((HALF_Z * 2) / step)
    const g = new THREE.PlaneGeometry(HALF_X * 2, HALF_Z * 2, nx, nz).rotateX(-Math.PI / 2)
    const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color()
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = height(x, z)
      p.setY(i, y)
      groundColor(x, z, y, Math.max(Math.abs(height(x + 0.12, z) - y), Math.abs(height(x, z + 0.12) - y)) / 0.12, c)
      c.toArray(col, i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals()
    // Cut sides, like a slice of earth: turf, soil, clay and rock.
    const pos: number[] = [], cols: number[] = [], idx: number[] = []
    const side = (n: number, at: (f: number) => [number, number]) => {
      const start = pos.length / 3, rows = 9
      for (let i = 0; i <= n; i++) {
        const [x, z] = at(i / n), top = height(x, z)
        for (let r = 0; r <= rows; r++) {
          const f = r / rows, y = mix(top, -3, f), depth = top - y + (noise(x * 0.7 + z * 0.7, r) - 0.5) * 0.35
          pos.push(x, y, z)
          c.set(depth < 0.22 ? '#6d8a55' : depth < 1 ? '#6b5647' : depth < 2 ? '#8b725c' : depth < 3 ? '#a08c74' : '#8f8b80').multiplyScalar(0.9 + noise(x * 3 + z * 3, y * 6) * 0.22)
          cols.push(c.r, c.g, c.b)
          if (i < n && r < rows) { const a = start + i * (rows + 1) + r, b = a + rows + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) }
        }
      }
    }
    side(320, (f) => [mix(-HALF_X, HALF_X, f), HALF_Z]); side(320, (f) => [mix(HALF_X, -HALF_X, f), -HALF_Z])
    side(240, (f) => [HALF_X, mix(HALF_Z, -HALF_Z, f)]); side(240, (f) => [-HALF_X, mix(-HALF_Z, HALF_Z, f)])
    const s = new THREE.BufferGeometry()
    s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); s.setIndex(idx); s.computeVertexNormals()
    return { ground: g, sides: s }
  }, [low])
}

function Water({ time }: { time: number }) {
  const { geo, face, mat } = useMemo(() => {
    const across = 14, along = 200, pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (let j = 0; j <= along; j++) { const z = mix(-HALF_Z, HALF_Z, j / along); for (let i = 0; i <= across; i++) { const o = mix(-3.7, 3.7, i / across); pos.push(riverX(z) + o, WATER_Y, z); uv.push(o, z); if (j < along && i < across) { const a = j * (across + 1) + i, b = a + across + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals()
    const outline: THREE.Vector2[] = []
    for (let o = -3.4; o <= 3.4; o += 0.1) { const y = height(riverX(HALF_Z) + o, HALF_Z); if (y < WATER_Y) outline.push(new THREE.Vector2(riverX(HALF_Z) + o, y)) }
    outline.push(new THREE.Vector2(outline[outline.length - 1].x, WATER_Y), new THREE.Vector2(outline[0].x, WATER_Y))
    const face = new THREE.ShapeGeometry(new THREE.Shape(outline))
    const mat = new THREE.MeshStandardMaterial({ color: '#5f8794', roughness: 0.16, metalness: 0, transparent: true, opacity: 0.93 })
    mat.defines = { USE_UV: '' }
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTime = uTime
      s.fragmentShader = `uniform float uTime;
        float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
        float ripple(vec2 p){float t=uTime;return n2(vec2(p.x*3.4,p.y*.7-t*.9))*.55+n2(vec2(p.x*8.+3.,p.y*1.7-t*1.7))*.3+n2(vec2(p.x*17.,p.y*4.-t*2.6))*.15;}
      ` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float edge=smoothstep(1.7,3.1,abs(vUv.x)); float rp=ripple(vUv);
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.55,.74,.8),vec3(.42,.56,.5),edge*.7);
          float foam=smoothstep(.68,.8,rp)*(.08+.5*smoothstep(2.3,3.,abs(vUv.x)));
          float pier=smoothstep(1.5,.2,length((vUv-vec2(0.,${(BRIDGE_Z + 1.5).toFixed(1)}))*vec2(1.6,.55)))*smoothstep(.45,.65,rp);
          float mill=smoothstep(1.9,.2,length((vUv-vec2(2.9,1.9))*vec2(1.,.6)))*smoothstep(.35,.6,rp);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.92),clamp(foam+pier*.6+mill*.9,0.,.9));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec2 e=vec2(.06,0.); float r0=ripple(vUv);
          vec3 bump=vec3(r0-ripple(vUv+e.xy),0.,r0-ripple(vUv+e.yx))*1.5;
          normal=normalize(normal+(viewMatrix*vec4(bump,0.)).xyz);`)
    }
    return { geo, face, mat }
  }, [])
  const d = daylight(time)
  mat.emissive.copy(d.back).multiplyScalar(0.09)
  return <><mesh geometry={geo} material={mat} receiveShadow /><mesh geometry={face} position-z={HALF_Z + 0.01}><meshStandardMaterial color="#7fa3ab" roughness={0.3} /></mesh></>
}

interface Placement { x: number; y: number; z: number; s: number; ry: number; sy?: number; tint?: THREE.Color }
function Scatter({ geometry, items, material, cast = true }: { geometry: THREE.BufferGeometry; items: Placement[]; material: THREE.Material; cast?: boolean }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometry, material, items.length), o = new THREE.Object3D()
    items.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.ry, 0); o.scale.set(p.s, p.s * (p.sy ?? 1), p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.tint) m.setColorAt(i, p.tint) })
    m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); return m
  }, [geometry, items, material, cast])
  return <primitive object={mesh} />
}

function Plants({ town, low }: { town: Town; low: boolean }) {
  const data = useMemo(() => {
    const r = createRng(42)
    const free = (x: number, z: number, pad: number) => Math.abs(x - riverX(z)) > 3.6 && pathDistance(x, z) > 0.55 + pad && Math.hypot((x - 10.6) / 1.15, z - 5.4) > 4.6 && town.footprints.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + pad)
    const tint = () => new THREE.Color().setScalar(0.88 + r() * 0.24)
    const trees: Placement[][] = [[], [], [], [], []]
    const spots: [number, number, number][] = []
    const tree = (kind: number, x: number, z: number, s: number, gap = 0.9) => {
      if (x > 3 && x < 13 && z > 6.5 && z < 13) return // keep the courtyard open to the camera
      if (Math.abs(x) > HALF_X - 0.6 || Math.abs(z) > HALF_Z - 0.6 || !free(x, z, 0.55) || spots.some(([a, b, q]) => Math.hypot(a - x, b - z) < gap + q)) return
      spots.push([x, z, gap * 0.35]); trees[kind].push({ x, y: height(x, z) - 0.05, z, s, ry: r() * 6.3, sy: 0.9 + r() * 0.3, tint: tint() })
    }
    for (let i = 0; i < 1500; i++) { // woodland along the back
      const x = (r() * 2 - 1) * HALF_X, z = -HALF_Z + r() ** 1.5 * 9
      if (z < -12.8 + noise(x * 0.2, 3) * 4 && !(x < -5 && z > -15.6)) tree(r() < 0.6 ? 2 : r() < 0.5 ? 0 : 1, x, z, 0.95 + r() * 0.75, 0.75)
    }
    for (let i = 0; i < 260; i++) { const x = 3 + r() * 24, z = -13 + r() * 32; if (r() < 0.45) tree(Math.floor(r() * 2), x, z, 0.8 + r() * 0.6, 1.6) }
    for (let i = 0; i < 40; i++) { const z = -18 + r() * 36, x = riverX(z) + (r() < 0.5 ? -1 : 1) * (4 + r() * 0.9); if (Math.abs(z - BRIDGE_Z) > 2.4) tree(r() < 0.55 ? 1 : 0, x, z, 0.65 + r() * 0.45, 1.5) }
    for (let i = 0; i < 7; i++) tree(3, 20.6 + i * 0.8, -4.6 + i * 0.75, 1.1 + r() * 0.25, 0.5)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) tree(4, -17.6 + i * 1.5 + r() * 0.2, 11 + j * 1.35 + r() * 0.2, 0.95 + r() * 0.2, 0.6) // orchard
    for (let i = 0; i < 26; i++) tree(4, -25.8 + r() * 1.6, -14 + r() * 28, 0.8 + r() * 0.3, 1)
    const wheat: Placement[] = [], greens: Placement[] = [], grass: Placement[] = [], flowers: Placement[] = [], reeds: Placement[] = []
    const wheatTint = [new THREE.Color('#dfb257'), new THREE.Color('#d09b42'), new THREE.Color('#e8c677')], greenTint = [new THREE.Color('#6f9a58'), new THREE.Color('#86ad68'), new THREE.Color('#5a8560')]
    for (let x = -26.4; x < -5.6; x += 0.2) for (let z = -16.2; z < 14.8; z += 0.24) {
      const t = terrace(x, z), f = t - Math.floor(t)
      if ((t < 1 && t < 0.45) || f > 0.85 || f < 0.05 || !free(x, z, 0) || Math.hypot(x + 14.8, z - 13) < 4) continue
      const crop = cropAt(x, z), stripEdge = cropAt(x, z + 0.5) !== crop; if (stripEdge) continue
      if (crop === 'wheat' && r() < 0.92) wheat.push({ x: x + r() * 0.12, y: height(x, z) - 0.02, z: z + r() * 0.1, s: 0.85 + r() * 0.4, ry: r() * 6, tint: wheatTint[Math.floor(r() * 3)] })
      if (crop === 'greens' && Math.round((z + 16.2) / 0.24) % 2 === 0 && Math.round((x + 26.4) / 0.2) % 2 === 0) greens.push({ x, y: height(x, z) + 0.04, z, s: 0.1 + r() * 0.05, ry: r() * 6, tint: greenTint[Math.floor(z / 3 + 20) % 3] })
    }
    for (let i = 0; i < (low ? 5000 : 15000); i++) {
      const x = (r() * 2 - 1) * (HALF_X - 0.2), z = (r() * 2 - 1) * (HALF_Z - 0.2)
      if (!free(x, z, -0.1) || (x < -6.5 && cropAt(x, z) !== 'pasture' && z < 15) || noise(x * 0.7, z * 0.7) < 0.3) continue
      grass.push({ x, y: height(x, z) - 0.02, z, s: 0.7 + r() * 0.8, ry: r() * 6, tint: greenTint[Math.floor(r() * 3)].clone().lerp(new THREE.Color('#b9c38a'), r() * 0.6) })
      if (r() < 0.05) flowers.push({ x: x + 0.1, y: height(x, z) + 0.13, z, s: 0.045, ry: 0, tint: new THREE.Color([C.honey, C.porcelain, C.terracottaPale, C.blue][Math.floor(r() * 4)]) })
    }
    for (let i = 0; i < 900; i++) { const z = (r() * 2 - 1) * 19.6, side = r() < 0.5 ? -1 : 1, x = riverX(z) + side * (2.85 + r() * 0.55); if (noise(z * 0.5, side * 4) > 0.5 && Math.abs(z - BRIDGE_Z) > 1.6 && Math.hypot(z - 1, side - 1) > 2) reeds.push({ x, y: Math.max(-0.1, height(x, z) - 0.1), z, s: 1.3 + r(), ry: r() * 6, sy: 1.6, tint: new THREE.Color('#7d9464').lerp(new THREE.Color('#b8a766'), r() * 0.7) }) }
    return { trees, wheat, greens, grass, flowers, reeds }
  }, [town, low])
  const rocks = useMemo(() => { const r = createRng(31), out: Placement[] = []; for (let i = 0; i < 420; i++) { const z = (r() * 2 - 1) * 19.6, x = riverX(z) + (r() < 0.5 ? -1 : 1) * (2.5 + r() * 1.2); if (noise(z * 0.8, x * 0.6) > 0.42) out.push({ x, y: height(x, z) + 0.02, z, s: 0.07 + r() ** 3 * 0.26, ry: r() * 6, sy: 0.65, tint: new THREE.Color(C.stone).multiplyScalar(0.75 + r() * 0.35) }) } return out }, [])
  const kit = useMemo(() => {
    const blade = (n: number, h: number, w: number) => { // a tuft of crossed triangles
      const pos: number[] = [], nor: number[] = []
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, lean = 0.05 + (i % 3) * 0.03, cx = Math.cos(a), sz = Math.sin(a); pos.push(cx * 0.03 - sz * w, 0, sz * 0.03 + cx * w, cx * 0.03 + sz * w, 0, sz * 0.03 - cx * w, cx * lean, h * (0.8 + (i % 2) * 0.25), sz * lean); for (let q = 0; q < 3; q++) nor.push(cx * 0.3, 0.95, sz * 0.3) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g
    }
    const mat = (o: THREE.MeshStandardMaterialParameters, sway: number) => swaying(new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, ...o }), sway)
    return { trees: [0, 1, 2, 3, 4].map((i) => buildTree(i, low ? 0.35 : 1)), wheat: blade(6, 0.42, 0.028), grass: blade(4, 0.17, 0.022), ball: new THREE.IcosahedronGeometry(1, 1), rock: new THREE.IcosahedronGeometry(1, 0), leaf: mat({ vertexColors: true, side: THREE.DoubleSide }, 0.022), soft: mat({}, 0.13), still: new THREE.MeshStandardMaterial({ roughness: 0.85 }) }
  }, [low])
  return <>
    {kit.trees.map((g, i) => <Scatter key={i} geometry={g} items={data.trees[i]} material={kit.leaf} />)}
    <Scatter geometry={kit.rock} items={rocks} material={kit.still} />
    <Scatter geometry={kit.wheat} items={data.wheat} material={kit.soft} cast={!low} />
    <Scatter geometry={kit.grass} items={data.grass} material={kit.soft} cast={false} />
    <Scatter geometry={kit.grass} items={data.reeds} material={kit.soft} />
    <Scatter geometry={kit.ball} items={data.greens} material={kit.still} />
    <Scatter geometry={kit.ball} items={data.flowers} material={kit.still} cast={false} />
  </>
}

/** Illustrative figures on fixed routes. In step 2 these are replaced by the 100 simulated citizens. */
function People({ time }: { time: number }) {
  const group = useRef<THREE.Group>(null)
  const people = useMemo(() => {
    const r = createRng(8), tunics = [C.terracotta, C.sage, C.blue, C.honey, C.forest, C.cream, '#8a5a6b']
    return Array.from({ length: 34 }, (_, i) => {
      const working = i >= 22
      const geo = buildPerson(tunics[i % 7], r() < 0.45 ? [C.honey, C.cream, C.timber][i % 3] : null, !working && r() < 0.35)
      const spot = [[-9.2, -3], [-10, -2.4], [-12.4, 1.2], [-12, 0.4], [-15.4, -7], [9.8, 5], [11.4, 4], [12.5, 5.8], [11.5, 2.2], [9.4, 7.7], [16.2, -6.8], [14.2, -6.2]][i - 22]
      return { geo, working, spot, path: PATHS[i % 3 === 0 ? 0 : i % PATHS.length], offset: r(), speed: (0.32 + r() * 0.16) * (r() < 0.5 ? 1 : -1), side: (r() - 0.5) * 0.55, phase: r() * 6 }
    })
  }, [])
  const lengths = useMemo(() => new Map(PATHS.map((p) => [p, p.slice(1).map((b, i) => Math.hypot(b[0] - p[i][0], b[1] - p[i][1]))])), [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), [])
  useFrame(() => {
    const t = uTime.value
    group.current?.children.forEach((o, i) => {
      const p = people[i]
      if (p.working) { const [x, z] = p.spot; o.position.set(x, height(x, z) + 0.03, z); o.rotation.set(Math.max(0, Math.sin(t * 2 + p.phase)) * 0.45, p.phase, 0); return }
      const ls = lengths.get(p.path)!, total = ls.reduce((a, b) => a + b, 0)
      let s = (((p.offset * total * 2 + t * p.speed) % (total * 2)) + total * 2) % (total * 2), dir = Math.sign(p.speed)
      if (s > total) { s = total * 2 - s; dir = -dir }
      let k = 0; while (k < ls.length - 1 && s > ls[k]) s -= ls[k++]
      const a = p.path[k], b = p.path[k + 1], f = clamp(s / ls[k]), dx = (b[0] - a[0]) / ls[k], dz = (b[1] - a[1]) / ls[k]
      const x = mix(a[0], b[0], f) - dz * p.side, z = mix(a[1], b[1], f) + dx * p.side
      const deck = Math.abs(x - bridgeX) < 5.2 && Math.abs(z - BRIDGE_Z) < 1.2
      o.position.set(x, (deck ? Math.max(bridgeDeck(x), height(x, z)) : height(x, z)) + 0.05 + Math.abs(Math.sin(t * 5 + p.phase)) * 0.025, z)
      o.rotation.set(0, Math.atan2(dx * dir, dz * dir), Math.sin(t * 5 + p.phase) * 0.04)
    })
  })
  const share = time > 0.93 ? 0.3 : time < 0.06 ? 0.5 : 1
  return <group ref={group}>{people.map((p, i) => <mesh key={i} geometry={p.geo} material={mat} castShadow visible={(i * 7) % 34 < 34 * share} />)}</group>
}

function Creatures({ time }: { time: number }) {
  const birds = useRef<THREE.Group>(null), ducks = useRef<THREE.Group>(null)
  const { sheep, wing, wool } = useMemo(() => {
    const r = createRng(5), sheep: Placement[] = []
    for (let i = 0; sheep.length < 13 && i < 4000; i++) { const x = -25 + r() * 18, z = -14 + r() * 26, t = terrace(x, z), f = t - Math.floor(t); if (t > 1 && f > 0.15 && f < 0.75 && cropAt(x, z) === 'pasture') sheep.push({ x, y: height(x, z), z, s: 0.95, ry: r() * 6.3 }) }
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.09, 0, 0, -0.09, 0.42, 0, -0.06], 3)); wing.computeVertexNormals()
    return { sheep, wing, wool: { geo: buildSheep(), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }) } }
  }, [])
  useFrame(() => {
    const t = uTime.value
    birds.current?.children.forEach((b, i) => { const a = t * 0.13 + i * 0.09 + (i % 3) * 0.05, R = 13 + (i % 4) * 0.7; b.position.set(Math.cos(a) * R - 1, 8.5 + (i % 3) * 0.5 + Math.sin(t * 0.4 + i) * 0.4, Math.sin(a) * R * 0.7 - 3); b.rotation.y = -a; const f = Math.sin(t * 7 + i * 1.7) * 0.6; b.children[0].rotation.z = f; b.children[1].rotation.z = Math.PI - f })
    ducks.current?.children.forEach((b, i) => { const z = 9.2 + i * 0.5 + Math.sin(t * 0.12 + i * 0.3) * 1.2; b.position.set(riverX(z) - 0.9 + (i % 2) * 0.4, WATER_Y + 0.04 + Math.sin(t * 2 + i) * 0.01, z); b.rotation.y = Math.cos(t * 0.12 + i * 0.3) > 0 ? 0 : Math.PI })
  })
  return <>
    <Scatter geometry={wool.geo} items={sheep} material={wool.mat} />
    <group ref={birds} visible={time < 0.9}>{Array.from({ length: 11 }, (_, i) => <group key={i} scale={0.8}><mesh geometry={wing}><meshBasicMaterial color="#4a5058" side={THREE.DoubleSide} /></mesh><mesh geometry={wing}><meshBasicMaterial color="#4a5058" side={THREE.DoubleSide} /></mesh></group>)}</group>
    <group ref={ducks}>{Array.from({ length: 4 }, (_, i) => <group key={i} scale={i ? 0.75 : 1}><mesh scale={[0.11, 0.08, 0.18]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={C.porcelain} /></mesh><mesh position={[0, 0.13, 0.14]}><icosahedronGeometry args={[0.06, 1]} /><meshStandardMaterial color={i ? C.honey : C.forest} /></mesh></group>)}</group>
  </>
}

const puffTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')!, f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.45, 'rgba(255,255,255,.45)'); f.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = f; g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}
function Air({ town, time }: { town: Town; time: number }) {
  const smoke = useRef<THREE.Group>(null), mist = useRef<THREE.Group>(null)
  const tex = useMemo(puffTexture, []), d = daylight(time)
  const banks = useMemo(() => { const r = createRng(77); return Array.from({ length: 34 }, (_, i) => { const z = -19 + i * 1.12; return { x: riverX(z) + (r() - 0.5) * 7, y: 1.6 + r() * 0.9, z, s: 5 + r() * 4, p: r() * 6 } }) }, [])
  const smokeColor = d.low.clone().lerp(new THREE.Color('#ffffff'), 0.4)
  useFrame(() => {
    const t = uTime.value
    smoke.current?.children.forEach((s, i) => { const a = (t * 0.11 + (i % 9) / 9 + i * 0.037) % 1, o = town.smoke[Math.floor(i / 9)]; s.position.set(o.x + a * a * 1.5, o.y + a * 2.3, o.z - a * 0.3); s.scale.setScalar(0.3 + a * 1.5); ((s as THREE.Sprite).material).opacity = Math.sin(Math.min(1, a * 1.1) * Math.PI) * 0.13 })
    mist.current?.children.forEach((s, i) => { s.position.x = banks[i].x + Math.sin(t * 0.08 + banks[i].p) * 1.4 })
  })
  return <>
    <group ref={smoke}>{town.smoke.flatMap((_, i) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((j) => <sprite key={`${i}-${j}`}><spriteMaterial map={tex} color={smokeColor} transparent depthWrite={false} opacity={0} /></sprite>))}</group>
    <group ref={mist} visible={d.mist > 0.02}>{banks.map((b, i) => <sprite key={i} position={[b.x, b.y, b.z]} scale={[b.s * 1.5, b.s * 0.36, 1]}><spriteMaterial map={tex} color={d.low} transparent depthWrite={false} opacity={0.34 * d.mist} /></sprite>)}</group>
  </>
}

function Light({ time, town, low }: { time: number; town: Town; low: boolean }) {
  const d = daylight(time), { scene } = useThree()
  scene.background = null
  scene.fog = new THREE.Fog(d.back.clone().lerp(d.low, 0.5), mix(75, 48, d.mist), mix(190, 105, d.mist))
  const night = [[13.8, 2.3, 5], [10.8, 2, 2.4], [18, 2.6, 9], [13.6, 5.2, -5.8], [18.6, 5.6, -7], [bridgeX, 2.6, BRIDGE_Z + 0.4]] as const
  void town
  return <>
    <hemisphereLight color={d.sky} groundColor={d.ground} intensity={d.ambient} />
    <directionalLight position={d.sun} color={d.sunColor} intensity={d.sunPower} castShadow shadow-mapSize={low ? [2048, 2048] : [4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.035} shadow-radius={3.5} shadow-camera-left={-31} shadow-camera-right={31} shadow-camera-top={25} shadow-camera-bottom={-25} shadow-camera-near={1} shadow-camera-far={90} />
    <directionalLight position={[-14, 12, 26]} color={d.sky} intensity={d.ambient * 0.35} />
    {night.map((p, i) => <pointLight key={i} position={[p[0], p[1], p[2]]} color="#ffb45e" intensity={9 * d.glow ** 1.5} distance={8} decay={1.7} />)}
  </>
}

/** Backdrop: a soft studio sweep that shares the sky's colours. */
function Backdrop({ time }: { time: number }) {
  const d = daylight(time)
  const mat = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } }, vertexShader: 'varying vec4 p;void main(){p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p;}', fragmentShader: 'varying vec4 p;uniform vec3 a,b;void main(){float y=p.y/p.w*.5+.5;gl_FragColor=vec4(mix(b,a,smoothstep(.25,1.,y)),1.);}' }), [])
  mat.uniforms.a.value.copy(d.back); mat.uniforms.b.value.copy(d.low)
  return <mesh material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[160, 24, 16]} /></mesh>
}

export function Diorama({ time, moving, quality }: DioramaProps) {
  const low = quality === 'low', d = daylight(time)
  const town = useMemo(buildTown, []), wheelGeo = useMemo(buildWheel, []), terrain = useTerrain(low)
  const wheel = useRef<THREE.Mesh>(null)
  const mats = useMemo(() => {
    const glass = new THREE.MeshStandardMaterial({ color: '#4a5d6b', roughness: 0.2, vertexColors: true, emissive: new THREE.Color('#ffab4a') })
    glass.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb * vColor.rgb;') }
    return { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), ground: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), sides: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide }), glass }
  }, [])
  mats.glass.emissiveIntensity = 2.1 * d.glow
  useFrame((_, dt) => { if (moving) uTime.value += Math.min(dt, 0.05); if (wheel.current) wheel.current.rotation.x = uTime.value * 0.55 })
  return <>
    <Backdrop time={time} />
    <Light time={time} town={town} low={low} />
    <mesh geometry={terrain.ground} material={mats.ground} receiveShadow castShadow={!low} />
    <mesh geometry={terrain.sides} material={mats.sides} />
    <mesh position={[0, -3.35, 0]} receiveShadow><boxGeometry args={[HALF_X * 2 + 1.1, 0.8, HALF_Z * 2 + 1.1]} /><meshStandardMaterial color="#54433a" roughness={0.55} /></mesh>
    <mesh geometry={town.solid} material={mats.solid} castShadow receiveShadow />
    <mesh geometry={town.glass} material={mats.glass} />
    <mesh ref={wheel} geometry={wheelGeo} material={mats.solid} position={town.wheel} castShadow receiveShadow />
    <Water time={time} />
    <Plants town={town} low={low} />
    <People time={time} />
    <Creatures time={time} />
    <Air town={town} time={time} />
    {low
      ? <EffectComposer multisampling={0}><SMAA /><ToneMapping mode={ToneMappingMode.NEUTRAL} /></EffectComposer>
      : <EffectComposer multisampling={0}><N8AO aoRadius={0.9} intensity={2.6} distanceFalloff={0.6} color="#2a2433" halfRes /><Bloom luminanceThreshold={1} intensity={0.55} mipmapBlur /><TiltShift2 blur={0.06} /><SMAA /><ToneMapping mode={ToneMappingMode.NEUTRAL} /><Vignette offset={0.32} darkness={0.42} /></EffectComposer>}
  </>
}
