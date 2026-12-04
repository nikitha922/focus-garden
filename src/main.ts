import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Garden } from './garden'
import { demoState, finishSession, load, nextPlant, save, startSession, stats, type State } from './store'

const $ = (id: string) => document.getElementById(id)!
const canvas = $('scene') as HTMLCanvasElement

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping

const scene = new THREE.Scene()
const sky = document.createElement('canvas')
sky.width = 2
sky.height = 256
const sctx = sky.getContext('2d')!
const grad = sctx.createLinearGradient(0, 0, 0, 256)
grad.addColorStop(0, '#8ecbff')
grad.addColorStop(0.6, '#d9f0ff')
grad.addColorStop(1, '#fff3d6')
sctx.fillStyle = grad
sctx.fillRect(0, 0, 2, 256)
const skyTex = new THREE.CanvasTexture(sky)
skyTex.colorSpace = THREE.SRGBColorSpace
scene.background = skyTex
scene.fog = new THREE.Fog('#dff2ff', 26, 60)

scene.add(new THREE.HemisphereLight('#ffffff', '#9ccf8a', 1.0))
const sun = new THREE.DirectionalLight('#fff1d6', 2.4)
sun.position.set(7, 13, 6)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera.left = sun.shadow.camera.bottom = -11
sun.shadow.camera.right = sun.shadow.camera.top = 11
sun.shadow.camera.far = 40
sun.shadow.bias = -0.0005
scene.add(sun)

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
camera.position.set(0, 8, 11.5)
const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 0.3, 0)
controls.enableDamping = true
controls.minDistance = 7
controls.maxDistance = 24
controls.maxPolarAngle = Math.PI / 2 - 0.08
controls.autoRotate = true
controls.autoRotateSpeed = 0.35
let lastTouch = 0
controls.addEventListener('start', () => (controls.autoRotate = false))
controls.addEventListener('end', () => (lastTouch = performance.now()))

function resize() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()

// ---- State -------------------------------------------------------------------
const demo = new URLSearchParams(location.search).has('demo')
let state: State = demo ? demoState() : load()
const persist = () => {
  if (!demo) save(state)
}

const garden = new Garden(scene)
let minutes = 25

function syncGarden(instant = false) {
  const s = state.session
  garden.sync(state.plots, s ? { id: s.id, type: s.type, hue: s.hue } : null, instant)
}
syncGarden(true)

// ---- UI ----------------------------------------------------------------------
const timeEl = $('time')
const hintEl = $('hint')
const goEl = $('go') as HTMLButtonElement
const presetEls = [...document.querySelectorAll<HTMLButtonElement>('[data-min]')]
let confirmGiveUp = 0

const fmt = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function renderStats() {
  const st = stats(state.plots)
  $('today').textContent = String(st.today)
  $('streak').textContent = String(st.streak)
  $('total').textContent = String(st.minutes)
  $('count').textContent = String(st.grown)
}

function renderIdle() {
  const next = nextPlant(state)
  timeEl.textContent = fmt(minutes * 60_000)
  hintEl.textContent = `Next up: a ${next.type}. Stay focused until the timer ends to grow it.`
  goEl.textContent = 'Start focusing'
  goEl.classList.remove('danger')
  presetEls.forEach((b) => {
    b.disabled = false
    b.classList.toggle('on', Number(b.dataset.min) === minutes)
  })
  document.title = 'Focus Garden'
}

presetEls.forEach((b) =>
  b.addEventListener('click', () => {
    if (state.session) return
    minutes = Number(b.dataset.min)
    renderIdle()
  }),
)

goEl.addEventListener('click', () => {
  chime(true)
  if (!state.session) {
    state = startSession(state, minutes)
    persist()
    syncGarden()
    return
  }
  // Giving up needs a second click so a stray tap doesn't kill the plant.
  if (performance.now() - confirmGiveUp < 3000) {
    state = finishSession(state, 'wilted')
    persist()
    syncGarden()
    renderStats()
    renderIdle()
    hintEl.textContent = 'The plant wilted. Start another session whenever you are ready.'
  } else {
    confirmGiveUp = performance.now()
    goEl.textContent = 'Really give up? Tap again'
  }
})

// ---- Sound -------------------------------------------------------------------
let audio: AudioContext | null = null
function chime(soft = false) {
  try {
    audio ??= new AudioContext()
    const t = audio.currentTime
    const notes = soft ? [660] : [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, i) => {
      const o = audio!.createOscillator()
      const g = audio!.createGain()
      o.type = 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t + i * 0.12)
      g.gain.exponentialRampToValueAtTime(soft ? 0.05 : 0.14, t + i * 0.12 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + (soft ? 0.18 : 0.9))
      o.connect(g).connect(audio!.destination)
      o.start(t + i * 0.12)
      o.stop(t + i * 0.12 + 1)
    })
  } catch {
    /* audio not available */
  }
}

// ---- Loop --------------------------------------------------------------------
const clock = new THREE.Clock()
renderStats()
renderIdle()

function tick() {
  const s = state.session
  if (s) {
    const left = s.duration - (Date.now() - s.start)
    if (left <= 0) {
      state = finishSession(state, 'grown')
      persist()
      syncGarden()
      renderStats()
      renderIdle()
      hintEl.textContent = 'Your plant is fully grown. Take a short break, then plant another.'
      chime()
    } else {
      garden.setProgress(s.id, 1 - left / s.duration)
      timeEl.textContent = fmt(left)
      document.title = `${fmt(left)} · Focus Garden`
      hintEl.textContent = `Growing a ${s.type}… ${Math.round((1 - left / s.duration) * 100)}%`
      presetEls.forEach((b) => ((b.disabled = true), b.classList.toggle('on', Number(b.dataset.min) === Math.round(s.duration / 60_000))))
      if (performance.now() - confirmGiveUp >= 3000) {
        goEl.textContent = 'Give up'
        goEl.classList.add('danger')
      }
    }
  }
}
setInterval(tick, 250)
tick()

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05)
  if (!controls.autoRotate && performance.now() - lastTouch > 6000 && lastTouch) controls.autoRotate = true
  controls.update()
  garden.update(dt, clock.elapsedTime)
  const s = state.session
  if (s) garden.setProgress(s.id, Math.min(1, (Date.now() - s.start) / s.duration))
  renderer.render(scene, camera)
})
