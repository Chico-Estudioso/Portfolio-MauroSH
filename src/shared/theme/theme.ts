/** Tema de la web: preferencia del visitante (o del sistema / ajuste por defecto del admin) */
export const THEME_PREFS = ['system', 'light', 'dark'] as const
export type ThemePref = (typeof THEME_PREFS)[number]
export type ResolvedTheme = 'light' | 'dark'

/** Misma clave que el script de index.html que aplica el tema antes de pintar */
export const THEME_STORAGE_KEY = 'theme'

export const THEME_LABEL: Record<ThemePref, string> = {
  system: 'Sistema',
  light: 'Claro',
  dark: 'Oscuro',
}

export function isThemePref(value: unknown): value is ThemePref {
  return typeof value === 'string' && (THEME_PREFS as readonly string[]).includes(value)
}

export function readStoredPref(): ThemePref | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return isThemePref(value) ? value : null
  } catch {
    return null
  }
}

export function storePref(pref: ThemePref): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref)
  } catch {
    // Sin almacenamiento (modo privado): el tema dura solo esta visita
  }
}

export function systemPrefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
}

export function resolveTheme(pref: ThemePref): ResolvedTheme {
  if (pref === 'system') return systemPrefersDark() ? 'dark' : 'light'
  return pref
}

/** Siguiente opción del interruptor: claro -> oscuro -> sistema -> claro */
export function nextPref(pref: ThemePref): ThemePref {
  return pref === 'light' ? 'dark' : pref === 'dark' ? 'system' : 'light'
}

/**
 * Aplica el tema al <html>. El blog secreto fija su propio tema (joker) mientras se ve:
 * en ese caso no se toca.
 */
export function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement
  if (root.dataset.theme === 'joker') return
  if (theme === 'dark') root.dataset.theme = 'dark'
  else delete root.dataset.theme
}
