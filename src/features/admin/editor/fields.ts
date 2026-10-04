import {
  EXPERIENCE_KINDS,
  EXPERIENCE_KIND_LABEL,
  SKILL_GROUPS,
  SKILL_GROUP_LABEL,
  SOCIAL_ICONS,
  SOCIAL_ICON_LABEL,
  type Item,
  type ListFields,
  type ListName,
} from '@/features/portfolio/types'

export type FieldType =
  | 'text'
  | 'url'
  | 'textarea'
  | 'markdown'
  | 'month'
  | 'monthOrCurrent'
  | 'lines'
  | 'csv'
  | 'select'
  | 'checkbox'
  | 'image'

export interface FieldDef<N extends ListName> {
  key: keyof ListFields[N] & string
  label: string
  type: FieldType
  required?: boolean
  max?: number
  help?: string
  options?: readonly { value: string; label: string }[]
}

interface ListConfig<N extends ListName> {
  label: string
  singular: string
  fields: FieldDef<N>[]
  empty: () => ListFields[N]
  summary: (item: Item<N>) => string
}

export const LIST_CONFIG: { [N in ListName]: ListConfig<N> } = {
  experience: {
    label: 'Experiencia',
    singular: 'experiencia',
    fields: [
      { key: 'role', label: 'Puesto', type: 'text', required: true, max: 120 },
      { key: 'company', label: 'Empresa', type: 'text', required: true, max: 120 },
      { key: 'location', label: 'Ubicación', type: 'text', max: 120 },
      {
        key: 'kind',
        label: 'Tipo',
        type: 'select',
        options: EXPERIENCE_KINDS.map((k) => ({ value: k, label: EXPERIENCE_KIND_LABEL[k] })),
      },
      { key: 'start', label: 'Inicio', type: 'month' },
      { key: 'end', label: 'Fin', type: 'monthOrCurrent' },
      {
        key: 'bullets',
        label: 'Logros y tareas',
        type: 'lines',
        help: 'Una por línea (máximo 12).',
      },
    ],
    empty: () => ({
      role: '',
      company: '',
      location: '',
      start: '',
      end: '',
      kind: 'empleo',
      bullets: [],
    }),
    summary: (i) => [i.role, i.company].filter(Boolean).join(' · '),
  },
  education: {
    label: 'Formación',
    singular: 'formación',
    fields: [
      { key: 'title', label: 'Titulación', type: 'text', required: true, max: 150 },
      { key: 'center', label: 'Centro', type: 'text', max: 150 },
      { key: 'location', label: 'Ubicación', type: 'text', max: 120 },
      { key: 'start', label: 'Inicio', type: 'month' },
      { key: 'end', label: 'Fin', type: 'monthOrCurrent' },
      { key: 'thesis', label: 'Proyecto final (TFG)', type: 'text', max: 300 },
    ],
    empty: () => ({ title: '', center: '', location: '', start: '', end: '', thesis: '' }),
    summary: (i) => i.title,
  },
  projects: {
    label: 'Proyectos',
    singular: 'proyecto',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, max: 120 },
      { key: 'description', label: 'Descripción', type: 'textarea', max: 2000 },
      { key: 'stack', label: 'Tecnologías', type: 'csv', help: 'Separadas por comas.' },
      { key: 'url', label: 'Enlace al proyecto', type: 'url', max: 500 },
      { key: 'repoUrl', label: 'Repositorio', type: 'url', max: 500 },
      { key: 'imageUrl', label: 'Imagen', type: 'image' },
      { key: 'featured', label: 'Destacado', type: 'checkbox' },
    ],
    empty: () => ({
      title: '',
      description: '',
      stack: [],
      url: '',
      repoUrl: '',
      imageUrl: '',
      featured: false,
    }),
    summary: (i) => i.title,
  },
  skills: {
    label: 'Skills',
    singular: 'skill',
    fields: [
      { key: 'name', label: 'Nombre', type: 'text', required: true, max: 60 },
      {
        key: 'group',
        label: 'Grupo',
        type: 'select',
        options: SKILL_GROUPS.map((g) => ({ value: g, label: SKILL_GROUP_LABEL[g] })),
      },
      {
        key: 'primary',
        label: 'Principal',
        type: 'checkbox',
        help: 'Desmarcado = aparece como secundaria («también»).',
      },
    ],
    empty: () => ({ name: '', group: 'lenguajes', primary: true }),
    summary: (i) => `${i.name} · ${SKILL_GROUP_LABEL[i.group]}`,
  },
  languages: {
    label: 'Idiomas',
    singular: 'idioma',
    fields: [
      { key: 'name', label: 'Idioma', type: 'text', required: true, max: 40 },
      { key: 'level', label: 'Nivel', type: 'text', max: 60 },
    ],
    empty: () => ({ name: '', level: '' }),
    summary: (i) => [i.name, i.level].filter(Boolean).join(' · '),
  },
  socials: {
    label: 'Redes y enlaces',
    singular: 'enlace',
    fields: [
      { key: 'label', label: 'Nombre', type: 'text', required: true, max: 40 },
      {
        key: 'url',
        label: 'URL (o mailto:correo@…)',
        type: 'url',
        required: true,
        max: 500,
      },
      {
        key: 'icon',
        label: 'Icono',
        type: 'select',
        options: SOCIAL_ICONS.map((i) => ({ value: i, label: SOCIAL_ICON_LABEL[i] })),
      },
    ],
    empty: () => ({ label: '', url: '', icon: 'web' }),
    summary: (i) => `${i.label} · ${SOCIAL_ICON_LABEL[i.icon]}`,
  },
  customSections: {
    label: 'Secciones propias',
    singular: 'sección',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, max: 80 },
      { key: 'body', label: 'Contenido', type: 'markdown', max: 10000 },
    ],
    empty: () => ({ title: '', body: '' }),
    summary: (i) => i.title,
  },
}

/** Extrae solo los campos propios (sin id, orden, visible ni historial) */
export function fieldsOf<N extends ListName>(name: N, item: Item<N>): ListFields[N] {
  const out = LIST_CONFIG[name].empty() as unknown as Record<string, unknown>
  const source = item as unknown as Record<string, unknown>
  for (const key of Object.keys(out)) out[key] = source[key]
  return out as unknown as ListFields[N]
}

/** Errores de validación (los mismos límites que las reglas) */
export function validate<N extends ListName>(name: N, values: ListFields[N]): string | null {
  const record = values as unknown as Record<string, unknown>
  for (const field of LIST_CONFIG[name].fields) {
    const v = record[field.key]
    if (field.required && (typeof v !== 'string' || v.trim() === '')) {
      return `«${field.label}» es obligatorio.`
    }
    if (field.max && typeof v === 'string' && v.length > field.max) {
      return `«${field.label}» no puede pasar de ${String(field.max)} caracteres.`
    }
    if (field.type === 'lines' && Array.isArray(v) && v.length > 12) {
      return `«${field.label}»: máximo 12 líneas.`
    }
  }
  return null
}
