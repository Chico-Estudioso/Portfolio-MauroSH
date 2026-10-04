import { createContext, useContext } from 'react'
import type { ResolvedTheme, ThemePref } from './theme'

export interface ThemeContextValue {
  pref: ThemePref
  resolved: ResolvedTheme
  setPref: (pref: ThemePref) => void
  /** Ajuste por defecto elegido por el admin (si el visitante no ha elegido nada) */
  setSiteDefault: (pref: ThemePref) => void
  /** Vuelve a aplicar el tema (al salir del blog secreto) */
  reapply: () => void
}

export const ThemeContext = createContext<ThemeContextValue>({
  pref: 'system',
  resolved: 'light',
  setPref: () => undefined,
  setSiteDefault: () => undefined,
  reapply: () => undefined,
})

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}
