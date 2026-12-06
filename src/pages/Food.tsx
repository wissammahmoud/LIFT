import { useCallback, useState } from 'react'
import { motion } from 'motion/react'
import { FoodPicture, Ring } from '../components/FoodBits'
import Icon from '../components/Icon'
import { Card, Header, NumberInput, Sheet } from '../components/ui'
import { fromIso, isoDate, longDate, periodStart } from '../lib/dates'
import { mealEntries } from '../lib/diary'
import { MACROS, mealAt, MEALS, NUTRIENTS, scale, show, totals, type NutrientKey } from '../lib/food'
import { EMPTY_BOOK, useFood, useFoodReady, type Targets } from '../lib/foodStore'
import { logEntries, useFoodUi } from '../lib/foodUi'
import { useUser } from '../lib/store'

const BARS = [
  { key: 'protein', label: 'Protein', color: 'var(--protein)' },
  { key: 'carbs', label: 'Carbs', color: 'var(--carb)' },
  { key: 'fat', label: 'Fat', color: 'var(--fat)' },
] as const

const addDays = (date: string, by: number) => {
  const d = new Date(fromIso(date))
  d.setDate(d.getDate() + by)
  return isoDate(d.getTime())
}
const weekday = (date: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'narrow' }).format(fromIso(date))

export default function Food() {
  const ready = useFoodReady()
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const { setTargets } = useFood.getState()
  const { push } = useFoodUi.getState()
  const [date, setDate] = useState(isoDate())
  const [targetsOpen, setTargetsOpen] = useState(false)
  const closeTargets = useCallback(() => setTargetsOpen(false), [])

  // Nothing can be added before the saved log has loaded, or it would be overwritten.
  if (!ready) return <Header title="Food" />

  const today = isoDate()
  const entries = book.log.filter((e) => e.date === date)
  const { sum, unknown } = totals(entries)
  const { targets, checks } = book
  const rated = checks.filter((c) => c.matches !== undefined)
  const monday = isoDate(periodStart('week', fromIso(date)).getTime())
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const logged = new Set(book.log.map((e) => e.date))
  const dayName = date === today ? 'Today' : date === addDays(today, -1) ? 'Yesterday' : longDate(fromIso(date))
  const goWeek = (by: number) => {
    const next = addDays(date, by * 7)
    setDate(next > today ? today : next)
  }

  /** "≥" marks a total that is missing at least one food's value. */
  const total = (key: NutrientKey) => {
    if (entries.length && unknown[key] === entries.length) return '—'
    return (unknown[key] ? '≥ ' : '') + show(sum[key], key)
  }

  const nowMeal = () => mealAt(new Date().getHours())
  const left = targets.kcal ? Math.round(targets.kcal - sum.kcal) : null

  return (
    <>
      <Header
        title="Food"
        sub={dayName}
        right={
          <button className="icon-btn" onClick={() => setTargetsOpen(true)} aria-label="Daily targets">
            <Icon name="settings" />
          </button>
        }
      />

      <div className="week-strip">
        <button className="week-arrow" onClick={() => goWeek(-1)} aria-label="Previous week">
          <Icon name="back" size={18} />
        </button>
        {week.map((d) => (
          <button key={d} className="day-chip" disabled={d > today} aria-pressed={d === date} aria-label={longDate(fromIso(d))} onClick={() => setDate(d)}>
            <small>{weekday(d)}</small>
            <b>{Number(d.slice(8))}</b>
            <i className={logged.has(d) ? 'on' : ''} />
          </button>
        ))}
        <button className="week-arrow" disabled={week[6] >= today} onClick={() => goWeek(1)} aria-label="Next week">
          <Icon name="next" size={18} />
        </button>
      </div>

      <Card className="summary">
        <div className="summary-top">
          <Ring parts={[{ share: targets.kcal ? Math.min(1, sum.kcal / targets.kcal) : 0, color: 'var(--accent)' }]}>
            <strong>{total('kcal')}</strong>
            <small>{targets.kcal ? `of ${targets.kcal.toLocaleString('en-US')}` : 'kcal'}</small>
          </Ring>
          <div className="bars">
            {BARS.map((b) => {
              const goal = targets[b.key]
              return (
                <div key={b.key}>
                  <p>
                    <span>{b.label}</span>
                    <strong>
                      {total(b.key)}
                      {goal ? ` / ${goal}` : ''} g
                    </strong>
                  </p>
                  <div className="bar">
                    <motion.i style={{ background: b.color }} initial={false} animate={{ width: goal ? `${Math.min(100, (sum[b.key] / goal) * 100)}%` : '0%' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {left !== null && (
          <p className="left">
            <b>{Math.abs(left).toLocaleString('en-US')}</b> kcal {left >= 0 ? 'left' : 'over'}
          </p>
        )}
        {!MACROS.some((k) => targets[k]) && (
          <button className="btn ghost wide" onClick={() => setTargetsOpen(true)}>
            Set daily targets
          </button>
        )}
        <details className="more">
          <summary>More nutrients</summary>
          <dl className="facts">
            {NUTRIENTS.slice(4).map((n) => (
              <div key={n.key}>
                <dt>{n.label}</dt>
                <dd>
                  {total(n.key)} {n.unit}
                </dd>
              </div>
            ))}
          </dl>
        </details>
        {NUTRIENTS.some((n) => unknown[n.key]) && <p className="muted small">≥ or — means a logged food has no value for it.</p>}
      </Card>

      <div className="quick-add">
        <button className="quick-search" onClick={() => push({ name: 'add', meal: nowMeal(), date })}>
          <Icon name="search" size={20} /> Search food
        </button>
        <motion.button className="quick-scan" whileTap={{ scale: 0.94 }} onClick={() => push({ name: 'scan', meal: nowMeal(), date })}>
          <Icon name="barcode" /> Scan
        </motion.button>
      </div>

      {MEALS.map((m, i) => {
        const list = entries.filter((e) => e.meal === m.value)
        const meal = totals(list)
        const before = list.length ? [] : mealEntries(book.log, addDays(date, -1), m.value)
        return (
          <Card key={m.value} className="meal" delay={0.04 * i}>
            <div className="meal-head">
              <h2>{m.label}</h2>
              {list.length > 0 && <span>{show(meal.sum.kcal, 'kcal')} kcal</span>}
              <button onClick={() => push({ name: 'add', meal: m.value, date })} aria-label={`Add to ${m.label.toLowerCase()}`}>
                <Icon name="plus" size={20} />
              </button>
            </div>
            {list.map((e) => {
              const eaten = scale(e.food.per100, e.grams)
              return (
                <button key={e.id} className="choice" onClick={() =>
                  push(e.food.quick ? { name: 'quick', meal: e.meal, date, entry: e } : { name: 'food', meal: e.meal, date, food: e.food, entry: e })
                }>
                  <FoodPicture food={e.food} />
                  <span>
                    <strong>{e.food.name}</strong>
                    <small>
                      {e.food.quick ? 'Quick add' : `${Math.round(e.grams * 10) / 10} g`} · P {show(eaten.protein, 'protein')} · C {show(eaten.carbs, 'carbs')} · F {show(eaten.fat, 'fat')}
                    </small>
                  </span>
                  <em>
                    <b>{show(eaten.kcal, 'kcal')}</b>
                    kcal
                  </em>
                </button>
              )
            })}
            {before.length > 0 && (
              <button
                className="copy-meal"
                onClick={() =>
                  logEntries(
                    user,
                    before.map((e) => ({ date, meal: e.meal, grams: e.grams, food: e.food })),
                    `Copied ${m.label.toLowerCase()}`,
                  )
                }
              >
                Copy {date === today ? 'yesterday' : 'the day before'} · {show(totals(before).sum.kcal, 'kcal')} kcal
              </button>
            )}
          </Card>
        )
      })}

      {checks.length > 0 && (
        <details className="card test">
          <summary>
            Database test · {checks.filter((c) => c.found).length} of {checks.length} found
          </summary>
          <p>
            All 4 macros: {checks.filter((c) => c.complete).length} of {checks.length}
          </p>
          <p>
            Match the packet: {rated.filter((c) => c.matches).length} of {rated.length} answered
          </p>
        </details>
      )}

      <Sheet open={targetsOpen} onClose={closeTargets} title="Daily targets">
        <TargetsForm
          start={targets}
          onSave={(next) => {
            setTargets(user, next)
            closeTargets()
          }}
        />
      </Sheet>
    </>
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
