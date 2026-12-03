import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import BodyMap, { HeatLegend } from '../components/BodyMap'
import { BarChart } from '../components/Charts'
import Icon from '../components/Icon'
import MuscleList from '../components/MuscleList'
import MuscleTrend from '../components/MuscleTrend'
import { Card, Header, Segmented, Stat } from '../components/ui'
import { BASELINES, PROGRAMS } from '../data/program'
import { bestOf, exerciseOf, finished, muscleSets, summarize, workoutVolume } from '../lib/calc'
import { monthShort, periodLabel, periodStart, shiftPeriod, shortDate } from '../lib/dates'
import { useProfile, useStore, useUser } from '../lib/store'

export default function Progress() {
  const user = useUser()
  const figure = useProfile().figure
  const workouts = useStore((s) => s.workouts)
  const custom = useStore((s) => s.custom)
  const [kind, setKind] = useState<'week' | 'month'>('week')
  const [offset, setOffset] = useState(0)
  const history = finished(workouts, user)

  const start = shiftPeriod(kind, periodStart(kind, Date.now()), offset)
  const end = shiftPeriod(kind, start, 1)
  const inPeriod = history.filter((w) => w.startedAt >= start.getTime() && w.startedAt < end.getTime())
  const now = summarize(workouts, user, start.getTime(), end.getTime(), BASELINES[user], custom)
  const before = summarize(workouts, user, shiftPeriod(kind, start, -1).getTime(), start.getTime(), BASELINES[user], custom)
  const muscles = muscleSets(inPeriod, custom)
  const max = kind === 'week' ? 10 : 40

  const bars = Array.from({ length: kind === 'week' ? 8 : 6 }, (_, i, ) => i).map((i) => {
    const n = kind === 'week' ? 8 : 6
    const s = shiftPeriod(kind, start, i - n + 1)
    const e = shiftPeriod(kind, s, 1).getTime()
    return {
      label: kind === 'week' ? shortDate(s) : monthShort(s),
      value: history.filter((w) => w.startedAt >= s.getTime() && w.startedAt < e).reduce((sum, w) => sum + workoutVolume(w, custom), 0),
    }
  })

  // Program exercises plus anything else that has been logged.
  const ids = [
    ...new Set([
      ...history.flatMap((w) => w.exercises.filter((e) => e.section === 'main' && e.sets.some((s) => s.done)).map((e) => e.exerciseId)),
      ...PROGRAMS[user].flatMap((d) => d.main.map((s) => s.exerciseId)),
    ]),
  ]

  return (
    <>
      <Header
        title="Progress"
        right={
          <Link className="icon-btn" to="/history" aria-label="Workout history">
            <Icon name="history" />
          </Link>
        }
      />
      <Segmented
        value={kind}
        onChange={(k) => {
          setKind(k)
          setOffset(0)
        }}
        options={[
          { value: 'week', label: 'Weekly' },
          { value: 'month', label: 'Monthly' },
        ]}
      />
      <div className="period">
        <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label="Previous period">
          <Icon name="back" />
        </button>
        <strong>{periodLabel(kind, start)}</strong>
        <button className="icon-btn" onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label="Next period">
          <Icon name="next" />
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={kind + offset} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="stats two">
            <Stat label="Workouts" value={now.workouts} delta={now.workouts - before.workouts} />
            <Stat label="Volume" value={Math.round(now.volume).toLocaleString('en-US')} unit="kg" delta={now.volume - before.volume} />
            <Stat label="New records" value={now.records} delta={now.records - before.records} />
            <Stat label="Cardio" value={now.cardioMinutes} unit="min" delta={now.cardioMinutes - before.cardioMinutes} />
          </div>
          <p className="muted small center">Arrows compare with the {kind} before.</p>

          <Card>
            <h2>Volume per {kind} (kg)</h2>
            <BarChart labels={bars.map((b) => b.label)} values={bars.map((b) => b.value)} name="Volume" unit="kg" />
          </Card>

          <Card delay={0.05}>
            <h2>Muscle map</h2>
            <BodyMap figure={figure} values={muscles} max={max} />
            <HeatLegend max={max} unit={`sets/${kind}`} />
            <MuscleList values={muscles} max={max} />
          </Card>
        </motion.div>
      </AnimatePresence>

      <Card delay={0.1}>
        <h2>Sets per muscle</h2>
        <MuscleTrend history={history} />
      </Card>

      <h2 className="section-title">Exercises</h2>
      {ids.map((id) => {
        const ex = exerciseOf(id, custom)
        const sets = history.flatMap((w) => w.exercises.filter((e) => e.exerciseId === id && e.section === 'main').flatMap((e) => e.sets.filter((s) => s.done)))
        const base = Object.entries(BASELINES[user]).filter(([k]) => k.endsWith(':' + id)).flatMap(([, v]) => v)
        const best = bestOf([...base, ...sets])
        return (
          <Link key={id} className="row" to={`/exercise/${id}`}>
            <span>
              <strong>{ex.name}</strong>
              <small>{sets.length ? `${sets.length} sets logged` : 'Starting weights only'}</small>
            </span>
            <b>{ex.kind === 'time' ? `${best.reps} sec` : best.weight ? `${best.weight} kg` : `${best.reps} reps`}</b>
            <Icon name="next" size={18} />
          </Link>
        )
      })}
    </>
  )
}
