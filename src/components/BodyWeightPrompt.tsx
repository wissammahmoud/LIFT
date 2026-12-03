import { useState } from 'react'
import { Sheet, Stepper } from './ui'
import { isoDate } from '../lib/dates'
import { useStore } from '../lib/store'

/** Asked the first time BW is switched on without any body weight logged. */
export default function BodyWeightPrompt({
  open,
  onClose,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  onSaved: (kg: number) => void
}) {
  const save = useStore((s) => s.saveBody)
  const [value, setValue] = useState<number | null>(null)
  const valid = value != null && value >= 20 && value <= 300
  return (
    <Sheet open={open} onClose={onClose} title="Your body weight">
      <p className="muted">Needed to count your body weight in this exercise. It stays private and goes into your Body log.</p>
      <Stepper label="Body weight (kg)" value={value} step={0.5} start={70} onChange={setValue} />
      <button
        className="btn primary wide"
        disabled={!valid}
        onClick={() => {
          save(isoDate(), { weight: value! })
          onSaved(value!)
          onClose()
        }}
      >
        Save and use
      </button>
    </Sheet>
  )
}
