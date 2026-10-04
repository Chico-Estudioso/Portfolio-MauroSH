import { FirebaseError } from 'firebase/app'

const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'El email no es válido.',
  'auth/missing-password': 'Escribe la contraseña.',
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
  'auth/wrong-password': 'Email o contraseña incorrectos.',
  'auth/user-not-found': 'Email o contraseña incorrectos.',
  'auth/user-disabled': 'Esta cuenta está desactivada.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Espera un poco y vuelve a probar.',
  'auth/popup-closed-by-user': 'Has cerrado la ventana de Google antes de terminar.',
  'auth/cancelled-popup-request': 'Has cerrado la ventana de Google antes de terminar.',
  'auth/popup-blocked':
    'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes.',
  'auth/account-exists-with-different-credential':
    'Ya tienes cuenta con ese email usando otro método. Entra con email y contraseña.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu red.',
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    return MESSAGES[error.code] ?? 'No se ha podido completar. Inténtalo de nuevo.'
  }
  return 'Ha ocurrido un error inesperado.'
}
