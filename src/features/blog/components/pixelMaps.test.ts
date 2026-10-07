import { describe, expect, it } from 'vitest'
import { BOLT, JOKER_BACK, JOKER_FRONT, PICKAXE, STRAW_HAT, toRuns } from './pixelMaps'

describe('toRuns', () => {
  it('junta píxeles seguidos del mismo color y salta los vacíos', () => {
    expect(toRuns(['AAB.', '..BB'])).toEqual([
      { x: 0, y: 0, w: 2, key: 'A' },
      { x: 2, y: 0, w: 1, key: 'B' },
      { x: 2, y: 1, w: 2, key: 'B' },
    ])
  })
})

describe('dibujos pixel', () => {
  const COLORS = new Set('.KWPGNSBRLYp')

  it.each([
    ['JOKER_FRONT', JOKER_FRONT],
    ['JOKER_BACK', JOKER_BACK],
    ['PICKAXE', PICKAXE],
    ['STRAW_HAT', STRAW_HAT],
    ['BOLT', BOLT],
  ])('%s es rectangular y solo usa colores con estilo', (_name, map) => {
    const width = map[0]?.length
    for (const row of map) {
      expect(row).toHaveLength(width ?? 0)
      for (const ch of row) expect(COLORS.has(ch)).toBe(true)
    }
  })

  it('las dos caras de la carta miden lo mismo', () => {
    expect(JOKER_BACK.length).toBe(JOKER_FRONT.length)
    expect(JOKER_BACK[0]?.length).toBe(JOKER_FRONT[0]?.length)
  })
})
