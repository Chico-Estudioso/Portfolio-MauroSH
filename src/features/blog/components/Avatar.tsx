import { ArtImg } from '../arte/ArtSlot'
import { avatarSlot } from '../arte/types'
import { useArte } from '../arte/useArte'
import { AVATAR_IDS, type AvatarId, type BuiltinAvatarId } from '../types'
import { AVATARS } from './avatars'
import { PixelArt } from './PixelArt'

const isBuiltin = (id: string): id is BuiltinAvatarId =>
  (AVATAR_IDS as readonly string[]).includes(id)

/**
 * Avatar decorativo (el nombre ya va al lado en texto): uno propio del admin, uno de serie
 * sustituido por un PNG, o el dibujo pixel de serie. Si no se encuentra, el Joker.
 */
export function Avatar({ id, size = 'md' }: { id: AvatarId; size?: 'sm' | 'md' | 'lg' }) {
  const arte = useArte()
  const custom = arte.avatars.find((a) => a.id === id)
  const builtin: BuiltinAvatarId = isBuiltin(id) ? id : 'joker'
  // Uno propio borrado cae al Joker (con su PNG si lo tiene)
  const image = custom ?? arte.slots[avatarSlot(builtin)]
  return (
    <span className={`avatar avatar--${size}`}>
      {image ? <ArtImg image={image} /> : <PixelArt map={AVATARS[builtin].map} />}
    </span>
  )
}
