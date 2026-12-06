import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import Icon from './Icon'

/** A full-screen layer that slides in over the page. */
export function Screen({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div
      className={'screen ' + className}
      role="dialog"
      aria-modal="true"
      initial={{ y: '8%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '8%', opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function ScreenPage({
  title,
  onBack,
  right,
  footer,
  children,
}: {
  title: ReactNode
  onBack: () => void
  right?: ReactNode
  footer?: ReactNode
  children: ReactNode
}) {
  return (
    <Screen>
      <header className="screen-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
        <h2>{title}</h2>
        {right ?? <span className="icon-btn" />}
      </header>
      <div className="screen-body">{children}</div>
      {footer && <footer className="screen-foot">{footer}</footer>}
    </Screen>
  )
}
