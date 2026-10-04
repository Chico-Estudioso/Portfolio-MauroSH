import type { ImgHTMLAttributes } from 'react'
import { useMediaUrl } from './useMediaUrl'

type MediaImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  /** "media:<id>" o una URL https */
  source: string | null | undefined
}

/** <img> que entiende referencias media: (archivos guardados en Firestore) */
export function MediaImage({ source, alt = '', ...rest }: MediaImageProps) {
  const url = useMediaUrl(source)
  if (!url) return null
  return <img src={url} alt={alt} {...rest} />
}
