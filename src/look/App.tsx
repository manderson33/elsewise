import { useEffect, useMemo, useRef, useState, type ComponentRef, type KeyboardEvent } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { daylight } from './daylight'
import { Diorama } from './Diorama'

const params = new URLSearchParams(location.search)
/** ?cam=x_y_z_tx_ty_tz opens a fixed view, for review pictures. */
const view = params.get('cam')?.split('_').map(Number)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

function Framing() {
  const { camera, size, gl } = useThree()
  useEffect(() => { if (params.has('stats')) { const id = setInterval(() => console.warn('triangles', gl.info.render.triangles, 'calls', gl.info.render.calls), 3000); gl.info.autoReset = false; return () => clearInterval(id) } }, [gl])
  useEffect(() => {
    if (view) { camera.position.set(view[0], view[1], view[2]); return }
    // Keep the bridge, courtyard and rise in view on tall phones as well as wide screens.
    const aspect = size.width / size.height, back = aspect < 1.5 ? Math.min(1.9, 1 + (1.5 - aspect) * 0.85) : 1
    camera.position.set(9.5 * back + 2.5, 24.5 * back, 47 * back)
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])
  return null
}

export function App() {
  const [time, setTime] = useState(() => Number(params.get('t') ?? 0.12))
  const [moving, setMoving] = useState(!reduced)
  const [passing, setPassing] = useState(false)
  const quality = useMemo(() => (params.get('q') === 'low' || (params.get('q') !== 'high' && matchMedia('(max-width: 760px), (pointer: coarse)').matches) ? 'low' : 'high'), [])
  useEffect(() => {
    if (!passing) return
    let id = 0, last = performance.now()
    const step = (now: number) => { const dt = (now - last) / 1000; last = now; setTime((t) => (t + dt / 45) % 1); id = requestAnimationFrame(step) }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [passing])
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const phone = innerWidth / innerHeight < 0.8
  const turn = (e: KeyboardEvent) => {
    const c = controls.current
    if (!c) return
    const step = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.07], ArrowDown: [0, 0.07] }[e.key]
    if (step) { c.setAzimuthalAngle(c.getAzimuthalAngle() + step[0]); c.setPolarAngle(c.getPolarAngle() + step[1]) }
    else if (e.key === '+' || e.key === '=' || e.key === '-') { c.object.position.sub(c.target).multiplyScalar(e.key === '-' ? 1.1 : 0.9).add(c.target); c.update() }
    else return
    e.preventDefault()
  }
  const d = daylight(time)
  const clock = `${String(Math.floor(d.clock)).padStart(2, '0')}:${String(Math.floor((d.clock % 1) * 60)).padStart(2, '0')}`
  return (
    <main>
      <div className="stage" role="application" tabIndex={0} onKeyDown={turn} aria-label="Arrow keys turn the view, plus and minus zoom. A small river town A stone bridge joins terraced fields on the left to a workshop courtyard with a waterwheel on the right. A school with a bell tower and a round, domed library stand on a rise behind.">
        <Canvas shadows="percentage" dpr={quality === 'low' ? [1, 1.5] : [1, 2]} camera={{ fov: 27, near: 5, far: 400, position: [12, 24.5, 47] }} gl={{ antialias: false, powerPreference: 'high-performance' }} flat>
          <Framing />
          <Diorama time={time} moving={moving} quality={quality} />
          <OrbitControls ref={controls} makeDefault target={view ? [view[3], view[4], view[5]] : phone ? [5.5, 0.5, -2] : [2.2, 0.7, 0.2]} enableDamping={!reduced} minDistance={14} maxDistance={95} minPolarAngle={0.35} maxPolarAngle={1.42} />
        </Canvas>
      </div>
      <header><h1>Elsewise</h1><p>The town of Eidra, a look study. People follow set paths and are not simulated yet.</p></header>
      <form onSubmit={(e) => e.preventDefault()}>
        <output htmlFor="time"><b>{clock}</b> {d.label}</output>
        <label htmlFor="time" className="hidden">Time of day</label>
        <input id="time" type="range" min={0} max={1} step={0.005} value={time} aria-valuetext={`${clock}, ${d.label}`} onChange={(e) => { setPassing(false); setTime(Number(e.target.value)) }} />
        <button type="button" aria-pressed={passing} onClick={() => setPassing(!passing)}>{passing ? 'Hold the light' : 'Pass the day'}</button>
        <button type="button" aria-pressed={!moving} onClick={() => setMoving(!moving)}>{moving ? 'Pause motion' : 'Resume motion'}</button>
      </form>
    </main>
  )
}
