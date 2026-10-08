import type { ReactNode } from 'react'
import { MediaImage } from '@/shared/media/MediaImage'
import type { ArtImage } from './types'
import { useArte } from './useArte'

interface ArtSlotProps {
  /** Ranura (ver ART_SLOTS) */
  slot: string
  /** El dibujo de serie, si no hay imagen propia */
  fallback: ReactNode
  className?: string
}

/** Imagen propia de una ranura o, si no hay, el dibujo de serie. Siempre decorativa. */
export function ArtSlot({ slot, fallback, className }: ArtSlotProps) {
  const image = useArte().slots[slot]
  if (!image) return <>{fallback}</>
  return <ArtImg image={image} className={className} />
}

export function ArtImg({ image, className }: { image: ArtImage; className?: string }) {
  return (
    <MediaImage
      source={image.src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={['arte-img', image.pixel && 'arte-img--pixel', className]
        .filter(Boolean)
        .join(' ')}
    />
  )
}
