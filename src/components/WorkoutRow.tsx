import { Link } from 'react-router-dom'
import Icon from './Icon'
import { doneSets, kg, workoutVolume } from '../lib/calc'
import { longDate } from '../lib/dates'
import { useStore } from '../lib/store'
import type { Workout } from '../lib/types'

export default function WorkoutRow({ workout, link = true }: { workout: Workout; link?: boolean }) {
  const custom = useStore((s) => s.custom)
  const body = (
    <>
      <span>
        <strong>{workout.dayName}</strong>
        <small>
          {longDate(workout.startedAt)} · {doneSets(workout)} sets
          {workout.cardio.done ? ` · ${workout.cardio.minutes} min cardio` : ''}
        </small>
      </span>
      <b>{kg(workoutVolume(workout, custom))} kg</b>
    </>
  )
  if (!link) return <div className="row">{body}</div>
  return (
    <Link className="row" to={`/history/${workout.id}`}>
      {body}
      <Icon name="next" size={18} />
    </Link>
  )
}
