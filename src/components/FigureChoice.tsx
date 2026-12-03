import { useState } from 'react'
import { motion } from 'motion/react'
import BodyMap from './BodyMap'
import { Card } from './ui'
import { useProfile, useStore } from '../lib/store'
import type { Figure } from '../lib/types'

const OPTIONS: { value: Figure; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
]

/** Asked once. After saving, the card is gone and the muscle figure stays that way. */
export default function FigureChoice() {
  const profile = useProfile()
  const update = useStore((s) => s.updateProfile)
  const [picked, setPicked] = useState<Figure | null>(null)

  if (profile.figureChosen) return null

  return (
    <Card>
      <h2>Your gender</h2>
      <p className="muted small">Sets the muscle figure across the app. You only choose this once.</p>
      <div className="figures">
        {OPTIONS.map((o) => (
          <motion.button key={o.value} whileTap={{ scale: 0.95 }} aria-pressed={picked === o.value} onClick={() => setPicked(o.value)}>
            <BodyMap figure={o.value} values={{}} max={1} animated={false} />
            {o.label}
          </motion.button>
        ))}
      </div>
      <button
        className="btn primary wide"
        disabled={!picked}
        onClick={() => picked && update(profile.id, { figure: picked, figureChosen: true })}
      >
        {picked ? `Save ${picked === 'male' ? 'Male' : 'Female'} for good` : 'Pick one'}
      </button>
    </Card>
  )
}
