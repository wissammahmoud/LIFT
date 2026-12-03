import { useEffect, useId, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react'
import Icon from './Icon'

export function Header({ title, sub, back, right }: { title: string; sub?: string; back?: boolean; right?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="header">
      {back && (
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <Icon name="back" />
        </button>
      )}
      <div className="header-title">
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {right}
    </header>
  )
}

export function Card({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.section
      className={'card ' + className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3, ease: 'easeOut' }}
    >
      {children}
    </motion.section>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  const id = useId()
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}>
          {o.value === value && <motion.span layoutId={id} className="segmented-pill" />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/** Bottom sheet used for tips, menus and confirmations. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-head">
              <h2>{title}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <div className="sheet-body">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function Confirm({
  open,
  title,
  text,
  action,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  text: string
  action: string
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="muted">{text}</p>
      <button
        className="btn primary wide"
        onClick={() => {
          onClose()
          onConfirm()
        }}
      >
        {action}
      </button>
      <button className="btn ghost wide" onClick={onClose}>
        Cancel
      </button>
    </Sheet>
  )
}

/** Number input that tolerates half-typed values like "22." and empty fields. */
export function NumberInput({
  value,
  onChange,
  label,
  placeholder,
  className = '',
}: {
  value: number | null
  onChange: (v: number | null) => void
  label: string
  placeholder?: string
  className?: string
}) {
  const [text, setText] = useState(value == null ? '' : String(value))
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (!editing) setText(value == null ? '' : String(value))
  }, [value, editing])
  return (
    <input
      className={'num ' + className}
      inputMode="decimal"
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => {
        setEditing(true)
        e.target.select()
      }}
      onBlur={() => setEditing(false)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      onChange={(e) => {
        const t = e.target.value.replace(',', '.')
        if (!/^\d{0,4}(\.\d{0,2})?$/.test(t)) return
        setText(t)
        onChange(t === '' || t === '.' ? null : Number(t))
      }}
    />
  )
}

export function Stepper({
  label,
  hint,
  value,
  step,
  start,
  onChange,
}: {
  label: string
  hint?: string
  value: number | null
  step: number
  /** Value the buttons begin from while the field is empty. */
  start: number
  onChange: (v: number | null) => void
}) {
  const bump = (d: number) => onChange(value == null ? start : Math.max(0, Math.round((value + d) * 10) / 10))
  return (
    <div className="stepper">
      <div className="stepper-label">
        {label}
        {hint && <small>{hint}</small>}
      </div>
      <div className="stepper-row">
        <button onClick={() => bump(-step)} aria-label={`Less ${label}`}>
          −
        </button>
        <NumberInput value={value} onChange={onChange} label={label} placeholder="—" />
        <button onClick={() => bump(step)} aria-label={`More ${label}`}>
          +
        </button>
      </div>
    </div>
  )
}

export function CountUp({ value, duration = 1.1 }: { value: number; duration?: number }) {
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? value : 0)
  useEffect(() => {
    if (reduce) {
      setShown(value)
      return
    }
    const controls = animate(0, value, { duration, ease: 'easeOut', onUpdate: setShown })
    return () => controls.stop()
  }, [value, duration, reduce])
  return <>{Math.round(shown).toLocaleString('en-US')}</>
}

export function Stat({ label, value, delta, unit }: { label: string; value: ReactNode; delta?: number; unit?: string }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>
        {value}
        {unit && <em> {unit}</em>}
      </strong>
      {delta !== undefined && (
        <small className={delta > 0 ? 'up' : delta < 0 ? 'down' : ''}>
          {delta > 0 ? '▲ +' : delta < 0 ? '▼ −' : '= '}
          {Math.abs(Math.round(delta)).toLocaleString('en-US')}
        </small>
      )}
    </div>
  )
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(t)
  }, [interval])
  return now
}
