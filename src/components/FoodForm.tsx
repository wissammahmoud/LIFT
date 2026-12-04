import { useState } from 'react'
import { NumberInput } from './ui'
import { fromBasis, NUTRIENTS, type Food, type Nutrients } from '../lib/food'
import { uid } from '../lib/auth'

/** Adds a food by hand, or corrects one that came from the database. */
export default function FoodForm({ food, code, onSave }: { food?: Food; code?: string; onSave: (food: Food) => void }) {
  const [name, setName] = useState(food?.name ?? '')
  const [brand, setBrand] = useState(food?.brand ?? '')
  const [basis, setBasis] = useState<number | null>(100)
  const [serving, setServing] = useState<number | null>(food?.serving ?? null)
  const [values, setValues] = useState<Nutrients>(food?.per100 ?? {})
  const [error, setError] = useState('')

  const ready = !!name.trim() && !!basis && values.kcal !== undefined

  const save = () => {
    const { per100, problem } = fromBasis(values, basis!)
    if (problem) return setError(problem)
    const barcode = food?.code ?? code
    onSave({
      id: food?.id ?? (barcode ? 'off:' + barcode : 'mine:' + uid()),
      code: barcode,
      name: name.trim(),
      brand: brand.trim() || undefined,
      per100,
      serving: serving || (basis === 100 ? undefined : basis!),
      image: food?.image,
      source: 'mine',
    })
  }

  return (
    <>
      <input className="text" placeholder="Name, e.g. Manoushe zaatar" aria-label="Food name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="text" placeholder="Brand (optional)" aria-label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
      <label className="basis">
        The values below are for
        <NumberInput value={basis} onChange={setBasis} label="Weight the values are for, in grams" />
        g or ml
      </label>
      <div className="measures">
        {NUTRIENTS.map((n) => (
          <label key={n.key} className={n.key === 'kcal' ? 'main' : ''}>
            <span>
              {n.label} ({n.unit})
            </span>
            <NumberInput
              value={values[n.key] ?? null}
              onChange={(v) => {
                setError('')
                setValues((old) => ({ ...old, [n.key]: v ?? undefined }))
              }}
              label={n.label}
              placeholder={n.key === 'kcal' ? 'needed' : 'optional'}
            />
          </label>
        ))}
        <label className="main">
          <span>One serving weighs (g, optional)</span>
          <NumberInput value={serving} onChange={setServing} label="Serving weight in grams" placeholder="optional" />
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn primary wide" disabled={!ready} onClick={save}>
        Use these values
      </button>
    </>
  )
}
