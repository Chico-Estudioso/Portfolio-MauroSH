import { useEffect, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { useProfile } from '../hooks/useProfile'
import { celebrate } from '../utils/celebrate'
import { earnedMedals, levelFor, xpOf } from '../utils/levels'

interface Seen {
  level: number
  medals: string[]
}

const key = (uid: string) => `msh-logros-${uid}`

function readSeen(uid: string): Seen | null {
  try {
    const raw = localStorage.getItem(key(uid))
    return raw ? (JSON.parse(raw) as Seen) : null
  } catch {
    return null
  }
}

function writeSeen(uid: string, seen: Seen) {
  try {
    localStorage.setItem(key(uid), JSON.stringify(seen))
  } catch {
    // Sin almacenamiento: no se recuerdan los avisos, sin más
  }
}

interface Toast {
  id: number
  kind: 'level' | 'medal'
  text: string
}

/**
 * Avisa con confeti cuando subes de nivel o ganas una medalla. Recuerda en este navegador
 * lo ya celebrado; la primera vez solo lo apunta, sin fiesta.
 */
export function Logros() {
  const { user } = useAuth()
  const uid = user?.uid
  const state = useProfile(uid)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    if (!uid || state.status !== 'ready' || !state.profile) return
    const profile = state.profile
    const level = levelFor(xpOf(profile.stats))
    const medals = earnedMedals(profile)
    const seen = readSeen(uid)
    writeSeen(uid, { level: level.number, medals: medals.map((m) => m.id) })
    if (!seen) return

    const fresh: Toast[] = []
    if (level.number > seen.level) {
      fresh.push({
        id: Date.now(),
        kind: 'level',
        text: `¡Subes de nivel! Ahora eres «${level.name}».`,
      })
    }
    medals
      .filter((m) => !seen.medals.includes(m.id))
      .forEach((m, i) => {
        fresh.push({
          id: Date.now() + i + 1,
          kind: 'medal',
          text: `Medalla nueva: ${m.icon} ${m.name}`,
        })
      })
    if (fresh.length === 0) return
    celebrate(fresh.some((t) => t.kind === 'level') ? 'big' : 'small')
    const timer = window.setTimeout(() => {
      setToasts((prev) => [...prev, ...fresh])
    }, 0)
    return () => {
      window.clearTimeout(timer)
    }
  }, [uid, state])

  useEffect(() => {
    if (toasts.length === 0) return
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.slice(1))
    }, 6000)
    return () => {
      window.clearTimeout(timer)
    }
  }, [toasts])

  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <p key={t.id} className={`toast toast--${t.kind}`}>
          <span>{t.text}</span>
          <button
            type="button"
            className="toast__close"
            aria-label="Cerrar aviso"
            onClick={() => {
              setToasts((prev) => prev.filter((x) => x.id !== t.id))
            }}
          >
            ×
          </button>
        </p>
      ))}
    </div>
  )
}
