import { useEffect } from 'react'
import { isMediaRef } from '@/shared/media/encoding'
import type { Profile, SeoSettings } from '../types'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!content) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.append(el)
  }
  el.content = content
}

/** Primer valor no vacío */
const firstFilled = (...values: string[]) => values.find((v) => v.trim() !== '') ?? ''

/**
 * Título, descripción y Open Graph desde Firestore (settings/seo), con el perfil de respaldo.
 * Nota: algunas redes no ejecutan JS al generar vistas previas (pendiente: meta estáticas).
 */
export function useSeo(seo: SeoSettings, profile: Profile | null) {
  const title = firstFilled(seo.title, profile ? `${profile.name} · ${profile.headline}` : '')
  const description = firstFilled(seo.description, profile?.headline ?? '')
  // Las imágenes guardadas en Firestore (media:) no sirven para las vistas previas de redes
  const image = seo.image.startsWith('https://') && !isMediaRef(seo.image) ? seo.image : ''

  useEffect(() => {
    if (title) document.title = title
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:image', image)
    setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary')
  }, [title, description, image])
}
