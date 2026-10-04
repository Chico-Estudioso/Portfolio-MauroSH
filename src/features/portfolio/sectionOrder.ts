import { SECTIONS, type CustomSectionFields, type Item, type SectionKey } from './types'

export const customKey = (id: string): SectionKey => `custom:${id}`

/**
 * Orden final de las secciones de la home:
 * 1) las del orden guardado que sigan existiendo,
 * 2) las fijas que falten, en su orden por defecto,
 * 3) las propias que falten, por su campo order.
 */
export function resolveSectionOrder(
  saved: SectionKey[],
  customSections: Pick<Item<'customSections'>, 'id' | 'order'>[],
): SectionKey[] {
  const fixed: SectionKey[] = SECTIONS.map((s) => s.id)
  const custom = [...customSections].sort((a, b) => a.order - b.order).map((c) => customKey(c.id))
  const all = new Set<SectionKey>([...fixed, ...custom])
  const result: SectionKey[] = []
  for (const key of saved) {
    if (all.has(key) && !result.includes(key)) result.push(key)
  }
  for (const key of [...fixed, ...custom]) {
    if (!result.includes(key)) result.push(key)
  }
  return result
}

export function sectionTitle(
  key: SectionKey,
  customSections: (CustomSectionFields & { id: string })[],
  fixedTitle: (id: string) => string,
): string {
  if (key.startsWith('custom:')) {
    const id = key.slice('custom:'.length)
    return customSections.find((c) => c.id === id)?.title ?? 'Sección'
  }
  return fixedTitle(key)
}
