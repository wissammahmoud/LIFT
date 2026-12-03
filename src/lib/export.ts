import { exerciseOf } from './calc'
import { isoDate } from './dates'
import type { Data } from './store'
import { MEASURES, type UserId } from './types'

const cell = (v: unknown) => {
  const text = v == null ? '' : String(v)
  // Quote, and stop spreadsheet apps treating typed text as a formula.
  const safe = /^[=+\-@]/.test(text) ? "'" + text : text
  return `"${safe.replace(/"/g, '""')}"`
}

export function historyCsv(data: Data, user: UserId): string {
  const rows: unknown[][] = [
    ['date', 'workout', 'exercise', 'set', 'weight_kg', 'reps_or_seconds', 'bodyweight_on', 'body_weight_kg'],
  ]
  for (const w of data.workouts.filter((w) => w.userId === user).sort((a, b) => a.startedAt - b.startedAt)) {
    for (const e of w.exercises.filter((e) => e.section === 'main'))
      e.sets.forEach((s, i) => {
        if (s.done)
          rows.push([
            isoDate(w.startedAt),
            w.dayName,
            exerciseOf(e.exerciseId, data.custom).name,
            i + 1,
            s.weight,
            s.reps,
            e.bwOn ? 'yes' : 'no',
            e.bwOn ? w.bodyWeight : '',
          ])
      })
    if (w.cardio.done)
      rows.push([
        isoDate(w.startedAt),
        w.dayName,
        `Treadmill (incline ${w.cardio.incline}, speed ${w.cardio.speed})`,
        1,
        '',
        (w.cardio.minutes ?? 0) * 60,
        'no',
        '',
      ])
  }
  return rows.map((r) => r.map(cell).join(',')).join('\r\n')
}

export function bodyCsv(data: Data, user: UserId): string {
  const rows: unknown[][] = [['date', ...MEASURES.map((m) => `${m.key}_${m.unit}`)]]
  for (const b of data.body.filter((b) => b.userId === user).sort((a, b) => a.date.localeCompare(b.date)))
    rows.push([b.date, ...MEASURES.map((m) => b[m.key])])
  return rows.map((r) => r.map(cell).join(',')).join('\r\n')
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function parseBackup(text: string): Data {
  const d = JSON.parse(text)
  if (!d?.profiles?.wissam || !d.profiles.joudi || !Array.isArray(d.workouts) || !Array.isArray(d.body))
    throw new Error('Not a backup of this app')
  return {
    profiles: d.profiles,
    workouts: d.workouts,
    active: d.active ?? {},
    body: d.body,
    notes: d.notes ?? { wissam: {}, joudi: {} },
    custom: d.custom ?? {},
  }
}
