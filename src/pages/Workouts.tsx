import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import BodyMap from '../components/BodyMap'
import { Confirm, Header } from '../components/ui'
import Icon from '../components/Icon'
import { CARDIO_PLAN, PROGRAMS } from '../data/program'
import { exerciseOf, finished } from '../lib/calc'
import { ago } from '../lib/dates'
import { useProfile, useStore, useUser } from '../lib/store'
import type { Day, Muscle } from '../lib/types'

export function dayMuscles(day: Day): Partial<Record<Muscle, number>> {
  const out: Partial<Record<Muscle, number>> = {}
  for (const slot of day.main) {
    const ex = exerciseOf(slot.exerciseId)
    ex.primary.forEach((m) => (out[m] = (out[m] ?? 0) + slot.sets))
    ex.secondary.forEach((m) => (out[m] = (out[m] ?? 0) + slot.sets / 2))
  }
  return out
}

export default function Workouts() {
  const user = useUser()
  const figure = useProfile().figure
  const workouts = useStore((s) => s.workouts)
  const running = useStore((s) => s.active[user])
  const start = useStore((s) => s.start)
  const navigate = useNavigate()
  const [open, setOpen] = useState<string | null>(null)
  const [replace, setReplace] = useState<string | null>(null)
  const history = finished(workouts, user)
  const days = PROGRAMS[user]

  const go = (dayId: string) => {
    start(dayId)
    navigate('/session')
  }

  return (
    <>
      <Header title="Pick your workout" sub="Any day, any order" />
      {running && (
        <button className="resume" onClick={() => navigate('/session')}>
          <span>
            <i className="live-dot inline" /> {running.dayName} is in progress
          </span>
          <b>Resume</b>
        </button>
      )}
      {days.length === 0 && (
        <div className="card empty">
          <span>🗒️</span>
          <h2>Your program is on its way</h2>
          <p className="muted">It will appear here once it has been added. Your body log works already.</p>
        </div>
      )}
      {days.map((day, i) => {
        const last = history.find((w) => w.dayId === day.id)
        const expanded = open === day.id
        return (
          <motion.article
            key={day.id}
            layout
            className="card day"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <button className="day-head" onClick={() => setOpen(expanded ? null : day.id)} aria-expanded={expanded}>
              <BodyMap figure={figure} values={dayMuscles(day)} max={9} animated={false} className="mini" />
              <span>
                <strong>{day.name}</strong>
                <small>
                  {day.main.length} exercises · {CARDIO_PLAN.minutes} min cardio
                </small>
                <small>{last ? `Last done ${ago(last.startedAt)}` : 'Not logged yet'}</small>
              </span>
              <motion.i animate={{ rotate: expanded ? 90 : 0 }}>
                <Icon name="next" />
              </motion.i>
            </button>
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  {day.main.map((slot) => {
                    const ex = exerciseOf(slot.exerciseId)
                    return (
                      <li key={slot.exerciseId}>
                        <span>{ex.name}</span>
                        <small>
                          {slot.sets} × {slot.min}–{slot.max}
                          {ex.kind === 'time' ? ' sec' : ''}
                        </small>
                      </li>
                    )
                  })}
                </motion.ol>
              )}
            </AnimatePresence>
            <button className="btn primary wide" onClick={() => (running ? setReplace(day.id) : go(day.id))}>
              Start {day.name}
            </button>
          </motion.article>
        )
      })}
      <Confirm
        open={!!replace}
        title="Replace the running workout?"
        text={`${running?.dayName ?? 'The current workout'} is still open. Starting a new one discards everything logged in it.`}
        action="Discard it and start"
        onClose={() => setReplace(null)}
        onConfirm={() => replace && go(replace)}
      />
    </>
  )
}
