import WorkoutRow from '../components/WorkoutRow'
import { Header } from '../components/ui'
import { finished } from '../lib/calc'
import { monthName } from '../lib/dates'
import { useStore, useUser } from '../lib/store'

export default function History() {
  const user = useUser()
  const workouts = useStore((s) => s.workouts)
  const history = finished(workouts, user)
  const months = [...new Set(history.map((w) => monthName(w.startedAt)))]
  return (
    <>
      <Header title="History" sub={`${history.length} workout${history.length === 1 ? '' : 's'}`} back />
      {!history.length && <p className="muted">Finished workouts will be listed here.</p>}
      {months.map((m) => (
        <div key={m}>
          <h2 className="section-title">{m}</h2>
          {history
            .filter((w) => monthName(w.startedAt) === m)
            .map((w) => (
              <WorkoutRow key={w.id} workout={w} />
            ))}
        </div>
      ))}
    </>
  )
}
