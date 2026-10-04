import { describe, expect, it } from 'vitest'
import type { CvData } from './cvData'
import { contactLines, cvFileName, markdownToText } from './cvData'

const profile = {
  name: 'Mauro Serrano Hevia',
  headline: '',
  about: '',
  email: 'mauro@example.com',
  github: 'https://github.com/x',
  linkedin: '',
  location: '',
  photoUrl: '',
  cvFile: '',
  updatedAt: null,
  updatedBy: '',
}
const lists = {
  experience: [],
  education: [],
  projects: [],
  skills: [],
  languages: [],
  socials: [],
  customSections: [],
}
const privateData = { phone: '600111222', address: 'Calle Falsa 123', birthDate: '' }

describe('contactLines', () => {
  it('el CV público NUNCA incluye teléfono ni dirección', () => {
    const data: CvData = { profile, lists, privateData: null }
    const lines = contactLines(data)
    expect(lines).toEqual(['mauro@example.com', 'https://github.com/x'])
    expect(lines.join(' ')).not.toContain('600111222')
  })

  it('el CV completo sí los incluye', () => {
    expect(contactLines({ profile, lists, privateData })).toContain('600111222')
    expect(contactLines({ profile, lists, privateData })).toContain('Calle Falsa 123')
  })
})

describe('cvFileName', () => {
  it('sin acentos ni espacios', () => {
    expect(cvFileName('Mauro Serrano Hevia', false)).toBe('CV-Mauro-Serrano-Hevia.pdf')
    expect(cvFileName('Ñoño Ávila', true)).toBe('CV-Nono-Avila-completo.pdf')
  })
})

describe('markdownToText', () => {
  it('quita la sintaxis markdown', () => {
    expect(markdownToText('## Hola\n\n**Negrita** y [enlace](https://x.com)')).toBe(
      'Hola\n\nNegrita y enlace',
    )
  })
})
