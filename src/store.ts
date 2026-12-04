import { activityOf } from './activities'
import { MAX_PLOTS, TYPES, type Plot, type PlantType } from './garden'

export type Kind = 'focus' | 'break'

export interface Session {
  kind: Kind
  label: string
  activity: string
  id: string
  start: number // ms since epoch
  duration: number // ms
  type: PlantType
  hue: number
}

export interface Settings {
  goal: number // sessions per day
  strict: boolean // leaving the tab for too long wilts the plant
  sound: boolean
  activity: string // last used activity
}

export interface State {
  plots: Plot[]
  session: Session | null
  settings: Settings
}

export const DEFAULT_SETTINGS: Settings = { goal: 4, strict: false, sound: true, activity: 'study' }

const KEY = 'focus-garden-v1'

export function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      if (Array.isArray(s.plots)) {
        const session = s.session ? { ...s.session, kind: s.session.kind ?? 'focus', label: s.session.label ?? '', activity: s.session.activity ?? 'other' } : null
        return { plots: s.plots, session, settings: { ...DEFAULT_SETTINGS, ...s.settings } }
      }
    }
  } catch {
    /* private mode or corrupt data: start fresh */
  }
  return { plots: [], session: null, settings: { ...DEFAULT_SETTINGS } }
}

export function save(state: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage blocked: the garden just won't persist */
  }
}

/** Pick the next plant: species cycle, colour varies. */
export function nextPlant(state: State, activity = 'other'): { type: PlantType; hue: number } {
  const a = activityOf(activity)
  if (a.type) return { type: a.type, hue: a.hue }
  const n = state.plots.length + (state.session?.kind === 'focus' ? 1 : 0)
  return { type: TYPES[n % TYPES.length], hue: (n * 0.13 + 0.02) % 1 }
}

export function startSession(state: State, minutes: number, kind: Kind, label: string, activity: string, now = Date.now()): State {
  const plots = kind === 'focus' && state.plots.length >= MAX_PLOTS ? state.plots.slice(1) : state.plots
  const { type, hue } = nextPlant({ ...state, plots, session: null }, activity)
  return { ...state, plots, session: { kind, label, activity, id: String(now), start: now, duration: minutes * 60_000, type, hue } }
}

export function finishSession(state: State, result: 'grown' | 'wilted', now = Date.now()): State {
  const s = state.session
  if (!s) return state
  if (s.kind === 'break') return { ...state, session: null }
  const done = Math.min(s.duration, now - s.start)
  const plot: Plot = {
    id: s.id,
    type: s.type,
    hue: s.hue,
    state: result,
    minutes: result === 'grown' ? Math.round(s.duration / 60_000) : Math.floor(done / 60_000),
    at: now,
    label: s.label,
    activity: s.activity,
  }
  return { ...state, plots: [...state.plots, plot], session: null }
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
  // Focus minutes for each of the last 7 days, oldest first.
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now)
    d.setDate(d.getDate() - (6 - i))
    const key = dayKey(d.getTime())
    return { day: d.toLocaleDateString(undefined, { weekday: 'short' }), minutes: grown.filter((p) => dayKey(p.at) === key).reduce((n, p) => n + p.minutes, 0) }
  })
  // Minutes per activity over the last 7 days, biggest first.
  const cutoff = new Date(now)
  cutoff.setDate(cutoff.getDate() - 6)
  cutoff.setHours(0, 0, 0, 0)
  const byActivity = new Map<string, number>()
  for (const p of grown) if (p.at >= cutoff.getTime()) byActivity.set(p.activity ?? 'other', (byActivity.get(p.activity ?? 'other') ?? 0) + p.minutes)
  const mix = [...byActivity].map(([id, minutes]) => ({ id, minutes })).sort((a, b) => b.minutes - a.minutes)
  return { today, streak, minutes: grown.reduce((n, p) => n + p.minutes, 0), grown: grown.length, week, mix }
}

const ACTS_DEMO = ['workout', 'cooking', 'reading', 'study', 'meditate', 'walk', 'clean', 'language', 'music', 'creative']

/** Demo data for screenshots: `?demo` in the URL. */
export function demoState(now = Date.now()): State {
  const plots: Plot[] = []
  const day = 86_400_000
  for (let i = 0; i < 17; i++) {
    const wilted = i === 4 || i === 11
    const act = ACTS_DEMO[i % ACTS_DEMO.length]
    const a = activityOf(act)
    plots.push({
      id: String(now - (17 - i) * 3_600_000 * 5),
      type: a.type ?? TYPES[i % TYPES.length],
      hue: a.type ? a.hue : (i * 0.13 + 0.02) % 1,
      activity: act,
      state: wilted ? 'wilted' : 'grown',
      minutes: [25, 50, 25, 15, 25][i % 5],
      at: now - Math.floor((17 - i) / 4) * day - (i % 4) * 3_600_000,
      label: ['Leg day', 'Pasta night', 'Chapter 4', 'Write report', 'Breathing', 'Evening walk', 'Kitchen reset', 'Spanish vocab', 'New song', 'Sketching'][i % 10],
    })
  }
  const n = plots.length
  return {
    plots,
    settings: { ...DEFAULT_SETTINGS },
    session: { kind: 'focus', label: 'Evening run', activity: 'walk', id: String(now - 14 * 60_000), start: now - 14 * 60_000, duration: 30 * 60_000, type: 'pine', hue: 0.3 },
  }
}
