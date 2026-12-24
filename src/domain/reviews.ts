import type { Review } from './types'

/** Sous ce seuil, ni moyenne ni classement : un ou deux avis ne disent rien de fiable. */
export const MIN_REVIEWS = 5

export interface AgentScore {
  count: number
  /** null tant que le seuil n'est pas atteint. */
  average: { clarity: number; respect: number; promises: number; overall: number } | null
}

export function scoreAgent(reviews: Review[]): AgentScore {
  const kept = reviews.filter((r) => !r.removed)
  if (kept.length < MIN_REVIEWS) return { count: kept.length, average: null }
  const mean = (pick: (r: Review) => number) => kept.reduce((s, r) => s + pick(r), 0) / kept.length
  const clarity = mean((r) => r.clarity)
  const respect = mean((r) => r.respect)
  const promises = mean((r) => r.promises)
  return { count: kept.length, average: { clarity, respect, promises, overall: (clarity + respect + promises) / 3 } }
}
