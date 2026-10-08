import type { Profile, Stats } from '../types'

/** Puntos por cada cosa que haces en el blog (editable aquí) */
export const XP_PER: Record<keyof Stats, number> = {
  posts: 10,
  reviews: 10,
  threads: 8,
  comments: 3,
  reactionsReceived: 2,
  reactionsGiven: 1,
}

/** Niveles con nombres de jugadas de póker: puntos mínimos para cada uno */
export const LEVELS = [
  { name: 'Carta suelta', min: 0 },
  { name: 'Pareja', min: 10 },
  { name: 'Doble pareja', min: 30 },
  { name: 'Trío', min: 60 },
  { name: 'Escalera', min: 100 },
  { name: 'Color', min: 160 },
  { name: 'Full', min: 250 },
  { name: 'Póker', min: 400 },
  { name: 'Escalera de color', min: 600 },
  { name: 'Joker', min: 1000 },
] as const

export function xpOf(stats: Stats): number {
  return (Object.keys(XP_PER) as (keyof Stats)[]).reduce(
    (total, key) => total + stats[key] * XP_PER[key],
    0,
  )
}

export interface LevelInfo {
  /** 1 = Carta suelta … 10 = Joker */
  number: number
  name: string
  xp: number
  /** Puntos del nivel actual y del siguiente (null en el último) */
  min: number
  next: number | null
  /** De 0 a 1, cuánto falta para el siguiente */
  progress: number
}

export function levelFor(xp: number): LevelInfo {
  let index = 0
  LEVELS.forEach((level, i) => {
    if (xp >= level.min) index = i
  })
  const current = LEVELS[index] ?? LEVELS[0]
  const next = LEVELS[index + 1]
  return {
    number: index + 1,
    name: current.name,
    xp,
    min: current.min,
    next: next ? next.min : null,
    progress: next ? (xp - current.min) / (next.min - current.min) : 1,
  }
}

/** Año en que nació el blog: medalla para los que llegaron ese año */
export const BLOG_BIRTH_YEAR = 2026

export interface Medal {
  id: string
  name: string
  description: string
  /** Palo o icono de la carta */
  icon: string
  earned: (profile: Profile) => boolean
  /** Especial: solo la da el admin a mano y no se ve hasta tenerla */
  special?: boolean
}

/** Medallas en forma de carta (lista editable aquí) */
export const MEDALS: readonly Medal[] = [
  {
    id: 'primera-palabra',
    name: 'Primera palabra',
    description: 'Escribe tu primer comentario.',
    icon: '♣',
    earned: (p) => p.stats.comments >= 1,
  },
  {
    id: 'primera-carta',
    name: 'Primera carta',
    description: 'Publica tu primer post, ficha o hilo.',
    icon: '♠',
    earned: (p) => p.stats.posts + p.stats.reviews + p.stats.threads >= 1,
  },
  {
    id: 'coleccionista',
    name: 'Coleccionista',
    description: 'Publica 10 fichas de reseña.',
    icon: '♦',
    earned: (p) => p.stats.reviews >= 10,
  },
  {
    id: 'tertulia',
    name: 'Tertulia',
    description: 'Un hilo tuyo con 20 respuestas de otros.',
    icon: '💬',
    earned: (p) => p.bestThread >= 20,
  },
  {
    id: 'montana-de-fichas',
    name: 'Montaña de fichas',
    description: 'Recibe 50 fichas de reacción.',
    icon: '🔥',
    earned: (p) => p.stats.reactionsReceived >= 50,
  },
  {
    id: 'generoso',
    name: 'Manos generosas',
    description: 'Da 100 fichas de reacción.',
    icon: '♥',
    earned: (p) => p.stats.reactionsGiven >= 100,
  },
  {
    id: 'vip',
    name: 'Mesa VIP',
    description: 'Ser miembro VIP.',
    icon: '💜',
    earned: (p) => p.vip,
  },
  {
    id: 'fundador',
    name: 'De la primera partida',
    description: `Entrar en el blog en ${String(BLOG_BIRTH_YEAR)}, el año en que nació.`,
    icon: '🃏',
    earned: (p) => p.joinedAt?.getFullYear() === BLOG_BIRTH_YEAR,
  },
]

/** Medallas especiales que da el admin a mano (lista editable aquí; ids de ≤ 40 caracteres) */
export const SPECIAL_MEDALS: readonly Medal[] = (
  [
    ['leyenda', 'Leyenda de la mesa', 'Por ser historia viva del blog.', '👑'],
    ['cazabugs', 'Cazabugs', 'Encontró un fallo en la web y avisó.', '🐛'],
    ['artista', 'Artista del pixel', 'Por un dibujo, un fanart o algo creativo.', '🎨'],
    ['campeon', 'Campeón del torneo', 'Ganó una partida o reto del blog.', '🏆'],
    ['amigo', 'Amigo de la casa', 'Por estar siempre ahí.', '🍕'],
  ] as const
).map(([id, name, description, icon]) => ({
  id,
  name,
  description,
  icon,
  special: true,
  earned: (p: Profile) => p.medals.includes(id),
}))

const ALL_MEDALS = [...MEDALS, ...SPECIAL_MEDALS]

export function earnedMedals(profile: Profile): Medal[] {
  return ALL_MEDALS.filter((m) => m.earned(profile))
}

/** Las que se enseñan en un perfil: todas las normales y las especiales que tenga */
export function medalsToShow(profile: Profile): Medal[] {
  return [...SPECIAL_MEDALS.filter((m) => m.earned(profile)), ...MEDALS]
}
