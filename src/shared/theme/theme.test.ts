import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, nextPref, readStoredPref, resolveTheme, storePref } from './theme'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
  vi.unstubAllGlobals()
})

describe('tema', () => {
  it('rota claro -> oscuro -> sistema -> claro', () => {
    expect(nextPref('light')).toBe('dark')
    expect(nextPref('dark')).toBe('system')
    expect(nextPref('system')).toBe('light')
  })

  it('guarda y lee la preferencia; ignora valores raros', () => {
    expect(readStoredPref()).toBeNull()
    storePref('dark')
    expect(readStoredPref()).toBe('dark')
    localStorage.setItem('theme', 'neon')
    expect(readStoredPref()).toBeNull()
  })

  it('"sistema" sigue a prefers-color-scheme', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    expect(resolveTheme('system')).toBe('dark')
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    expect(resolveTheme('system')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
  })

  it('aplica el tema al <html> pero respeta el tema joker del blog', () => {
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    applyTheme('light')
    expect(document.documentElement.dataset.theme).toBeUndefined()
    document.documentElement.dataset.theme = 'joker'
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('joker')
  })
})
