import { useState } from 'react'
import { motion, useAnimationControls } from 'motion/react'
import Burst from './Burst'
import Icon from './Icon'
import { NumberInput } from './ui'
import type { Exercise, SetLog } from '../lib/types'

export default function SetRow({
  index,
  set,
  exercise,
  bwOn,
  onChange,
  onCheck,
  onTimer,
}: {
  index: number
  set: SetLog
  exercise: Exercise
  bwOn: boolean
  onChange: (patch: Partial<SetLog>) => void
  onCheck?: (done: boolean) => void
  onTimer?: () => void
}) {
  const [burst, setBurst] = useState(0)
  const shake = useAnimationControls()
  const timed = exercise.kind === 'time'
  const needsWeight = !timed && !exercise.bw

  const toggle = () => {
    const done = !set.done
    if (done && (!set.reps || (needsWeight && set.weight == null))) {
      void shake.start({ x: [0, -9, 8, -6, 4, 0], transition: { duration: 0.35 } })
      return
    }
    if (done) {
      setBurst((b) => b + 1)
      navigator.vibrate?.(25)
    }
    onChange({ done })
    onCheck?.(done)
  }

  const label = `Set ${index + 1}`
  return (
    <motion.div className={`set-row ${set.done ? 'done' : ''} ${timed ? 'timed' : ''}`} animate={shake}>
      <span className="set-no">{String(index + 1).padStart(2, '0')}</span>
      <label className="field">
        <NumberInput
          value={set.weight}
          onChange={(weight) => onChange({ weight })}
          label={`${label} weight in kilograms`}
          placeholder={bwOn || timed ? '+0' : '—'}
        />
        <span>{timed || exercise.bw ? '+kg' : exercise.perHand ? 'kg ea' : 'kg'}</span>
      </label>
      <label className="field">
        <NumberInput
          value={set.reps}
          onChange={(reps) => onChange({ reps: reps == null ? null : Math.round(reps) })}
          label={`${label} ${timed ? 'seconds' : 'repetitions'}`}
          placeholder="—"
        />
        <span>{timed ? 'sec' : 'reps'}</span>
      </label>
      {timed && onTimer && (
        <button className="timer-btn" onClick={onTimer} aria-label={`Start countdown for ${label}`}>
          <Icon name="play" size={18} />
        </button>
      )}
      <motion.button
        className="check"
        onClick={toggle}
        whileTap={{ scale: 0.82 }}
        animate={set.done ? { scale: [1, 1.22, 1] } : { scale: 1 }}
        aria-pressed={set.done}
        aria-label={set.done ? `Undo ${label}` : `Log ${label}`}
      >
        <Icon name="check" />
        {burst > 0 && set.done && <Burst key={burst} />}
      </motion.button>
    </motion.div>
  )
}
