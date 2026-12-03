import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import CardioCard from '../components/CardioCard'
import ExerciseCard from '../components/ExerciseCard'
import ExercisePicker from '../components/ExercisePicker'
import Icon from '../components/Icon'
import { Confirm, Header, Sheet, useNow } from '../components/ui'
import { doneSets, kg, workoutVolume } from '../lib/calc'
import { clock } from '../lib/dates'
import { useProfile, useStore, useUser } from '../lib/store'
import type { Section, Workout } from '../lib/types'

const SECTIONS: { id: Section; title: string }[] = [
  { id: 'warmup', title: 'Warm up' },
  { id: 'main', title: 'Workout' },
  { id: 'cooldown', title: 'Cool down' },
]

export default function Session() {
  const user = useUser()
  const workout = useStore((s) => s.active[user])
  // Finishing clears the workout while this page animates out, so remember where it went.
  const [leaving, setLeaving] = useState(false)
  if (!workout) return leaving ? null : <Navigate to="/workout" replace />
  return <Running workout={workout} onLeave={() => setLeaving(true)} />
}

function Running({ workout, onLeave }: { workout: Workout; onLeave: () => void }) {
  const profile = useProfile()
  const custom = useStore((s) => s.custom)
  const finish = useStore((s) => s.finish)
  const discard = useStore((s) => s.discard)
  const add = useStore((s) => s.addExercise)
  const updateProfile = useStore((s) => s.updateProfile)
  const navigate = useNavigate()
  const [picker, setPicker] = useState(false)
  const [confirmFinish, setConfirmFinish] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [restMenu, setRestMenu] = useState(false)

  const main = workout.exercises.filter((e) => e.section === 'main')
  const total = main.reduce((n, e) => n + e.sets.length, 0)
  const done = doneSets(workout)
  const nothing = done === 0 && !workout.cardio.done
  const open = total - done

  const complete = () => {
    onLeave()
    const id = finish()
    if (id) navigate(`/finish/${id}`, { replace: true })
  }

  return (
    <>
      <div className="session-bar">
        <Header
          title={workout.dayName}
          back
          right={
            <>
              <Clock since={workout.startedAt} />
              <button className="icon-btn" onClick={() => setRestMenu(true)} aria-label="Rest timer settings">
                <Icon name="timer" />
              </button>
            </>
          }
        />
        <div className="progress-line" aria-label={`${done} of ${total} sets done`}>
          <motion.i animate={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </div>
        <p className="session-meta">
          {done}/{total} sets · {kg(workoutVolume(workout, custom))} kg lifted
        </p>
      </div>

      {SECTIONS.map(({ id, title }) => (
        <div key={id}>
          <h2 className="section-title">{title}</h2>
          {workout.exercises
            .filter((e) => e.section === id)
            .map((log, i) => (
              <ExerciseCard key={log.key} workout={workout} log={log} letter={String.fromCharCode(65 + i)} live />
            ))}
          {id === 'main' && (
            <button className="btn soft wide" onClick={() => setPicker(true)}>
              <Icon name="plus" size={18} /> Add exercise
            </button>
          )}
        </div>
      ))}

      <h2 className="section-title">Cardio</h2>
      <CardioCard workout={workout} live />

      <motion.button
        className="btn primary wide big"
        whileTap={{ scale: 0.97 }}
        disabled={nothing}
        onClick={() => (open > 0 || !workout.cardio.done ? setConfirmFinish(true) : complete())}
      >
        Finish workout
      </motion.button>
      {nothing && <p className="muted center small">Check at least one set to finish.</p>}
      <button className="btn ghost wide danger" onClick={() => setConfirmDiscard(true)}>
        Discard workout
      </button>

      <ExercisePicker open={picker} title="Add exercise" onClose={() => setPicker(false)} onPick={add} />
      <Confirm
        open={confirmFinish}
        title="Finish now?"
        text={[
          open > 0 ? `${open} set${open > 1 ? 's are' : ' is'} unchecked and will not be counted.` : '',
          !workout.cardio.done ? 'Cardio is not logged yet; you can still log it on the next screen.' : '',
        ].join(' ')}
        action="Finish workout"
        onClose={() => setConfirmFinish(false)}
        onConfirm={complete}
      />
      <Confirm
        open={confirmDiscard}
        title="Discard this workout?"
        text="Everything logged in this session will be deleted. This cannot be undone."
        action="Discard"
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          onLeave()
          discard()
          navigate('/workout', { replace: true })
        }}
      />
      <Sheet open={restMenu} onClose={() => setRestMenu(false)} title="Rest after each set">
        <div className="options">
          {[0, 60, 90, 120, 180].map((s) => (
            <button
              key={s}
              className={profile.restSeconds === s ? 'on' : ''}
              onClick={() => {
                updateProfile(profile.id, { restSeconds: s })
                setRestMenu(false)
              }}
            >
              {s ? `${s}s` : 'Off'}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  )
}

function Clock({ since }: { since: number }) {
  const now = useNow()
  return <span className="clock">{clock((now - since) / 1000)}</span>
}
