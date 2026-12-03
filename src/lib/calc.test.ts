/// <reference types="node" />
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { BASELINES, PROGRAMS } from '../data/program'
import { EXERCISES } from '../data/exercises'
import { sha256 } from './auth'
import { earnedProgression, muscleSets, newRecords, prefill, workoutVolume } from './calc'
import { describe as words, mix } from './compare'
import { periodStart } from './dates'
import type { ExerciseLog, Workout } from './types'

const log = (exerciseId: string, sets: [number | null, number, boolean?][], extra: Partial<ExerciseLog> = {}): ExerciseLog => ({
  key: exerciseId,
  exerciseId,
  section: 'main',
  target: { sets: sets.length, min: 8, max: 12 },
  bwOn: false,
  sets: sets.map(([weight, reps, done = true], i) => ({ id: String(i), weight, reps, done })),
  ...extra,
})

const workout = (exercises: ExerciseLog[], extra: Partial<Workout> = {}): Workout => ({
  id: 'w',
  userId: 'wissam',
  dayId: 'push',
  dayName: 'Push',
  startedAt: 1000,
  finishedAt: 2000,
  bodyWeight: 80,
  exercises,
  cardio: { minutes: 40, incline: 6, speed: 4, done: true },
  updatedAt: 2000,
  ...extra,
})

const base = BASELINES.wissam
const slot = (dayId: string, id: string) => PROGRAMS.wissam.find((d) => d.id === dayId)!.main.find((s) => s.exerciseId === id)!

describe('program', () => {
  it('only refers to exercises that exist', () => {
    for (const day of PROGRAMS.wissam)
      for (const s of [...day.warmup, ...day.main, ...day.cooldown]) expect(EXERCISES[s.exerciseId], s.exerciseId).toBeDefined()
  })
  it('has starting weights for every working exercise', () => {
    for (const day of PROGRAMS.wissam) for (const s of day.main) expect(base[`${day.id}:${s.exerciseId}`], s.exerciseId).toBeDefined()
  })
})

describe('volume', () => {
  it('counts dumbbells twice and ignores unchecked sets', () => {
    expect(workoutVolume(workout([log('inc-db-press', [[20, 12], [20, 12], [20, 12, false]])]))).toBe(960)
  })
  it('adds a share of body weight only when BW is on', () => {
    expect(workoutVolume(workout([log('squat', [[35, 10]])]))).toBe(350)
    expect(workoutVolume(workout([log('squat', [[35, 10]], { bwOn: true })]))).toBe(1030)
  })
  it('leaves planks and warm-ups out', () => {
    expect(
      workoutVolume(workout([log('low-plank', [[10, 60]], { bwOn: true }), log('warmup', [[null, 1]], { section: 'warmup' })])),
    ).toBe(0)
  })
})

describe('muscles', () => {
  it('counts main muscles as 1 and helpers as 0.5', () => {
    expect(muscleSets([workout([log('bench-press', [[35, 12], [35, 12], [35, 12]])])])).toEqual({ chest: 3, triceps: 1.5, frontDelts: 1.5 })
  })
})

describe('pre-fill', () => {
  it('starts from the screenshots, per day', () => {
    expect(prefill([], base, 'push', slot('push', 'db-lateral-raise'), 'reps')[0]).toEqual({ weight: 15, reps: 12 })
    expect(prefill([], base, 'arms', slot('arms', 'db-lateral-raise'), 'reps')[0]).toEqual({ weight: 15, reps: 10 })
  })
  it('repeats the set above when one was blank', () => {
    expect(prefill([], base, 'push', slot('push', 'bench-press'), 'reps')[2]).toEqual({ weight: 35, reps: 12 })
  })
  it('prefers the last logged session over the starting weights', () => {
    const history = [workout([log('bench-press', [[40, 9], [40, 8]])])]
    expect(prefill(history, base, 'push', slot('push', 'bench-press'), 'reps')).toEqual([
      { weight: 40, reps: 9 },
      { weight: 40, reps: 8 },
      { weight: 40, reps: 8 },
    ])
  })
})

describe('progression and records', () => {
  it('suggests more weight only after topping every planned set', () => {
    expect(earnedProgression([], base, 'push', log('inc-db-press', [[20, 12], [20, 12], [20, 12]]), 'reps')).toBe(true)
    expect(earnedProgression([], base, 'pull', log('lat-pulldown', [[49, 10], [49, 10], [49, 10]]), 'reps')).toBe(false)
    expect(earnedProgression([], base, 'push', log('bench-press', [[35, 12], [35, 12], [35, 12]]), 'reps')).toBe(false)
  })
  it('does not call repeating the starting weight a record', () => {
    const w = workout([log('bench-press', [[35, 12]])])
    expect(newRecords(w, [w], base)).toEqual([])
  })
  it('reports a heavier weight and a longer hold', () => {
    const w = workout([log('bench-press', [[37.5, 8]]), log('low-plank', [[null, 75]])])
    expect(newRecords(w, [w], base).map((r) => r.value)).toEqual(['37.5 kg', '75 sec'])
  })
})

describe('helpers', () => {
  it('turns volume into things', () => {
    expect(words(mix(10030))).toBe('2 elephants and a dog')
  })
  it('starts weeks on Monday', () => {
    expect(periodStart('week', new Date('2026-12-06T15:00:00').getTime()).getDate()).toBe(30)
  })
  it('hashes like the standard SHA-256', () => {
    for (const text of ['', 'abc', 'x'.repeat(200), 'héllo']) expect(sha256(text)).toBe(createHash('sha256').update(text).digest('hex'))
  })
})
