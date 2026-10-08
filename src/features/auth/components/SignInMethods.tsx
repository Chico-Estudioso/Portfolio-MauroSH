import { useId, useState, type SubmitEvent } from 'react'
import type { SignInMethod } from '../AuthContext'
import { authErrorMessage } from '../authErrors'
import { signInMethods } from '../signInMethods'
import { useAuth } from '../useAuth'

const LABEL: Record<SignInMethod, string> = {
  'google.com': 'Google',
  password: 'Email y contraseña',
}

/**
 * Formas de entrar a la cuenta: vincular Google o una contraseña, y quitar una si hay más de
 * una. Es siempre la misma cuenta (mismo uid): no se pierde nada del blog.
 */
export function SignInMethods() {
  const auth = useAuth()
  const [methods, setMethods] = useState<SignInMethod[]>(() =>
    auth.user ? signInMethods(auth.user) : [],
  )
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const ids = { password: useId(), repeat: useId(), title: useId() }

  const hasGoogle = methods.includes('google.com')
  const hasPassword = methods.includes('password')
  const canRemove = methods.length > 1

  async function run(action: () => Promise<SignInMethod[]>, done: string) {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      setMethods(await action())
      setInfo(done)
      return true
    } catch (err) {
      setError(authErrorMessage(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleAddPassword(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password !== repeat) {
      setError('Las dos contraseñas no coinciden.')
      return
    }
    const ok = await run(
      () => auth.linkPassword(password),
      `Contraseña añadida. Ya puedes entrar con ${auth.user?.email ?? 'tu email'} y esa contraseña.`,
    )
    if (ok) {
      setPassword('')
      setRepeat('')
    }
  }

  function remove(method: SignInMethod) {
    if (!window.confirm(`¿Quitar «${LABEL[method]}» como forma de entrar?`)) return
    void run(() => auth.unlinkMethod(method), `«${LABEL[method]}» ya no sirve para entrar.`)
  }

  return (
    <section className="card auth__card auth__methods" aria-labelledby={ids.title}>
      <h2 id={ids.title}>Formas de entrar</h2>
      <p className="field__help">
        Es siempre la misma cuenta: vincular o quitar un método no cambia nada de lo tuyo.
      </p>

      <ul className="auth__method-list">
        {(['google.com', 'password'] as const).map((m) => (
          <li key={m}>
            <span>
              {LABEL[m]}: <strong>{methods.includes(m) ? 'vinculado' : 'no vinculado'}</strong>
            </span>
            {methods.includes(m) && canRemove && (
              <button
                type="button"
                className="link-button link-button--danger"
                disabled={busy}
                onClick={() => {
                  remove(m)
                }}
              >
                Quitar
              </button>
            )}
          </li>
        ))}
      </ul>

      {!hasGoogle && (
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => void run(auth.linkGoogle, 'Google vinculado. Ya puedes entrar con él.')}
        >
          Vincular Google
        </button>
      )}

      {!hasPassword && (
        <form className="auth__form" onSubmit={(e) => void handleAddPassword(e)}>
          <p>
            Añade una contraseña para entrar también con <strong>{auth.user?.email}</strong>.
          </p>
          <div className="field">
            <label htmlFor={ids.password}>Nueva contraseña</label>
            <input
              id={ids.password}
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
              }}
            />
          </div>
          <div className="field">
            <label htmlFor={ids.repeat}>Repite la contraseña</label>
            <input
              id={ids.repeat}
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              value={repeat}
              onChange={(e) => {
                setRepeat(e.target.value)
              }}
            />
          </div>
          <button type="submit" className="button button--primary" disabled={busy}>
            Añadir contraseña
          </button>
        </form>
      )}

      <div aria-live="polite">
        {error && (
          <p role="alert" className="auth__error">
            {error}
          </p>
        )}
        {info && <p className="auth__info">{info}</p>}
      </div>
    </section>
  )
}
