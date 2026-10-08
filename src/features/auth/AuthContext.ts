import { createContext } from 'react'
import type { User } from 'firebase/auth'
import type { Role } from './roles'

export interface AuthState {
  /** true hasta que Firebase resuelve la sesión guardada */
  loading: boolean
  user: User | null
  role: Role | null
}

export interface AuthActions {
  signInWithEmail: (email: string, password: string) => Promise<void>
  registerWithEmail: (email: string, password: string, displayName?: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
  signOut: () => Promise<void>
  /** Fuerza a refrescar el token para recoger claims recién asignados */
  refreshClaims: () => Promise<void>
  /**
   * Formas de entrar de la cuenta actual. Vincular o desvincular no cambia de cuenta: mismo
   * uid, así que se conservan rol, aprobación, perfil y todo lo publicado. Devuelven los
   * métodos que quedan vinculados.
   */
  linkPassword: (password: string) => Promise<SignInMethod[]>
  linkGoogle: () => Promise<SignInMethod[]>
  unlinkMethod: (method: SignInMethod) => Promise<SignInMethod[]>
}

/** Ids de proveedor de Firebase que usa la web */
export type SignInMethod = 'password' | 'google.com'

export type AuthContextValue = AuthState & AuthActions

export const AuthContext = createContext<AuthContextValue | null>(null)
