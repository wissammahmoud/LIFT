export type UserId = 'wissam' | 'joudi'
export type Figure = 'male' | 'female'

export type Muscle =
  | 'chest'
  | 'frontDelts'
  | 'sideDelts'
  | 'rearDelts'
  | 'triceps'
  | 'biceps'
  | 'forearms'
  | 'traps'
  | 'lats'
  | 'upperBack'
  | 'lowerBack'
  | 'abs'
  | 'obliques'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves'
  | 'adductors'

export const MUSCLE_NAMES: Record<Muscle, string> = {
  chest: 'Chest',
  frontDelts: 'Front delts',
  sideDelts: 'Side delts',
  rearDelts: 'Rear delts',
  triceps: 'Triceps',
  biceps: 'Biceps',
  forearms: 'Forearms',
  traps: 'Traps',
  lats: 'Lats',
  upperBack: 'Upper back',
  lowerBack: 'Lower back',
  abs: 'Abs',
  obliques: 'Obliques',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
  adductors: 'Adductors',
}

export const MUSCLES = Object.keys(MUSCLE_NAMES) as Muscle[]

/** reps: weight x reps. time: seconds held. routine: just ticked off. */
export type Kind = 'reps' | 'time' | 'routine'

export interface Exercise {
  id: string
  name: string
  kind: Kind
  primary: Muscle[]
  secondary: Muscle[]
  /** Weight is typed per hand / per arm, so volume counts it twice. */
  perHand?: boolean
  /** Share of body weight that is moved when the BW toggle is on. */
  bw?: { share: number; defaultOn: boolean }
  /** Timed exercise done once per side. */
  sides?: boolean
  tips: string[]
  avoid: string[]
}

export interface Slot {
  exerciseId: string
  sets: number
  min: number
  max: number
}

export interface Day {
  id: string
  name: string
  warmup: Slot[]
  main: Slot[]
  cooldown: Slot[]
}

export interface SeedSet {
  weight: number | null
  reps: number | null
}

export type Section = 'warmup' | 'main' | 'cooldown'

export interface SetLog {
  id: string
  weight: number | null
  /** Repetitions, or seconds for timed exercises. */
  reps: number | null
  done: boolean
}

export interface ExerciseLog {
  key: string
  exerciseId: string
  section: Section
  target: { sets: number; min: number; max: number }
  bwOn: boolean
  sets: SetLog[]
  hintDismissed?: boolean
}

export interface Cardio {
  minutes: number | null
  incline: number | null
  speed: number | null
  done: boolean
  /** Set while the treadmill countdown is running. */
  timerStartedAt?: number | null
}

export interface Workout {
  id: string
  userId: UserId
  dayId: string
  dayName: string
  startedAt: number
  finishedAt: number | null
  /** Body weight in kg at the time, used when BW is on. */
  bodyWeight: number | null
  exercises: ExerciseLog[]
  cardio: Cardio
  updatedAt: number
}

export const MEASURES = [
  { key: 'weight', label: 'Body weight', unit: 'kg' },
  { key: 'waist', label: 'Waist', unit: 'cm' },
  { key: 'chest', label: 'Chest', unit: 'cm' },
  { key: 'hips', label: 'Hips', unit: 'cm' },
  { key: 'arm', label: 'Arm', unit: 'cm' },
  { key: 'thigh', label: 'Thigh', unit: 'cm' },
] as const

export type MeasureKey = (typeof MEASURES)[number]['key']

export type BodyEntry = {
  id: string
  userId: UserId
  /** YYYY-MM-DD, local time. */
  date: string
} & Partial<Record<MeasureKey, number>>

export interface Profile {
  id: UserId
  name: string
  figure: Figure
  /** True once the figure has been chosen in the Body tab; it is not offered again. */
  figureChosen?: boolean
  pass: { salt: string; hash: string } | null
  restSeconds: number
}
