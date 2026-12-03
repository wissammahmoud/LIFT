import { memo } from 'react'
import BodyMap from './BodyMap'
import { useProfile } from '../lib/store'
import type { Exercise, Muscle } from '../lib/types'

/** Small figure showing which muscles an exercise works. */
function MuscleThumb({ exercise }: { exercise: Exercise }) {
  const figure = useProfile().figure
  if (exercise.kind === 'routine')
    return <div className="thumb thumb-routine">{exercise.id === 'warmup' ? '🔥' : '🧘'}</div>
  const values: Partial<Record<Muscle, number>> = {}
  exercise.secondary.forEach((m) => (values[m] = 0.3))
  exercise.primary.forEach((m) => (values[m] = 1))
  return (
    <div className="thumb">
      <BodyMap figure={figure} values={values} max={1} animated={false} />
    </div>
  )
}

export default memo(MuscleThumb)
