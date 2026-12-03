import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../lib/store'
import { clock } from '../lib/dates'
import { chime } from '../lib/sound'
import { useNow } from './ui'

export default function RestTimer() {
  const rest = useStore((s) => s.rest)
  return <AnimatePresence>{rest && <Pill key="rest" endsAt={rest.endsAt} total={rest.total} />}</AnimatePresence>
}

function Pill({ endsAt, total }: { endsAt: number; total: number }) {
  const now = useNow(250)
  const addRest = useStore((s) => s.addRest)
  const stopRest = useStore((s) => s.stopRest)
  const left = Math.max(0, (endsAt - now) / 1000)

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
      <div className="rest-bar" style={{ width: `${(left / total) * 100}%` }} />
      <span>
        Rest <strong>{clock(Math.ceil(left))}</strong>
      </span>
      <button onClick={() => addRest(15)}>+15s</button>
      <button onClick={stopRest}>Skip</button>
    </motion.div>
  )
}
