import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../lib/store'
import { clock } from '../lib/dates'
import { chime } from '../lib/sound'
import { useGlidingBar } from '../lib/useSmooth'
import { useNow } from './ui'

export default function RestTimer() {
  const rest = useStore((s) => s.rest)
  return <AnimatePresence>{rest && <Pill key="rest" endsAt={rest.endsAt} total={rest.total} />}</AnimatePresence>
}

function Pill({ endsAt, total }: { endsAt: number; total: number }) {
  const now = useNow(100)
  const addRest = useStore((s) => s.addRest)
  const stopRest = useStore((s) => s.stopRest)
  const left = Math.max(0, (endsAt - now) / 1000)
  const bar = useGlidingBar(left / total, 0, left * 1000, endsAt)

  useEffect(() => {
    if (left > 0) return
    // Only chime if the rest has just ended, not when reopening hours later.
    if (Date.now() - endsAt < 3000) chime()
    stopRest()
  }, [left, endsAt, stopRest])

  return (
    <motion.div
      className="rest"
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 80, opacity: 0 }}
    >
      <div ref={bar} className="rest-bar" style={{ transform: `scaleX(${left / total})` }} />
      <span>
        Rest <strong>{clock(Math.ceil(left))}</strong>
      </span>
      <button onClick={() => addRest(15)}>+15s</button>
      <button onClick={stopRest}>Skip</button>
    </motion.div>
  )
}
