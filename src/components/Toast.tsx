import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import Burst from './Burst'
import { useFoodUi } from '../lib/foodUi'

/** A short message about what was just logged, with a way back. */
export default function Toast() {
  const toast = useFoodUi((s) => s.toast)
  const hush = useFoodUi((s) => s.hush)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(hush, toast.celebrate ? 6000 : 4000)
    return () => clearTimeout(t)
  }, [toast])

  return createPortal(
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          className={toast.celebrate ? 'toast celebrate' : 'toast'}
          role="status"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12 }}
        >
          <span>
            {toast.celebrate && '🎉 '}
            {toast.text}
          </span>
          {toast.undo && (
            <button
              onClick={() => {
                toast.undo!()
                hush()
              }}
            >
              Undo
            </button>
          )}
          {toast.celebrate && <Burst count={28} spread={150} />}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
