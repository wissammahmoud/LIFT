import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { beep, chime } from '../lib/sound'
import { useNow } from './ui'

const GET_READY = 3
const SWITCH = 7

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
  const [index, setIndex] = useState(0)
  const [startedAt, setStartedAt] = useState(Date.now())
  const finished = useRef(false)
  const now = useNow(100)
  const phase = phases[index]
  const elapsed = Math.max(0, (now - startedAt) / 1000)
  const left = Math.max(0, phase.seconds - elapsed)

  useEffect(() => {
    // Keep the screen awake while holding.
    let lock: WakeLockSentinel | undefined
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => void lock?.release()
  }, [])

  useEffect(() => {
    if (left > 0 || finished.current) return
    if (index === phases.length - 1) {
      finished.current = true
      chime()
      onDone(seconds)
    } else {
      beep(phase.hold ? 520 : 880, 0.25)
      setIndex(index + 1)
      setStartedAt(Date.now())
    }
  }, [left, index, phase, phases, seconds, onDone])

  const stop = () => {
    // Stopping early logs what was held; on the second side that is the shorter of the two.
    const held = phase.hold ? Math.floor(Math.min(seconds, elapsed)) : 0
    if (held < 1) return onCancel()
    finished.current = true
    onDone(held)
  }

  const radius = 110
  const length = 2 * Math.PI * radius

  return createPortal(
    <motion.div className="hold" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h2>{name}</h2>
      <p className={phase.hold ? 'hold-phase on' : 'hold-phase'}>{phase.label}</p>
      <div className="hold-ring">
        <svg viewBox="0 0 260 260">
          <circle cx="130" cy="130" r={radius} className="track" />
          <circle
            cx="130"
            cy="130"
            r={radius}
            className="fill"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - left / phase.seconds)}
            transform="rotate(-90 130 130)"
          />
        </svg>
        <motion.strong key={Math.ceil(left)} initial={{ scale: 1.15 }} animate={{ scale: 1 }}>
          {Math.ceil(left)}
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
