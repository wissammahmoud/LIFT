import { useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import FoodFinder, { FoodPicture, type FinderTab } from '../components/FoodFinder'
import FoodForm from '../components/FoodForm'
import FoodPortion from '../components/FoodPortion'
import Icon from '../components/Icon'
import { Card, Header, NumberInput, Sheet } from '../components/ui'
import { uid } from '../lib/auth'
import { fromIso, isoDate, longDate } from '../lib/dates'
import { MACROS, mealAt, MEALS, NUTRIENTS, scale, show, totals, type Entry, type Food as FoodItem, type Meal } from '../lib/food'
import { EMPTY_BOOK, useFood, type Targets } from '../lib/foodStore'
import { useUser } from '../lib/store'

type View =
  | { name: 'find'; tab: FinderTab }
  | { name: 'portion'; food: FoodItem; entry?: Entry }
  | { name: 'form'; food?: FoodItem; code?: string; entry?: Entry }
  | { name: 'targets' }

const TITLES = { find: 'Add food', portion: 'Portion', form: 'Food values', targets: 'Daily targets' }

function useFoodReady() {
  const [ready, setReady] = useState(useFood.persist.hasHydrated())
  useEffect(() => {
    const off = useFood.persist.onFinishHydration(() => setReady(true))
    if (useFood.persist.hasHydrated()) setReady(true)
    return off
  }, [])
  return ready
}

const shiftDay = (date: string, by: number) => isoDate(fromIso(date) + by * 86400000)

export default function Food() {
  const ready = useFoodReady()
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const { addEntry, updateEntry, removeEntry, remember, setTargets } = useFood.getState()
  const [date, setDate] = useState(isoDate())
  const [view, setView] = useState<View | null>(null)
  const close = useCallback(() => setView(null), [])

  // Nothing can be added before the saved log has loaded, or it would be overwritten.
  if (!ready) return <Header title="Food" back />

  const today = isoDate()
  const entries = book.log.filter((e) => e.date === date)
  const { sum, unknown } = totals(entries)
  const { targets } = book
  const hasTargets = MACROS.some((k) => targets[k])
  const checks = book.checks
  const rated = checks.filter((c) => c.matches !== undefined)

  /** "≥" marks a total that is missing at least one food's value. */
  const total = (key: (typeof NUTRIENTS)[number]['key']) => {
    if (entries.length && unknown[key] === entries.length) return '—'
    return (unknown[key] ? '≥ ' : '') + show(sum[key], key)
  }

  const dayName = date === today ? 'Today' : date === shiftDay(today, -1) ? 'Yesterday' : longDate(fromIso(date))

  return (
    <>
      <Header
        title="Food"
        sub="Beta · private to you"
        back
        right={
          <button className="icon-btn" onClick={() => setView({ name: 'targets' })} aria-label="Daily targets">
            <Icon name="settings" />
          </button>
        }
      />

      <div className="period">
        <button className="icon-btn" onClick={() => setDate(shiftDay(date, -1))} aria-label="Previous day">
          <Icon name="back" />
        </button>
        <strong>{dayName}</strong>
        <button className="icon-btn" disabled={date >= today} onClick={() => setDate(shiftDay(date, 1))} aria-label="Next day">
          <Icon name="next" />
        </button>
      </div>

      <Card className="intake">
        <p className="intake-kcal">
          {total('kcal')} <span>{targets.kcal ? `of ${targets.kcal.toLocaleString('en-US')} kcal` : 'kcal'}</span>
        </p>
        {MACROS.map((key) => {
          const info = NUTRIENTS.find((n) => n.key === key)!
          const goal = targets[key]
          return (
            <div key={key} className="macro">
              {key !== 'kcal' && (
                <div>
                  <span>{info.label}</span>
                  <strong>
                    {total(key)}
                    {goal ? ` / ${goal}` : ''} g
                  </strong>
                </div>
              )}
              {goal ? (
                <div className="versus-track">
                  <motion.i className="me" initial={false} animate={{ width: `${Math.min(100, (sum[key] / goal) * 100)}%` }} />
                </div>
              ) : null}
            </div>
          )
        })}
        <dl className="nutrients">
          {NUTRIENTS.slice(4).map((n) => (
            <div key={n.key}>
              <dt>{n.label}</dt>
              <dd>
                {total(n.key)}
                <em> g</em>
              </dd>
            </div>
          ))}
        </dl>
        {NUTRIENTS.some((n) => unknown[n.key]) && <p className="muted small">≥ or — means a logged food has no value for it.</p>}
        {!hasTargets && (
          <button className="btn ghost wide" onClick={() => setView({ name: 'targets' })}>
            Set daily targets
          </button>
        )}
      </Card>

      <motion.button className="btn primary wide big" whileTap={{ scale: 0.97 }} onClick={() => setView({ name: 'find', tab: 'scan' })}>
        <Icon name="barcode" /> Scan a barcode
      </motion.button>
      <button className="btn soft wide" onClick={() => setView({ name: 'find', tab: 'search' })}>
        Search, my foods or by hand
      </button>

      {entries.length === 0 && <p className="muted center">Nothing logged {date === today ? 'yet today' : 'on this day'}.</p>}
      {MEALS.map((m) => {
        const list = entries.filter((e) => e.meal === m.value)
        if (!list.length) return null
        return (
          <section key={m.value}>
            <h2 className="section-title">{m.label}</h2>
            {list.map((e) => {
              const eaten = scale(e.food.per100, e.grams)
              return (
                <button key={e.id} className="row food-row" onClick={() => setView({ name: 'portion', food: e.food, entry: e })}>
                  <FoodPicture food={e.food} />
                  <span>
                    <strong>{e.food.name}</strong>
                    <small>
                      {e.grams} g · P {show(eaten.protein, 'protein')} · C {show(eaten.carbs, 'carbs')} · F {show(eaten.fat, 'fat')}
                    </small>
                  </span>
                  <b>{show(eaten.kcal, 'kcal')} kcal</b>
                </button>
              )
            })}
          </section>
        )
      })}

      {checks.length > 0 && (
        <Card>
          <h2>Database test</h2>
          <div className="stats">
            <Score label="Found" part={checks.filter((c) => c.found).length} whole={checks.length} />
            <Score label="All 4 macros" part={checks.filter((c) => c.complete).length} whole={checks.length} />
            <Score label="Match packet" part={rated.filter((c) => c.matches).length} whole={rated.length} />
          </div>
          <p className="muted small">Each barcode counts once. "Match packet" counts only the ones you answered.</p>
        </Card>
      )}

      <p className="muted small center">
        Product data from{' '}
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
          <u>Open Food Facts</u>
        </a>
        , under the{' '}
        <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">
          <u>Open Database License</u>
        </a>
        . Photos CC BY-SA. Volunteers enter it, so check the packet.
      </p>

      <Sheet open={!!view} onClose={close} title={view ? TITLES[view.name] : ''}>
        {view?.name === 'find' && (
          <FoodFinder
            tab={view.tab}
            onTab={(tab) => setView({ name: 'find', tab })}
            onPick={(food) => setView({ name: 'portion', food })}
            onManual={(code) => setView({ name: 'form', code })}
          />
        )}
        {view?.name === 'portion' && (
          <FoodPortion
            key={view.food.id}
            food={view.food}
            grams={view.entry?.grams ?? view.food.serving ?? 100}
            meal={view.entry?.meal ?? mealAt(new Date().getHours())}
            logged={!!view.entry}
            onCorrect={() => setView({ name: 'form', food: view.food, entry: view.entry })}
            onRemove={() => {
              removeEntry(user, view.entry!.id)
              close()
            }}
            onSave={(grams: number, meal: Meal) => {
              if (view.entry) updateEntry(user, { ...view.entry, food: view.food, grams, meal })
              else addEntry(user, { id: uid(), date, meal, grams, food: view.food })
              close()
            }}
          />
        )}
        {view?.name === 'form' && (
          <FoodForm
            food={view.food}
            code={view.code}
            onSave={(food) => {
              remember(user, food)
              const entry = view.entry && { ...view.entry, food }
              if (entry) updateEntry(user, entry)
              setView({ name: 'portion', food, entry })
            }}
          />
        )}
        {view?.name === 'targets' && (
          <TargetsForm
            start={targets}
            onSave={(next) => {
              setTargets(user, next)
              close()
            }}
          />
        )}
      </Sheet>
    </>
  )
}

function Score({ label, part, whole }: { label: string; part: number; whole: number }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>
        {part}
        <em> of {whole}</em>
      </strong>
    </div>
  )
}

function TargetsForm({ start, onSave }: { start: Targets; onSave: (t: Targets) => void }) {
  const [values, setValues] = useState<Targets>(start)
  return (
    <>
      <p className="muted small">Type the numbers your coach gave you. Leave any of them empty.</p>
      <div className="measures">
        {MACROS.map((key) => {
          const n = NUTRIENTS.find((x) => x.key === key)!
          return (
            <label key={key} className={key === 'kcal' ? 'main' : ''}>
              <span>
                {n.label} ({n.unit})
              </span>
              <NumberInput value={values[key] ?? null} onChange={(v) => setValues((old) => ({ ...old, [key]: v || undefined }))} label={n.label} />
            </label>
          )
        })}
      </div>
      <button className="btn primary wide" onClick={() => onSave(values)}>
        Save targets
      </button>
    </>
  )
}
