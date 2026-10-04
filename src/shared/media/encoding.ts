/** Utilidades puras (sin Firebase) para guardar archivos en Firestore en trozos base64. */

export const MEDIA_PREFIX = 'media:'
/** Caracteres base64 por trozo: deja margen bajo el límite de 1 MiB por documento */
export const CHUNK_SIZE = 800_000
export const MAX_CHUNKS = 8
/** Tamaño máximo del archivo ya procesado (bytes) */
export const MAX_FILE_BYTES = 4_500_000

export const IMAGE_MIMES = ['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/avif']
export const PDF_MIME = 'application/pdf'

export function isMediaRef(value: string): boolean {
  return value.startsWith(MEDIA_PREFIX) && value.length > MEDIA_PREFIX.length
}

export function mediaIdOf(ref: string): string | null {
  return isMediaRef(ref) ? ref.slice(MEDIA_PREFIX.length) : null
}

export function splitChunks(text: string, size = CHUNK_SIZE): string[] {
  const chunks: string[] = []
  for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size))
  return chunks.length > 0 ? chunks : ['']
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const step = 0x8000
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step))
  }
  return btoa(binary)
}

export function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Comprueba tipo y tamaño antes de subir. Devuelve un mensaje de error o null. */
export function validateUpload(
  file: { type: string; size: number },
  kind: 'image' | 'pdf',
): string | null {
  if (kind === 'pdf') {
    if (file.type !== PDF_MIME) return 'El archivo debe ser un PDF.'
    if (file.size > MAX_FILE_BYTES) return 'El PDF no puede pasar de 4,5 MB.'
    return null
  }
  if (!IMAGE_MIMES.includes(file.type))
    return 'Formato no permitido. Usa PNG, JPG, WebP, GIF o AVIF.'
  // Las imágenes se comprimen antes de subir; este límite es para el original
  if (file.size > 20_000_000) return 'La imagen original no puede pasar de 20 MB.'
  return null
}
