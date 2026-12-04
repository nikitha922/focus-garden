import type { PlantType } from './garden'

export interface Activity {
  id: string
  name: string
  emoji: string
  type: PlantType | null // null: cycle through the species like a generic session
  hue: number
  lengths: [number, number, number]
  /** Phone-free activities: you leave the screen, so strict mode does not apply. */
  offline: boolean
  placeholder: string
  tip: string
}

export const ACTIVITIES: Activity[] = [
  { id: 'workout', name: 'Workout', emoji: '🏋️', type: 'sunflower', hue: 0.07, lengths: [20, 30, 45], offline: true, placeholder: 'e.g. Leg day, 5k run, yoga flow', tip: 'Put the phone down and move. The sunflower keeps growing while you sweat.' },
  { id: 'cooking', name: 'Cooking', emoji: '🍳', type: 'mushroom', hue: 0.0, lengths: [20, 40, 60], offline: true, placeholder: 'e.g. Pasta night, meal prep', tip: 'Cook something real. Come back when the chime plays and your mushroom will be ready.' },
  { id: 'reading', name: 'Reading', emoji: '📖', type: 'tulip', hue: 0.6, lengths: [15, 30, 45], offline: true, placeholder: 'e.g. Chapter 4, article backlog', tip: 'One book, no scrolling. The tulip only blooms if you stay with it.' },
  { id: 'study', name: 'Study / Deep work', emoji: '💻', type: 'bush', hue: 0.78, lengths: [25, 50, 90], offline: false, placeholder: 'e.g. Write the report', tip: 'One task, one tab. Strict mode can keep you honest here.' },
  { id: 'meditate', name: 'Meditation', emoji: '🧘', type: 'lotus', hue: 0.9, lengths: [5, 10, 20], offline: true, placeholder: 'e.g. Breathing, body scan', tip: 'Sit comfortably, breathe slowly and let the lotus open.' },
  { id: 'walk', name: 'Walk or run', emoji: '🚶', type: 'pine', hue: 0.3, lengths: [20, 30, 60], offline: true, placeholder: 'e.g. Evening walk', tip: 'Go outside. The garden grows while you walk.' },
  { id: 'clean', name: 'Cleaning', emoji: '🧹', type: 'bamboo', hue: 0.4, lengths: [15, 20, 30], offline: true, placeholder: 'e.g. Kitchen, desk, laundry', tip: 'Beat the timer: tidy one area until the bamboo is tall.' },
  { id: 'language', name: 'Language practice', emoji: '🗣️', type: 'tulip', hue: 0.13, lengths: [15, 25, 40], offline: false, placeholder: 'e.g. Spanish vocab, speaking drill', tip: 'Speak out loud if you can. Short daily practice beats long rare sessions.' },
  { id: 'music', name: 'Music practice', emoji: '🎸', type: 'cactus', hue: 0.93, lengths: [20, 30, 45], offline: true, placeholder: 'e.g. Scales, new song', tip: 'Slow and clean beats fast and sloppy. Keep going until the cactus flowers.' },
  { id: 'creative', name: 'Drawing / Creative', emoji: '🎨', type: 'lotus', hue: 0.52, lengths: [20, 40, 60], offline: true, placeholder: 'e.g. Sketch, journal, paint', tip: 'Make something, anything. Do not judge it until the timer ends.' },
  { id: 'other', name: 'Other', emoji: '✨', type: null, hue: 0, lengths: [15, 25, 50], offline: false, placeholder: 'What are you working on?', tip: 'Anything that deserves your full attention.' },
]

export const ACTIVITY_BY_ID: Record<string, Activity> = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]))
export const activityOf = (id: string | undefined) => ACTIVITY_BY_ID[id ?? ''] ?? ACTIVITY_BY_ID.other
