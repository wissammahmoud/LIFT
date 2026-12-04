import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import Icon from './Icon'
import { useStore } from '../lib/store'

const TABS = [
  { to: '/', icon: 'home', label: 'Home', match: ['/', '/settings', '/food'] },
  { to: '/workout', icon: 'workout', label: 'Workout', match: ['/workout', '/session', '/finish'] },
  { to: '/progress', icon: 'progress', label: 'Progress', match: ['/progress', '/exercise', '/history'] },
  { to: '/body', icon: 'body', label: 'Body', match: ['/body'] },
  { to: '/partner', icon: 'partner', label: 'Partner', match: ['/partner'] },
]

export default function NavBar() {
  const { pathname } = useLocation()
  const running = useStore((s) => !!(s.currentUser && s.active[s.currentUser]))
  const root = '/' + (pathname.split('/')[1] ?? '')
  return (
    <nav className="nav">
      {TABS.map((t) => {
        const on = t.match.includes(root)
        const to = t.to === '/workout' && running ? '/session' : t.to
        return (
          <NavLink key={t.to} to={to} className={on ? 'on' : ''}>
            {on && <motion.span layoutId="nav-pill" className="nav-pill" transition={{ type: 'spring', damping: 28, stiffness: 380 }} />}
            <motion.span className="nav-icon" animate={{ y: on ? -2 : 0, scale: on ? 1.12 : 1 }}>
              <Icon name={t.icon} />
              {t.to === '/workout' && running && <i className="live-dot" />}
            </motion.span>
            <span>{t.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
