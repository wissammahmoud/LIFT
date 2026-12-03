import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import BodyWeightPrompt from './BodyWeightPrompt'
import ExercisePicker from './ExercisePicker'
import HoldTimer from './HoldTimer'
import Icon from './Icon'
import MuscleThumb from './MuscleThumb'
import SetRow from './SetRow'
import TipsSheet from './TipsSheet'
import { Sheet } from './ui'
import { BASELINES } from '../data/program'
import { earnedProgression, exerciseOf, finished, PROGRESSION_STEP } from '../lib/calc'
import { uid } from '../lib/auth'
import { unlockSound } from '../lib/sound'
import { useProfile, useStore, useUser } from '../lib/store'
import type { ExerciseLog, SetLog, Workout } from '../lib/types'

export default function ExerciseCard({
  workout,
  log,
  letter,
  live,
}: {
  workout: Workout
  log: ExerciseLog
  letter: string
  /** True in a running workout; false when correcting a saved one. */
  live: boolean
}) {
  const user = useUser()
  const profile = useProfile()
  const custom = useStore((s) => s.custom)
  const note = useStore((s) => s.notes[user]?.[log.exerciseId] ?? '')
  const setNote = useStore((s) => s.setNote)
  const workouts = useStore((s) => s.workouts)
  const edit = useStore((s) => s.edit)
  const swap = useStore((s) => s.swapExercise)
  const startRest = useStore((s) => s.startRest)

  const [tips, setTips] = useState(false)
  const [menu, setMenu] = useState(false)
  const [picker, setPicker] = useState(false)
  const [askWeight, setAskWeight] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [timerSet, setTimerSet] = useState<string | null>(null)

  const ex = exerciseOf(log.exerciseId, custom)
  const routine = ex.kind === 'routine'
  const timed = ex.kind === 'time'

  const change = (fn: (e: ExerciseLog) => ExerciseLog) =>
    edit(workout.id, (w) => ({ ...w, exercises: w.exercises.map((e) => (e.key === log.key ? fn(e) : e)) }))
  const changeSet = (id: string, patch: Partial<SetLog>) =>
    change((e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))
  const removeExercise = () => edit(workout.id, (w) => ({ ...w, exercises: w.exercises.filter((e) => e.key !== log.key) }))

  const checked = (done: boolean) => {
    unlockSound()
    if (done && live && log.section === 'main') startRest(profile.restSeconds)
  }

  const hint =
    live &&
    !log.hintDismissed &&
    log.sets.some((s) => !s.done) &&
    earnedProgression(finished(workouts, user), BASELINES[user], workout.dayId, log, ex.kind)

  const target = timed
    ? `${log.target.min}–${log.target.max} sec${ex.sides ? ' each side' : ''}`
    : `${log.target.min}–${log.target.max} reps`

  const toggleBw = () => {
    if (!log.bwOn && !workout.bodyWeight) return setAskWeight(true)
    change((e) => ({ ...e, bwOn: !e.bwOn }))
  }

  if (routine) {
    const set = log.sets[0]
    return (
      <motion.article layout className={`card exercise routine ${set.done ? 'complete' : ''}`}>
        <MuscleThumb exercise={ex} />
        <div className="exercise-title">
          <h3>{ex.name}</h3>
          <button className="chip tap" onClick={() => setTips(true)}>
            <Icon name="tips" size={16} /> Tips
          </button>
        </div>
        <motion.button
          className="check"
          whileTap={{ scale: 0.82 }}
          aria-pressed={set.done}
          aria-label={`Done: ${ex.name}`}
          onClick={() => changeSet(set.id, { done: !set.done })}
        >
          <Icon name="check" />
        </motion.button>
        <TipsSheet exercise={ex} open={tips} onClose={() => setTips(false)} />
      </motion.article>
    )
  }

  const complete = log.sets.length > 0 && log.sets.every((s) => s.done)
  const active = log.sets.find((s) => s.id === timerSet)

  return (
    <motion.article layout="position" className={`card exercise ${complete ? 'complete' : ''}`}>
      <div className="exercise-head">
        <button className="thumb-btn" onClick={() => setTips(true)} aria-label={`Muscles and tips for ${ex.name}`}>
          <MuscleThumb exercise={ex} />
        </button>
        <div className="exercise-title">
          <h3>{ex.name}</h3>
          <div className="chips">
            <span className="chip">{log.target.sets} sets</span>
            <span className="chip">{target}</span>
            <button className="chip tap" onClick={() => setTips(true)}>
              <Icon name="tips" size={16} /> Tips
            </button>
          </div>
        </div>
        <div className="exercise-side">
          <span className="letter">{letter}</span>
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label={`Options for ${ex.name}`}>
            <Icon name="more" />
          </button>
        </div>
      </div>

      {ex.bw && (
        <button className={`bw ${log.bwOn ? 'on' : ''}`} onClick={toggleBw} role="switch" aria-checked={log.bwOn}>
          <span className="switch">
            <motion.i layout />
          </span>
          <span>
            Body weight
            <small>
              {log.bwOn && workout.bodyWeight
                ? `+${Math.round(ex.bw.share * workout.bodyWeight * 10) / 10} kg (${Math.round(ex.bw.share * 100)}% of ${workout.bodyWeight} kg)${timed ? ', not counted in volume' : ''}`
                : `Counts ${Math.round(ex.bw.share * 100)}% of your body weight`}
            </small>
          </span>
        </button>
      )}

      {(note || noteOpen) && (
        <textarea
          className="text note"
          rows={1}
          aria-label={`My note for ${ex.name}`}
          placeholder="My note, e.g. seat height or machine level"
          value={note}
          autoFocus={noteOpen && !note}
          onChange={(e) => setNote(log.exerciseId, e.target.value)}
          onBlur={() => setNoteOpen(false)}
        />
      )}

      <AnimatePresence>
        {hint && (
          <motion.div className="hint" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <div>
              <span>🚀 You hit {log.target.max} on every set. Go heavier?</span>
              <button
                onClick={() =>
                  change((e) => ({
                    ...e,
                    hintDismissed: true,
                    sets: e.sets.map((s) => (s.done || s.weight == null ? s : { ...s, weight: s.weight + PROGRESSION_STEP })),
                  }))
                }
              >
                +{PROGRESSION_STEP} kg
              </button>
              <button className="dismiss" onClick={() => change((e) => ({ ...e, hintDismissed: true }))} aria-label="Dismiss suggestion">
                <Icon name="close" size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sets">
        {log.sets.map((s, i) => (
          <SetRow
            key={s.id}
            index={i}
            set={s}
            exercise={ex}
            bwOn={log.bwOn}
            onChange={(patch) => changeSet(s.id, patch)}
            onCheck={checked}
            onTimer={
              live
                ? () => {
                    unlockSound()
                    setTimerSet(s.id)
                  }
                : undefined
            }
          />
        ))}
      </div>

      <div className="set-actions">
        <button
          className="btn soft"
          onClick={() =>
            change((e) => {
              const last = e.sets[e.sets.length - 1]
              return { ...e, sets: [...e.sets, { id: uid(), weight: last?.weight ?? null, reps: last?.reps ?? null, done: false }] }
            })
          }
        >
          <Icon name="plus" size={18} /> Add set
        </button>
        {log.sets.length > 1 && (
          <button className="btn soft narrow" onClick={() => change((e) => ({ ...e, sets: e.sets.slice(0, -1) }))} aria-label="Remove last set">
            <Icon name="minus" size={18} />
          </button>
        )}
      </div>

      {active && (
        <HoldTimer
          name={ex.name}
          seconds={active.reps || log.target.max}
          sides={!!ex.sides}
          onCancel={() => setTimerSet(null)}
          onDone={(held) => {
            changeSet(active.id, { reps: held, done: true })
            setTimerSet(null)
            checked(true)
          }}
        />
      )}

      <TipsSheet exercise={ex} open={tips} onClose={() => setTips(false)} />
      <Sheet open={menu} onClose={() => setMenu(false)} title={ex.name}>
        <button
          className="btn ghost wide"
          onClick={() => {
            setMenu(false)
            setNoteOpen(true)
          }}
        >
          Add or edit my note
        </button>
        <Link className="btn ghost wide" to={`/exercise/${ex.id}`}>
          See progress
        </Link>
        {live && (
          <button
            className="btn ghost wide"
            onClick={() => {
              setMenu(false)
              setPicker(true)
            }}
          >
            Swap exercise (today only)
          </button>
        )}
        <button
          className="btn ghost wide danger"
          onClick={() => {
            setMenu(false)
            removeExercise()
          }}
        >
          Remove from this workout
        </button>
      </Sheet>
      <ExercisePicker open={picker} title="Swap for" suggest={ex.primary} onClose={() => setPicker(false)} onPick={(id) => swap(log.key, id)} />
      <BodyWeightPrompt
        open={askWeight}
        onClose={() => setAskWeight(false)}
        onSaved={(kg) =>
          edit(workout.id, (w) => ({
            ...w,
            bodyWeight: kg,
            exercises: w.exercises.map((e) => (e.key === log.key ? { ...e, bwOn: true } : e)),
          }))
        }
      />
    </motion.article>
  )
}
