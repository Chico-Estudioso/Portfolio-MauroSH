import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext } from './ThemeContext'
import {
  applyTheme,
  readStoredPref,
  resolveTheme,
  storePref,
  systemPrefersDark,
  type ThemePref,
} from './theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<ThemePref | null>(readStoredPref)
  const [siteDefault, setSiteDefaultState] = useState<ThemePref>('system')
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  // El visitante manda; si no ha elegido, el ajuste del admin; si no, el sistema
  const pref = stored ?? siteDefault
  const resolved = pref === 'system' ? (systemDark ? 'dark' : 'light') : resolveTheme(pref)

  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      setSystemDark(media.matches)
    }
    media.addEventListener('change', onChange)
    return () => {
      media.removeEventListener('change', onChange)
    }
  }, [])

  useEffect(() => {
    applyTheme(resolved)
  }, [resolved])

  const setPref = useCallback((next: ThemePref) => {
    storePref(next)
    setStored(next)
  }, [])

  const reapply = useCallback(() => {
    applyTheme(resolved)
  }, [resolved])

  const value = useMemo(
    () => ({ pref, resolved, setPref, setSiteDefault: setSiteDefaultState, reapply }),
    [pref, resolved, setPref, reapply],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
