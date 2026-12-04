import { MAX_PLOTS, TYPES, type Plot, type PlantType } from './garden'

export interface Session {
  id: string
  start: number // ms since epoch
  duration: number // ms
  type: PlantType
  hue: number
}

export interface State {
  plots: Plot[]
  session: Session | null
}

const KEY = 'focus-garden-v1'

export function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      if (Array.isArray(s.plots)) return { plots: s.plots, session: s.session ?? null }
    }
  } catch {
    /* private mode or corrupt data: start fresh */
  }
  return { plots: [], session: null }
}

export function save(state: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage blocked: the garden just won't persist */
  }
}

/** Pick the next plant: species cycle, colour varies. */
export function nextPlant(state: State): { type: PlantType; hue: number } {
  const n = state.plots.length + (state.session ? 1 : 0)
  return { type: TYPES[n % TYPES.length], hue: (n * 0.13 + 0.02) % 1 }
}

export function startSession(state: State, minutes: number, now = Date.now()): State {
  const plots = state.plots.length >= MAX_PLOTS ? state.plots.slice(1) : state.plots
  const { type, hue } = nextPlant({ plots, session: null })
  return { plots, session: { id: String(now), start: now, duration: minutes * 60_000, type, hue } }
}

export function finishSession(state: State, state2: 'grown' | 'wilted', now = Date.now()): State {
  const s = state.session
  if (!s) return state
  const done = Math.min(s.duration, now - s.start)
  const plot: Plot = { id: s.id, type: s.type, hue: s.hue, state: state2, minutes: state2 === 'grown' ? Math.round(s.duration / 60_000) : Math.floor(done / 60_000), at: now }
  return { plots: [...state.plots, plot], session: null }
}

const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function stats(plots: Plot[], now = Date.now()) {
  const grown = plots.filter((p) => p.state === 'grown')
  const today = grown.filter((p) => dayKey(p.at) === dayKey(now)).length
  const days = new Set(grown.map((p) => dayKey(p.at)))
  // Streak counts back from today, or from yesterday if nothing is grown yet today.
  let streak = 0
  const d = new Date(now)
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1)
  while (days.has(dayKey(d.getTime()))) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return { today, streak, minutes: grown.reduce((n, p) => n + p.minutes, 0), grown: grown.length }
}

/** Demo data for screenshots: `?demo` in the URL. */
export function demoState(now = Date.now()): State {
  const plots: Plot[] = []
  const day = 86_400_000
  for (let i = 0; i < 17; i++) {
    const wilted = i === 4 || i === 11
    plots.push({
      id: String(now - (17 - i) * 3_600_000 * 5),
      type: TYPES[i % TYPES.length],
      hue: (i * 0.13 + 0.02) % 1,
      state: wilted ? 'wilted' : 'grown',
      minutes: [25, 50, 25, 15, 25][i % 5],
      at: now - Math.floor((17 - i) / 4) * day - (i % 4) * 3_600_000,
    })
  }
  const n = plots.length
  return {
    plots,
    session: { id: String(now - 14 * 60_000), start: now - 14 * 60_000, duration: 25 * 60_000, type: TYPES[n % TYPES.length], hue: (n * 0.13 + 0.02) % 1 },
  }
}
