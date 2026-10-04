import { useCallback, useEffect, useState } from 'react'

export type AsyncState<T> =
  { status: 'loading' } | { status: 'error'; error: Error } | { status: 'success'; data: T }

/**
 * Ejecuta `load` al montar y cada vez que cambia `key`.
 * `load` debe ser estable (useCallback) o depender solo de `key`.
 */
export function useAsync<T>(
  load: () => Promise<T>,
  key = '',
): AsyncState<T> & { reload: () => void } {
  const [state, setState] = useState<AsyncState<T> & { key: string; version: number }>({
    status: 'loading',
    key,
    version: 0,
  })
  const [version, setVersion] = useState(0)

  // Si cambia la clave o se pide recargar, volvemos a "cargando" durante el render
  if (state.key !== key || state.version !== version) {
    setState({ status: 'loading', key, version })
  }

  useEffect(() => {
    let active = true
    load().then(
      (data) => {
        if (active) setState({ status: 'success', data, key, version })
      },
      (error: unknown) => {
        if (active) {
          setState({
            status: 'error',
            error: error instanceof Error ? error : new Error(String(error)),
            key,
            version,
          })
        }
      },
    )
    return () => {
      active = false
    }
  }, [load, key, version])

  const reload = useCallback(() => {
    setVersion((v) => v + 1)
  }, [])

  return { ...state, reload }
}
