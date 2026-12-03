import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import { useNow } from '../components/ui'
import { LOCK_MS, MAX_TRIES, MIN_PASSWORD } from '../lib/auth'
import { useStore } from '../lib/store'

const LOCK_KEY = 'login-lock'
const WRONG = 'Wrong username or password.'

function readLock(): { tries: number; until: number } {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY) ?? '') as { tries: number; until: number }
  } catch {
    return { tries: 0, until: 0 }
  }
}

export default function Login() {
  const profiles = useStore((s) => s.profiles)
  const signIn = useStore((s) => s.signIn)
  const setPassword = useStore((s) => s.setPassword)
  const [username, setUsername] = useState('')
  const [password, setValue] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const shake = useAnimationControls()
  const now = useNow(500)
  const wait = Math.ceil((readLock().until - now) / 1000)

  const user = Object.values(profiles).find((p) => p.name.toLowerCase() === username.trim().toLowerCase())
  /** The first sign-in of an account chooses its password. */
  const creating = !!user && !user.pass

  const fail = (message: string) => {
    setError(message)
    void shake.start({ x: [0, -12, 10, -7, 5, 0], transition: { duration: 0.4 } })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (wait > 0) return
    if (user && creating) {
      if (password.length < MIN_PASSWORD) return fail(`Use at least ${MIN_PASSWORD} characters.`)
      if (password !== again) return fail('The two passwords do not match.')
      return setPassword(user.id, password)
    }
    if (user && signIn(user.id, password)) return localStorage.removeItem(LOCK_KEY)
    const tries = readLock().tries + 1
    const locked = tries >= MAX_TRIES
    localStorage.setItem(LOCK_KEY, JSON.stringify({ tries: locked ? 0 : tries, until: locked ? Date.now() + LOCK_MS : 0 }))
    setValue('')
    fail(locked ? 'Too many tries.' : WRONG)
  }

  return (
    <div className="login">
      <ThemeToggle className="login-theme" />
      <motion.div className="logo" initial={{ scale: 0.6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', damping: 12 }}>
        <motion.span animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}>
          <Icon name="workout" size={54} />
        </motion.span>
        <h1>
          <Logo />
        </h1>
        <p>Log it. Beat it.</p>
      </motion.div>

      <motion.form className="password" onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <motion.div animate={shake}>
          <h2>Sign in</h2>
          <input
            className="text"
            aria-label="Username"
            placeholder="Username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value)
              setError('')
            }}
          />
          <input
            className="text"
            type="password"
            aria-label="Password"
            placeholder={creating ? 'Choose a password' : 'Password'}
            autoComplete={creating ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setValue(e.target.value)}
          />
          <AnimatePresence initial={false}>
            {creating && (
              <motion.div className="reveal" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                <input
                  className="text"
                  type="password"
                  aria-label="Repeat password"
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  value={again}
                  onChange={(e) => setAgain(e.target.value)}
                />
                <p className="muted small">First time here: this becomes your password ({MIN_PASSWORD}+ characters).</p>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="error" role="alert">
            {wait > 0 ? `Locked. Try again in ${wait}s.` : error}
          </p>
          <button className="btn primary wide" disabled={wait > 0 || !username.trim() || !password}>
            {creating ? 'Create password and start' : "Let's go"}
          </button>
        </motion.div>
      </motion.form>
    </div>
  )
}
