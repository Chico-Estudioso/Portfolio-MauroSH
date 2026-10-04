import { connectStorageEmulator, getStorage } from 'firebase/storage'
import { firebaseApp, useEmulators } from './firebase'

/**
 * Firebase Storage en su propio módulo: solo lo cargan el editor y el blog (subida de
 * imágenes), así no pesa en la carga inicial de la home.
 */
export const storage = getStorage(firebaseApp)

if (useEmulators) {
  connectStorageEmulator(storage, '127.0.0.1', 9199)
}
