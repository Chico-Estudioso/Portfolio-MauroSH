import type { Lists } from '../hooks/usePortfolio'
import type { PrivateFields, Profile } from '../types'

export interface CvData {
  profile: Profile
  /** Solo elementos visibles */
  lists: Lists
  /** null = CV público (sin teléfono ni dirección) */
  privateData: PrivateFields | null
}

/** Markdown -> texto plano sencillo para el PDF */
export function markdownToText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__|\*|_|`|~~)/g, '')
    .replace(/^>\s?/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function cvFileName(name: string, complete: boolean): string {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `CV-${base || 'portfolio'}${complete ? '-completo' : ''}.pdf`
}

/** Líneas de contacto; los datos privados solo aparecen en el CV completo */
export function contactLines({ profile, privateData }: CvData): string[] {
  const lines = [profile.email, profile.location, profile.github, profile.linkedin]
  if (privateData) lines.push(privateData.phone, privateData.address)
  return lines.map((l) => l.trim()).filter(Boolean)
}
