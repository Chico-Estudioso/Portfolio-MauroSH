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

export const SOCIAL_ICONS = [
  'github',
  'linkedin',
  'x',
  'instagram',
  'youtube',
  'itch',
  'web',
  'mail',
  'otro',
] as const
export type SocialIcon = (typeof SOCIAL_ICONS)[number]
export const SOCIAL_ICON_LABEL: Record<SocialIcon, string> = {
  github: 'GitHub',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  instagram: 'Instagram',
  youtube: 'YouTube',
  itch: 'itch.io',
  web: 'Web',
  mail: 'Email',
  otro: 'Otro enlace',
}

export interface SocialFields {
  label: string
  url: string
  icon: SocialIcon
}

/** Sección libre creada por el admin (título + contenido markdown) */
export interface CustomSectionFields {
  title: string
  body: string
}

export interface ListFields {
  experience: ExperienceFields
  education: EducationFields
  projects: ProjectFields
  skills: SkillFields
  languages: LanguageFields
  socials: SocialFields
  customSections: CustomSectionFields
}

export type ListName = keyof ListFields
export const LIST_NAMES = [
  'experience',
  'education',
  'projects',
  'skills',
  'languages',
  'socials',
  'customSections',
] as const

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

/** Id de sección en el orden de la home: una fija o "custom:<id>" (sección propia) */
export type SectionKey = SectionId | `custom:${string}`

export type ThemeDefault = 'system' | 'light' | 'dark'

export interface SiteSettings extends EditMeta {
  hiddenSections: SectionKey[]
  sectionOrder: SectionKey[]
  defaultTheme: ThemeDefault
}

export interface SeoSettings extends EditMeta {
  title: string
  description: string
  image: string
}
