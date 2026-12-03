import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import CardioCard from '../components/CardioCard'
import ExerciseCard from '../components/ExerciseCard'
import Icon from '../components/Icon'
import { Confirm, Header, Stat } from '../components/ui'
import { doneSets, kg, workoutVolume } from '../lib/calc'
import { longDate } from '../lib/dates'
import { useStore, useUser } from '../lib/store'

/** A saved workout. Every field stays editable. */
export default function WorkoutDetail() {
  const { id } = useParams()
  const user = useUser()
  const workout = useStore((s) => s.workouts.find((w) => w.id === id && w.userId === user))
  const custom = useStore((s) => s.custom)
  const remove = useStore((s) => s.deleteWorkout)
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const [leaving, setLeaving] = useState(false)

  if (!workout) return leaving ? null : <Navigate to="/history" replace />

  return (
    <>
      <Header title={workout.dayName} sub={longDate(workout.startedAt)} back />
      <div className="stats">
        <Stat label="Volume" value={kg(workoutVolume(workout, custom))} unit="kg" />
        <Stat label="Sets" value={doneSets(workout)} />
        <Stat label="Minutes" value={Math.max(1, Math.round(((workout.finishedAt ?? 0) - workout.startedAt) / 60000))} />
      </div>
      <p className="muted small">Changes save as you make them.</p>
      {workout.exercises.map((log, i) => (
        <ExerciseCard
          key={log.key}
          workout={workout}
          log={log}
          letter={String.fromCharCode(65 + i - workout.exercises.findIndex((e) => e.section === log.section))}
          live={false}
        />
      ))}
      <CardioCard workout={workout} live={false} />
      <button className="btn ghost wide danger" onClick={() => setConfirm(true)}>
        <Icon name="trash" size={18} /> Delete workout
      </button>
      <Confirm
        open={confirm}
        title="Delete this workout?"
        text={`${workout.dayName} on ${longDate(workout.startedAt)} will be removed from your history and totals. This cannot be undone.`}
        action="Delete"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setLeaving(true)
          remove(workout.id)
          navigate('/history', { replace: true })
        }}
      />
    </>
  )
}
