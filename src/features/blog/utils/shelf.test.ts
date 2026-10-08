import { describe, expect, it } from 'vitest'
import { makePost } from '../test/fixtures'
import { arrangeForum, arrangeShelf } from './shelf'

const ficha = (slug: string, rating: number, progress: 'terminado' | 'jugando', day: number) =>
  makePost({
    slug,
    kind: 'review',
    review: { rating, progress, platform: '', relatedSlug: null },
    publishedAt: new Date(2026, 0, day),
  })

describe('arrangeShelf', () => {
  const fichas = [
    ficha('a', 6, 'terminado', 1),
    ficha('b', 9, 'jugando', 2),
    ficha('c', 9, 'terminado', 3),
  ]

  it('por fecha, lo último primero', () => {
    expect(arrangeShelf(fichas, null, 'fecha').map((p) => p.slug)).toEqual(['c', 'b', 'a'])
  })

  it('por nota; a igual nota, lo más reciente', () => {
    expect(arrangeShelf(fichas, null, 'nota').map((p) => p.slug)).toEqual(['c', 'b', 'a'])
  })

  it('filtra por estado y descarta lo que no es ficha', () => {
    const conPost = [...fichas, makePost({ slug: 'post' })]
    expect(arrangeShelf(conPost, 'terminado', 'nota').map((p) => p.slug)).toEqual(['c', 'a'])
  })
})

describe('arrangeForum', () => {
  it('fijados arriba y luego por fecha', () => {
    const hilos = [
      makePost({ slug: 'viejo', publishedAt: new Date(2026, 0, 1) }),
      makePost({ slug: 'nuevo', publishedAt: new Date(2026, 0, 5) }),
      makePost({ slug: 'fijado', pinned: true, publishedAt: new Date(2025, 0, 1) }),
    ]
    expect(arrangeForum(hilos).map((p) => p.slug)).toEqual(['fijado', 'nuevo', 'viejo'])
  })
})
