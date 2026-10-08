import type { ReactNode } from 'react'
import type { User } from 'firebase/auth'
import { vi } from 'vitest'
import { AuthContext, type AuthContextValue, type SignInMethod } from '@/features/auth/AuthContext'

/** Contexto de auth falso para tests: no toca Firebase. */
export function fakeAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    loading: false,
    user: null,
    role: null,
    signInWithEmail: vi.fn(() => Promise.resolve()),
    registerWithEmail: vi.fn(() => Promise.resolve()),
    signInWithGoogle: vi.fn(() => Promise.resolve()),
    sendPasswordReset: vi.fn(() => Promise.resolve()),
    signOut: vi.fn(() => Promise.resolve()),
    refreshClaims: vi.fn(() => Promise.resolve()),
    linkPassword: vi.fn(() => Promise.resolve<SignInMethod[]>(['google.com', 'password'])),
    linkGoogle: vi.fn(() => Promise.resolve<SignInMethod[]>(['password', 'google.com'])),
    unlinkMethod: vi.fn(() => Promise.resolve<SignInMethod[]>([])),
    ...overrides,
  }
}

export function fakeUser(fields: Partial<User> = {}): User {
  return {
    uid: 'uid-test',
    email: 'test@example.com',
    displayName: null,
    providerData: [],
    ...fields,
  } as User
}

export function AuthTestProvider({
  value,
  children,
}: {
  value: AuthContextValue
  children: ReactNode
}) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
