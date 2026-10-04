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
}

export type AuthContextValue = AuthState & AuthActions

export const AuthContext = createContext<AuthContextValue | null>(null)
