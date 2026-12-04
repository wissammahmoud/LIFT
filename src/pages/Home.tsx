import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import Icon from '../components/Icon'
import ThemeToggle from '../components/ThemeToggle'
import WorkoutRow from '../components/WorkoutRow'
import BodyMap, { HeatLegend } from '../components/BodyMap'
import { Card, CountUp, Header, Stat } from '../components/ui'
import { BASELINES, PROGRAMS } from '../data/program'
import { finished, muscleSets, summarize } from '../lib/calc'
import { periodStart, shiftPeriod } from '../lib/dates'
import { useProfile, useStore, useUser } from '../lib/store'

const WEEK_GOAL = 5

export default function Home() {
  const user = useUser()
  const profile = useProfile()
  const workouts = useStore((s) => s.workouts)
  const custom = useStore((s) => s.custom)
  const running = useStore((s) => s.active[user])
  const navigate = useNavigate()
  const history = finished(workouts, user)

  const start = periodStart('week', Date.now())
  const week = summarize(workouts, user, start.getTime(), Infinity, BASELINES[user], custom)
  const last = summarize(workouts, user, shiftPeriod('week', start, -1).getTime(), start.getTime(), BASELINES[user], custom)
  const muscles = muscleSets(history.filter((w) => w.startedAt >= start.getTime()), custom)
  const ring = 2 * Math.PI * 52
  const hour = new Date().getHours()

  return (
    <>
      <Header
        title={`${hour < 12 ? 'Morning' : hour < 18 ? 'Hey' : 'Evening'}, ${profile.name}`}
        sub={history.length ? 'Beat last week.' : 'Your first session starts the story.'}
        right={
          <>
            <ThemeToggle />
            <Link className="avatar" to="/settings" aria-label="Settings">
              {profile.name[0]}
            </Link>
          </>
        }
      />

      {running && (
        <button className="resume" onClick={() => navigate('/session')}>
          <span>
            <i className="live-dot inline" /> {running.dayName} is in progress
          </span>
          <b>Resume</b>
        </button>
      )}

      <Card className="week">
        <div className="ring">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" className="track" />
            <motion.circle
              cx="60"
              cy="60"
              r="52"
              className="fill"
              strokeDasharray={ring}
              initial={{ strokeDashoffset: ring }}
              animate={{ strokeDashoffset: ring * (1 - Math.min(1, week.workouts / WEEK_GOAL)) }}
              transition={{ duration: 1, ease: 'easeOut' }}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div>
            <strong>{week.workouts}</strong>
            <small>of {WEEK_GOAL}</small>
          </div>
        </div>
        <div>
          <h2>This week</h2>
          <p className="week-volume">
            <CountUp value={week.volume} /> <span>kg</span>
          </p>
          <p className="muted small">Last week: {Math.round(last.volume).toLocaleString('en-US')} kg</p>
        </div>
      </Card>

      {!running && PROGRAMS[user].length > 0 && (
        <motion.div whileTap={{ scale: 0.97 }}>
          <Link className="btn primary wide big" to="/workout">
            <Icon name="workout" /> Start a workout
          </Link>
        </motion.div>
      )}

      <div className="stats">
        <Stat label="Sets this week" value={week.sets} delta={week.sets - last.sets} />
        <Stat label="New records" value={week.records} />
        <Stat label="Cardio" value={week.cardioMinutes} unit="min" />
      </div>

      <Link className="row" to="/food">
        <Icon name="barcode" />
        <span>
          <strong>Food (beta)</strong>
          <small>Scan barcodes and track macros</small>
        </span>
        <Icon name="next" />
      </Link>

      <Card delay={0.1}>
        <h2>Muscles this week</h2>
        <BodyMap figure={profile.figure} values={muscles} max={10} />
        <HeatLegend max={10} unit="sets/week" />
      </Card>

      <div className="section-head">
        <h2 className="section-title">Recent workouts</h2>
        {history.length > 0 && <Link to="/history">See all</Link>}
      </div>
      {history.length === 0 ? (
        <p className="muted">Nothing yet. Your starting weights are already filled in.</p>
      ) : (
        history.slice(0, 3).map((w) => <WorkoutRow key={w.id} workout={w} />)
      )}
    </>
  )
}
