/** Imagen propia que sustituye a un dibujo pixel */
export interface ArtImage {
  /** "media:<id>" (Firestore) */
  src: string
  /** Pixel art: se escala con bordes nítidos */
  pixel: boolean
}

/** Avatar subido por el admin, además de los de serie */
export interface CustomAvatar extends ArtImage {
  /** "a-xxxx" (las reglas lo exigen así) */
  id: string
  label: string
}

export interface Arte {
  /** Ranura → imagen propia. Sin entrada, se ve el dibujo de serie. */
  slots: Record<string, ArtImage>
  avatars: CustomAvatar[]
}

export const EMPTY_ARTE: Arte = { slots: {}, avatars: [] }

export interface SlotInfo {
  id: string
  label: string
  /** Dónde se ve, para el panel */
  where: string
  /** Proporción de la ranura (CSS aspect-ratio) */
  ratio: string
  /** Tamaño recomendado del PNG */
  size: string
  /** Lado máximo al que se reduce al subir */
  maxSide: number
}

/** Piezas del blog que se pueden sustituir por un PNG propio */
export const ART_SLOTS: readonly SlotInfo[] = [
  {
    id: 'joker-cara',
    label: 'Carta Joker: cara',
    where: 'La carta que gira en el banner del blog',
    ratio: '18 / 26',
    size: '540 × 780 px',
    maxSide: 1000,
  },
  {
    id: 'joker-dorso',
    label: 'Carta Joker: dorso',
    where: 'La parte de atrás de la carta que gira',
    ratio: '18 / 26',
    size: '540 × 780 px',
    maxSide: 1000,
  },
  {
    id: 'pegatina-pico',
    label: 'Pegatina: pico',
    where: 'Flota arriba a la derecha del banner',
    ratio: '1 / 1',
    size: '256 × 256 px',
    maxSide: 512,
  },
  {
    id: 'pegatina-sombrero',
    label: 'Pegatina: sombrero',
    where: 'Flota abajo a la derecha del banner',
    ratio: '12 / 5',
    size: '480 × 200 px',
    maxSide: 512,
  },
  {
    id: 'pegatina-rayo',
    label: 'Pegatina: rayo',
    where: 'Flota en el centro del banner',
    ratio: '1 / 1',
    size: '256 × 256 px',
    maxSide: 512,
  },
  {
    id: 'sonrisa',
    label: 'Sonrisa del Joker',
    where: 'Bajo el título «El rincón secreto»',
    ratio: '3 / 1',
    size: '600 × 200 px',
    maxSide: 800,
  },
]

/** Ranura de un avatar de serie (para sustituirlo) */
export const avatarSlot = (id: string) => `avatar-${id}`

export const AVATAR_SLOT_INFO = { ratio: '1 / 1', size: '256 × 256 px', maxSide: 512 } as const
