import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import Icon from './Icon'
import { Segmented } from './ui'
import { cleanBarcode, FoodError, lookupBarcode, searchFoods, show, type Food } from '../lib/food'
import { EMPTY_BOOK, useFood } from '../lib/foodStore'
import { useUser } from '../lib/store'

// The barcode reader is large, so it is only loaded when the camera is first opened.
const BarcodeScanner = lazy(() => import('./BarcodeScanner'))

export type FinderTab = 'scan' | 'search' | 'saved'

const problem = (e: unknown) => (e instanceof FoodError ? e.message : 'Something went wrong. Try again.')

export function FoodButton({ food, onClick }: { food: Food; onClick: () => void }) {
  return (
    <button onClick={onClick}>
      <FoodPicture food={food} />
      <span>
        {food.name}
        <small>
          {[food.brand, `${show(food.per100.kcal, 'kcal')} kcal · ${show(food.per100.protein, 'protein')} g protein per 100`]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </span>
    </button>
  )
}

export function FoodPicture({ food }: { food: Food }) {
  const [broken, setBroken] = useState(false)
  if (!food.image || broken) return <i className="food-pic">🍽️</i>
  return <img className="food-pic" src={food.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
}

export default function FoodFinder({
  tab,
  onTab,
  onPick,
  onManual,
}: {
  tab: FinderTab
  onTab: (tab: FinderTab) => void
  onPick: (food: Food) => void
  onManual: (code?: string) => void
}) {
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const checked = useFood((s) => s.checked)
  const forget = useFood((s) => s.forget)

  const [typed, setTyped] = useState('')
  const [words, setWords] = useState('')
  const [area, setArea] = useState<'lebanon' | 'world'>('lebanon')
  const [results, setResults] = useState<Food[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [missing, setMissing] = useState('')
  const [camera, setCamera] = useState(true)
  // Answers that arrive after the sheet closed or the tab changed are ignored.
  const latest = useRef(0)
  useEffect(() => () => void latest.current++, [])

  const begin = () => {
    setBusy(true)
    setMessage('')
    setMissing('')
    return ++latest.current
  }

  const find = async (input: string) => {
    const code = cleanBarcode(input)
    if (!code) return setMessage('A barcode has 8 to 14 digits.')
    setCamera(false)
    const saved = book.foods.find((f) => f.code === code)
    if (saved) return onPick(saved)
    const mine = begin()
    try {
      const food = await lookupBarcode(code)
      if (mine !== latest.current) return
      checked(user, code, food)
      if (food) return onPick(food)
      setMissing(code)
    } catch (e) {
      if (mine !== latest.current) return
      setMessage(problem(e))
    }
    setBusy(false)
  }

  const search = async (inLebanon = area === 'lebanon') => {
    if (!words.trim()) return
    const mine = begin()
    setResults(null)
    try {
      const found = await searchFoods(words, inLebanon)
      if (mine !== latest.current) return
      setResults(found)
    } catch (e) {
      if (mine !== latest.current) return
      setMessage(problem(e))
    }
    setBusy(false)
  }

  const change = (next: FinderTab) => {
    latest.current++
    setBusy(false)
    setMessage('')
    setMissing('')
    setCamera(true)
    onTab(next)
  }

  const submit = (run: () => void) => (e: FormEvent) => {
    e.preventDefault()
    run()
  }

  return (
    <>
      <Segmented
        value={tab}
        onChange={change}
        options={[
          { value: 'scan', label: 'Scan' },
          { value: 'search', label: 'Search' },
          { value: 'saved', label: 'My foods' },
        ]}
      />

      {tab === 'scan' && (
        <>
          {camera ? (
            <Suspense fallback={<p className="muted center">Opening the camera…</p>}>
              <BarcodeScanner onCode={find} />
            </Suspense>
          ) : (
            <button className="btn soft wide" disabled={busy} onClick={() => change('scan')}>
              <Icon name="barcode" /> Scan again
            </button>
          )}
          <form className="find-row" onSubmit={submit(() => find(typed))}>
            <input
              className="text"
              inputMode="numeric"
              placeholder="Or type the barcode number"
              aria-label="Barcode number"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
            <button className="btn primary" disabled={busy || !typed.trim()}>
              Find
            </button>
          </form>
        </>
      )}

      {tab === 'search' && (
        <>
          <form className="find-row" onSubmit={submit(search)}>
            <input
              className="text"
              type="search"
              enterKeyHint="search"
              placeholder="Labneh, oats, chocolate…"
              aria-label="Food name"
              value={words}
              onChange={(e) => setWords(e.target.value)}
            />
            <button className="btn primary" disabled={busy || !words.trim()}>
              Find
            </button>
          </form>
          <Segmented
            value={area}
            onChange={(a) => {
              setArea(a)
              if (results) search(a === 'lebanon')
            }}
            options={[
              { value: 'lebanon', label: 'Sold in Lebanon' },
              { value: 'world', label: 'Everywhere' },
            ]}
          />
          {results?.length === 0 && <p className="muted center">No products found. Try fewer words, or add it by hand.</p>}
          <div className="picker">
            {results?.map((f) => (
              <FoodButton key={f.id} food={f} onClick={() => onPick(book.foods.find((s) => s.id === f.id) ?? f)} />
            ))}
          </div>
        </>
      )}

      {tab === 'saved' && (
        <>
          {book.foods.length === 0 && <p className="muted center">Foods you log or add by hand appear here.</p>}
          <div className="picker">
            {book.foods.map((f) => (
              <div key={f.id} className="saved-food">
                <FoodButton food={f} onClick={() => onPick(f)} />
                <button className="icon-btn" onClick={() => forget(user, f.id)} aria-label={`Remove ${f.name} from my foods`}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {busy && (
        <p className="muted center" role="status">
          Looking it up…
        </p>
      )}
      {message && (
        <p className="error" role="alert">
          {message}
        </p>
      )}
      {missing && (
        <p className="center" role="status">
          Barcode {missing} is not in Open Food Facts.
        </p>
      )}
      <button
        className="btn ghost wide"
        onClick={() => onManual(tab === 'scan' ? missing || cleanBarcode(typed) || undefined : undefined)}
      >
        <Icon name="plus" /> Add a food by hand
      </button>
    </>
  )
}
