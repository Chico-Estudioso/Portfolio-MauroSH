/**
 * Cuentas de actividad del blog (lógica pura, sin Firebase). Las funciones de `actividad.ts`
 * las aplican en `profiles/{uid}.stats`, que ningún cliente puede escribir: así los niveles y
 * medallas no se pueden trucar.
 */

export const STAT_FIELDS = [
  'posts',
  'reviews',
  'threads',
  'comments',
  'reactionsGiven',
  'reactionsReceived',
] as const
export type StatField = (typeof STAT_FIELDS)[number]

export interface Delta {
  uid: string
  field: StatField
  by: number
}

const FIELD_FOR_KIND: Record<string, StatField> = {
  post: 'posts',
  review: 'reviews',
  thread: 'threads',
}

/** Lo que aporta un post a su autor: solo cuenta si está publicado */
function contribution(post: Record<string, unknown> | undefined): Delta | null {
  if (!post || post.status !== 'published' || typeof post.authorId !== 'string') return null
  const field = typeof post.kind === 'string' ? FIELD_FOR_KIND[post.kind] : 'posts'
  if (!field) return null
  return { uid: post.authorId, field, by: 1 }
}

/** Junta los cambios del mismo usuario y campo, y quita los que se anulan */
export function merge(deltas: Delta[]): Delta[] {
  const map = new Map<string, Delta>()
  for (const d of deltas) {
    const key = `${d.uid}\u0000${d.field}`
    const prev = map.get(key)
    map.set(key, { ...d, by: (prev?.by ?? 0) + d.by })
  }
  return [...map.values()].filter((d) => d.by !== 0)
}

/** Cambios en las cuentas cuando se crea, edita, aprueba o borra un post */
export function postDeltas(
  before: Record<string, unknown> | undefined,
  after: Record<string, unknown> | undefined,
): Delta[] {
  const out: Delta[] = []
  const old = contribution(before)
  const now = contribution(after)
  if (old) out.push({ ...old, by: -1 })
  if (now) out.push(now)
  return merge(out)
}

/** Para qué es una reacción: el post o un comentario concreto */
export function reactionTarget(data: Record<string, unknown> | undefined): string | null {
  return typeof data?.target === 'string' && data.target.length > 0 ? data.target : null
}

/**
 * Una reacción nueva suma al que la da y al autor de lo reaccionado (si no es él mismo:
 * reaccionarse a uno mismo no da puntos). Al quitarla se resta. Cambiar de ficha no cuenta.
 */
export function reactionDeltas(
  change: 'created' | 'deleted' | 'updated',
  giver: string,
  receiver: string | null,
): Delta[] {
  if (change === 'updated') return []
  const by = change === 'created' ? 1 : -1
  const out: Delta[] = [{ uid: giver, field: 'reactionsGiven', by }]
  if (receiver && receiver !== giver) out.push({ uid: receiver, field: 'reactionsReceived', by })
  return out
}

export function changeOf(beforeExists: boolean, afterExists: boolean) {
  if (!beforeExists && afterExists) return 'created' as const
  if (beforeExists && !afterExists) return 'deleted' as const
  return 'updated' as const
}
