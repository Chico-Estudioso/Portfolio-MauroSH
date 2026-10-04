import { describe, expect, it } from 'vitest'
import { makePost } from '../test/fixtures'
import { collectTags, filterPosts } from './filterPosts'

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
