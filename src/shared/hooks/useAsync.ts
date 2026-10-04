import { useCallback, useEffect, useState } from 'react'

export type AsyncState<T> =
  { status: 'loading' } | { status: 'error'; error: Error } | { status: 'success'; data: T }

/**
 * Ejecuta `load` al montar y cada vez que cambia `key`.
 * `load` debe ser estable (useCallback) o depender solo de `key`.
 * `reload()` vuelve a pedir los datos manteniendo los anteriores en pantalla mientras tanto.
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

  // Nueva clave: otros datos, volvemos a "cargando". Recarga: se mantienen los actuales.
  if (state.key !== key) {
    setState({ status: 'loading', key, version })
  } else if (state.version !== version) {
    setState({ ...state, version })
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
