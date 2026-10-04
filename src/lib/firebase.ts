import { initializeApp, type FirebaseOptions } from 'firebase/app'
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  initializeAuth,
} from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

const env = import.meta.env

export const useEmulators = env.VITE_USE_EMULATORS === 'true'

/** Las variables vacías en .env llegan como '' y deben contar como "no definidas". */
function optional(value: string | undefined): string | undefined {
  return value === '' ? undefined : value
}

const projectId = optional(env.VITE_FIREBASE_PROJECT_ID) ?? 'portfolio-maurosh'

const firebaseConfig: FirebaseOptions = {
  // Con emuladores no hace falta una apiKey real, pero el SDK exige que exista.
  apiKey: optional(env.VITE_FIREBASE_API_KEY) ?? (useEmulators ? 'demo-api-key' : undefined),
  authDomain: optional(env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId,
  storageBucket: optional(env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: optional(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: optional(env.VITE_FIREBASE_APP_ID),
}

export const firebaseApp = initializeApp(firebaseConfig)
// Sesión persistente entre visitas (localStorage)
export const auth = initializeAuth(firebaseApp, {
  persistence: browserLocalPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
})
auth.languageCode = 'es'
export const db = getFirestore(firebaseApp)
export const storage = getStorage(firebaseApp)

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectStorageEmulator(storage, '127.0.0.1', 9199)
}
