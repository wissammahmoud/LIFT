import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'dark' | 'light'

/** Kept per device and outside the main store so it applies before anything loads (see index.html). */
const KEY = 'theme'
const listeners = new Set<() => void>()

const current = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f2f3f6' : '#111216')
  localStorage.setItem(KEY, theme)
  listeners.forEach((l) => l())
}

/** Switches theme, revealing the new colours in a circle from the tapped point where supported. */
export function setTheme(theme: Theme, from?: { x: number; y: number }) {
  if (theme === current()) return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!from || still || !document.startViewTransition) return apply(theme)
  const radius = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y))
  const transition = document.startViewTransition(() => flushSync(() => apply(theme)))
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${from.x}px ${from.y}px)`, `circle(${radius}px at ${from.x}px ${from.y}px)`] },
        { duration: 450, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
}

export function useTheme(): Theme {
  return useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, current)
}
