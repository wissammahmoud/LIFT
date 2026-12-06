import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { AnimatePresence } from 'motion/react'
import AddScreen from './AddScreen'
import FoodDetail from './FoodDetail'
import FoodForm from './FoodForm'
import QuickAdd from './QuickAdd'
import ScanScreen from './ScanScreen'
import { Screen, ScreenPage } from './Screen'
import Toast from './Toast'
import { uid } from '../lib/auth'
import { usualGrams } from '../lib/diary'
import { MEALS } from '../lib/food'
import { EMPTY_BOOK, useFood, useFoodReady } from '../lib/foodStore'
import { logEntries, useFoodUi, type Layer } from '../lib/foodUi'
import { useUser } from '../lib/store'

const mealName = (value: string) => MEALS.find((m) => m.value === value)!.label.toLowerCase()

/** The food screens, which can be opened from anywhere in the app. */
export default function FoodLayers() {
  const ready = useFoodReady()
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const { updateEntry, removeEntry, remember } = useFood.getState()
  const layers = useFoodUi((s) => s.layers)
  const { push, back, closeAll, done, setLayers } = useFoodUi.getState()
  const { pathname } = useLocation()

  useEffect(() => closeAll(), [pathname, user])

  const open = layers.length > 0
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && useFoodUi.getState().back()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  const render = (view: Layer, top: boolean) => {
    const { meal, date } = view
    const at = { meal, date }
    if (view.name === 'scan')
      return (
        <Screen key={view.id} className="scan">
          <ScanScreen
            active={top}
            onClose={back}
            onFood={(food) => push({ ...at, name: 'food', food, scanned: true })}
            onSearch={() => push({ ...at, name: 'add' })}
            onManual={(code) => push({ ...at, name: 'form', code })}
          />
        </Screen>
      )
    if (view.name === 'add')
      return (
        <AddScreen
          key={view.id}
          meal={meal}
          date={date}
          words={view.words}
          onMeal={(next) => setLayers((l) => l.map((x) => (x.id === view.id ? { ...x, meal: next } : x)))}
          onBack={back}
          onFood={(food) => push({ ...at, name: 'food', food })}
          onScan={() => push({ ...at, name: 'scan' })}
          onQuick={() => push({ ...at, name: 'quick' })}
          onCreate={() => push({ ...at, name: 'form' })}
        />
      )
    if (view.name === 'quick')
      return (
        <QuickAdd
          key={view.id}
          entry={view.entry}
          meal={meal}
          onBack={back}
          onRemove={() => {
            removeEntry(user, view.entry!.id)
            done()
          }}
          onSave={(food, chosen) => {
            if (view.entry) updateEntry(user, { ...view.entry, food, meal: chosen })
            else logEntries(user, [{ date, meal: chosen, food, grams: 100 }], `Added to ${mealName(chosen)}`)
            done()
          }}
        />
      )
    if (view.name === 'food')
      return (
        <FoodDetail
          key={view.id}
          food={view.food}
          grams={view.entry?.grams ?? usualGrams(book.log, view.food)}
          meal={meal}
          logged={!!view.entry}
          scanned={view.scanned}
          onBack={back}
          onBetter={() => push({ ...at, name: 'add', words: view.food.name })}
          onCorrect={() => push({ ...at, name: 'form', food: view.food, entry: view.entry })}
          onRemove={() => {
            removeEntry(user, view.entry!.id)
            done()
          }}
          onSave={(grams, chosen) => {
            if (view.entry) updateEntry(user, { ...view.entry, food: view.food, grams, meal: chosen })
            else logEntries(user, [{ date, meal: chosen, grams, food: view.food }], `Added to ${mealName(chosen)}`)
            done()
          }}
        />
      )
    return (
      <ScreenPage key={view.id} title={view.food ? 'Edit values' : 'New food'} onBack={back}>
        <FoodForm
          food={view.food}
          code={view.code}
          onSave={(food) => {
            remember(user, food)
            const entry = view.entry && { ...view.entry, food }
            if (entry) updateEntry(user, entry)
            // The form gives way to the food, replacing the older copy of it if that is underneath.
            setLayers((l) => {
              const under = l.slice(0, -1)
              const last = under[under.length - 1]
              const replaced = view.food && last?.name === 'food' ? under.slice(0, -1) : under
              return [...replaced, { ...at, id: uid(), name: 'food', food, entry }]
            })
          }}
        />
      </ScreenPage>
    )
  }

  // Nothing can be added before the saved log has loaded, or it would be overwritten.
  if (!ready) return null
  return (
    <>
      {createPortal(<AnimatePresence>{layers.map((view, i) => render(view, i === layers.length - 1))}</AnimatePresence>, document.body)}
      <Toast />
    </>
  )
}
