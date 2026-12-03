export type PeriodKind = 'week' | 'month' | 'year'

/** Weeks start on Monday. */
export function periodStart(kind: PeriodKind, time: number): Date {
  const d = new Date(time)
  d.setHours(0, 0, 0, 0)
  if (kind === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  if (kind === 'month') d.setDate(1)
  if (kind === 'year') d.setMonth(0, 1)
  return d
}

export function shiftPeriod(kind: PeriodKind, start: Date, n: number): Date {
  const d = new Date(start)
  if (kind === 'week') d.setDate(d.getDate() + 7 * n)
  if (kind === 'month') d.setMonth(d.getMonth() + n)
  if (kind === 'year') d.setFullYear(d.getFullYear() + n)
  return d
}

const fmt = (o: Intl.DateTimeFormatOptions) => (t: number | Date) => new Intl.DateTimeFormat('en-GB', o).format(t)

export const shortDate = fmt({ day: 'numeric', month: 'short' })
export const longDate = fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
export const monthName = fmt({ month: 'long', year: 'numeric' })
export const monthShort = fmt({ month: 'short' })

export function periodLabel(kind: PeriodKind, start: Date, now = Date.now()): string {
  const current = periodStart(kind, now).getTime() === start.getTime()
  if (kind === 'week') {
    if (current) return 'This week'
    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    return `${shortDate(start)} – ${shortDate(end)}`
  }
  if (kind === 'month') return current ? 'This month' : monthName(start)
  return current ? 'This year' : String(start.getFullYear())
}

export function isoDate(time: number = Date.now()): string {
  const d = new Date(time)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const fromIso = (iso: string) => new Date(iso + 'T12:00:00').getTime()

export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${String(m).padStart(2, '0')}:${sec}`
}

export function ago(time: number, now = Date.now()): string {
  const days = Math.round((periodStartDay(now) - periodStartDay(time)) / 86400000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days} days ago`
  return shortDate(time)
}

function periodStartDay(t: number) {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}
