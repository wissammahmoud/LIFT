import { useState } from 'react'
import { LineChart } from './Charts'
import Icon from './Icon'
import { Segmented } from './ui'
import { muscleSets } from '../lib/calc'
import { monthShort, periodStart, shiftPeriod, shortDate, type PeriodKind } from '../lib/dates'
import { useStore } from '../lib/store'
import { MUSCLE_NAMES, type Muscle, type Workout } from '../lib/types'

/** Colour slots validated against the navy card surface; order is fixed. */
const SLOTS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)']

const RANGES: Record<PeriodKind, { bucket: PeriodKind; count: number; label: (d: Date) => string }> = {
  week: { bucket: 'week', count: 8, label: shortDate },
  month: { bucket: 'month', count: 6, label: monthShort },
  year: { bucket: 'month', count: 12, label: monthShort },
}

/** Sets per muscle over time, with the totals as a table underneath. */
export default function MuscleTrend({ history }: { history: Workout[] }) {
  const custom = useStore((s) => s.custom)
  const [range, setRange] = useState<PeriodKind>('week')
  // A muscle keeps its colour slot for as long as it stays selected.
  const [picked, setPicked] = useState<(Muscle | null)[] | null>(null)
  const { bucket, count, label } = RANGES[range]

  const current = periodStart(bucket, Date.now())
  const buckets = Array.from({ length: count }, (_, i) => shiftPeriod(bucket, current, i - count + 1))
  const per = buckets.map((start) => {
    const end = shiftPeriod(bucket, start, 1).getTime()
    return muscleSets(history.filter((w) => w.startedAt >= start.getTime() && w.startedAt < end), custom)
  })
  const totals: Partial<Record<Muscle, number>> = {}
  per.forEach((p) => (Object.entries(p) as [Muscle, number][]).forEach(([m, v]) => (totals[m] = (totals[m] ?? 0) + v)))
  const rows = (Object.entries(totals) as [Muscle, number][]).sort((a, b) => b[1] - a[1])

  if (!rows.length) return <p className="muted center">Finish a workout to see sets per muscle.</p>

  const slots = picked ?? SLOTS.map((_, i) => rows[i]?.[0] ?? null).map((m, i) => (i < 3 ? m : null))
  const toggle = (m: Muscle) => {
    const next = [...slots]
    const at = next.indexOf(m)
    if (at >= 0) next[at] = null
    else {
      const free = next.indexOf(null)
      if (free < 0) return
      next[free] = m
    }
    setPicked(next)
  }
  const series = slots.flatMap((m, i) =>
    m ? [{ name: MUSCLE_NAMES[m], color: SLOTS[i], values: per.map((p) => p[m] ?? 0) }] : [],
  )

  return (
    <>
      <Segmented
        value={range}
        onChange={setRange}
        options={[
          { value: 'week', label: '8 weeks' },
          { value: 'month', label: '6 months' },
          { value: 'year', label: 'Year' },
        ]}
      />
      {series.length ? (
        <LineChart labels={buckets.map(label)} series={series} unit="sets" zero />
      ) : (
        <p className="muted center chart-empty">Pick a muscle below.</p>
      )}
      <div className="muscle-table">
        <div className="muscle-table-head">
          <span>Muscle (pick up to {SLOTS.length})</span>
          <span>Sets</span>
        </div>
        {rows.map(([m, v]) => {
          const at = slots.indexOf(m)
          return (
            <button key={m} onClick={() => toggle(m)} aria-pressed={at >= 0}>
              <i style={at >= 0 ? { background: SLOTS[at], borderColor: SLOTS[at] } : undefined}>{at >= 0 && <Icon name="check" size={14} />}</i>
              <span>{MUSCLE_NAMES[m]}</span>
              <strong>{v}</strong>
            </button>
          )
        })}
      </div>
    </>
  )
}
