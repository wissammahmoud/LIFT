import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { hasMacros, type Entry, type Food, type Nutrients } from './food'
import { idb } from './store'
import type { UserId } from './types'

export type Targets = Pick<Nutrients, 'kcal' | 'protein' | 'carbs' | 'fat'>

/** How one barcode did, for judging whether the database is good enough. */
export interface Check {
  code: string
  found: boolean
  complete: boolean
  /** Answered by hand after comparing with the packet. */
  matches?: boolean
}

export interface Book {
  log: Entry[]
  /** Foods used before, newest first. They work offline and keep corrections. */
  foods: Food[]
  targets: Targets
  checks: Check[]
}

export const EMPTY_BOOK: Book = { log: [], foods: [], targets: {}, checks: [] }

const KEEP = 200

interface State {
  books: Partial<Record<UserId, Book>>
  addEntry: (user: UserId, entry: Entry) => void
  updateEntry: (user: UserId, entry: Entry) => void
  removeEntry: (user: UserId, id: string) => void
  remember: (user: UserId, food: Food) => void
  forget: (user: UserId, id: string) => void
  setTargets: (user: UserId, targets: Targets) => void
  checked: (user: UserId, code: string, food: Food | null) => void
  rate: (user: UserId, code: string, matches: boolean) => void
}

const first = (foods: Food[], food: Food) => [food, ...foods.filter((f) => f.id !== food.id)].slice(0, KEEP)

// Kept apart from the workout history, so this test page cannot damage it.
export const useFood = create<State>()(
  persist(
    (set) => {
      const change = (user: UserId, make: (book: Book) => Partial<Book>) =>
        set((s) => {
          const book = s.books[user] ?? EMPTY_BOOK
          return { books: { ...s.books, [user]: { ...book, ...make(book) } } }
        })

      return {
        books: {},
        addEntry: (user, entry) => change(user, (b) => ({ log: [...b.log, entry], foods: entry.food.quick ? b.foods : first(b.foods, entry.food) })),
        updateEntry: (user, entry) =>
          change(user, (b) => ({ log: b.log.map((e) => (e.id === entry.id ? entry : e)) })),
        removeEntry: (user, id) => change(user, (b) => ({ log: b.log.filter((e) => e.id !== id) })),
        remember: (user, food) => change(user, (b) => ({ foods: first(b.foods, food) })),
        forget: (user, id) => change(user, (b) => ({ foods: b.foods.filter((f) => f.id !== id) })),
        setTargets: (user, targets) => change(user, () => ({ targets })),
        checked: (user, code, food) =>
          change(user, (b) => {
            const before = b.checks.find((c) => c.code === code)
            const check: Check = { code, found: !!food, complete: !!food && hasMacros(food), matches: before?.matches }
            return { checks: [...b.checks.filter((c) => c.code !== code), check] }
          }),
        rate: (user, code, matches) =>
          change(user, (b) => ({ checks: b.checks.map((c) => (c.code === code ? { ...c, matches } : c)) })),
      }
    },
    { name: 'fitness-app-food', version: 1, storage: createJSONStorage(() => idb) },
  ),
)

/** True once the saved log has been read from the device. */
export function useFoodReady() {
  const [ready, setReady] = useState(useFood.persist.hasHydrated())
  useEffect(() => {
    const off = useFood.persist.onFinishHydration(() => setReady(true))
    if (useFood.persist.hasHydrated()) setReady(true)
    return off
  }, [])
  return ready
}
