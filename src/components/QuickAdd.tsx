import { useState } from 'react'
import { ScreenPage } from './Screen'
import { NumberInput } from './ui'
import { uid } from '../lib/auth'
import { MACROS, MEALS, NUTRIENTS, type Entry, type Food, type Meal, type Nutrients } from '../lib/food'

/** Logs calories and macros directly, for meals that are not worth looking up. */
export default function QuickAdd({
  entry,
  meal: startMeal,
  onBack,
  onSave,
  onRemove,
}: {
  entry?: Entry
  meal: Meal
  onBack: () => void
  onSave: (food: Food, meal: Meal) => void
  onRemove: () => void
}) {
  const [name, setName] = useState(entry?.food.name ?? '')
  const [meal, setMeal] = useState(startMeal)
  const [values, setValues] = useState<Nutrients>(entry?.food.per100 ?? {})

  // The values are for the whole thing, which is stored as a weight of 100.
  const save = () =>
    onSave({ id: entry?.food.id ?? 'quick:' + uid(), name: name.trim() || 'Quick add', per100: values, source: 'mine', quick: true }, meal)

  return (
    <ScreenPage
      title={entry ? 'Edit quick add' : 'Quick add'}
      onBack={onBack}
      footer={
        <button className="btn primary wide" disabled={values.kcal === undefined} onClick={save}>
          {entry ? 'Save changes' : `Add to ${MEALS.find((m) => m.value === meal)!.label.toLowerCase()}`}
        </button>
      }
    >
      <input className="text" placeholder="What was it? (optional)" aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="measures">
        {MACROS.map((key) => {
          const n = NUTRIENTS.find((x) => x.key === key)!
          return (
            <label key={key} className={key === 'kcal' ? 'main' : ''}>
              <span>
                {n.label} ({n.unit})
              </span>
              <NumberInput
                value={values[key] ?? null}
                onChange={(v) => setValues((old) => ({ ...old, [key]: v ?? undefined }))}
                label={n.label}
                placeholder={key === 'kcal' ? 'needed' : 'optional'}
              />
            </label>
          )
        })}
      </div>
      <label className="quick-meal">
        Meal
        <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
          {MEALS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      {entry && (
        <button className="btn ghost wide" onClick={onRemove}>
          Remove from log
        </button>
      )}
    </ScreenPage>
  )
}
