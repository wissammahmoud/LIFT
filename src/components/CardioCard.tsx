import { useEffect, useState } from 'react'
import { motion, useAnimationControls } from 'motion/react'
import Burst from './Burst'
import Icon from './Icon'
import { Stepper, useNow } from './ui'
import { CARDIO_PLAN } from '../data/program'
import { clock } from '../lib/dates'
import { chime, unlockSound } from '../lib/sound'
import { useStore } from '../lib/store'
import type { Cardio, Workout } from '../lib/types'

const range = (r: { min: number; max: number }) => `target ${r.min}–${r.max}`

/** The 40 minute treadmill session that closes every workout. */
export default function CardioCard({ workout, live }: { workout: Workout; live: boolean }) {
  const edit = useStore((s) => s.edit)
  const cardio = workout.cardio
  const [burst, setBurst] = useState(false)
  const shake = useAnimationControls()
  const change = (patch: Partial<Cardio>) => edit(workout.id, (w) => ({ ...w, cardio: { ...w.cardio, ...patch } }))

  const complete = (patch: Partial<Cardio> = {}) => {
    const next = { ...cardio, ...patch }
    if (!next.minutes || next.incline == null || next.speed == null) {
      void shake.start({ x: [0, -9, 8, -6, 4, 0], transition: { duration: 0.35 } })
      return
    }
    setBurst(true)
    change({ ...patch, done: true, timerStartedAt: null })
  }

  const distance = cardio.minutes && cardio.speed ? (cardio.speed * cardio.minutes) / 60 : null

  return (
    <motion.article layout="position" className={`card cardio ${cardio.done ? 'complete' : ''}`} animate={shake}>
      <div className="cardio-head">
        <span className="runner">🏃</span>
        <div>
          <h3>Treadmill cardio</h3>
          <p className="muted">
            {CARDIO_PLAN.minutes} min after your workout
            {distance ? ` · about ${distance.toFixed(1)} km` : ''}
          </p>
        </div>
        <motion.button
          className="check"
          whileTap={{ scale: 0.82 }}
          aria-pressed={cardio.done}
          aria-label={cardio.done ? 'Undo cardio' : 'Log cardio'}
          onClick={() => (cardio.done ? change({ done: false }) : complete())}
        >
          <Icon name="check" />
          {burst && cardio.done && <Burst />}
        </motion.button>
      </div>
      <div className="steppers">
        <Stepper label="Minutes" value={cardio.minutes} step={5} start={CARDIO_PLAN.minutes} onChange={(minutes) => change({ minutes })} />
        <Stepper
          label="Incline"
          hint={range(CARDIO_PLAN.incline)}
          value={cardio.incline}
          step={CARDIO_PLAN.incline.step}
          start={CARDIO_PLAN.incline.min}
          onChange={(incline) => change({ incline })}
        />
        <Stepper
          label="Speed"
          hint={range(CARDIO_PLAN.speed) + ' km/h'}
          value={cardio.speed}
          step={CARDIO_PLAN.speed.step}
          start={CARDIO_PLAN.speed.min}
          onChange={(speed) => change({ speed })}
        />
      </div>
      {!cardio.done && (cardio.incline == null || cardio.speed == null) && (
        <p className="muted small">Enter incline and speed, then tap the check.</p>
      )}
      {live && !cardio.done && (
        <TreadmillTimer
          cardio={cardio}
          onStart={() => {
            unlockSound()
            change({ timerStartedAt: Date.now() })
          }}
          onStop={() => change({ timerStartedAt: null })}
          onDone={(minutes) => {
            chime()
            // Stop the countdown even if incline or speed are still missing.
            change({ minutes, timerStartedAt: null })
            complete({ minutes })
          }}
        />
      )}
    </motion.article>
  )
}

function TreadmillTimer({
  cardio,
  onStart,
  onStop,
  onDone,
}: {
  cardio: Cardio
  onStart: () => void
  onStop: () => void
  onDone: (minutes: number) => void
}) {
  const now = useNow(500)
  const total = (cardio.minutes ?? CARDIO_PLAN.minutes) * 60
  const started = cardio.timerStartedAt
  const elapsed = started ? Math.min(total, (now - started) / 1000) : 0

  useEffect(() => {
    if (started && elapsed >= total) onDone(Math.round(total / 60))
  }, [started, elapsed, total, onDone])

  if (!started)
    return (
      <button className="btn soft wide" onClick={onStart}>
        <Icon name="timer" size={18} /> Start {Math.round(total / 60)}:00 countdown
      </button>
    )
  return (
    <div className="treadmill">
      <div className="treadmill-bar" style={{ width: `${(elapsed / total) * 100}%` }} />
      <strong>{clock(total - elapsed)}</strong>
      <button onClick={onStop}>Cancel</button>
      <button onClick={() => onDone(Math.max(1, Math.round(elapsed / 60)))}>Finish now</button>
    </div>
  )
}
