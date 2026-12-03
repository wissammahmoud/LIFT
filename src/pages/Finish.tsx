import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import BodyMap, { HeatLegend } from '../components/BodyMap'
import Burst from '../components/Burst'
import CardioCard from '../components/CardioCard'
import MuscleList from '../components/MuscleList'
import WeightScale from '../components/WeightScale'
import { Card, CountUp, Stat } from '../components/ui'
import { BASELINES } from '../data/program'
import { doneSets, exerciseOf, finished, kg, muscleSets, newRecords, workoutVolume } from '../lib/calc'
import { useProfile, useStore, useUser } from '../lib/store'

export default function Finish() {
  const { id } = useParams()
  const user = useUser()
  const figure = useProfile().figure
  const workouts = useStore((s) => s.workouts)
  const custom = useStore((s) => s.custom)
  const workout = workouts.find((w) => w.id === id && w.userId === user)

  const data = useMemo(() => {
    if (!workout) return null
    const volume = workoutVolume(workout, custom)
    const muscles = muscleSets([workout], custom)
    const previous = finished(workouts, user).find((w) => w.dayId === workout.dayId && w.startedAt < workout.startedAt)
    return {
      volume,
      muscles,
      max: Math.max(6, ...Object.values(muscles)),
      records: newRecords(workout, workouts, BASELINES[user], custom),
      change: previous ? volume - workoutVolume(previous, custom) : null,
      count: finished(workouts, user).length,
    }
  }, [workout, workouts, custom, user])

  if (!workout || !data) return <Navigate to="/" replace />
  const minutes = Math.max(1, Math.round(((workout.finishedAt ?? Date.now()) - workout.startedAt) / 60000))

  return (
    <div className="finish">
      <div className="finish-hero">
        <Burst count={36} spread={170} />
        <motion.div className="trophy" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', damping: 9, delay: 0.1 }}>
          🏆
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          {workout.dayName} crushed
        </motion.h1>
        <div className="big-number">
          <CountUp value={data.volume} duration={1.6} />
          <span>kg</span>
        </div>
        <p className="muted">total volume</p>
        {data.change !== null && (
          <p className={'versus ' + (data.change >= 0 ? 'up' : 'down')}>
            {data.change >= 0 ? `▲ ${kg(data.change)} kg more` : `▼ ${kg(-data.change)} kg less`} than your last {workout.dayName}
          </p>
        )}
      </div>

      <div className="stats">
        <Stat label="Duration" value={minutes} unit="min" />
        <Stat label="Sets" value={doneSets(workout)} />
        <Stat label="Workouts" value={data.count} />
      </div>

      <Card delay={0.15}>
        <WeightScale volume={data.volume} variant={data.count} />
      </Card>

      {data.records.length > 0 && (
        <Card delay={0.2} className="records">
          <h2>New records 🔥</h2>
          {data.records.map((r, i) => (
            <motion.div key={r.exerciseId} className="record" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }}>
              <span>
                {exerciseOf(r.exerciseId, custom).name}
                <small>{r.label}</small>
              </span>
              <strong>{r.value}</strong>
            </motion.div>
          ))}
        </Card>
      )}

      <Card delay={0.25}>
        <h2>Muscles you hit</h2>
        <BodyMap figure={figure} values={data.muscles} max={data.max} />
        <HeatLegend max={data.max} unit="sets" />
        <MuscleList values={data.muscles} max={data.max} />
      </Card>

      <h2 className="section-title">{workout.cardio.done ? 'Cardio logged' : 'Now the cardio'}</h2>
      <CardioCard workout={workout} live={!workout.cardio.done} />

      <Link className="btn primary wide big" to="/">
        Done
      </Link>
      <Link className="btn ghost wide" to={`/history/${workout.id}`}>
        Review or correct sets
      </Link>
    </div>
  )
}
