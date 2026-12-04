import { useEffect, useRef } from 'react'

/**
 * A progress bar that glides for the whole countdown instead of stepping with each tick.
 * Runs as a transform animation, which phones can draw without re-laying out the page.
 */
export function useGlidingBar(from: number, to: number, milliseconds: number, key: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const animation = ref.current?.animate([{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], {
      duration: Math.max(0, milliseconds),
      easing: 'linear',
      fill: 'forwards',
    })
    return () => animation?.cancel()
    // from and milliseconds drift every render; only a new countdown (key) restarts the bar.
  }, [key])
  return ref
}
