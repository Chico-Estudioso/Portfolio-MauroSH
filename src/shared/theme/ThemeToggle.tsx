import { useTheme } from './ThemeContext'
import { nextPref, THEME_LABEL } from './theme'

const ICON = { light: '☀️', dark: '🌙', system: '🖥️' } as const

/** Interruptor del tema: claro → oscuro → sistema */
export function ThemeToggle() {
  const { pref, setPref } = useTheme()
  const next = nextPref(pref)
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => {
        setPref(next)
      }}
      aria-label={`Tema: ${THEME_LABEL[pref]}. Cambiar a ${THEME_LABEL[next].toLowerCase()}`}
      title={`Tema: ${THEME_LABEL[pref]}`}
    >
      <span aria-hidden="true">{ICON[pref]}</span>
    </button>
  )
}
