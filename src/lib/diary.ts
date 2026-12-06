/** What the food log says about habits: recent and usual foods, portions, repeated meals and goals. */
import { totals, type Entry, type Food, type Meal } from './food'

/** The weight logged last time for this food, otherwise one serving, otherwise 100 g. */
export function usualGrams(log: Entry[], food: Food): number {
  for (let i = log.length - 1; i >= 0; i--) if (log[i].food.id === food.id) return log[i].grams
  return food.serving ?? 100
}

/** Each logged food once, latest first. Quick additions are one-offs, so they are left out. */
export function recentFoods(log: Entry[], limit = 30): Food[] {
  const found = new Map<string, Food>()
  for (let i = log.length - 1; i >= 0 && found.size < limit; i--) {
    const { food } = log[i]
    if (!food.quick && !found.has(food.id)) found.set(food.id, food)
  }
  return [...found.values()]
}

/** Foods logged more than once, most often first. */
export function frequentFoods(log: Entry[], limit = 30): Food[] {
  const times = new Map<string, number>()
  for (const e of log) times.set(e.food.id, (times.get(e.food.id) ?? 0) + 1)
  return recentFoods(log, Infinity)
    .filter((f) => times.get(f.id)! > 1)
    .sort((a, b) => times.get(b.id)! - times.get(a.id)!)
    .slice(0, limit)
}

export const mealEntries = (log: Entry[], date: string, meal: Meal) => log.filter((e) => e.date === date && e.meal === meal)

/** True when these additions take the day's protein from under the target to reaching it. */
export function reachesProtein(log: Entry[], added: Entry[], date: string, target?: number): boolean {
  if (!target) return false
  const before = totals(log.filter((e) => e.date === date)).sum.protein
  return before < target && before + totals(added.filter((e) => e.date === date)).sum.protein >= target
}
