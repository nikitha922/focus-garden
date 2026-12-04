import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ACTIVITIES, activityOf } from './activities'
import { Garden, type PlantType } from './garden'
import { demoState, finishSession, load, nextPlant, save, startSession, stats, type Kind, type State } from './store'

const $ = (id: string) => document.getElementById(id)!
const canvas = $('scene') as HTMLCanvasElement

// ---- Scene -------------------------------------------------------------------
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

const stage = $('stage')
function resize() {
  const w = Math.max(1, stage.clientWidth)
  const h = Math.max(1, stage.clientHeight)
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  // Keep the whole garden in view on tall, narrow stages (phones).
  camera.fov = 42
  camera.updateProjectionMatrix()
  // Pull the camera back on narrow stages so the whole 8 x 5 garden stays in view.
  const dist = 14.2 * THREE.MathUtils.clamp(1.3 / camera.aspect, 1, 2.3)
  camera.position.sub(controls.target).setLength(dist).add(controls.target)
  controls.minDistance = 7
  controls.maxDistance = Math.max(24, dist * 1.6)
}
new ResizeObserver(resize).observe(stage)
resize()

// ---- State -------------------------------------------------------------------
const demo = new URLSearchParams(location.search).has('demo')
let state: State = demo ? demoState() : load()
const persist = () => {
  if (!demo) save(state)
}

const garden = new Garden(scene)
function syncGarden(instant = false) {
  const s = state.session
  const live = s && s.kind === 'focus' ? { id: s.id, type: s.type as PlantType, hue: s.hue } : null
  garden.sync(state.plots, live, instant)
}
syncGarden(true)

// ---- UI ----------------------------------------------------------------------
const BREAKS = [5, 10, 15]
let mode: Kind = 'focus'
let activityId = activityOf(state.settings.activity).id
const chosen: Record<Kind, number> = { focus: activityOf(activityId).lengths[1], break: 5 }
let confirmGiveUp = 0
let awaySince = 0

const timeEl = $('time')
const hintEl = $('hint')
const goEl = $('go') as HTMLButtonElement
const labelEl = $('label') as HTMLInputElement
const presetsEl = $('presets')
const actsEl = $('acts')
const actCurrent = $('actCurrent') as HTMLButtonElement
const dialFg = $('dialFg') as unknown as SVGCircleElement
const capEl = $('cap')
const DIAL = 2 * Math.PI * 90
const strictLabel = $('strictLabel')
const modeEls = [...document.querySelectorAll<HTMLButtonElement>('[data-mode]')]
const strictEl = $('strict') as HTMLInputElement
const soundEl = $('sound') as HTMLInputElement
strictEl.checked = state.settings.strict
soundEl.checked = state.settings.sound

const fmt = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

function renderStats() {
  const st = stats(state.plots)
  $('today').textContent = String(st.today)
  $('streak').textContent = String(st.streak)
  $('total').textContent = String(st.minutes)
  $('count').textContent = String(st.grown)

  // Daily goal ring.
  const goal = state.settings.goal
  const pct = Math.min(1, st.today / goal)
  const ring = $('ring') as unknown as SVGCircleElement
  const circ = 2 * Math.PI * 26
  ring.style.strokeDasharray = `${circ}`
  ring.style.strokeDashoffset = `${circ * (1 - pct)}`
  ring.classList.toggle('done', st.today >= goal)
  $('goalText').textContent = `${st.today} / ${goal}`

  // Weekly bars.
  const max = Math.max(60, ...st.week.map((d) => d.minutes))
  $('bars').innerHTML = st.week
    .map((d, i) => `<div class="bar${i === 6 ? ' today' : ''}" title="${d.minutes} min"><i style="height:${(d.minutes / max) * 100}%"></i><span>${d.day.slice(0, 2)}</span></div>`)
    .join('')
  $('weekTotal').textContent = `${st.week.reduce((n, d) => n + d.minutes, 0)} min`

  // What you spent the week on.
  $('mix').innerHTML = st.mix.length
    ? st.mix.slice(0, 4).map((x) => `<li><span class="em">${activityOf(x.id).emoji}</span><span class="what">${activityOf(x.id).name}</span><span class="min">${x.minutes}m</span></li>`).join('')
    : '<li class="empty">Your week by activity will show up here.</li>'

  // Recent sessions.
  const recent = [...state.plots].reverse().slice(0, 5)
  $('recent').innerHTML = recent.length
    ? recent
        .map((p) => `<li class="${p.state}"><span class="em">${activityOf(p.activity).emoji}</span><span class="what">${esc(p.label || 'Untitled session')}</span><span class="min">${p.state === 'grown' ? `${p.minutes}m` : 'wilted'}</span></li>`)
        .join('')
    : '<li class="empty">Finished sessions will show up here.</li>'
}

function renderPresets() {
  const lengths = mode === 'focus' ? activityOf(activityId).lengths : BREAKS
  presetsEl.innerHTML = lengths.map((m) => `<button data-min="${m}" class="${m === chosen[mode] ? 'on' : ''}">${m} min</button>`).join('')
  modeEls.forEach((b) => b.classList.toggle('on', b.dataset.mode === mode))
}

let pickerOpen = false
function renderActs() {
  const a = activityOf(state.session ? state.session.activity : activityId)
  $('actEmoji').textContent = a.emoji
  $('actName').textContent = a.name
  actsEl.innerHTML = ACTIVITIES.map((x) => `<button data-act="${x.id}" class="${x.id === activityId ? 'on' : ''}"><span>${x.emoji}</span>${x.name}</button>`).join('')
  actsEl.classList.toggle('open', pickerOpen && !state.session)
  actCurrent.setAttribute('aria-expanded', String(pickerOpen && !state.session))
  actCurrent.disabled = !!state.session
  $('actChange').textContent = pickerOpen ? 'Close' : 'Change'
  $('actPicker').classList.toggle('hidden', mode === 'break')
  // Strict mode only makes sense for activities you do on the screen.
  strictEl.disabled = a.offline
  strictLabel.title = a.offline ? 'Not used for phone-free activities: you are meant to leave the screen' : 'Leaving this tab for more than 30 seconds wilts the plant'
  strictLabel.classList.toggle('muted', a.offline)
}

function setDial(progress: number, kind: Kind) {
  dialFg.style.strokeDashoffset = String(DIAL * (1 - Math.min(1, Math.max(0, progress))))
  dialFg.classList.toggle('break', kind === 'break')
}

function renderIdle() {
  const a = activityOf(activityId)
  const next = nextPlant(state, activityId)
  timeEl.textContent = fmt(chosen[mode] * 60_000)
  labelEl.hidden = mode === 'break'
  labelEl.disabled = false
  labelEl.placeholder = a.placeholder
  capEl.textContent = mode === 'focus' ? `Ready · ${chosen.focus} min` : `Rest · ${chosen.break} min`
  setDial(0, mode)
  renderActs()
  hintEl.textContent = mode === 'focus' ? `${a.tip} (grows a ${next.type})` : 'Stand up, stretch, drink some water and rest your eyes.'
  goEl.textContent = mode === 'focus' ? 'Start focusing' : 'Start break'
  goEl.classList.remove('danger')
  renderPresets()
  presetsEl.classList.remove('locked')
  modeEls.forEach((b) => (b.disabled = false))
  document.title = 'Focus Garden'
}

presetsEl.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-min]')
  if (!b || state.session) return
  chosen[mode] = Number(b.dataset.min)
  renderIdle()
})
modeEls.forEach((b) =>
  b.addEventListener('click', () => {
    if (state.session) return
    mode = b.dataset.mode as Kind
    renderIdle()
  }),
)
actCurrent.addEventListener('click', () => {
  if (state.session) return
  pickerOpen = !pickerOpen
  renderActs()
})
actsEl.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]')
  if (!b || state.session) return
  pickerOpen = false
  activityId = b.dataset.act!
  state.settings.activity = activityId
  chosen.focus = activityOf(activityId).lengths[1]
  persist()
  renderIdle()
})
strictEl.addEventListener('change', () => ((state.settings.strict = strictEl.checked), persist()))
soundEl.addEventListener('change', () => ((state.settings.sound = soundEl.checked), persist()))
$('goalUp').addEventListener('click', () => ((state.settings.goal = Math.min(12, state.settings.goal + 1)), persist(), renderStats()))
$('goalDown').addEventListener('click', () => ((state.settings.goal = Math.max(1, state.settings.goal - 1)), persist(), renderStats()))

function begin() {
  chime(true)
  if (mode === 'focus' && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission()
  state = startSession(state, chosen[mode], mode, labelEl.value.trim(), activityId)
  labelEl.value = ''
  persist()
  syncGarden()
}
goEl.addEventListener('click', () => {
  const s = state.session
  if (!s) return begin()
  if (s.kind === 'break') {
    state = finishSession(state, 'grown')
    persist()
    mode = 'focus'
    renderIdle()
    hintEl.textContent = 'Break skipped. Ready when you are.'
    return
  }
  // Giving up needs a second click so a stray tap doesn't kill the plant.
  if (performance.now() - confirmGiveUp < 3000) wiltNow('The plant wilted. Start another session whenever you are ready.')
  else {
    confirmGiveUp = performance.now()
    goEl.textContent = 'Really give up? Tap again'
  }
})
labelEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !state.session) begin()
})

function wiltNow(message: string) {
  state = finishSession(state, 'wilted')
  persist()
  syncGarden()
  renderStats()
  renderIdle()
  hintEl.textContent = message
}

// Strict mode: stepping away from the tab for too long wilts the plant.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    awaySince = Date.now()
    return
  }
  const away = awaySince ? Date.now() - awaySince : 0
  awaySince = 0
  tick()
  if (state.session?.kind === 'focus' && state.settings.strict && !activityOf(state.session.activity).offline && away > 30_000) wiltNow(`You were away for ${Math.round(away / 1000)}s, so the plant wilted. Strict mode is on.`)
})

// ---- Sound & notifications ---------------------------------------------------
let audio: AudioContext | null = null
function chime(soft = false) {
  if (!state.settings.sound) return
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
function notify(title: string, body: string) {
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(title, { body })
}

// ---- Timer loop --------------------------------------------------------------
function tick() {
  const s = state.session
  if (!s) return
  const left = s.duration - (Date.now() - s.start)
  if (left <= 0) {
    const wasFocus = s.kind === 'focus'
    const type = s.type
    state = finishSession(state, 'grown')
    persist()
    syncGarden()
    renderStats()
    chime()
    mode = wasFocus ? 'break' : 'focus'
    renderIdle()
    if (wasFocus) {
      hintEl.textContent = `Your ${type} is fully grown. Take a short break, then plant another.`
      notify('Plant grown 🌱', `Your ${type} is fully grown. Nice work!`)
    } else {
      hintEl.textContent = 'Break over. Ready for the next plant?'
      notify('Break over', 'Ready to plant the next one?')
    }
    return
  }
  timeEl.textContent = fmt(left)
  setDial(1 - left / s.duration, s.kind)
  capEl.textContent = s.kind === 'focus' ? 'Focusing' : 'Break time'
  presetsEl.classList.add('locked')
  modeEls.forEach((b) => (b.disabled = true))
  labelEl.hidden = true
  actsEl.classList.remove('open')
  actCurrent.disabled = true
  if (s.kind === 'focus') {
    document.title = `${fmt(left)} · Focus Garden`
    const a = activityOf(s.activity)
    hintEl.textContent = `${a.emoji} ${s.label || a.name} · ${Math.round((1 - left / s.duration) * 100)}%${a.offline ? ' · go do it, leave this tab open and we will chime' : ''}`
    if (performance.now() - confirmGiveUp >= 3000) {
      goEl.textContent = 'Give up'
      goEl.classList.add('danger')
    }
  } else {
    document.title = `Break ${fmt(left)} · Focus Garden`
    hintEl.textContent = 'Break time. Stretch, drink some water and rest your eyes.'
    goEl.textContent = 'Skip break'
    goEl.classList.remove('danger')
  }
}

if (state.session) {
  mode = state.session.kind
  activityId = state.session.activity
  chosen.focus = Math.round(state.session.duration / 60_000)
}
renderStats()
renderIdle()
tick()
setInterval(tick, 250)

const clock = new THREE.Clock()
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05)
  if (!controls.autoRotate && lastTouch && performance.now() - lastTouch > 6000) controls.autoRotate = true
  controls.update()
  garden.update(dt, clock.elapsedTime)
  const s = state.session
  if (s && s.kind === 'focus') garden.setProgress(s.id, Math.min(1, (Date.now() - s.start) / s.duration))
  renderer.render(scene, camera)
})
