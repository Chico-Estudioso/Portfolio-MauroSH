import { describe, expect, it } from 'vitest'
import { parseTags, slugify } from './slugify'

describe('slugify', () => {
  it('quita acentos, eñes y signos', () => {
    expect(slugify('¡Hola, Señor Joker!')).toBe('hola-senor-joker')
    expect(slugify('Pokémon: Nuzlocke  & co.')).toBe('pokemon-nuzlocke-co')
  })

  it('no deja guiones al principio ni al final', () => {
    expect(slugify('  --¿Qué?--  ')).toBe('que')
  })

  it('limita la longitud', () => {
    expect(slugify('a'.repeat(200)).length).toBe(80)
  })

  it('texto sin letras da cadena vacía', () => {
    expect(slugify('¡¿!?')).toBe('')
  })
})

describe('parseTags', () => {
  it('separa por comas, normaliza y quita duplicados', () => {
    expect(parseTags('Anime, naruto ,  ANIME,,', 10)).toEqual(['anime', 'naruto'])
  })

  it('respeta el máximo', () => {
    expect(parseTags('a,b,c,d', 2)).toEqual(['a', 'b'])
  })
})
