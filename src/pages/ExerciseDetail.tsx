import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LineChart } from '../components/Charts'
import Icon from '../components/Icon'
import TipsSheet from '../components/TipsSheet'
import { Card, Header, Stat } from '../components/ui'
import { BASELINES } from '../data/program'
import { bestOf, exerciseOf, finished, recordFor } from '../lib/calc'
import { longDate, shortDate } from '../lib/dates'
import { useStore, useUser } from '../lib/store'
import { MUSCLE_NAMES } from '../lib/types'

const round = (n: number) => Math.round(n * 10) / 10

export default function ExerciseDetail() {
  const { id = '' } = useParams()
  const user = useUser()
  const workouts = useStore((s) => s.workouts)
  const custom = useStore((s) => s.custom)
  const [tips, setTips] = useState(false)
  const ex = exerciseOf(id, custom)
  const history = finished(workouts, user)

  const sessions = history
    .map((w) => ({ w, sets: w.exercises.filter((e) => e.exerciseId === id && e.section === 'main').flatMap((e) => e.sets.filter((s) => s.done)) }))
    .filter((s) => s.sets.length)
    .reverse()
  const { best, seen } = recordFor(history, BASELINES[user], id)
  const bests = sessions.map((s) => bestOf(s.sets))
  const timed = ex.kind === 'time'
  const weighted = !timed && best.weight > 0

  const series = timed
    ? [{ name: 'Longest hold', color: 'var(--accent-chart)', values: bests.map((b) => b.reps) }]
    : weighted
      ? [
          { name: 'Top weight', color: 'var(--accent-chart)', values: bests.map((b) => b.weight || null) },
          { name: 'Estimated 1RM', color: 'var(--s1)', values: bests.map((b) => (b.e1rm ? round(b.e1rm) : null)) },
        ]
      : [{ name: 'Most reps', color: 'var(--accent-chart)', values: bests.map((b) => b.reps) }]

  return (
    <>
      <Header
        title={ex.name}
        sub={ex.primary.map((m) => MUSCLE_NAMES[m]).join(', ')}
        back
        right={
          <button className="icon-btn" onClick={() => setTips(true)} aria-label="Form tips">
            <Icon name="tips" />
          </button>
        }
      />
      <div className="stats">
        {timed ? (
          <Stat label="Longest hold" value={seen ? best.reps : '–'} unit="sec" />
        ) : weighted ? (
          <>
            <Stat label="Best weight" value={best.weight} unit="kg" />
            <Stat label="Estimated 1RM" value={round(best.e1rm)} unit="kg" />
          </>
        ) : (
          <Stat label="Most reps" value={seen ? best.reps : '–'} />
        )}
        <Stat label="Sessions" value={sessions.length} />
      </div>
      <Card>
        <h2>{timed ? 'Hold time (sec)' : weighted ? 'Strength (kg)' : 'Repetitions'}</h2>
        {weighted && ex.perHand && <p className="muted small">Weights are per hand.</p>}
        <LineChart labels={sessions.map((s) => shortDate(s.w.startedAt))} series={series} unit={timed ? 'sec' : weighted ? 'kg' : 'reps'} />
        {!sessions.length && <p className="muted center small">Records above come from your starting weights.</p>}
      </Card>
      <h2 className="section-title">History</h2>
      {[...sessions].reverse().map(({ w, sets }) => (
        <Link key={w.id} className="row" to={`/history/${w.id}`}>
          <span>
            <strong>{longDate(w.startedAt)}</strong>
            <small>
              {sets.map((s) => (timed ? `${s.reps}s` : s.weight ? `${s.weight}×${s.reps}` : `${s.reps} reps`)).join(' · ')}
            </small>
          </span>
          <Icon name="next" size={18} />
        </Link>
      ))}
      {!sessions.length && <p className="muted">No sessions logged yet.</p>}
      <TipsSheet exercise={ex} open={tips} onClose={() => setTips(false)} />
    </>
  )
}
