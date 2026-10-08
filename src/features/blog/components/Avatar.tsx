import type { AvatarId } from '../types'
import { AVATARS } from './avatars'
import { PixelArt } from './PixelArt'

/** Avatar pixel decorativo (el nombre ya va al lado en texto) */
export function Avatar({ id, size = 'md' }: { id: AvatarId; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`avatar avatar--${size}`}>
      <PixelArt map={AVATARS[id].map} />
    </span>
  )
}
