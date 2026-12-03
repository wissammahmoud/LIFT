import { motion } from 'motion/react'
import BodyMap, { HeatLegend } from '../components/BodyMap'
import WorkoutRow from '../components/WorkoutRow'
import { Card, Header, Stat } from '../components/ui'
import { BASELINES } from '../data/program'
import { exerciseOf, finished, muscleSets, newRecords, summarize } from '../lib/calc'
import { periodStart, shiftPeriod, shortDate } from '../lib/dates'
import { useStore, useUser } from '../lib/store'
import type { UserId } from '../lib/types'

/** Training activity only. Body weight and measurements are never read here. */
export default function Partner() {
  const user = useUser()
  const other: UserId = user === 'wissam' ? 'joudi' : 'wissam'
  const profiles = useStore((s) => s.profiles)
  const workouts = useStore((s) => s.workouts)
  const custom = useStore((s) => s.custom)
  const history = finished(workouts, other)
  const week = periodStart('week', Date.now())
  const month = periodStart('month', Date.now())
  const mine = summarize(workouts, user, week.getTime(), Infinity, BASELINES[user], custom)
  const theirs = summarize(workouts, other, week.getTime(), Infinity, BASELINES[other], custom)
  const monthly = summarize(workouts, other, month.getTime(), shiftPeriod('month', month, 1).getTime(), BASELINES[other], custom)
  const muscles = muscleSets(history.filter((w) => w.startedAt >= week.getTime()), custom)
  const records = history
    .flatMap((w) => newRecords(w, workouts, BASELINES[other], custom).map((r) => ({ ...r, at: w.startedAt })))
    .slice(0, 5)
  const top = Math.max(mine.volume, theirs.volume, 1)

  return (
    <>
      <Header title={profiles[other].name} sub="Training activity" />
      <Card>
        <h2>This week, head to head</h2>
        {[
          { name: 'You', s: mine, me: true },
          { name: profiles[other].name, s: theirs, me: false },
        ].map((r) => (
          <div key={r.name} className="versus-row">
            <div>
              <strong>{r.name}</strong>
              <span>
                {r.s.workouts} workouts · {Math.round(r.s.volume).toLocaleString('en-US')} kg
              </span>
            </div>
            <div className="versus-track">
              <motion.i className={r.me ? 'me' : ''} initial={{ width: 0 }} animate={{ width: `${(r.s.volume / top) * 100}%` }} transition={{ duration: 0.9 }} />
            </div>
          </div>
        ))}
      </Card>

      {history.length === 0 ? (
        <div className="card empty">
          <span>👋</span>
          <h2>{profiles[other].name} hasn't logged yet</h2>
          <p className="muted">Workouts, volume and records show up here.</p>
        </div>
      ) : (
        <>
          <div className="stats">
            <Stat label="This month" value={monthly.workouts} unit="workouts" />
            <Stat label="Volume" value={Math.round(monthly.volume).toLocaleString('en-US')} unit="kg" />
            <Stat label="Records" value={monthly.records} />
          </div>
          <Card delay={0.05}>
            <h2>Muscles this week</h2>
            <BodyMap figure={profiles[other].figure} values={muscles} max={10} />
            <HeatLegend max={10} unit="sets/week" />
          </Card>
          {records.length > 0 && (
            <Card delay={0.1} className="records">
              <h2>Latest records</h2>
              {records.map((r) => (
                <div key={r.at + r.exerciseId} className="record">
                  <span>
                    {exerciseOf(r.exerciseId, custom).name}
                    <small>
                      {r.label} · {shortDate(r.at)}
                    </small>
                  </span>
                  <strong>{r.value}</strong>
                </div>
              ))}
            </Card>
          )}
          <h2 className="section-title">Recent workouts</h2>
          {history.slice(0, 8).map((w) => (
            <WorkoutRow key={w.id} workout={w} link={false} />
          ))}
        </>
      )}
      <p className="muted small center">
        For now this shows what has been logged on this device. Syncing between phones arrives when the site goes online.
      </p>
    </>
  )
}
