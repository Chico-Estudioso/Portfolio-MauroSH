import { useEffect, useState, type ReactNode } from 'react'
import { subscribeArte } from './api'
import { ArteContext } from './ArteContext'
import { EMPTY_ARTE, type Arte } from './types'

/** Escucha settings/arte una vez para todo el blog. Si falla, se ven los dibujos de serie. */
export function ArteProvider({ children }: { children: ReactNode }) {
  const [arte, setArte] = useState<Arte>(EMPTY_ARTE)
  useEffect(
    () =>
      subscribeArte(setArte, () => {
        setArte(EMPTY_ARTE)
      }),
    [],
  )
  return <ArteContext.Provider value={arte}>{children}</ArteContext.Provider>
}
