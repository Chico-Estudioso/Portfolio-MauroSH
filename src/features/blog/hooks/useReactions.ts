import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { setReaction, subscribeReactions } from '../api/reactions'
import type { Chip, Reaction } from '../types'
import { summarize, type ReactionSummary } from '../utils/reactions'

export interface ReactionsState {
  summaryFor: (target: string) => ReactionSummary
  /** Pone, cambia o (si es la misma) quita mi ficha */
  react: (target: string, chip: Chip) => Promise<void>
  error: boolean
}

/** Fichas de un post y de sus comentarios, en tiempo real y con una sola escucha */
export function useReactions(slug: string, enabled = true): ReactionsState {
  const { user } = useAuth()
  const uid = user?.uid
  const [reactions, setReactions] = useState<Reaction[]>([])
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!enabled) return
    return subscribeReactions(
      slug,
      (data) => {
        setReactions(data)
        setError(false)
      },
      () => {
        setError(true)
      },
    )
  }, [slug, enabled])

  const summaryFor = useCallback(
    (target: string) => summarize(reactions, target, uid),
    [reactions, uid],
  )

  const react = useCallback(
    async (target: string, chip: Chip) => {
      if (!uid) return
      const mine = summarize(reactions, target, uid).mine
      try {
        await setReaction(slug, uid, target, mine === chip ? null : chip)
        setError(false)
      } catch {
        setError(true)
      }
    },
    [reactions, slug, uid],
  )

  return { summaryFor, react, error }
}
