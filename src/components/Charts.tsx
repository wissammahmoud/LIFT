import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { motion } from 'motion/react'

export interface Series {
  name: string
  color: string
  /** One value per x position; null leaves a gap. */
  values: (number | null)[]
}

const HEIGHT = 190
const PAD = { left: 40, right: 14, top: 12, bottom: 24 }

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(320)
  useEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}

/** Round axis limits and steps (1, 2, 2.5, 5 x 10^n). */
function scale(lo: number, hi: number) {
  if (hi === lo) {
    hi += 1
    lo = Math.max(0, lo - 1)
  }
  const raw = (hi - lo) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!
  const min = Math.floor(lo / step) * step
  const max = Math.ceil(hi / step) * step
  const ticks: number[] = []
  for (let t = min; t <= max + step / 2; t += step) ticks.push(Math.round(t * 100) / 100)
  return { min, max, ticks }
}

const compact = (n: number) => (Math.abs(n) >= 10000 ? `${Math.round(n / 100) / 10}K` : n.toLocaleString('en-US'))

function pickLabels(count: number, width: number) {
  const room = Math.max(2, Math.floor(width / 58))
  const every = Math.max(1, Math.ceil(count / room))
  return (i: number) => (count - 1 - i) % every === 0
}

function Axis({ ticks, y, width }: { ticks: number[]; y: (v: number) => number; width: number }) {
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
          <text x={PAD.left - 7} y={y(t) + 4} textAnchor="end" className="tick">
            {compact(t)}
          </text>
        </g>
      ))}
    </g>
  )
}

function Tooltip({ x, width, title, rows }: { x: number; width: number; title: string; rows: { color: string; name: string; value: string }[] }) {
  return (
    <div className="tooltip" style={x > width / 2 ? { right: width - x + 10 } : { left: x + 10 }}>
      <b>{title}</b>
      {rows.map((r) => (
        <span key={r.name}>
          <i style={{ background: r.color }} />
          {r.name}: {r.value}
        </span>
      ))}
    </div>
  )
}

export function LineChart({ labels, series, unit, zero = false }: { labels: string[]; series: Series[]; unit: string; zero?: boolean }) {
  const { ref, width } = useWidth()
  const [hover, setHover] = useState<number | null>(null)
  const all = series.flatMap((s) => s.values).filter((v): v is number => v != null)
  if (!all.length) return <p className="muted center chart-empty">Nothing to chart yet.</p>

  const { min, max, ticks } = scale(zero ? 0 : Math.min(...all), Math.max(...all))
  const inner = width - PAD.left - PAD.right
  const x = (i: number) => PAD.left + (labels.length > 1 ? (i / (labels.length - 1)) * (inner - 8) + 4 : inner / 2)
  const y = (v: number) => PAD.top + (1 - (v - min) / (max - min)) * (HEIGHT - PAD.top - PAD.bottom)
  const show = pickLabels(labels.length, inner)

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    const i = labels.length > 1 ? Math.round(((px - PAD.left - 4) / (inner - 8)) * (labels.length - 1)) : 0
    setHover(Math.max(0, Math.min(labels.length - 1, i)))
  }

  return (
    <div className="chart" ref={ref}>
      {series.length > 1 && (
        <div className="legend">
          {series.map((s) => (
            <span key={s.name}>
              <i style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div className="plot">
        <svg width={width} height={HEIGHT} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)}>
          <Axis ticks={ticks} y={y} width={width} />
          {labels.map(
            (l, i) =>
              show(i) && (
                <text key={i} x={x(i)} y={HEIGHT - 7} textAnchor={i === labels.length - 1 && labels.length > 1 ? 'end' : 'middle'} className="tick">
                  {l}
                </text>
              ),
          )}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={HEIGHT - PAD.bottom} className="crosshair" />}
          {series.map((s) => {
            const points = s.values.map((v, i) => (v == null ? null : [x(i), y(v)])).filter((p): p is number[] => !!p)
            const d = points.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join('')
            const last = points[points.length - 1]
            return (
              <g key={s.name}>
                <motion.path
                  key={d}
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, ease: 'easeInOut' }}
                />
                {last && <circle cx={last[0]} cy={last[1]} r={4.5} fill={s.color} className="dot" />}
                {hover != null && s.values[hover] != null && (
                  <circle cx={x(hover)} cy={y(s.values[hover]!)} r={5} fill={s.color} className="dot" />
                )}
              </g>
            )
          })}
        </svg>
        {hover != null && (
          <Tooltip
            x={x(hover)}
            width={width}
            title={labels[hover]}
            rows={series.map((s) => ({
              color: s.color,
              name: s.name,
              value: s.values[hover] == null ? '–' : `${s.values[hover]!.toLocaleString('en-US')} ${unit}`,
            }))}
          />
        )}
      </div>
    </div>
  )
}

export function BarChart({ labels, values, name, unit }: { labels: string[]; values: number[]; name: string; unit: string }) {
  const { ref, width } = useWidth()
  const [hover, setHover] = useState<number | null>(null)
  const { max, ticks } = scale(0, Math.max(1, ...values))
  const inner = width - PAD.left - PAD.right
  const slot = inner / labels.length
  const bar = Math.min(24, slot - 4)
  const base = HEIGHT - PAD.bottom
  const y = (v: number) => PAD.top + (1 - v / max) * (base - PAD.top)
  const show = pickLabels(labels.length, inner)

  return (
    <div className="chart" ref={ref}>
      <div className="plot">
        <svg width={width} height={HEIGHT} onPointerLeave={() => setHover(null)}>
          <Axis ticks={ticks} y={y} width={width} />
          {values.map((v, i) => {
            const left = PAD.left + slot * i + (slot - bar) / 2
            const h = base - y(v)
            const r = Math.min(4, h)
            return (
              <g key={i} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={base - PAD.top} fill="transparent" />
                {v > 0 && (
                  <motion.path
                    d={`M${left},${base}v${-(h - r)}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}v${h - r}z`}
                    className={`bar ${i === values.length - 1 ? 'current' : ''} ${hover === i ? 'hover' : ''}`}
                    style={{ transformOrigin: `0 ${base}px` }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ delay: i * 0.05, type: 'spring', damping: 18 }}
                  />
                )}
                {show(i) && (
                  <text x={left + bar / 2} y={HEIGHT - 7} textAnchor="middle" className="tick">
                    {labels[i]}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {hover != null && (
          <Tooltip
            x={PAD.left + slot * (hover + 0.5)}
            width={width}
            title={labels[hover]}
            rows={[{ color: 'var(--accent-chart)', name, value: `${Math.round(values[hover]).toLocaleString('en-US')} ${unit}` }]}
          />
        )}
      </div>
    </div>
  )
}
