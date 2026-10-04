import { describe, expect, it } from 'vitest'
import { resolveSectionOrder } from './sectionOrder'

describe('resolveSectionOrder', () => {
  it('sin orden guardado: fijas por defecto y luego las propias por su order', () => {
    const order = resolveSectionOrder(
      [],
      [
        { id: 'b', order: 2 },
        { id: 'a', order: 1 },
      ],
    )
    expect(order.slice(0, 2)).toEqual(['sobre-mi', 'experiencia'])
    expect(order.slice(-2)).toEqual(['custom:a', 'custom:b'])
  })

  it('respeta el orden guardado y añade al final lo que falte', () => {
    const order = resolveSectionOrder(['custom:a', 'proyectos'], [{ id: 'a', order: 0 }])
    expect(order[0]).toBe('custom:a')
    expect(order[1]).toBe('proyectos')
    expect(order).toContain('sobre-mi')
    expect(order).toHaveLength(8)
  })

  it('descarta secciones propias borradas y duplicados', () => {
    const order = resolveSectionOrder(['custom:borrada', 'skills', 'skills'], [])
    expect(order).not.toContain('custom:borrada')
    expect(order.filter((k) => k === 'skills')).toHaveLength(1)
  })
})
