import type { MouseEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Icon from './Icon'
import { setTheme, useTheme } from '../lib/theme'

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setTheme(next, { x: box.left + box.width / 2, y: box.top + box.height / 2 })
  }
  return (
    <button className={'icon-btn theme-toggle ' + className} onClick={toggle} aria-label={`Switch to ${next} mode`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={theme} initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} exit={{ rotate: 90, scale: 0 }} transition={{ duration: 0.18 }}>
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
