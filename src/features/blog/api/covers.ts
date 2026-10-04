import { validateUpload } from '@/shared/media/encoding'

/** Validación previa de una portada (se comprime al subir) */
export function validateCover(file: File): string | null {
  return validateUpload(file, 'image')
}

/** Solo admin. Sube la portada a Firestore (media) y devuelve "media:<id>". */
export async function uploadCover(file: File, uid: string): Promise<string> {
  const { uploadMedia } = await import('@/shared/media/media')
  return uploadMedia(file, 'image', uid)
}
