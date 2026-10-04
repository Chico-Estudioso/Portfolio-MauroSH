import { describe, expect, it } from 'vitest'
import { makeTexts, TEXT_DEFAULTS } from './texts'

describe('textos editables', () => {
  it('usa el texto editado o, si falta o está vacío, el de por defecto', () => {
    const t = makeTexts({ ctaCv: 'Mi CV', heroKicker: '   ', section_skills: 'Tecnologías' })
    expect(t('ctaCv')).toBe('Mi CV')
    expect(t('heroKicker')).toBe(TEXT_DEFAULTS.heroKicker)
    expect(t('section_skills')).toBe('Tecnologías')
    expect(t('section_proyectos')).toBe('Proyectos')
  })
})
