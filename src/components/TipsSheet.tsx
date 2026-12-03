import { motion } from 'motion/react'
import BodyMap from './BodyMap'
import { Sheet } from './ui'
import { useProfile } from '../lib/store'
import { MUSCLE_NAMES, type Exercise, type Muscle } from '../lib/types'

export default function TipsSheet({ exercise, open, onClose }: { exercise: Exercise; open: boolean; onClose: () => void }) {
  const figure = useProfile().figure
  const values: Partial<Record<Muscle, number>> = {}
  exercise.secondary.forEach((m) => (values[m] = 0.3))
  exercise.primary.forEach((m) => (values[m] = 1))
  const names = (list: Muscle[]) => list.map((m) => MUSCLE_NAMES[m]).join(', ')
  return (
    <Sheet open={open} onClose={onClose} title={exercise.name}>
      {exercise.primary.length > 0 && (
        <>
          <BodyMap figure={figure} values={values} max={1} className="medium" />
          <p className="muscle-line">
            <b>Main:</b> {names(exercise.primary)}
            {exercise.secondary.length > 0 && (
              <>
                <br />
                <b>Helpers:</b> {names(exercise.secondary)}
              </>
            )}
          </p>
        </>
      )}
      {exercise.tips.length > 0 && <h3>Form tips</h3>}
      <ul className="tips">
        {exercise.tips.map((t, i) => (
          <motion.li key={t} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }}>
            {t}
          </motion.li>
        ))}
      </ul>
      {exercise.avoid.length > 0 && <h3>Avoid</h3>}
      <ul className="tips avoid">
        {exercise.avoid.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </Sheet>
  )
}
