import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { beep, chime } from '../lib/sound'

const GET_READY = 3
const SWITCH = 7
const RADIUS = 110
const LENGTH = 2 * Math.PI * RADIUS

interface Phase {
  label: string
  seconds: number
  hold: boolean
}

/** Full-screen plank countdown. Side exercises run both sides with a pause to switch. */
export default function HoldTimer({
  name,
  seconds,
  sides,
  onDone,
  onCancel,
}: {
  name: string
  seconds: number
  sides: boolean
  /** Seconds actually held (per side). */
  onDone: (held: number) => void
  onCancel: () => void
}) {
  const [phases] = useState<Phase[]>(() => [
    { label: 'Get ready', seconds: GET_READY, hold: false },
    ...(sides
      ? [
          { label: 'Left side', seconds, hold: true },
          { label: 'Switch sides', seconds: SWITCH, hold: false },
          { label: 'Right side', seconds, hold: true },
        ]
      : [{ label: 'Hold', seconds, hold: true }]),
  ])
  // The phase and the moment it began change together, so a new phase never sees an old start time.
  const [step, setStep] = useState(() => ({ index: 0, startedAt: performance.now() }))
  const phase = phases[step.index]
  const [shown, setShown] = useState({ index: 0, left: GET_READY })
  const left = shown.index === step.index ? shown.left : phase.seconds
  const ring = useRef<SVGCircleElement>(null)
  const finished = useRef(false)
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    // Keep the screen awake while holding.
    let lock: WakeLockSentinel | undefined
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => void lock?.release()
  }, [])

  useEffect(() => {
    let frame = 0
    // Draws the ring on every screen refresh; React only re-renders when the number changes.
    const draw = () => {
      const remaining = Math.max(0, phase.seconds - (performance.now() - step.startedAt) / 1000)
      if (ring.current) ring.current.style.strokeDashoffset = String(LENGTH * (1 - remaining / phase.seconds))
      const whole = Math.ceil(remaining)
      setShown((s) => (s.index === step.index && s.left === whole ? s : { index: step.index, left: whole }))
      if (remaining > 0) frame = requestAnimationFrame(draw)
    }
    draw()
    // The phase ends on a timer, so it still advances if the browser pauses drawing.
    const end = setTimeout(
      () => {
        if (finished.current) return
        if (step.index === phases.length - 1) {
          finished.current = true
          chime()
          done.current(seconds)
        } else {
          beep(phase.hold ? 520 : 880, 0.25)
          setStep({ index: step.index + 1, startedAt: performance.now() })
        }
      },
      phase.seconds * 1000 - (performance.now() - step.startedAt),
    )
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(end)
    }
  }, [step, phase, phases, seconds])

  const stop = () => {
    // Stopping early logs what was held; on the second side that is the shorter of the two.
    const held = phase.hold ? Math.floor(Math.min(seconds, (performance.now() - step.startedAt) / 1000)) : 0
    if (held < 1) return onCancel()
    finished.current = true
    onDone(held)
  }

  return createPortal(
    <motion.div className="hold" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h2>{name}</h2>
      <p className={phase.hold ? 'hold-phase on' : 'hold-phase'}>{phase.label}</p>
      <div className="hold-ring">
        <svg viewBox="0 0 260 260">
          <circle cx="130" cy="130" r={RADIUS} className="track" />
          <circle ref={ring} cx="130" cy="130" r={RADIUS} className="fill" strokeDasharray={LENGTH} transform="rotate(-90 130 130)" />
        </svg>
        <motion.strong key={`${step.index}-${left}`} initial={{ scale: 1.08, opacity: 0.55 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
          {left}
        </motion.strong>
      </div>
      <button className="btn primary wide" onClick={stop}>
        {phase.hold ? 'Stop and log' : 'Cancel'}
      </button>
      {phase.hold && (
        <button className="btn ghost wide" onClick={onCancel}>
          Cancel without logging
        </button>
      )}
    </motion.div>,
    document.body,
  )
}
