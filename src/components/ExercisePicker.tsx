import { useState } from 'react'
import MuscleThumb from './MuscleThumb'
import { Sheet } from './ui'
import { LIBRARY } from '../data/exercises'
import { uid } from '../lib/auth'
import { useStore } from '../lib/store'
import { MUSCLE_NAMES, MUSCLES, type Exercise, type Muscle } from '../lib/types'

export default function ExercisePicker({
  open,
  title,
  suggest,
  onPick,
  onClose,
}: {
  open: boolean
  title: string
  /** Muscles to list first, used when swapping. */
  suggest?: Muscle[]
  onPick: (id: string) => void
  onClose: () => void
}) {
  const custom = useStore((s) => s.custom)
  const addCustom = useStore((s) => s.addCustomExercise)
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle>('chest')

  const score = (e: Exercise) => (suggest?.some((m) => e.primary.includes(m)) ? 0 : 1)
  const list = [...LIBRARY, ...Object.values(custom)]
    .filter((e) => e.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name))

  const pick = (id: string) => {
    setQuery('')
    onClose()
    onPick(id)
  }

  const create = () => {
    const exercise: Exercise = {
      id: 'custom-' + uid(),
      name: query.trim(),
      kind: 'reps',
      primary: [muscle],
      secondary: [],
      tips: [],
      avoid: [],
    }
    addCustom(exercise)
    pick(exercise.id)
  }

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <input className="text" placeholder="Search or type a new name" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="picker">
        {open &&
          list.slice(0, query ? 50 : 12).map((e) => (
            <button key={e.id} onClick={() => pick(e.id)}>
              <MuscleThumb exercise={e} />
              <span>
                {e.name}
                <small>{e.primary.map((m) => MUSCLE_NAMES[m]).join(', ')}</small>
              </span>
            </button>
          ))}
      </div>
      {query.trim().length > 2 && (
        <div className="new-exercise">
          <p className="muted">Not listed? Create it and choose its main muscle.</p>
          <select className="text" value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle)} aria-label="Main muscle">
            {MUSCLES.map((m) => (
              <option key={m} value={m}>
                {MUSCLE_NAMES[m]}
              </option>
            ))}
          </select>
          <button className="btn ghost wide" onClick={create}>
            Create “{query.trim()}”
          </button>
        </div>
      )}
    </Sheet>
  )
}
