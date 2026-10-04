import { describe, expect, it } from 'vitest'
import {
  base64ToBytes,
  bytesToBase64,
  isMediaRef,
  mediaIdOf,
  splitChunks,
  validateUpload,
} from './encoding'

describe('referencias media:', () => {
  it('reconoce y extrae el id', () => {
    expect(isMediaRef('media:abc')).toBe(true)
    expect(isMediaRef('media:')).toBe(false)
    expect(isMediaRef('https://x.com/a.png')).toBe(false)
    expect(mediaIdOf('media:abc')).toBe('abc')
    expect(mediaIdOf('https://x')).toBeNull()
  })
})

describe('splitChunks', () => {
  it('trocea respetando el tamaño y se recompone igual', () => {
    const text = 'a'.repeat(25)
    const chunks = splitChunks(text, 10)
    expect(chunks.map((c) => c.length)).toEqual([10, 10, 5])
    expect(chunks.join('')).toBe(text)
  })
})

describe('base64', () => {
  it('ida y vuelta sin pérdidas, también con archivos grandes', () => {
    const bytes = new Uint8Array(100_000).map((_, i) => (i * 31) % 256)
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes)
  })
})

describe('validateUpload', () => {
  it('PDF: tipo y tamaño', () => {
    expect(validateUpload({ type: 'application/pdf', size: 1000 }, 'pdf')).toBeNull()
    expect(validateUpload({ type: 'image/png', size: 1000 }, 'pdf')).toMatch(/PDF/)
    expect(validateUpload({ type: 'application/pdf', size: 5_000_000 }, 'pdf')).toMatch(/4,5/)
  })

  it('imágenes: rechaza SVG y otros tipos', () => {
    expect(validateUpload({ type: 'image/png', size: 1000 }, 'image')).toBeNull()
    expect(validateUpload({ type: 'image/svg+xml', size: 1000 }, 'image')).toMatch(/Formato/)
  })
})
