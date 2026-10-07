import { PixelArt } from './PixelArt'
import { JOKER_BACK, JOKER_FRONT } from './pixelMaps'

/** Carta Joker pixel art que gira en 3D (decorativa; quieta con prefers-reduced-motion) */
export function JokerCard({ className }: { className?: string }) {
  return (
    <div className={['joker-card', className].filter(Boolean).join(' ')} aria-hidden="true">
      <div className="joker-card__spin">
        <PixelArt map={JOKER_FRONT} className="joker-card__face" />
        <PixelArt map={JOKER_BACK} className="joker-card__face joker-card__face--back" />
        <span className="joker-card__shine" />
      </div>
    </div>
  )
}
