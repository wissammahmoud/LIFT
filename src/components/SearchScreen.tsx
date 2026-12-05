import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FoodChoice } from './FoodBits'
import Icon from './Icon'
import { ScreenPage } from './Screen'
import { Segmented } from './ui'
import { FoodError, searchFoods, type Food } from '../lib/food'
import { EMPTY_BOOK, useFood } from '../lib/foodStore'
import { useUser } from '../lib/store'

export default function SearchScreen({
  title,
  words: startWords = '',
  onBack,
  onFood,
  onScan,
  onManual,
}: {
  title: string
  /** Searched straight away when given. */
  words?: string
  onBack: () => void
  onFood: (food: Food) => void
  onScan: () => void
  onManual: () => void
}) {
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const forget = useFood((s) => s.forget)
  const [words, setWords] = useState(startWords)
  const [area, setArea] = useState<'lebanon' | 'world'>('lebanon')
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

  const submit = (e: FormEvent) => {
    e.preventDefault()
    ;(document.activeElement as HTMLElement | null)?.blur()
    search()
  }

  // A food used before keeps any corrections made to it.
  const own = (food: Food) => book.foods.find((f) => f.id === food.id) ?? food
  const browsing = !results && !busy

  return (
    <ScreenPage
      title={title}
      onBack={onBack}
      right={
        <button className="icon-btn" onClick={onScan} aria-label="Scan a barcode">
          <Icon name="barcode" />
        </button>
      }
      footer={
        <button className="btn ghost wide" onClick={onManual}>
          <Icon name="plus" /> Add a food by hand
        </button>
      }
    >
      <form className="searchbar" onSubmit={submit}>
        <Icon name="search" size={20} />
        <input
          type="search"
          enterKeyHint="search"
          placeholder="Labneh, oats, chocolate…"
          aria-label="Food name"
          value={words}
          onChange={(e) => {
            setWords(e.target.value)
            if (!e.target.value) {
              latest.current++
              setBusy(false)
              setResults(null)
              setMessage('')
            }
          }}
        />
        <button disabled={busy || !words.trim()}>Search</button>
      </form>
      <Segmented
        value={area}
        onChange={(a) => {
          setArea(a)
          if (results || busy) search(a === 'lebanon')
        }}
        options={[
          { value: 'lebanon', label: 'Sold in Lebanon' },
          { value: 'world', label: 'Everywhere' },
        ]}
      />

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
      {results?.length === 0 && <p className="muted center empty-note">Nothing found. Try fewer words, scan it, or add it by hand.</p>}
      {results?.map((f) => (
        <FoodChoice key={f.id} food={f} onClick={() => onFood(own(f))} />
      ))}

      {browsing && (
        <>
          <h3 className="section-title">Your foods</h3>
          {book.foods.length === 0 && <p className="muted small">Foods you log or add yourself appear here for one-tap logging.</p>}
          {book.foods.map((f) => (
            <div key={f.id} className="saved-food">
              <FoodChoice food={f} onClick={() => onFood(f)} />
              <button className="icon-btn" onClick={() => forget(user, f.id)} aria-label={`Remove ${f.name} from your foods`}>
                <Icon name="trash" size={18} />
              </button>
            </div>
          ))}
        </>
      )}
    </ScreenPage>
  )
}
