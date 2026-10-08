import { describe, expect, it } from 'vitest'
import { makePost } from '../test/fixtures'
import { collectTags, filterPosts, matchesQuery } from './filterPosts'

const posts = [
  makePost({ slug: 'a', categoryId: 'anime', tags: ['naruto', 'shonen'] }),
  makePost({ slug: 'b', categoryId: 'juegos', tags: ['zelda'], status: 'draft' }),
  makePost({ slug: 'c', categoryId: 'anime', tags: ['shonen'], status: 'pending' }),
]

const none = { category: null, tag: null, status: null }

describe('filterPosts', () => {
  it('sin filtros devuelve todo', () => {
    expect(filterPosts(posts, none)).toHaveLength(3)
  })

  it('combina categoría, tag y estado', () => {
    expect(filterPosts(posts, { ...none, category: 'anime' }).map((p) => p.slug)).toEqual([
      'a',
      'c',
    ])
    expect(
      filterPosts(posts, { ...none, tag: 'shonen', status: 'pending' }).map((p) => p.slug),
    ).toEqual(['c'])
    expect(filterPosts(posts, { ...none, category: 'juegos', tag: 'shonen' })).toEqual([])
  })
})

describe('collectTags', () => {
  it('ordena por uso y luego alfabéticamente', () => {
    expect(collectTags(posts)).toEqual(['shonen', 'naruto', 'zelda'])
  })
})

describe('búsqueda', () => {
  const post = makePost({
    title: 'Mi Pokémon favorito',
    excerpt: 'Charmander de toda la vida',
    tags: ['nintendo'],
    authorName: 'Lucía',
    content: 'Hablemos de **Kanto**.',
  })

  it('busca en título, extracto, tags, autor y texto, sin mayúsculas ni tildes', () => {
    for (const q of ['pokemon', 'CHARMANDER', 'nintendo', 'lucia', 'kanto', '  ']) {
      expect(matchesQuery(post, q)).toBe(true)
    }
  })

  it('con varias palabras tienen que aparecer todas', () => {
    expect(matchesQuery(post, 'pokemon kanto')).toBe(true)
    expect(matchesQuery(post, 'pokemon digimon')).toBe(false)
  })

  it('se combina con el resto de filtros', () => {
    expect(filterPosts([post], { ...none, query: 'kanto' })).toHaveLength(1)
    expect(filterPosts([post], { ...none, query: 'zelda' })).toHaveLength(0)
  })
})
