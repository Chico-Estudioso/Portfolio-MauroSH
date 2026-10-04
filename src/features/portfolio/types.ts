/** Metadatos comunes de todo lo editable (historial simple: quién y cuándo) */
export interface EditMeta {
  updatedAt: Date | null
  updatedBy: string
}

/** Campos comunes de los elementos de lista */
export interface ItemMeta extends EditMeta {
  id: string
  order: number
  visible: boolean
}

export const EXPERIENCE_KINDS = ['empleo', 'practicas', 'freelance', 'proyecto'] as const
export type ExperienceKind = (typeof EXPERIENCE_KINDS)[number]
export const EXPERIENCE_KIND_LABEL: Record<ExperienceKind, string> = {
  empleo: 'Empleo',
  practicas: 'Prácticas',
  freelance: 'Freelance',
  proyecto: 'Proyecto',
}

export const SKILL_GROUPS = ['lenguajes', 'frameworks', 'datos', 'herramientas'] as const
export type SkillGroup = (typeof SKILL_GROUPS)[number]
export const SKILL_GROUP_LABEL: Record<SkillGroup, string> = {
  lenguajes: 'Lenguajes',
  frameworks: 'Frameworks',
  datos: 'Datos e IA',
  herramientas: 'Herramientas',
}

export interface ExperienceFields {
  role: string
  company: string
  location: string
  /** "AAAA-MM" o vacío */
  start: string
  /** "AAAA-MM", vacío, o null = actualidad */
  end: string | null
  kind: ExperienceKind
  bullets: string[]
}

export interface EducationFields {
  title: string
  center: string
  location: string
  start: string
  end: string | null
  thesis: string
}

export interface ProjectFields {
  title: string
  description: string
  stack: string[]
  url: string
  repoUrl: string
  imageUrl: string
  featured: boolean
}

export interface SkillFields {
  name: string
  group: SkillGroup
  /** true = principal; false = "también" */
  primary: boolean
}

export interface LanguageFields {
  name: string
  level: string
}

export interface ListFields {
  experience: ExperienceFields
  education: EducationFields
  projects: ProjectFields
  skills: SkillFields
  languages: LanguageFields
}

export type ListName = keyof ListFields
export const LIST_NAMES = ['experience', 'education', 'projects', 'skills', 'languages'] as const

export type Item<N extends ListName> = ListFields[N] & ItemMeta

export interface ProfileFields {
  name: string
  headline: string
  about: string
  email: string
  github: string
  linkedin: string
  location: string
  photoUrl: string
  /** "media:<id>" del CV en PDF subido, o vacío (se genera automáticamente) */
  cvFile: string
}
export type Profile = ProfileFields & EditMeta

export interface PrivateFields {
  phone: string
  address: string
  birthDate: string
}
export type PrivateProfile = PrivateFields & EditMeta

/** Secciones de la home (también los ids de ancla) */
export const SECTIONS = [
  { id: 'sobre-mi', label: 'Sobre mí' },
  { id: 'experiencia', label: 'Experiencia' },
  { id: 'formacion', label: 'Formación' },
  { id: 'proyectos', label: 'Proyectos' },
  { id: 'skills', label: 'Skills' },
  { id: 'idiomas', label: 'Idiomas' },
  { id: 'contacto', label: 'Contacto' },
] as const
export type SectionId = (typeof SECTIONS)[number]['id']

export interface SiteSettings extends EditMeta {
  hiddenSections: SectionId[]
}
