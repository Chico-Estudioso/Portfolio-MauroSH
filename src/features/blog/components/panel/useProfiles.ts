import { useEffect, useState } from 'react'
import { subscribeProfiles } from '../../api/profiles'
import type { Profile } from '../../types'

/** Solo admin: todos los perfiles en tiempo real (null mientras carga) */
export function useProfiles(): { profiles: Map<string, Profile> | null; error: boolean } {
  const [profiles, setProfiles] = useState<Map<string, Profile> | null>(null)
  const [error, setError] = useState(false)
  useEffect(
    () =>
      subscribeProfiles(
        (map) => {
          setProfiles(map)
          setError(false)
        },
        () => {
          setError(true)
        },
      ),
    [],
  )
  return { profiles, error }
}
