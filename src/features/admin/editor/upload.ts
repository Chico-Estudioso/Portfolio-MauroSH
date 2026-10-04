import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { validateCover } from '@/features/blog/api/covers'
import { slugify } from '@/features/blog/utils/slugify'
import { storage } from '@/lib/firebase'

export { validateCover as validateImage }

/** Sube una imagen del portfolio (foto, proyectos) a Storage. Solo admin. */
export async function uploadPortfolioImage(file: File): Promise<string> {
  const error = validateCover(file)
  if (error) throw new Error(error)
  const dot = file.name.lastIndexOf('.')
  const base = slugify(dot > 0 ? file.name.slice(0, dot) : file.name) || 'imagen'
  const ext = dot > 0 ? file.name.slice(dot + 1).toLowerCase() : 'img'
  const fileRef = ref(storage, `portfolio/${Date.now().toString()}-${base}.${ext}`)
  await uploadBytes(fileRef, file, { contentType: file.type })
  return getDownloadURL(fileRef)
}
