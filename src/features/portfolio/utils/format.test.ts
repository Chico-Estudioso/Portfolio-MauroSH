import { describe, expect, it } from 'vitest'
import { formatMonth, formatRange, safeUrl } from './format'

describe('formatMonth', () => {
  it('formatea AAAA-MM en español', () => {
    expect(formatMonth('2024-10')).toBe('oct 2024')
    expect(formatMonth('2025-01')).toBe('ene 2025')
  })

  it('acepta solo el año', () => {
    expect(formatMonth('2026')).toBe('2026')
  })

  it('devuelve vacío si no es válido', () => {
    expect(formatMonth('')).toBe('')
    expect(formatMonth('24-1')).toBe('')
  })
})

describe('formatRange', () => {
  it('rango completo, actualidad y parciales', () => {
    expect(formatRange('2024-10', '2025-01')).toBe('oct 2024 – ene 2025')
    expect(formatRange('2025-09', null)).toBe('sep 2025 – Actualidad')
    expect(formatRange('2022-09', '')).toBe('sep 2022')
    expect(formatRange('', '')).toBe('')
  })
})

describe('safeUrl', () => {
  it('añade https si falta', () => {
    expect(safeUrl('github.com/x')).toBe('https://github.com/x')
  })

  it('rechaza esquemas peligrosos', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('data:text/html,x')).toBeNull()
  })

  it('vacío -> null', () => {
    expect(safeUrl('  ')).toBeNull()
  })
})
