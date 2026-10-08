import type { User } from 'firebase/auth'
import type { SignInMethod } from './AuthContext'

/** Métodos de acceso vinculados a la cuenta (solo los que usa la web) */
export function signInMethods(user: User): SignInMethod[] {
  return user.providerData
    .map((p) => p.providerId)
    .filter((id): id is SignInMethod => id === 'password' || id === 'google.com')
}
