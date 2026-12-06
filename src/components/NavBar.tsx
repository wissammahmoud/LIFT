import { useCallback, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import Icon from './Icon'
import { Sheet } from './ui'
import { openNow } from '../lib/foodUi'
import { useStore } from '../lib/store'

const TABS = [
  { to: '/', icon: 'home', label: 'Today', match: ['/'] },
  { to: '/workout', icon: 'workout', label: 'Workout', match: ['/workout', '/session', '/finish'] },
  { to: '/food', icon: 'food', label: 'Food', match: ['/food'] },
]

const MORE = [
  { to: '/progress', icon: 'progress', label: 'Progress', text: 'Charts, records and history' },
  { to: '/body', icon: 'body', label: 'Body', text: 'Weight and measurements' },
  { to: '/partner', icon: 'partner', label: 'Partner', text: 'Compare your week' },
  { to: '/settings', icon: 'settings', label: 'Settings', text: 'Account, theme and backups' },
]
const MORE_PAGES = ['/progress', '/exercise', '/history', '/body', '/partner', '/settings']

export default function NavBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const running = useStore((s) => !!(s.currentUser && s.active[s.currentUser]))
  const root = '/' + (pathname.split('/')[1] ?? '')
  const [sheet, setSheet] = useState<'add' | 'more' | null>(null)
  const close = useCallback(() => setSheet(null), [])
  const workout = running ? '/session' : '/workout'

  const pill = <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', damping: 28, stiffness: 380 }} />
  const icon = (name: string, on: boolean, dot = false) => (
    <motion.span className="nav-icon" animate={{ y: on ? -2 : 0, scale: on ? 1.12 : 1 }}>
      <Icon name={name} />
      {dot && <i className="live-dot" />}
    </motion.span>
  )
  const tab = (t: (typeof TABS)[number]) => {
    const on = t.match.includes(root)
    const live = t.to === '/workout' && running
    return (
      <NavLink key={t.to} to={live ? '/session' : t.to} className={on ? 'on' : ''}>
        {on && pill}
        {icon(t.icon, on, live)}
        <span>{t.label}</span>
      </NavLink>
    )
  }

  const choose = (act: () => void) => () => {
    setSheet(null)
    act()
  }
  const more = MORE_PAGES.includes(root)

  return (
    <>
      <nav className="nav">
        {tab(TABS[0])}
        {tab(TABS[1])}
        <motion.button className="nav-add" whileTap={{ scale: 0.88 }} onClick={() => setSheet('add')} aria-label="Add">
          <Icon name="plus" size={28} />
        </motion.button>
        {tab(TABS[2])}
        <button className={more ? 'on' : ''} onClick={() => setSheet('more')}>
          {more && pill}
          {icon('more', more)}
          <span>More</span>
        </button>
      </nav>

      <Sheet open={sheet === 'add'} onClose={close} title="Add">
        <div className="add-grid">
          {[
            { icon: 'barcode', label: 'Scan barcode', act: () => openNow('scan') },
            { icon: 'search', label: 'Add food', act: () => openNow('add') },
            { icon: 'bolt', label: 'Quick add', act: () => openNow('quick') },
            { icon: 'workout', label: running ? 'Resume workout' : 'Start workout', act: () => navigate(workout) },
            { icon: 'body', label: 'Log weight', act: () => navigate('/body') },
          ].map((a, i) => (
            <motion.button
              key={a.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.03 * i }}
              whileTap={{ scale: 0.94 }}
              onClick={choose(a.act)}
            >
              <Icon name={a.icon} size={26} />
              {a.label}
            </motion.button>
          ))}
        </div>
      </Sheet>

      <Sheet open={sheet === 'more'} onClose={close} title="More">
        {MORE.map((m) => (
          <button key={m.to} className="row more-row" onClick={choose(() => navigate(m.to))}>
            <Icon name={m.icon} />
            <span>
              <strong>{m.label}</strong>
              <small>{m.text}</small>
            </span>
            <Icon name="next" />
          </button>
        ))}
      </Sheet>
    </>
  )
}
