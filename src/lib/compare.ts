export interface Thing {
  id: string
  emoji: string
  one: string
  many: string
  /** Rounded fun values, not exact science. */
  kg: number
}

export const THINGS: Thing[] = [
  { id: 'elephant', emoji: '🐘', one: 'elephant', many: 'elephants', kg: 5000 },
  { id: 'truck', emoji: '🚚', one: 'delivery truck', many: 'delivery trucks', kg: 3500 },
  { id: 'car', emoji: '🚗', one: 'small car', many: 'small cars', kg: 1200 },
  { id: 'cow', emoji: '🐄', one: 'cow', many: 'cows', kg: 700 },
  { id: 'piano', emoji: '🎹', one: 'grand piano', many: 'grand pianos', kg: 450 },
  { id: 'driver', emoji: '🛵', one: 'Totters delivery driver', many: 'Totters delivery drivers', kg: 75 },
  { id: 'dog', emoji: '🐕', one: 'dog', many: 'dogs', kg: 30 },
  { id: 'cat', emoji: '🐈', one: 'cat', many: 'cats', kg: 4.5 },
]

export interface Part {
  thing: Thing
  count: number
}

/** Breaks a weight into up to three kinds of things, e.g. 2 elephants, 1 cow and a dog. */
export function mix(total: number, variant = 0): Part[] {
  // Each variant starts from a different big thing so the joke changes between workouts.
  const big = THINGS.filter((t) => t.kg <= total && t.kg >= 75)
  const start = big.length ? THINGS.indexOf(big[variant % Math.min(big.length, 3)]) : THINGS.length - 2
  const parts: Part[] = []
  let left = total
  for (const thing of THINGS.slice(Math.max(0, start))) {
    if (parts.length === 3) break
    const count = Math.floor(left / thing.kg)
    if (count < 1) continue
    parts.push({ thing, count })
    left -= count * thing.kg
  }
  return parts
}

export function describe(parts: Part[]): string {
  const words = parts.map(({ thing, count }) => (count === 1 ? `a ${thing.one}` : `${count} ${thing.many}`))
  if (words.length < 2) return words[0] ?? ''
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

/** "or 3.2 delivery trucks" style alternatives. */
export function alternatives(total: number): { thing: Thing; amount: string }[] {
  return ['truck', 'elephant', 'driver', 'dog']
    .map((id) => THINGS.find((t) => t.id === id)!)
    .filter((t) => total / t.kg >= 0.5)
    .map((thing) => {
      const n = total / thing.kg
      return { thing, amount: n >= 10 ? Math.round(n).toLocaleString('en-US') : (Math.round(n * 10) / 10).toString() }
    })
}
