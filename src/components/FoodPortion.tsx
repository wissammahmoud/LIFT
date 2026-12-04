import { useState } from 'react'
import { FoodPicture } from './FoodFinder'
import { Segmented, Stepper } from './ui'
import { hasMacros, MEALS, NUTRIENTS, scale, show, type Food, type Meal } from '../lib/food'
import { EMPTY_BOOK, useFood } from '../lib/foodStore'
import { useUser } from '../lib/store'

/** How much was eaten, and what that adds up to. */
export default function FoodPortion({
  food,
  grams: startGrams,
  meal: startMeal,
  logged,
  onSave,
  onCorrect,
  onRemove,
}: {
  food: Food
  grams: number
  meal: Meal
  logged: boolean
  onSave: (grams: number, meal: Meal) => void
  onCorrect: () => void
  onRemove: () => void
}) {
  const user = useUser()
  const check = (useFood((s) => s.books[user]) ?? EMPTY_BOOK).checks.find((c) => c.code === food.code)
  const rate = useFood((s) => s.rate)
  const [grams, setGrams] = useState<number | null>(startGrams)
  const [meal, setMeal] = useState<Meal>(startMeal)
  const eaten = scale(food.per100, grams ?? 0)

  return (
    <>
      <div className="food-head">
        <FoodPicture food={food} />
        <div>
          <strong>{food.name}</strong>
          <small className="muted">
            {[food.brand, food.source === 'off' ? 'Open Food Facts' : 'Your values', food.code].filter(Boolean).join(' · ')}
          </small>
        </div>
      </div>

      <Stepper label="Amount" hint="grams or ml" value={grams} step={10} start={100} onChange={setGrams} />
      <div className="pills portions">
        {food.serving && (
          <button className={grams === food.serving ? 'on' : ''} onClick={() => setGrams(food.serving!)}>
            1 serving ({food.serving} g)
          </button>
        )}
        {[50, 100, 200].map((g) => (
          <button key={g} className={grams === g ? 'on' : ''} onClick={() => setGrams(g)}>
            {g} g
          </button>
        ))}
      </div>

      <dl className="nutrients">
        {NUTRIENTS.map((n) => (
          <div key={n.key} className={n.key === 'kcal' ? 'main' : ''}>
            <dt>{n.label}</dt>
            <dd>
              {show(eaten[n.key], n.key)}
              {eaten[n.key] !== undefined && <em> {n.unit}</em>}
            </dd>
          </div>
        ))}
      </dl>

      {!hasMacros(food) && <p className="error">Some main values are unknown. Check the packet and correct them.</p>}
      {food.source === 'off' && check && (
        <div className="matches">
          <span>Do these match the packet?</span>
          <button aria-pressed={check.matches === true} onClick={() => rate(user, check.code, true)}>
            Yes
          </button>
          <button aria-pressed={check.matches === false} onClick={() => rate(user, check.code, false)}>
            No
          </button>
        </div>
      )}

      <Segmented value={meal} onChange={setMeal} options={[...MEALS]} />
      <button className="btn primary wide" disabled={!grams} onClick={() => onSave(grams!, meal)}>
        {logged ? 'Save changes' : 'Add to log'}
      </button>
      <button className="btn soft wide" onClick={onCorrect}>
        Correct the values
      </button>
      {logged && (
        <button className="btn ghost wide danger" onClick={onRemove}>
          Remove from log
        </button>
      )}
    </>
  )
}
