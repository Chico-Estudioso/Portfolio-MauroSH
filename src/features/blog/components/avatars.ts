import type { BuiltinAvatarId } from '../types'
import {
  AVATAR_BLOCK,
  AVATAR_CHIP,
  AVATAR_HEART,
  AVATAR_JOKER,
  AVATAR_SWORD,
  BOLT,
  PICKAXE,
  STRAW_HAT,
  type PixelMap,
} from './pixelMaps'

/** Avatares a elegir en el perfil (los ids deben coincidir con firestore.rules) */
export const AVATARS: Record<BuiltinAvatarId, { label: string; map: PixelMap }> = {
  joker: { label: 'Joker', map: AVATAR_JOKER },
  pico: { label: 'Pico', map: PICKAXE },
  sombrero: { label: 'Sombrero de paja', map: STRAW_HAT },
  rayo: { label: 'Rayo', map: BOLT },
  ficha: { label: 'Ficha de póker', map: AVATAR_CHIP },
  bloque: { label: 'Bloque de hierba', map: AVATAR_BLOCK },
  corazon: { label: 'Corazón', map: AVATAR_HEART },
  espada: { label: 'Espada', map: AVATAR_SWORD },
}
