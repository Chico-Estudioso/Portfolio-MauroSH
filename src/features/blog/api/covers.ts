import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { storage } from '@/lib/firebase'
import { LIMITS } from '../types'
import { slugify } from '../utils/slugify'

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']

export function validateCover(file: File): string | null {
  if (!ALLOWED.includes(file.type)) return 'Formato no permitido. Usa PNG, JPG, WebP, GIF o AVIF.'
  if (file.size >= LIMITS.coverBytes) return 'La imagen debe pesar menos de 5 MB.'
  return null
}

/** Solo admin. Sube la portada a Storage y devuelve su URL pública (con token). */
export async function uploadCover(file: File): Promise<string> {
  const error = validateCover(file)
  if (error) throw new Error(error)
  const dot = file.name.lastIndexOf('.')
  const base = slugify(dot > 0 ? file.name.slice(0, dot) : file.name) || 'portada'
  const ext = dot > 0 ? file.name.slice(dot + 1).toLowerCase() : 'img'
  const fileRef = ref(storage, `blog/covers/${Date.now().toString()}-${base}.${ext}`)
  await uploadBytes(fileRef, file, { contentType: file.type })
  return getDownloadURL(fileRef)
}
