let context: AudioContext | null = null

/** Must first be called from a tap, otherwise phones keep audio muted. */
export function unlockSound() {
  try {
    context ??= new AudioContext()
    void context.resume()
  } catch {
    context = null
  }
}

export function beep(frequency = 880, seconds = 0.15, delay = 0) {
  if (!context) return
  const osc = context.createOscillator()
  const gain = context.createGain()
  const at = context.currentTime + delay
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(0.2, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds)
  osc.connect(gain).connect(context.destination)
  osc.start(at)
  osc.stop(at + seconds)
}

export function chime() {
  beep(660, 0.15)
  beep(990, 0.25, 0.18)
  navigator.vibrate?.([120, 60, 180])
}
