import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import {
  base64ToBytes,
  bytesToBase64,
  MAX_CHUNKS,
  MAX_FILE_BYTES,
  MEDIA_PREFIX,
  mediaIdOf,
  splitChunks,
  validateUpload,
} from './encoding'

const MAX_IMAGE_SIDE = 1200

export interface ImageOptions {
  /** Lado máximo en píxeles (por defecto 1200) */
  maxSide?: number
  /** Pixel art: PNG sin suavizar, para que los bordes sigan nítidos */
  pixel?: boolean
}

/** Reduce y recomprime una imagen en el navegador (WebP, o JPEG si no hay soporte) */
export async function compressImage(file: File, options: ImageOptions = {}): Promise<Blob> {
  const { maxSide = MAX_IMAGE_SIDE, pixel = false } = options
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se puede procesar la imagen en este navegador.')
  ctx.imageSmoothingEnabled = !pixel
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, type, quality)
    })
  if (pixel) {
    // PNG sin pérdida: el pixel art con WebP o JPEG se emborrona
    const png = await toBlob('image/png', 1)
    if (!png) throw new Error('No se ha podido procesar la imagen.')
    return png
  }
  const webp = await toBlob('image/webp', 0.82)
  if (webp?.type === 'image/webp') return webp
  const jpeg = await toBlob('image/jpeg', 0.85)
  if (!jpeg) throw new Error('No se ha podido comprimir la imagen.')
  return jpeg
}

/**
 * Sube una imagen o un PDF a Firestore (colección media, troceado en base64).
 * Devuelve la referencia "media:<id>" para guardar en el campo correspondiente.
 */
export async function uploadMedia(
  file: File,
  kind: 'image' | 'pdf',
  uid: string,
  imageOptions?: ImageOptions,
): Promise<string> {
  const invalid = validateUpload(file, kind)
  if (invalid) throw new Error(invalid)

  const blob = kind === 'image' ? await compressImage(file, imageOptions) : file
  if (blob.size > MAX_FILE_BYTES) throw new Error('El archivo es demasiado grande.')

  const base64 = bytesToBase64(new Uint8Array(await blob.arrayBuffer()))
  const chunks = splitChunks(base64)
  if (chunks.length > MAX_CHUNKS) throw new Error('El archivo es demasiado grande.')

  const ref = doc(collection(db, 'media'))
  // Primero los trozos, después el documento principal: nadie ve un archivo a medias
  for (const [index, data] of chunks.entries()) {
    await setDoc(doc(ref, 'chunks', String(index)), { data })
  }
  const dot = file.name.lastIndexOf('.')
  const baseName = dot > 0 ? file.name.slice(0, dot) : file.name
  await setDoc(ref, {
    name: (kind === 'image' && blob.type !== file.type
      ? `${baseName}.${blob.type.split('/')[1] ?? 'img'}`
      : file.name
    ).slice(0, 200),
    mime: blob.type || file.type,
    size: blob.size,
    chunks: chunks.length,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  })
  return `${MEDIA_PREFIX}${ref.id}`
}

/** Borra un archivo y sus trozos (solo admin). Ignora referencias que no son media:. */
export async function deleteMedia(mediaRef: string): Promise<void> {
  const id = mediaIdOf(mediaRef)
  if (!id) return
  const chunks = await getDocs(collection(db, 'media', id, 'chunks'))
  const batch = writeBatch(db)
  chunks.docs.forEach((c) => {
    batch.delete(c.ref)
  })
  await batch.commit()
  await deleteDoc(doc(db, 'media', id))
  urlCache.delete(id)
}

export interface LoadedMedia {
  url: string
  name: string
  mime: string
}

const urlCache = new Map<string, Promise<LoadedMedia>>()

async function fetchMedia(id: string): Promise<LoadedMedia> {
  const meta = await getDoc(doc(db, 'media', id))
  const data = meta.data()
  if (!data) throw new Error('Archivo no encontrado')
  const count = typeof data.chunks === 'number' ? data.chunks : 1
  const parts = await Promise.all(
    Array.from({ length: count }, (_, i) => getDoc(doc(db, 'media', id, 'chunks', String(i)))),
  )
  const base64 = parts
    .map((p) => {
      const d: unknown = p.data()?.data
      return typeof d === 'string' ? d : ''
    })
    .join('')
  const mime = typeof data.mime === 'string' ? data.mime : 'application/octet-stream'
  const blob = new Blob([base64ToBytes(base64)], { type: mime })
  return {
    url: URL.createObjectURL(blob),
    name: typeof data.name === 'string' ? data.name : 'archivo',
    mime,
  }
}

/** Carga (una sola vez por sesión) un archivo media y devuelve una URL blob: */
export function loadMedia(mediaRef: string): Promise<LoadedMedia> {
  const id = mediaIdOf(mediaRef)
  if (!id) return Promise.reject(new Error('Referencia no válida'))
  let promise = urlCache.get(id)
  if (!promise) {
    promise = fetchMedia(id)
    urlCache.set(id, promise)
    promise.catch(() => urlCache.delete(id))
  }
  return promise
}

/** Descarga un archivo media con su nombre (o abre la URL si ya está en Storage u otro sitio) */
export async function downloadMedia(mediaRef: string, fileName?: string): Promise<void> {
  const a = document.createElement('a')
  if (mediaRef.startsWith('https://')) {
    a.href = mediaRef
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  } else {
    const media = await loadMedia(mediaRef)
    a.href = media.url
    a.download = fileName ?? media.name
  }
  document.body.append(a)
  a.click()
  a.remove()
}
