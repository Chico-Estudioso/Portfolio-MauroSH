import type { Item, Profile } from '../types'

export const profile: Profile = {
  name: 'Mauro Serrano Hevia',
  headline: 'Programador IA, web y multiplataforma',
  about: 'Hola, soy **Mauro**.',
  email: 'mauro@example.com',
  github: 'https://github.com/Chico-Estudioso',
  linkedin: '',
  location: '',
  photoUrl: '',
  cvFile: '',
  updatedAt: null,
  updatedBy: '',
}

const meta = (id: string, order: number, visible = true) => ({
  id,
  order,
  visible,
  updatedAt: new Date('2026-10-01T10:00:00Z'),
  updatedBy: 'mauro',
})

export function skill(id: string, name: string, order: number, visible = true): Item<'skills'> {
  return { name, group: 'lenguajes', primary: true, ...meta(id, order, visible) }
}

export function experience(id: string, role: string, visible = true): Item<'experience'> {
  return {
    role,
    company: 'NTT DATA',
    location: 'España',
    start: '2024-10',
    end: '2025-01',
    kind: 'practicas',
    bullets: ['Testing automatizado'],
    ...meta(id, 0, visible),
  }
}
