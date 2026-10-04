import { Timestamp, type DocumentData } from 'firebase/firestore'
import {
  EXPERIENCE_KINDS,
  SECTIONS,
  SKILL_GROUPS,
  type EditMeta,
  type Item,
  type ItemMeta,
  type ListFields,
  type ListName,
  type PrivateProfile,
  type Profile,
  type SectionId,
  type SiteSettings,
} from '../types'

const str = (v: unknown): string => (typeof v === 'string' ? v : '')
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback)
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
const oneOf = <T extends string>(values: readonly T[], v: unknown, fallback: T): T =>
  typeof v === 'string' && (values as readonly string[]).includes(v) ? (v as T) : fallback

function toMeta(data: DocumentData): EditMeta {
  return {
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
    updatedBy: str(data.updatedBy),
  }
}

function toItemMeta(id: string, data: DocumentData): ItemMeta {
  return {
    id,
    order: typeof data.order === 'number' ? data.order : 0,
    visible: bool(data.visible, false),
    ...toMeta(data),
  }
}

/** Convierte los campos propios de cada lista; tolera datos incompletos */
export const FIELD_CONVERTERS: { [N in ListName]: (d: DocumentData) => ListFields[N] } = {
  experience: (d) => ({
    role: str(d.role),
    company: str(d.company),
    location: str(d.location),
    start: str(d.start),
    end: d.end === null ? null : str(d.end),
    kind: oneOf(EXPERIENCE_KINDS, d.kind, 'empleo'),
    bullets: strList(d.bullets),
  }),
  education: (d) => ({
    title: str(d.title),
    center: str(d.center),
    location: str(d.location),
    start: str(d.start),
    end: d.end === null ? null : str(d.end),
    thesis: str(d.thesis),
  }),
  projects: (d) => ({
    title: str(d.title),
    description: str(d.description),
    stack: strList(d.stack),
    url: str(d.url),
    repoUrl: str(d.repoUrl),
    imageUrl: str(d.imageUrl),
    featured: bool(d.featured, false),
  }),
  skills: (d) => ({
    name: str(d.name),
    group: oneOf(SKILL_GROUPS, d.group, 'herramientas'),
    primary: bool(d.primary, true),
  }),
  languages: (d) => ({ name: str(d.name), level: str(d.level) }),
}

export function toItem<N extends ListName>(name: N, id: string, data: DocumentData): Item<N> {
  return { ...FIELD_CONVERTERS[name](data), ...toItemMeta(id, data) }
}

export function byOrder(a: ItemMeta, b: ItemMeta): number {
  return a.order - b.order || a.id.localeCompare(b.id)
}

export function toProfile(data: DocumentData | undefined): Profile | null {
  if (!data) return null
  return {
    name: str(data.name),
    headline: str(data.headline),
    about: str(data.about),
    email: str(data.email),
    github: str(data.github),
    linkedin: str(data.linkedin),
    location: str(data.location),
    photoUrl: str(data.photoUrl),
    cvFile: str(data.cvFile),
    ...toMeta(data),
  }
}

export function toPrivate(data: DocumentData | undefined): PrivateProfile {
  return {
    phone: str(data?.phone),
    address: str(data?.address),
    birthDate: str(data?.birthDate),
    ...toMeta(data ?? {}),
  }
}

const SECTION_IDS = SECTIONS.map((s) => s.id)

export function toSiteSettings(data: DocumentData | undefined): SiteSettings {
  return {
    hiddenSections: strList(data?.hiddenSections).filter((s): s is SectionId =>
      (SECTION_IDS as string[]).includes(s),
    ),
    ...toMeta(data ?? {}),
  }
}
