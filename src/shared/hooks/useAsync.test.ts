import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAsync } from './useAsync'

describe('useAsync', () => {
  it('pasa de loading a success', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.resolve(42)))
    expect(result.current.status).toBe('loading')
    await waitFor(() => {
      expect(result.current).toMatchObject({ status: 'success', data: 42 })
    })
  })

  it('expone el error', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.reject(new Error('fallo'))))
    await waitFor(() => {
      expect(result.current.status).toBe('error')
    })
  })

  it('reload mantiene los datos mientras recarga', async () => {
    let n = 0
    let resolveNext: (v: number) => void = () => undefined
    const load = vi.fn(() => {
      n += 1
      if (n === 1) return Promise.resolve(1)
      return new Promise<number>((r) => {
        resolveNext = r
      })
    })
    const { result } = renderHook(() => useAsync(load))
    await waitFor(() => {
      expect(result.current).toMatchObject({ status: 'success', data: 1 })
    })
    act(() => {
      result.current.reload()
    })
    expect(result.current).toMatchObject({ status: 'success', data: 1 })
    act(() => {
      resolveNext(2)
    })
    await waitFor(() => {
      expect(result.current).toMatchObject({ status: 'success', data: 2 })
    })
  })

  it('al cambiar la clave vuelve a loading', async () => {
    const { result, rerender } = renderHook(({ k }) => useAsync(() => Promise.resolve(k), k), {
      initialProps: { k: 'a' },
    })
    await waitFor(() => {
      expect(result.current.status).toBe('success')
    })
    rerender({ k: 'b' })
    expect(result.current.status).toBe('loading')
    await waitFor(() => {
      expect(result.current).toMatchObject({ status: 'success', data: 'b' })
    })
  })
})
