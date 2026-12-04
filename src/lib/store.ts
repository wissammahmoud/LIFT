import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { del, get as idbGet, set as idbSet } from 'idb-keyval'
import { BASELINES, CARDIO_PLAN, PROGRAMS, SEED_NOTES } from '../data/program'
import { exerciseOf, finished, prefill } from './calc'
import { hashPassword, uid } from './auth'
import { isoDate } from './dates'
import type {
  BodyEntry,
  Cardio,
  Exercise,
  ExerciseLog,
  MeasureKey,
  Profile,
  Section,
  SetLog,
  Slot,
  UserId,
  Workout,
} from './types'

export interface Data {
  profiles: Record<UserId, Profile>
  workouts: Workout[]
  active: Partial<Record<UserId, Workout>>
  body: BodyEntry[]
  notes: Record<UserId, Record<string, string>>
  custom: Record<string, Exercise>
}

interface State extends Data {
  currentUser: UserId | null
  rest: { endsAt: number; total: number } | null

  setPassword: (user: UserId, password: string) => void
  signIn: (user: UserId, password: string) => boolean
  signOut: () => void
  updateProfile: (user: UserId, patch: Partial<Profile>) => void

  start: (dayId: string) => void
  discard: () => void
  finish: () => string | null
  /** Changes the running workout, or a saved one when an id is given. */
  edit: (id: string | null, change: (w: Workout) => Workout) => void
  deleteWorkout: (id: string) => void

  addExercise: (exerciseId: string) => void
  swapExercise: (key: string, exerciseId: string) => void
  addCustomExercise: (ex: Exercise) => void

  setNote: (exerciseId: string, note: string) => void
  saveBody: (date: string, values: Partial<Record<MeasureKey, number>>) => void
  deleteBody: (id: string) => void

  startRest: (seconds: number) => void
  addRest: (seconds: number) => void
  stopRest: () => void

  restore: (data: Data) => void
}

const profile = (id: UserId, name: string): Profile => ({ id, name, figure: 'male', pass: null, restSeconds: 90 })

export const idb: StateStorage = {
  getItem: async (name) => (await idbGet<string>(name)) ?? null,
  setItem: (name, value) => idbSet(name, value),
  removeItem: (name) => del(name),
}

export const latestBodyWeight = (body: BodyEntry[], user: UserId): number | null =>
  body
    .filter((b) => b.userId === user && b.weight)
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.weight ?? null

const newSet = (weight: number | null, reps: number | null): SetLog => ({ id: uid(), weight, reps, done: false })

function buildLog(state: Data, user: UserId, dayId: string, slot: Slot, section: Section): ExerciseLog {
  const history = finished(state.workouts, user)
  const ex = exerciseOf(slot.exerciseId, state.custom)
  const previous = history.flatMap((w) => w.exercises).find((e) => e.exerciseId === ex.id)
  const hasWeight = latestBodyWeight(state.body, user) != null
  return {
    key: uid(),
    exerciseId: ex.id,
    section,
    target: { sets: slot.sets, min: slot.min, max: slot.max },
    bwOn: ex.bw ? (previous?.bwOn ?? (ex.bw.defaultOn && hasWeight)) : false,
    sets: prefill(history, BASELINES[user], dayId, slot, ex.kind).map((s) => newSet(s.weight, s.reps)),
  }
}

function startingCardio(history: Workout[]): Cardio {
  const last = history.find((w) => w.cardio.done)?.cardio
  return {
    minutes: last?.minutes ?? CARDIO_PLAN.minutes,
    incline: last?.incline ?? null,
    speed: last?.speed ?? null,
    done: false,
  }
}

const defaultSlot = (ex: Exercise): Slot =>
  ex.kind === 'time' ? { exerciseId: ex.id, sets: 2, min: 30, max: 60 } : { exerciseId: ex.id, sets: 3, min: 8, max: 12 }

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const withActive = (change: (w: Workout, user: UserId) => Workout) =>
        set((s) => {
          const user = s.currentUser
          const w = user && s.active[user]
          if (!user || !w) return s
          return { active: { ...s.active, [user]: { ...change(w, user), updatedAt: Date.now() } } }
        })

      return {
        profiles: { wissam: profile('wissam', 'Wissam'), joudi: profile('joudi', 'Joudi') },
        workouts: [],
        active: {},
        body: [],
        notes: structuredClone(SEED_NOTES),
        custom: {},
        currentUser: null,
        rest: null,

        setPassword: (user, password) => {
          const salt = uid()
          get().updateProfile(user, { pass: { salt, hash: hashPassword(password, salt) } })
          set({ currentUser: user })
        },
        signIn: (user, password) => {
          const pass = get().profiles[user].pass
          if (!pass || hashPassword(password, pass.salt) !== pass.hash) return false
          set({ currentUser: user })
          return true
        },
        signOut: () => set({ currentUser: null, rest: null }),
        updateProfile: (user, patch) =>
          set((s) => ({ profiles: { ...s.profiles, [user]: { ...s.profiles[user], ...patch } } })),

        start: (dayId) => {
          const s = get()
          const user = s.currentUser
          const day = user && PROGRAMS[user].find((d) => d.id === dayId)
          if (!user || !day) return
          const logs = (['warmup', 'main', 'cooldown'] as const).flatMap((section) =>
            day[section].map((slot) => buildLog(s, user, dayId, slot, section)),
          )
          const now = Date.now()
          const workout: Workout = {
            id: uid(),
            userId: user,
            dayId,
            dayName: day.name,
            startedAt: now,
            finishedAt: null,
            bodyWeight: latestBodyWeight(s.body, user),
            exercises: logs,
            cardio: startingCardio(finished(s.workouts, user)),
            updatedAt: now,
          }
          set({ active: { ...s.active, [user]: workout }, rest: null })
        },
        discard: () =>
          set((s) => {
            if (!s.currentUser) return s
            const active = { ...s.active }
            delete active[s.currentUser]
            return { active, rest: null }
          }),
        finish: () => {
          const s = get()
          const user = s.currentUser
          const w = user && s.active[user]
          if (!user || !w) return null
          const active = { ...s.active }
          delete active[user]
          const done: Workout = { ...w, finishedAt: Date.now(), updatedAt: Date.now() }
          set({ active, workouts: [...s.workouts, done], rest: null })
          return done.id
        },
        edit: (id, change) => {
          const s = get()
          const running = s.currentUser ? s.active[s.currentUser] : undefined
          if (!id || running?.id === id) return withActive(change)
          set({
            workouts: s.workouts.map((w) =>
              w.id === id && w.userId === s.currentUser ? { ...change(w), updatedAt: Date.now() } : w,
            ),
          })
        },
        deleteWorkout: (id) =>
          set((s) => ({ workouts: s.workouts.filter((w) => !(w.id === id && w.userId === s.currentUser)) })),

        addExercise: (exerciseId) =>
          withActive((w, user) => {
            const slot = defaultSlot(exerciseOf(exerciseId, get().custom))
            const log = buildLog(get(), user, w.dayId, slot, 'main')
            const at = w.exercises.findIndex((e) => e.section === 'cooldown')
            const exercises = [...w.exercises]
            exercises.splice(at < 0 ? exercises.length : at, 0, log)
            return { ...w, exercises }
          }),
        swapExercise: (key, exerciseId) =>
          withActive((w, user) => ({
            ...w,
            exercises: w.exercises.map((e) => {
              if (e.key !== key) return e
              const ex = exerciseOf(exerciseId, get().custom)
              const slot =
                ex.kind === exerciseOf(e.exerciseId, get().custom).kind
                  ? { exerciseId, ...e.target }
                  : defaultSlot(ex)
              return buildLog(get(), user, w.dayId, slot, e.section)
            }),
          })),
        addCustomExercise: (ex) => set((s) => ({ custom: { ...s.custom, [ex.id]: ex } })),

        setNote: (exerciseId, note) =>
          set((s) => {
            const user = s.currentUser
            if (!user) return s
            return { notes: { ...s.notes, [user]: { ...s.notes[user], [exerciseId]: note } } }
          }),
        saveBody: (date, values) =>
          set((s) => {
            const user = s.currentUser
            if (!user) return s
            const same = s.body.find((b) => b.userId === user && b.date === date)
            const entry: BodyEntry = { ...(same ?? { id: uid(), userId: user, date }), ...values }
            const body = [...s.body.filter((b) => b !== same), entry]
            // A weight logged mid-workout is used by that workout straight away.
            const w = s.active[user]
            const active =
              w && values.weight && date === isoDate()
                ? { ...s.active, [user]: { ...w, bodyWeight: values.weight } }
                : s.active
            return { body, active }
          }),
        deleteBody: (id) => set((s) => ({ body: s.body.filter((b) => !(b.id === id && b.userId === s.currentUser)) })),

        startRest: (seconds) =>
          set({ rest: seconds > 0 ? { endsAt: Date.now() + seconds * 1000, total: seconds } : null }),
        addRest: (seconds) =>
          set((s) => (s.rest ? { rest: { endsAt: s.rest.endsAt + seconds * 1000, total: s.rest.total + seconds } } : s)),
        stopRest: () => set({ rest: null }),

        restore: (data) => set({ ...data, rest: null }),
      }
    },
    {
      name: 'fitness-app',
      version: 1,
      storage: createJSONStorage(() => idb),
    },
  ),
)

export const useUser = () => useStore((s) => s.currentUser as UserId)
export const useProfile = () => useStore((s) => s.profiles[s.currentUser as UserId])
