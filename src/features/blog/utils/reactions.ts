import { CHIPS, type Chip, type Reaction } from '../types'

export interface ReactionSummary {
  counts: Record<Chip, number>
  total: number
  /** La ficha que he puesto yo, si he puesto alguna */
  mine: Chip | null
}

/** Cuántas fichas de cada tipo tiene una cosa ('post' o un comentario) y cuál es la mía */
export function summarize(
  reactions: readonly Reaction[],
  target: string,
  uid: string | undefined,
): ReactionSummary {
  const counts = Object.fromEntries(CHIPS.map((c) => [c, 0])) as Record<Chip, number>
  let mine: Chip | null = null
  let total = 0
  for (const r of reactions) {
    if (r.target !== target) continue
    counts[r.chip] += 1
    total += 1
    if (r.uid === uid) mine = r.chip
  }
  return { counts, total, mine }
}

/** Id del documento de mi reacción (las reglas lo exigen así) */
export function reactionId(uid: string, target: string): string {
  return target === 'post' ? uid : `${uid}_${target}`
}
