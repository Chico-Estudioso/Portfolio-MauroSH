import { describe, expect, it } from 'vitest'
import type { Profile, Stats } from '../types'
import {
  earnedMedals,
  LEVELS,
  levelFor,
  MEDALS,
  medalsToShow,
  SPECIAL_MEDALS,
  xpOf,
} from './levels'

const NO_STATS: Stats = {
  posts: 0,
  reviews: 0,
  threads: 0,
  comments: 0,
  reactionsGiven: 0,
  reactionsReceived: 0,
}

const profile = (overrides: Partial<Profile> = {}, stats: Partial<Stats> = {}): Profile => ({
  uid: 'ana',
  displayName: 'Ana',
  avatar: 'joker',
  bio: '',
  vip: false,
  joinedAt: new Date('2027-03-01'),
  bestThread: 0,
  stats: { ...NO_STATS, ...stats },
  medals: [],
  ...overrides,
})

describe('niveles', () => {
  it('suma los puntos de cada cosa', () => {
    expect(xpOf(NO_STATS)).toBe(0)
    expect(xpOf({ ...NO_STATS, posts: 1, comments: 2, reactionsReceived: 3 })).toBe(10 + 6 + 6)
  })

  it('empieza en Carta suelta y acaba en Joker', () => {
    expect(levelFor(0)).toMatchObject({ number: 1, name: 'Carta suelta', next: 10 })
    expect(levelFor(9).name).toBe('Carta suelta')
    expect(levelFor(10).name).toBe('Pareja')
    expect(levelFor(5000)).toMatchObject({ number: 10, name: 'Joker', next: null, progress: 1 })
  })

  it('el progreso va de 0 a 1 dentro de cada nivel', () => {
    expect(levelFor(20).progress).toBeCloseTo(0.5)
    expect(levelFor(30).progress).toBe(0)
  })

  it('los umbrales van en orden y hay 10 niveles', () => {
    expect(LEVELS).toHaveLength(10)
    LEVELS.forEach((level, i) => {
      if (i > 0) expect(level.min).toBeGreaterThan(LEVELS[i - 1]?.min ?? -1)
    })
  })
})

describe('medallas', () => {
  it('nadie nace con medallas (salvo por fecha)', () => {
    expect(earnedMedals(profile())).toEqual([])
  })

  it('se ganan por actividad, por VIP y por el año de entrada', () => {
    const ids = earnedMedals(
      profile(
        { vip: true, bestThread: 20, joinedAt: new Date('2026-11-02') },
        { comments: 1, reviews: 10, reactionsReceived: 50, reactionsGiven: 100 },
      ),
    ).map((m) => m.id)
    expect(ids).toEqual(MEDALS.map((m) => m.id))
  })

  it('ids únicos (también con las especiales)', () => {
    const ids = [...MEDALS, ...SPECIAL_MEDALS].map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('las especiales solo cuentan si el admin las ha dado, y solo entonces se ven', () => {
    const plain = profile()
    expect(medalsToShow(plain).some((m) => m.special)).toBe(false)
    const crowned = profile({ medals: ['leyenda', 'no-existe'] })
    expect(earnedMedals(crowned).map((m) => m.id)).toEqual(['leyenda'])
    expect(medalsToShow(crowned)[0]?.id).toBe('leyenda')
  })
})
