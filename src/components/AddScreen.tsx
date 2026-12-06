import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import Burst from './Burst'
import { FoodPicture } from './FoodBits'
import Icon from './Icon'
import { ScreenPage } from './Screen'
import { Segmented } from './ui'
import { frequentFoods, mealEntries, recentFoods, usualGrams } from '../lib/diary'
import { FoodError, MEALS, scale, searchFoods, show, totals, type Food, type Meal } from '../lib/food'
import { EMPTY_BOOK, useFood } from '../lib/foodStore'
import { logEntries } from '../lib/foodUi'
import { useUser } from '../lib/store'

type Tab = 'recent' | 'frequent' | 'saved'

const EMPTY: Record<Tab, string> = {
  recent: 'Foods you log appear here, ready to add again with one tap.',
  frequent: 'Foods you log more than once appear here.',
  saved: 'Foods you log or create are kept here.',
}

export default function AddScreen({
  meal,
  date,
  words: startWords = '',
  onMeal,
  onBack,
  onFood,
  onScan,
  onQuick,
  onCreate,
}: {
  meal: Meal
  date: string
  /** Searched straight away when given. */
  words?: string
  onMeal: (meal: Meal) => void
  onBack: () => void
  onFood: (food: Food) => void
  onScan: () => void
  onQuick: () => void
  onCreate: () => void
}) {
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const forget = useFood((s) => s.forget)
  const [words, setWords] = useState(startWords)
  const [area, setArea] = useState<'lebanon' | 'world'>('lebanon')
  const [tab, setTab] = useState<Tab>('recent')
  const [results, setResults] = useState<Food[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const latest = useRef(0)

  const search = async (inLebanon = area === 'lebanon') => {
    if (!words.trim()) return
    const mine = ++latest.current
    setBusy(true)
    setMessage('')
    setResults(null)
    try {
      const found = await searchFoods(words, inLebanon)
      if (mine !== latest.current) return
      setResults(found)
    } catch (e) {
      if (mine !== latest.current) return
      setMessage(e instanceof FoodError ? e.message : 'Something went wrong. Try again.')
    }
    setBusy(false)
  }

  useEffect(() => {
    const first = setTimeout(() => startWords && search(), 0)
    return () => {
      clearTimeout(first)
      latest.current++
    }
  }, [])

  const clear = () => {
    latest.current++
    setWords('')
    setBusy(false)
    setResults(null)
    setMessage('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    ;(document.activeElement as HTMLElement | null)?.blur()
    search()
  }

  // A food used before keeps any corrections made to it.
  const own = (food: Food) => book.foods.find((f) => f.id === food.id) ?? food
  const searching = busy || !!results || !!message
  // While typing, foods already known are narrowed down at once, before any search.
  const typed = words.trim().toLowerCase()
  const lists: Record<Tab, Food[]> = { recent: recentFoods(book.log), frequent: frequentFoods(book.log), saved: book.foods }
  const known = typed
    ? book.foods.filter((f) => `${f.name} ${f.brand ?? ''}`.toLowerCase().includes(typed))
    : lists[tab].map(own)

  const here = mealEntries(book.log, date, meal)
  const name = MEALS.find((m) => m.value === meal)!.label

  const row = (food: Food, removable = false) => (
    <FoodRow
      key={food.id}
      food={food}
      grams={usualGrams(book.log, food)}
      onOpen={() => onFood(food)}
      onAdd={() => logEntries(user, [{ date, meal, food, grams: usualGrams(book.log, food) }], `Added to ${name.toLowerCase()}`)}
      onForget={removable ? () => forget(user, food.id) : undefined}
    />
  )

  return (
    <ScreenPage
      title={
        <label className="meal-pick">
          <select aria-label="Meal" value={meal} onChange={(e) => onMeal(e.target.value as Meal)}>
            {MEALS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      }
      onBack={onBack}
      footer={
        <button className="btn primary wide" onClick={onBack}>
          Done{here.length > 0 && ` · ${show(totals(here).sum.kcal, 'kcal')} kcal in ${name.toLowerCase()}`}
        </button>
      }
    >
      <form className="searchbar" onSubmit={submit}>
        <Icon name="search" size={20} />
        <input
          type="search"
          enterKeyHint="search"
          placeholder="Search foods and brands"
          aria-label="Food name"
          value={words}
          onChange={(e) => {
            if (!e.target.value) return clear()
            latest.current++
            setWords(e.target.value)
            setBusy(false)
            setResults(null)
            setMessage('')
          }}
        />
        <button disabled={busy || !words.trim()}>Search</button>
      </form>

      <div className="tiles">
        {[
          { icon: 'barcode', label: 'Scan', go: onScan },
          { icon: 'bolt', label: 'Quick add', go: onQuick },
          { icon: 'plus', label: 'New food', go: onCreate },
        ].map((t) => (
          <motion.button key={t.label} whileTap={{ scale: 0.94 }} onClick={t.go}>
            <Icon name={t.icon} />
            {t.label}
          </motion.button>
        ))}
      </div>

      {searching ? (
        <Segmented
          value={area}
          onChange={(a) => {
            setArea(a)
            search(a === 'lebanon')
          }}
          options={[
            { value: 'lebanon', label: 'Sold in Lebanon' },
            { value: 'world', label: 'Everywhere' },
          ]}
        />
      ) : (
        !typed && (
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'recent', label: 'Recent' },
              { value: 'frequent', label: 'Frequent' },
              { value: 'saved', label: 'My foods' },
            ]}
          />
        )
      )}

      {busy && (
        <div className="skeletons" role="status" aria-label="Searching">
          <i />
          <i />
          <i />
        </div>
      )}
      {message && (
        <p className="error" role="alert">
          {message}
        </p>
      )}
      {results?.length === 0 && <p className="muted center empty-note">Nothing found. Try fewer words, scan it, or create it.</p>}
      {results?.map((f) => row(own(f)))}

      {!searching && (
        <>
          {typed && known.length > 0 && <h3 className="section-title">Your foods</h3>}
          {known.map((f) => row(f, !typed && tab === 'saved'))}
          {!typed && known.length === 0 && <p className="muted center empty-note">{EMPTY[tab]}</p>}
          {typed && (
            <button className="btn ghost wide search-all" onClick={() => search()}>
              <Icon name="search" size={18} /> Search all foods for “{words.trim()}”
            </button>
          )}
        </>
      )}
    </ScreenPage>
  )
}

/** A food with its usual portion: tap it to change the portion, or the plus to add it as it is. */
function FoodRow({
  food,
  grams,
  onOpen,
  onAdd,
  onForget,
}: {
  food: Food
  grams: number
  onOpen: () => void
  onAdd: () => void
  onForget?: () => void
}) {
  const [added, setAdded] = useState(0)
  useEffect(() => {
    if (!added) return
    const t = setTimeout(() => setAdded(0), 1400)
    return () => clearTimeout(t)
  }, [added])

  const portion = food.serving === grams ? '1 serving' : `${Math.round(grams * 10) / 10} g`

  return (
    <div className="food-row">
      <button className="choice" onClick={onOpen}>
        <FoodPicture food={food} />
        <span>
          <strong>{food.name}</strong>
          <small>{[`${show(scale(food.per100, grams).kcal, 'kcal')} kcal`, portion, food.brand].filter(Boolean).join(' · ')}</small>
        </span>
      </button>
      {onForget && (
        <button className="icon-btn" onClick={onForget} aria-label={`Remove ${food.name} from your foods`}>
          <Icon name="trash" size={18} />
        </button>
      )}
      <motion.button
        className={added ? 'add-now done' : 'add-now'}
        whileTap={{ scale: 0.85 }}
        onClick={() => {
          if (added) return
          onAdd()
          setAdded(Date.now())
        }}
        aria-label={`Add ${food.name}, ${portion}`}
      >
        <Icon name={added ? 'check' : 'plus'} />
        {added > 0 && <Burst key={added} />}
      </motion.button>
    </div>
  )
}
