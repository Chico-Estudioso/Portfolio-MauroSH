import type { Category, Comment, Post } from '../types'

export function makePost(overrides: Partial<Post> = {}): Post {
  return {
    slug: 'post-de-prueba',
    title: 'Post de prueba',
    content: '# Hola\n\nTexto con **negrita** y [enlace](https://example.com).',
    excerpt: 'Un extracto',
    categoryId: 'anime',
    tags: ['naruto'],
    coverUrl: null,
    authorId: 'mauro',
    authorName: 'Mauro',
    status: 'published',
    createdAt: new Date('2026-01-01T10:00:00Z'),
    updatedAt: new Date('2026-01-01T10:00:00Z'),
    publishedAt: new Date('2026-01-02T10:00:00Z'),
    ...overrides,
  }
}

export const anime: Category = { id: 'anime', name: 'Anime', slug: 'anime', suit: '♠', order: 1 }
export const juegos: Category = {
  id: 'juegos',
  name: 'Videojuegos',
  slug: 'juegos',
  suit: '♥',
  order: 2,
}

export function makeComment(overrides: Partial<Comment> = {}): Comment {
  return {
    id: 'c1',
    authorId: 'member',
    authorName: 'Ana',
    content: '¡Me encanta!',
    createdAt: new Date('2026-01-03T10:00:00Z'),
    ...overrides,
  }
}
