import { doc, onSnapshot, serverTimestamp, setDoc, type DocumentData } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { EMPTY_ARTE, type Arte, type ArtImage, type CustomAvatar } from './types'

const ref = () => doc(db, 'settings', 'arte')

function toImage(value: unknown): ArtImage | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  return typeof v.src === 'string' && v.src ? { src: v.src, pixel: v.pixel === true } : null
}

export function toArte(data: DocumentData | undefined): Arte {
  if (!data) return EMPTY_ARTE
  const slots: Record<string, ArtImage> = {}
  if (typeof data.slots === 'object' && data.slots !== null) {
    for (const [key, value] of Object.entries(data.slots as Record<string, unknown>)) {
      const image = toImage(value)
      if (image) slots[key] = image
    }
  }
  const avatars: CustomAvatar[] = Array.isArray(data.avatars)
    ? (data.avatars as unknown[]).flatMap((value) => {
        const image = toImage(value)
        const v = value as Record<string, unknown>
        return image && typeof v.id === 'string' && /^a-[a-z0-9]{4,30}$/.test(v.id)
          ? [{ ...image, id: v.id, label: typeof v.label === 'string' ? v.label : 'Avatar' }]
          : []
      })
    : []
  return { slots, avatars }
}

/** Arte del blog en tiempo real (vacío si aún no hay nada subido) */
export function subscribeArte(
  onData: (arte: Arte) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    ref(),
    (snap) => {
      onData(toArte(snap.exists() ? snap.data() : undefined))
    },
    onError,
  )
}

/** Solo admin: guarda todo el arte (las reglas comprueban la forma) */
export async function saveArte(arte: Arte, uid: string): Promise<void> {
  await setDoc(ref(), {
    slots: arte.slots,
    avatars: arte.avatars,
    avatarIds: arte.avatars.map((a) => a.id),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  })
}

/** Id nuevo para un avatar propio: "a-" + letras y números */
export function newAvatarId(): string {
  return `a-${Math.random().toString(36).slice(2, 10).padEnd(6, '0')}`
}
