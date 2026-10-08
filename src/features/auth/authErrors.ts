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
    'Ya tienes cuenta con ese email usando contraseña. Entra con email y contraseña, y vincula Google desde «Mi cuenta».',
  'auth/requires-recent-login': 'Por seguridad, cierra sesión, vuelve a entrar y repite el cambio.',
  'auth/credential-already-in-use': 'Esa cuenta de Google ya pertenece a otro usuario de la web.',
  'auth/provider-already-linked': 'Ese método ya está vinculado a tu cuenta.',
  'auth/no-such-provider': 'Ese método no estaba vinculado.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu red.',
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    return MESSAGES[error.code] ?? 'No se ha podido completar. Inténtalo de nuevo.'
  }
  return 'Ha ocurrido un error inesperado.'
}
