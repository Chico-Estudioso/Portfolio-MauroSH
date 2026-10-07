import { useEffect, useState } from 'react'
import { ensureMember, subscribeMyMember, type Member } from './api/members'
import { useAuth } from './useAuth'

export type Membership =
  | { status: 'loading' }
  | { status: 'none' } // sin sesión
  | { status: 'admin' }
  | { status: 'error' }
  | { status: Member['status']; member: Member }

/** Estado de la cuenta del blog del usuario actual, en tiempo real */
export function useMembership(): Membership {
  const { loading, user, role } = useAuth()
  const uid = user?.uid ?? null
  const isAdmin = role === 'admin'
  const [result, setResult] = useState<{ uid: string; value: Membership } | null>(null)

  useEffect(() => {
    if (!uid || isAdmin || !user) return
    return subscribeMyMember(
      uid,
      (member) => {
        if (member) {
          setResult({ uid, value: { status: member.status, member } })
        } else {
          // Cuenta sin documento (p. ej. creada antes de existir la aprobación): queda pendiente
          setResult({ uid, value: { status: 'loading' } })
          ensureMember(user).catch(() => {
            setResult({ uid, value: { status: 'error' } })
          })
        }
      },
      () => {
        setResult({ uid, value: { status: 'error' } })
      },
    )
  }, [uid, isAdmin, user])

  if (loading) return { status: 'loading' }
  if (!uid) return { status: 'none' }
  if (isAdmin) return { status: 'admin' }
  return result?.uid === uid ? result.value : { status: 'loading' }
}
