import { describe, expect, it } from 'vitest'
import { isValidSuit } from './types'

describe('isValidSuit', () => {
  it('acepta palos, emojis y emojis compuestos', () => {
    for (const s of ['♠', '🃏', '🎮', '🏴‍☠️', '⚔️', '★', 'Z', '🎮🔥'])
      expect(isValidSuit(s)).toBe(true)
  })

  it('rechaza vacío, texto largo o más de dos símbolos', () => {
    for (const s of ['', '   ', 'Anime', '🎮🔥⚡', 'x'.repeat(17)])
      expect(isValidSuit(s)).toBe(false)
  })
})
