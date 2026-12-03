import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LineChart } from '../components/Charts'
import FigureChoice from '../components/FigureChoice'
import Icon from '../components/Icon'
import { Card, Confirm, Header, NumberInput, Stat } from '../components/ui'
import { fromIso, isoDate, longDate, periodStart, shiftPeriod, shortDate } from '../lib/dates'
import { useStore, useUser } from '../lib/store'
import { MEASURES, type BodyEntry, type MeasureKey } from '../lib/types'

const round = (n: number) => Math.round(n * 10) / 10

export default function Body() {
  const user = useUser()
  const all = useStore((s) => s.body)
  const save = useStore((s) => s.saveBody)
  const remove = useStore((s) => s.deleteBody)
  const [date, setDate] = useState(isoDate())
  const [values, setValues] = useState<Partial<Record<MeasureKey, number>>>({})
  const [metric, setMetric] = useState<MeasureKey>('weight')
  const [saved, setSaved] = useState(false)
  const [deleting, setDeleting] = useState<BodyEntry | null>(null)

  const entries = all.filter((b) => b.userId === user).sort((a, b) => a.date.localeCompare(b.date))
  const points = entries.filter((e) => e[metric] != null)
  const info = MEASURES.find((m) => m.key === metric)!
  const lastOf = (k: MeasureKey) => [...entries].reverse().find((e) => e[k] != null)?.[k]

  const weekStart = periodStart('week', Date.now())
  const average = (from: Date, to: Date) => {
    const list = entries.filter((e) => e.weight != null && fromIso(e.date) >= from.getTime() && fromIso(e.date) < to.getTime())
    return list.length ? round(list.reduce((s, e) => s + e.weight!, 0) / list.length) : null
  }
  const thisWeek = average(weekStart, shiftPeriod('week', weekStart, 1))
  const lastWeek = average(shiftPeriod('week', weekStart, -1), weekStart)
  const monthAgo = entries.filter((e) => e.weight != null && fromIso(e.date) >= Date.now() - 31 * 86400000)
  const monthChange = monthAgo.length > 1 ? round(monthAgo[monthAgo.length - 1].weight! - monthAgo[0].weight!) : null

  const filled = Object.values(values).some((v) => v != null && v > 0)
  const submit = () => {
    const clean = Object.fromEntries(Object.entries(values).filter(([, v]) => v != null && v > 0))
    save(date, clean)
    setValues({})
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  return (
    <>
      <Header title="Body" sub="Private: your partner never sees this" />
      <FigureChoice />
      <div className="stats">
        <Stat label="Weight now" value={lastOf('weight') ?? '–'} unit="kg" />
        <Stat label="This week avg" value={thisWeek ?? '–'} unit="kg" />
        <Stat
          label="30 days"
          value={monthChange == null ? '–' : `${monthChange > 0 ? '+' : ''}${monthChange}`}
          unit="kg"
        />
      </div>
      {thisWeek != null && lastWeek != null && (
        <p className="muted small center">
          {round(thisWeek - lastWeek) === 0 ? 'Same weekly average as last week.' : `${thisWeek > lastWeek ? '+' : ''}${round(thisWeek - lastWeek)} kg against last week's average.`}
        </p>
      )}

      <Card>
        <h2>Log today</h2>
        <input className="text" type="date" max={isoDate()} value={date} onChange={(e) => setDate(e.target.value || isoDate())} aria-label="Date" />
        <div className="measures">
          {MEASURES.map((m) => (
            <label key={m.key} className={m.key === 'weight' ? 'main' : ''}>
              <span>
                {m.label} ({m.unit})
              </span>
              <NumberInput
                value={values[m.key] ?? null}
                onChange={(v) => setValues((old) => ({ ...old, [m.key]: v ?? undefined }))}
                label={m.label}
                placeholder={lastOf(m.key)?.toString() ?? 'optional'}
              />
            </label>
          ))}
        </div>
        <motion.button className="btn primary wide" whileTap={{ scale: 0.96 }} disabled={!filled} onClick={submit}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={String(saved)} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>
              {saved ? 'Saved ✓' : 'Save'}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </Card>

      <Card delay={0.05}>
        <h2>
          {info.label} ({info.unit})
        </h2>
        <div className="pills">
          {MEASURES.map((m) => (
            <button key={m.key} className={m.key === metric ? 'on' : ''} onClick={() => setMetric(m.key)}>
              {m.label}
            </button>
          ))}
        </div>
        <LineChart
          labels={points.map((p) => shortDate(fromIso(p.date)))}
          series={[{ name: info.label, color: 'var(--accent-chart)', values: points.map((p) => p[metric]!) }]}
          unit={info.unit}
        />
      </Card>

      {entries.length > 0 && <h2 className="section-title">Entries</h2>}
      {[...entries].reverse().map((e) => (
        <div key={e.id} className="row">
          <span>
            <strong>{longDate(fromIso(e.date))}</strong>
            <small>
              {MEASURES.filter((m) => e[m.key] != null)
                .map((m) => `${m.label} ${e[m.key]} ${m.unit}`)
                .join(' · ')}
            </small>
          </span>
          <button className="icon-btn" onClick={() => setDeleting(e)} aria-label={`Delete entry of ${e.date}`}>
            <Icon name="trash" size={18} />
          </button>
        </div>
      ))}
      <Confirm
        open={!!deleting}
        title="Delete this entry?"
        text={deleting ? `The measurements of ${longDate(fromIso(deleting.date))} will be removed. This cannot be undone.` : ''}
        action="Delete"
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove(deleting.id)}
      />
    </>
  )
}
