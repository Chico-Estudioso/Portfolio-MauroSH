import { Navigate } from 'react-router'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { useAuth } from '@/features/auth/useAuth'
import { isGateOpen } from '@/features/minigame/gate'

/**
 * Pantalla a la que lleva el puzzle resuelto: entrar o crear cuenta.
 * Sin haber resuelto el puzzle en esta pestaña, vuelve a la home sin dar pistas.
 * Crear cuenta no da acceso: la cuenta nace pendiente hasta que la aprueba el admin.
 */
export function EnterPage() {
  const { loading, user } = useAuth()
  if (!loading && user) return <Navigate to="/secreto" replace />
  if (!isGateOpen()) return <Navigate to="/" replace />
  return <LoginPage allowRegister afterLogin="/secreto" />
}
