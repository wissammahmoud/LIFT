import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import Icon from './Icon'
import { cleanBarcode, FoodError, lookupBarcode, type Food } from '../lib/food'
import { EMPTY_BOOK, useFood } from '../lib/foodStore'
import { useUser } from '../lib/store'

// The barcode reader is large, so it is only loaded when the camera is first opened.
const BarcodeScanner = lazy(() => import('./BarcodeScanner'))

type Status = { name: 'looking' } | { name: 'missing'; code: string } | { name: 'problem'; text: string } | null

export default function ScanScreen({
  active,
  onClose,
  onFood,
  onSearch,
  onManual,
}: {
  /** False while another screen covers this one; the camera is off then. */
  active: boolean
  onClose: () => void
  onFood: (food: Food) => void
  onSearch: () => void
  onManual: (code?: string) => void
}) {
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const checked = useFood((s) => s.checked)
  const [status, setStatus] = useState<Status>(null)
  const [typed, setTyped] = useState('')
  const latest = useRef(0)
  const opened = useRef({ code: '', at: 0 })

  useEffect(() => {
    if (!active) return
    setStatus(null)
    // Coming back with the same packet still in view must not reopen it at once.
    opened.current.at = Date.now()
    return () => void latest.current++
  }, [active])

  const open = (food: Food) => {
    opened.current.code = food.code ?? ''
    onFood(food)
  }

  const find = async (input: string, fromCamera = false) => {
    const code = cleanBarcode(input)
    if (!code) return setStatus({ name: 'problem', text: 'A barcode has 8 to 14 digits.' })
    if (fromCamera && code === opened.current.code && Date.now() - opened.current.at < 3000) return
    const saved = book.foods.find((f) => f.code === code)
    if (saved) return open(saved)
    const mine = ++latest.current
    setStatus({ name: 'looking' })
    try {
      const food = await lookupBarcode(code)
      if (mine !== latest.current) return
      checked(user, code, food)
      if (food) return open(food)
      setStatus({ name: 'missing', code })
    } catch (e) {
      if (mine !== latest.current) return
      setStatus({ name: 'problem', text: e instanceof FoodError ? e.message : 'Something went wrong. Try again.' })
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    find(typed)
  }

  return (
    <>
      {active && (
        <Suspense fallback={<div className="camera" />}>
          <BarcodeScanner reading={!status} onCode={(code) => find(code, true)} />
        </Suspense>
      )}

      <header className="screen-head">
        <button className="icon-btn" onClick={onClose} aria-label="Close scanner">
          <Icon name="close" />
        </button>
        <h2>Scan a barcode</h2>
        <span className="icon-btn" />
      </header>

      <div className="aim">
        <div className={status?.name === 'looking' ? 'reticle busy' : 'reticle'}>
          <b />
          <b />
          <b />
          <b />
          {!status && <i className="sweep" />}
          {status?.name === 'looking' && (
            <p role="status">
              <i className="spinner" />
              Searching…
            </p>
          )}
        </div>
        {!status && <p className="aim-hint">Any angle works. No need to line it up.</p>}
        {(status?.name === 'missing' || status?.name === 'problem') && (
          <div className="aim-card" role="status">
            <p>{status.name === 'missing' ? `No match for barcode ${status.code} yet.` : status.text}</p>
            <div>
              <button className="btn primary" onClick={() => setStatus(null)}>
                Scan again
              </button>
              {status.name === 'missing' && (
                <button className="btn ghost" onClick={() => onManual(status.code)}>
                  Add it myself
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="scan-foot">
        <form className="find-row" onSubmit={submit}>
          <input
            className="text"
            inputMode="numeric"
            placeholder="Type the barcode number"
            aria-label="Barcode number"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          <button className="btn primary" disabled={!typed.trim() || status?.name === 'looking'}>
            Find
          </button>
        </form>
        <div className="scan-more">
          <button className="btn ghost" onClick={onSearch}>
            <Icon name="search" size={18} /> Search by name
          </button>
          <button className="btn ghost" onClick={() => onManual()}>
            <Icon name="plus" size={18} /> Add by hand
          </button>
        </div>
      </footer>
    </>
  )
}
