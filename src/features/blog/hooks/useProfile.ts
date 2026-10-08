import { useEffect, useState } from 'react'
import { subscribeProfile } from '../api/profiles'
import type { Profile } from '../types'

export type ProfileState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; profile: Profile | null }

/** Perfil público de un miembro en tiempo real (null si aún no tiene) */
export function useProfile(uid: string | undefined): ProfileState {
  const [state, setState] = useState<ProfileState & { uid?: string }>({ status: 'loading' })

  useEffect(() => {
    if (!uid) return
    return subscribeProfile(
      uid,
      (profile) => {
        setState({ status: 'ready', profile, uid })
      },
      () => {
        setState({ status: 'error', uid })
      },
    )
  }, [uid])

  // Al cambiar de miembro, lo anterior no vale: se vuelve a «cargando»
  if (!uid || state.uid !== uid) return { status: 'loading' }
  return state
}
