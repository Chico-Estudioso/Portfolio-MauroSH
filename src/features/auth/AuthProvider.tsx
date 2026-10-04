import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { AuthContext, type AuthActions, type AuthState } from './AuthContext'
import { roleFromClaims } from './roles'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ loading: true, user: null, role: null })

  useEffect(() => {
    // onIdTokenChanged (y no onAuthStateChanged) para enterarnos también de cambios de claims
    return onIdTokenChanged(auth, (user) => {
      if (!user) {
        setState({ loading: false, user: null, role: null })
        return
      }
      user
        .getIdTokenResult()
        .then((token) => {
          setState({ loading: false, user, role: roleFromClaims(token.claims) })
        })
        .catch(() => {
          setState({ loading: false, user, role: null })
        })
    })
  }, [])

  const actions = useMemo<AuthActions>(
    () => ({
      async signInWithEmail(email, password) {
        await signInWithEmailAndPassword(auth, email, password)
      },
      async registerWithEmail(email, password, displayName) {
        // Rol por defecto: member (sin claim). Solo set-admin.ts puede dar admin.
        const { user } = await createUserWithEmailAndPassword(auth, email, password)
        if (displayName) await updateProfile(user, { displayName })
      },
      async signInWithGoogle() {
        // Se carga solo al pulsar «Continuar con Google»
        const { GoogleAuthProvider, browserPopupRedirectResolver, signInWithPopup } =
          await import('./googleSignIn')
        const provider = new GoogleAuthProvider()
        provider.setCustomParameters({ prompt: 'select_account' })
        await signInWithPopup(auth, provider, browserPopupRedirectResolver)
      },
      async sendPasswordReset(email) {
        await sendPasswordResetEmail(auth, email)
      },
      async signOut() {
        await firebaseSignOut(auth)
      },
      async refreshClaims() {
        await auth.currentUser?.getIdToken(true)
      },
    }),
    [],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
