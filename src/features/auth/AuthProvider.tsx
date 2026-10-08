import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  onIdTokenChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  unlink,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import { auth } from '@/lib/firebase'
import { ensureMember } from './api/members'
import { AuthContext, type AuthActions, type AuthState } from './AuthContext'
import { roleFromClaims } from './roles'
import { signInMethods } from './signInMethods'

function currentUser(): User {
  const user = auth.currentUser
  if (!user) throw new Error('Sin sesión')
  return user
}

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
        // Cuenta del blog: nace pendiente hasta que el admin la apruebe
        await ensureMember(user)
      },
      async signInWithGoogle() {
        // Se carga solo al pulsar «Continuar con Google»
        const { GoogleAuthProvider, browserPopupRedirectResolver, signInWithPopup } =
          await import('./googleSignIn')
        const provider = new GoogleAuthProvider()
        provider.setCustomParameters({ prompt: 'select_account' })
        const { user } = await signInWithPopup(auth, provider, browserPopupRedirectResolver)
        await ensureMember(user)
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
      async linkPassword(password) {
        const user = currentUser()
        if (!user.email) throw new Error('La cuenta no tiene email')
        try {
          await linkWithCredential(user, EmailAuthProvider.credential(user.email, password))
        } catch (err) {
          // El email ya es el de esta misma cuenta (Firebase solo deja una cuenta por email):
          // en ese caso se le pone la contraseña directamente, que también vincula el método
          if (!(err instanceof FirebaseError && err.code === 'auth/email-already-in-use')) throw err
          await updatePassword(user, password)
          await user.reload()
        }
        return signInMethods(currentUser())
      },
      async linkGoogle() {
        const { GoogleAuthProvider, browserPopupRedirectResolver, linkWithPopup } =
          await import('./googleSignIn')
        const provider = new GoogleAuthProvider()
        provider.setCustomParameters({ prompt: 'select_account' })
        const { user } = await linkWithPopup(currentUser(), provider, browserPopupRedirectResolver)
        return signInMethods(user)
      },
      async unlinkMethod(method) {
        const user = currentUser()
        // Nunca dejar la cuenta sin forma de entrar
        if (signInMethods(user).length < 2) throw new Error('Debe quedar al menos un método')
        return signInMethods(await unlink(user, method))
      },
    }),
    [],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
