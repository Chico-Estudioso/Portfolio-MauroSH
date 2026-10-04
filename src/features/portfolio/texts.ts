import { SECTIONS, type SectionId } from './types'

/**
 * Textos de la web editables desde el modo edición (settings/texts).
 * Estos son los valores por defecto si el admin no ha escrito otros.
 */
const BASE_TEXTS = {
  heroKicker: 'Portfolio',
  ctaContact: 'Contactar',
  ctaCv: 'Descargar CV',
  contactIntro: '¿Hablamos? Estoy abierto a nuevas oportunidades.',
  contactEmail: 'Escríbeme',
  footer: '',
  underConstructionTitle: 'Portfolio en construcción',
  underConstructionText: 'Vuelve pronto.',
} as const

export type TextKey = keyof typeof BASE_TEXTS | `section_${SectionId}`

export const TEXT_DEFAULTS: Record<TextKey, string> = {
  ...BASE_TEXTS,
  ...(Object.fromEntries(SECTIONS.map((s) => [`section_${s.id}`, s.label])) as Record<
    `section_${SectionId}`,
    string
  >),
}

export const TEXT_LABELS: Record<TextKey, string> = {
  heroKicker: 'Antetítulo del hero',
  ctaContact: 'Botón «Contactar»',
  ctaCv: 'Botón «Descargar CV»',
  contactIntro: 'Texto de la sección de contacto',
  contactEmail: 'Botón de email (antes del correo)',
  footer: 'Pie de página',
  underConstructionTitle: 'Título si no hay perfil',
  underConstructionText: 'Texto si no hay perfil',
  ...(Object.fromEntries(
    SECTIONS.map((s) => [`section_${s.id}`, `Título de la sección «${s.label}»`]),
  ) as Record<`section_${SectionId}`, string>),
}

export const TEXT_KEYS = Object.keys(TEXT_DEFAULTS) as TextKey[]

export type Texts = (key: TextKey) => string

/** Devuelve el texto editado o, si está vacío o no existe, el de por defecto */
export function makeTexts(values: Record<string, string>): Texts {
  return (key) => {
    const value = values[key]?.trim()
    if (value) return value
    return TEXT_DEFAULTS[key]
  }
}
