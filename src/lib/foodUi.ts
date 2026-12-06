/** The food screens stacked over the app, and the short messages about what was just logged. */
import { create } from 'zustand'
import { uid } from './auth'
import { isoDate } from './dates'
import { reachesProtein } from './diary'
import { mealAt, type Entry, type Food, type Meal } from './food'
import { EMPTY_BOOK, useFood } from './foodStore'
import type { UserId } from './types'

export type View = { meal: Meal; date: string } & (
  | { name: 'scan' }
  | { name: 'add'; words?: string }
  | { name: 'quick'; entry?: Entry }
  | { name: 'food'; food: Food; entry?: Entry; scanned?: boolean }
  | { name: 'form'; food?: Food; code?: string; entry?: Entry }
)
export type Layer = View & { id: string }

export interface Toast {
  id: string
  text: string
  celebrate?: boolean
  undo?: () => void
}

interface State {
  layers: Layer[]
  toast: Toast | null
  push: (view: View) => void
  back: () => void
  closeAll: () => void
  /** Returns to the list foods are being added from, so several can be added in a row. */
  done: () => void
  setLayers: (change: (layers: Layer[]) => Layer[]) => void
  say: (toast: Omit<Toast, 'id'>) => void
  hush: () => void
}

export const useFoodUi = create<State>()((set) => ({
  layers: [],
  toast: null,
  push: (view) => set((s) => ({ layers: [...s.layers, { ...view, id: uid() }] })),
  back: () => set((s) => ({ layers: s.layers.slice(0, -1) })),
  closeAll: () => set({ layers: [] }),
  done: () => set((s) => ({ layers: s.layers.slice(0, s.layers.map((l) => l.name).lastIndexOf('add') + 1) })),
  setLayers: (change) => set((s) => ({ layers: change(s.layers) })),
  say: (toast) => set({ toast: { ...toast, id: uid() } }),
  hush: () => set({ toast: null }),
}))

/** Opens a food screen for now: today, and the meal that fits the time. */
export const openNow = (name: 'add' | 'scan' | 'quick') =>
  useFoodUi.getState().push({ name, meal: mealAt(new Date().getHours()), date: isoDate() })

/** Adds entries to the log, says so, and offers to take them back. */
export function logEntries(user: UserId, entries: Omit<Entry, 'id'>[], text: string) {
  const book = useFood.getState().books[user] ?? EMPTY_BOOK
  const added = entries.map((e) => ({ ...e, id: uid() }))
  const celebrate = added.some((e) => reachesProtein(book.log, added, e.date, book.targets.protein))
  added.forEach((e) => useFood.getState().addEntry(user, e))
  useFoodUi.getState().say({
    text: celebrate ? 'Protein goal complete!' : text,
    celebrate,
    undo: () => added.forEach((e) => useFood.getState().removeEntry(user, e.id)),
  })
}
