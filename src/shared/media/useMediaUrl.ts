import { useEffect, useState } from 'react'
import { isMediaRef } from './encoding'

function directUrl(value: string): string | null {
  const v = value.trim()
  return /^https?:\/\//i.test(v) || v.startsWith('blob:') || v.startsWith('data:image/') ? v : null
}

/**
 * Convierte el valor de un campo de imagen en una URL utilizable:
 * - "media:<id>" -> carga el archivo de Firestore y devuelve una URL blob:
 * - "https://..." -> tal cual
 * - otra cosa -> null
 */
export function useMediaUrl(value: string | null | undefined): string | null {
  const ref = value?.trim() ?? ''
  const [loaded, setLoaded] = useState<{ ref: string; url: string | null } | null>(null)

  useEffect(() => {
    if (!isMediaRef(ref)) return
    let active = true
    import('./media')
      .then(({ loadMedia }) => loadMedia(ref))
      .then(
        (media) => {
          if (active) setLoaded({ ref, url: media.url })
        },
        () => {
          if (active) setLoaded({ ref, url: null })
        },
      )
    return () => {
      active = false
    }
  }, [ref])

  if (!ref) return null
  if (isMediaRef(ref)) return loaded?.ref === ref ? loaded.url : null
  return directUrl(ref)
}
