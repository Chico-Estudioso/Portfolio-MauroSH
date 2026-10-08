import { useId, useState, type SubmitEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../useAuth'
import { authErrorMessage } from '../authErrors'
import { ROLE_LABEL } from '../roles'
import { SignInMethods } from '../components/SignInMethods'

type Mode = 'login' | 'register'

function redirectTarget(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const from = state.from
    if (typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')) return from
  }
  return null
}

interface LoginPageProps {
  /** Solo se puede crear cuenta al llegar desde la puerta secreta */
  allowRegister?: boolean
  /** Adónde ir tras entrar (si no viene otro destino en la navegación) */
  afterLogin?: string
}

export function LoginPage({ allowRegister = false, afterLogin }: LoginPageProps = {}) {
  const auth = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const ids = { email: useId(), password: useId(), name: useId() }

  const from = redirectTarget(location.state) ?? afterLogin ?? null

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      await action()
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(() =>
      mode === 'login'
        ? auth.signInWithEmail(email, password)
        : auth.registerWithEmail(email, password, displayName.trim() || undefined),
    )
  }

  function handleReset() {
    if (!email) {
      setError('Escribe tu email y vuelve a pulsar «He olvidado mi contraseña».')
      return
    }
    void run(async () => {
      await auth.sendPasswordReset(email)
      setInfo('Si el email existe, te llegará un enlace para cambiar la contraseña.')
    })
  }

  if (auth.loading) {
    return (
      <p role="status" className="page">
        Comprobando sesión…
      </p>
    )
  }

  if (auth.user) {
    if (from) return <Navigate to={from} replace />
    return (
      <section className="page auth">
        <h1>Tu cuenta</h1>
        <div className="card auth__card">
          <p>
            Has entrado como <strong>{auth.user.displayName ?? auth.user.email}</strong>.
          </p>
          <p>Rol: {auth.role ? ROLE_LABEL[auth.role] : 'Sin rol válido'}</p>
          <div className="auth__actions">
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={() => void run(auth.refreshClaims)}
            >
              Actualizar permisos
            </button>
            <button
              type="button"
              className="button button--primary"
              disabled={busy}
              onClick={() => void run(auth.signOut)}
            >
              Cerrar sesión
            </button>
          </div>
          {error && (
            <p role="alert" className="auth__error">
              {error}
            </p>
          )}
        </div>
        <SignInMethods />
      </section>
    )
  }

  const isLogin = mode === 'login'

  return (
    <section className="page auth">
      <h1>{isLogin ? 'Acceder' : 'Crear cuenta'}</h1>
      <div className="card auth__card">
        <form className="auth__form" onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="field">
              <label htmlFor={ids.name}>Nombre (opcional)</label>
              <input
                id={ids.name}
                type="text"
                autoComplete="nickname"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value)
                }}
              />
            </div>
          )}
          <div className="field">
            <label htmlFor={ids.email}>Email</label>
            <input
              id={ids.email}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
              }}
            />
          </div>
          <div className="field">
            <label htmlFor={ids.password}>Contraseña</label>
            <input
              id={ids.password}
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={6}
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
              }}
            />
          </div>
          <button type="submit" className="button button--primary" disabled={busy}>
            {isLogin ? 'Entrar' : 'Crear cuenta'}
          </button>
        </form>

        <p className="auth__divider">o</p>

        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => void run(auth.signInWithGoogle)}
        >
          Continuar con Google
        </button>

        <div aria-live="polite">
          {error && (
            <p role="alert" className="auth__error">
              {error}
            </p>
          )}
          {info && <p className="auth__info">{info}</p>}
        </div>

        <div className="auth__links">
          {isLogin && (
            <button type="button" className="link-button" onClick={handleReset} disabled={busy}>
              He olvidado mi contraseña
            </button>
          )}
          {allowRegister && (
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setMode(isLogin ? 'register' : 'login')
                setError(null)
                setInfo(null)
              }}
            >
              {isLogin ? '¿No tienes cuenta? Crea una' : '¿Ya tienes cuenta? Entra'}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
