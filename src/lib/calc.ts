import { EXERCISES } from '../data/exercises'
import type { Exercise, ExerciseLog, Muscle, SeedSet, SetLog, Slot, Workout } from './types'

export const PROGRESSION_STEP = 2.5

export function exerciseOf(id: string, custom: Record<string, Exercise> = {}): Exercise {
  return (
    EXERCISES[id] ??
    custom[id] ?? { id, name: 'Unknown exercise', kind: 'reps', primary: [], secondary: [], tips: [], avoid: [] }
  )
}

type Custom = Record<string, Exercise>

/** Kilograms moved in one repetition of this set. */
export function setLoad(set: SetLog, ex: Exercise, bwOn: boolean, bodyWeight: number | null): number {
  const external = (set.weight ?? 0) * (ex.perHand ? 2 : 1)
  const body = bwOn && ex.bw && bodyWeight ? ex.bw.share * bodyWeight : 0
  return external + body
}

export function exerciseVolume(log: ExerciseLog, w: Workout, custom: Custom = {}): number {
  const ex = exerciseOf(log.exerciseId, custom)
  if (ex.kind !== 'reps' || log.section !== 'main') return 0
  return log.sets
    .filter((s) => s.done)
    .reduce((sum, s) => sum + setLoad(s, ex, log.bwOn, w.bodyWeight) * (s.reps ?? 0), 0)
}

export function workoutVolume(w: Workout, custom: Custom = {}): number {
  return Math.round(w.exercises.reduce((sum, e) => sum + exerciseVolume(e, w, custom), 0))
}

export function doneSets(w: Workout): number {
  return w.exercises
    .filter((e) => e.section === 'main')
    .reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)
}

export const e1rm = (weight: number, reps: number) => weight * (1 + reps / 30)

/** Main muscles count one set, helper muscles half a set. */
export function muscleSets(workouts: Workout[], custom: Custom = {}): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {}
  for (const w of workouts)
    for (const log of w.exercises) {
      if (log.section !== 'main') continue
      const n = log.sets.filter((s) => s.done).length
      if (!n) continue
      const ex = exerciseOf(log.exerciseId, custom)
      for (const m of ex.primary) out[m] = (out[m] ?? 0) + n
      for (const m of ex.secondary) out[m] = (out[m] ?? 0) + n * 0.5
    }
  return out
}

export const finished = (workouts: Workout[], userId: string) =>
  workouts.filter((w) => w.userId === userId && w.finishedAt).sort((a, b) => b.startedAt - a.startedAt)

type Positional = (SeedSet | undefined)[]

/** Sets from earlier sessions, best source first. */
function sources(history: Workout[], baselines: Record<string, SeedSet[]>, dayId: string, exerciseId: string): Positional[] {
  const fromWorkout = (w: Workout): Positional | null => {
    const log = w.exercises.find((e) => e.exerciseId === exerciseId && e.sets.some((s) => s.done))
    return log ? log.sets.map((s) => (s.done ? { weight: s.weight, reps: s.reps } : undefined)) : null
  }
  const newest = [...history].sort((a, b) => b.startedAt - a.startedAt)
  const sameDay = newest.filter((w) => w.dayId === dayId).map(fromWorkout)
  const anyDay = newest.filter((w) => w.dayId !== dayId).map(fromWorkout)
  const otherBase = Object.entries(baselines)
    .filter(([k]) => k.endsWith(':' + exerciseId) && k !== `${dayId}:${exerciseId}`)
    .map(([, v]) => v)
  return [...sameDay, baselines[`${dayId}:${exerciseId}`], ...anyDay, ...otherBase].filter(
    (x): x is Positional => !!x && x.some(Boolean),
  )
}

/** Pre-fill: what each set looked like last time this exercise was done on this day. */
export function prefill(
  history: Workout[],
  baselines: Record<string, SeedSet[]>,
  dayId: string,
  slot: Slot,
  kind: Exercise['kind'],
): SeedSet[] {
  if (kind === 'routine') return Array.from({ length: slot.sets }, () => ({ weight: null, reps: 1 }))
  const list = sources(history, baselines, dayId, slot.exerciseId)
  return Array.from({ length: slot.sets }, (_, i) => {
    const exact = list.find((s) => s[i])?.[i]
    if (exact) return { ...exact }
    const known = list[0]?.filter(Boolean) as SeedSet[] | undefined
    if (known?.length) return { ...known[known.length - 1] }
    return { weight: null, reps: kind === 'time' ? slot.max : null }
  })
}

/** True when every planned set last time reached the top of the rep range. */
export function earnedProgression(
  history: Workout[],
  baselines: Record<string, SeedSet[]>,
  dayId: string,
  log: ExerciseLog,
  kind: Exercise['kind'],
): boolean {
  if (kind !== 'reps' || log.section !== 'main') return false
  const last = sources(history, baselines, dayId, log.exerciseId)[0]
  const sets = (last?.filter(Boolean) ?? []) as SeedSet[]
  return sets.length >= log.target.sets && sets.every((s) => (s.weight ?? 0) > 0 && (s.reps ?? 0) >= log.target.max)
}

export interface Best {
  weight: number
  e1rm: number
  /** Most repetitions, or longest hold in seconds. */
  reps: number
}

export function bestOf(sets: SeedSet[]): Best {
  return sets.reduce<Best>(
    (b, s) => ({
      weight: Math.max(b.weight, s.weight ?? 0),
      e1rm: Math.max(b.e1rm, s.weight && s.reps ? e1rm(s.weight, s.reps) : 0),
      reps: Math.max(b.reps, s.reps ?? 0),
    }),
    { weight: 0, e1rm: 0, reps: 0 },
  )
}

const doneOf = (w: Workout, exerciseId: string) =>
  w.exercises
    .filter((e) => e.exerciseId === exerciseId && e.section === 'main')
    .flatMap((e) => e.sets.filter((s) => s.done))

export function recordFor(
  history: Workout[],
  baselines: Record<string, SeedSet[]>,
  exerciseId: string,
): { best: Best; seen: boolean } {
  const base = Object.entries(baselines)
    .filter(([k]) => k.endsWith(':' + exerciseId))
    .flatMap(([, v]) => v)
  const all = [...base, ...history.flatMap((w) => doneOf(w, exerciseId))]
  return { best: bestOf(all), seen: all.length > 0 }
}

export interface PersonalRecord {
  exerciseId: string
  label: string
  value: string
}

/** Records this workout set compared with everything before it, including starting weights. */
export function newRecords(
  workout: Workout,
  all: Workout[],
  baselines: Record<string, SeedSet[]>,
  custom: Custom = {},
): PersonalRecord[] {
  const earlier = all.filter((w) => w.userId === workout.userId && w.finishedAt && w.startedAt < workout.startedAt)
  const out: PersonalRecord[] = []
  for (const id of new Set(workout.exercises.filter((e) => e.section === 'main').map((e) => e.exerciseId))) {
    const sets = doneOf(workout, id)
    if (!sets.length) continue
    const before = recordFor(earlier, baselines, id)
    if (!before.seen) continue
    const now = bestOf(sets)
    const ex = exerciseOf(id, custom)
    if (ex.kind === 'time') {
      if (now.reps > before.best.reps) out.push({ exerciseId: id, label: 'Longest hold', value: `${now.reps} sec` })
    } else if (now.weight > before.best.weight) {
      out.push({ exerciseId: id, label: 'Heaviest weight', value: `${now.weight} kg` })
    } else if (now.e1rm > before.best.e1rm + 0.01) {
      out.push({ exerciseId: id, label: 'Best estimated 1RM', value: `${Math.round(now.e1rm * 10) / 10} kg` })
    } else if (now.weight === 0 && before.best.weight === 0 && now.reps > before.best.reps) {
      out.push({ exerciseId: id, label: 'Most reps', value: `${now.reps} reps` })
    }
  }
  return out
}

export interface Summary {
  workouts: number
  volume: number
  sets: number
  records: number
  cardioMinutes: number
}

export function summarize(
  all: Workout[],
  userId: string,
  from: number,
  to: number,
  baselines: Record<string, SeedSet[]>,
  custom: Custom = {},
): Summary {
  const list = finished(all, userId).filter((w) => w.startedAt >= from && w.startedAt < to)
  return {
    workouts: list.length,
    volume: list.reduce((s, w) => s + workoutVolume(w, custom), 0),
    sets: list.reduce((s, w) => s + doneSets(w), 0),
    records: list.reduce((s, w) => s + newRecords(w, all, baselines, custom).length, 0),
    cardioMinutes: list.reduce((s, w) => s + (w.cardio.done ? (w.cardio.minutes ?? 0) : 0), 0),
  }
}

export const kg = (n: number) => Math.round(n).toLocaleString('en-US')
