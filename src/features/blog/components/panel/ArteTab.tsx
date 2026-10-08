import { useId, useState, type ReactNode, type SubmitEvent } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { newAvatarId, saveArte } from '../../arte/api'
import { ArtImg, ArtSlot } from '../../arte/ArtSlot'
import {
  ART_SLOTS,
  AVATAR_SLOT_INFO,
  avatarSlot,
  type Arte,
  type ArtImage,
  type SlotInfo,
} from '../../arte/types'
import { useArte } from '../../arte/useArte'
import { AVATAR_IDS } from '../../types'
import { Avatar } from '../Avatar'
import { AVATARS } from '../avatars'
import { JokerSmile } from '../JokerSmile'
import { PixelArt } from '../PixelArt'
import { BOLT, JOKER_BACK, JOKER_FRONT, PICKAXE, STRAW_HAT } from '../pixelMaps'

const FALLBACK: Record<string, ReactNode> = {
  'joker-cara': <PixelArt map={JOKER_FRONT} />,
  'joker-dorso': <PixelArt map={JOKER_BACK} />,
  'pegatina-pico': <PixelArt map={PICKAXE} />,
  'pegatina-sombrero': <PixelArt map={STRAW_HAT} />,
  'pegatina-rayo': <PixelArt map={BOLT} />,
  sonrisa: <JokerSmile />,
}

async function upload(file: File, uid: string, maxSide: number, pixel: boolean) {
  const { uploadMedia } = await import('@/shared/media/media')
  return uploadMedia(file, 'image', uid, { maxSide, pixel })
}

async function forget(src: string | undefined) {
  if (!src) return
  const { deleteMedia } = await import('@/shared/media/media')
  // Si falla, solo queda un archivo huérfano: no merece romper el guardado
  await deleteMedia(src).catch(() => undefined)
}

/**
 * Arte propio: sustituir la carta, las pegatinas, la sonrisa y los avatares por PNG propios,
 * y añadir avatares nuevos. Se guarda en Firestore (como la foto del portfolio) y se ve al
 * momento, sin desplegar.
 */
export function ArteTab() {
  const { user } = useAuth()
  const arte = useArte()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  async function run(change: (uid: string) => Promise<{ next: Arte; old?: string }>, done: string) {
    if (!user) return
    setBusy(true)
    setError(null)
    try {
      const { next, old } = await change(user.uid)
      await saveArte(next, user.uid)
      await forget(old)
      setAnnouncement(done)
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'No se ha podido guardar.')
    } finally {
      setBusy(false)
    }
  }

  function setSlot(slot: string, image: ArtImage | null, done: string, old?: string) {
    const slots = Object.fromEntries(
      Object.entries(arte.slots).filter(([key]) => key !== slot),
    ) as Arte['slots']
    if (image) slots[slot] = image
    return run(() => Promise.resolve({ next: { ...arte, slots }, old }), done)
  }

  function uploadSlot(slot: string, label: string, maxSide: number, file: File, pixel: boolean) {
    return run(async (uid) => {
      const src = await upload(file, uid, maxSide, pixel)
      return {
        next: { ...arte, slots: { ...arte.slots, [slot]: { src, pixel } } },
        old: arte.slots[slot]?.src,
      }
    }, `${label}: imagen nueva guardada.`)
  }

  return (
    <div className="panel-section arte-panel">
      <p className="field__help">
        Sube un PNG para sustituir cada dibujo. Se encaja solo en su sitio sin deformarse y se
        reduce si es muy grande. Marca «Pixel art» si es pixel art: así se escala con bordes nítidos
        y se guarda como PNG sin pérdida. «Volver al dibujo» lo deja como estaba.
      </p>

      <section className="card admin__block" aria-labelledby="arte-piezas">
        <h2 id="arte-piezas">Piezas del blog</h2>
        <ul className="arte-grid">
          {ART_SLOTS.map((info) => (
            <SlotCard
              key={info.id}
              info={info}
              image={arte.slots[info.id]}
              preview={<ArtSlot slot={info.id} fallback={FALLBACK[info.id]} />}
              busy={busy}
              onUpload={(file, pixel) =>
                void uploadSlot(info.id, info.label, info.maxSide, file, pixel)
              }
              onPixel={(pixel) => {
                const image = arte.slots[info.id]
                if (image) void setSlot(info.id, { ...image, pixel }, `${info.label}: guardado.`)
              }}
              onReset={() =>
                void setSlot(
                  info.id,
                  null,
                  `${info.label}: vuelve el dibujo.`,
                  arte.slots[info.id]?.src,
                )
              }
            />
          ))}
        </ul>
      </section>

      <section className="card admin__block" aria-labelledby="arte-avatares">
        <h2 id="arte-avatares">Avatares de serie</h2>
        <p className="field__help">
          Sustitúyelos por los tuyos: quien ya lo tenga elegido verá el nuevo al momento.
        </p>
        <ul className="arte-grid">
          {AVATAR_IDS.map((id) => {
            const slot = avatarSlot(id)
            const info: SlotInfo = {
              ...AVATAR_SLOT_INFO,
              id: slot,
              label: `Avatar: ${AVATARS[id].label}`,
              where: 'Perfiles de los miembros',
            }
            return (
              <SlotCard
                key={id}
                info={info}
                image={arte.slots[slot]}
                preview={<Avatar id={id} size="lg" />}
                busy={busy}
                onUpload={(file, pixel) =>
                  void uploadSlot(slot, info.label, info.maxSide, file, pixel)
                }
                onPixel={(pixel) => {
                  const image = arte.slots[slot]
                  if (image) void setSlot(slot, { ...image, pixel }, `${info.label}: guardado.`)
                }}
                onReset={() =>
                  void setSlot(
                    slot,
                    null,
                    `${info.label}: vuelve el dibujo.`,
                    arte.slots[slot]?.src,
                  )
                }
              />
            )
          })}
        </ul>
      </section>

      <CustomAvatars busy={busy} run={run} />

      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}

interface SlotCardProps {
  info: SlotInfo
  image: ArtImage | undefined
  preview: ReactNode
  busy: boolean
  onUpload: (file: File, pixel: boolean) => void
  onPixel: (pixel: boolean) => void
  onReset: () => void
}

function SlotCard({ info, image, preview, busy, onUpload, onPixel, onReset }: SlotCardProps) {
  const fileId = useId()
  const [pixel, setPixel] = useState(image?.pixel ?? true)
  return (
    <li className="arte-card">
      <div className="arte-card__preview" style={{ aspectRatio: info.ratio }}>
        {preview}
      </div>
      <div className="arte-card__body">
        <h3>{info.label}</h3>
        <p className="field__help">
          {info.where}. Ideal: {info.size}.{' '}
          {image ? <strong>Usando tu imagen.</strong> : 'Ahora: dibujo de serie.'}
        </p>
        <label className="switch switch--small">
          <input
            type="checkbox"
            checked={image ? image.pixel : pixel}
            disabled={busy}
            onChange={(e) => {
              setPixel(e.target.checked)
              if (image) onPixel(e.target.checked)
            }}
          />
          <span>Pixel art (bordes nítidos)</span>
        </label>
        <div className="arte-card__actions">
          <label htmlFor={fileId} className="button">
            {image ? 'Cambiar PNG' : 'Subir PNG'}
          </label>
          <input
            id={fileId}
            className="visually-hidden"
            type="file"
            accept="image/png,image/webp,image/gif,image/jpeg"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) onUpload(file, image ? image.pixel : pixel)
            }}
          />
          {image && (
            <button
              type="button"
              className="button button--danger"
              disabled={busy}
              onClick={() => {
                if (window.confirm(`¿Quitar tu imagen de «${info.label}» y volver al dibujo?`)) {
                  onReset()
                }
              }}
            >
              Volver al dibujo
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

type Run = (
  change: (uid: string) => Promise<{ next: Arte; old?: string }>,
  done: string,
) => Promise<void>

/** Avatares nuevos que los miembros pueden elegir además de los de serie */
function CustomAvatars({ busy, run }: { busy: boolean; run: Run }) {
  const arte = useArte()
  const ids = { name: useId(), file: useId(), pixel: useId() }
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [pixel, setPixel] = useState(true)
  const [formKey, setFormKey] = useState(0)

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const label = name.trim()
    if (!file || !label) return
    void run(async (uid) => {
      const src = await upload(file, uid, AVATAR_SLOT_INFO.maxSide, pixel)
      const avatar = { id: newAvatarId(), label: label.slice(0, 40), src, pixel }
      return { next: { ...arte, avatars: [...arte.avatars, avatar] } }
    }, `Avatar «${label}» añadido.`).then(() => {
      setName('')
      setFile(null)
      setFormKey((k) => k + 1)
    })
  }

  function remove(id: string, label: string) {
    if (!window.confirm(`¿Borrar el avatar «${label}»? Quien lo tenga pasará a ver el Joker.`)) {
      return
    }
    const old = arte.avatars.find((a) => a.id === id)?.src
    void run(
      () =>
        Promise.resolve({
          next: { ...arte, avatars: arte.avatars.filter((a) => a.id !== id) },
          old,
        }),
      `Avatar «${label}» borrado.`,
    )
  }

  return (
    <section className="card admin__block" aria-labelledby="arte-propios">
      <h2 id="arte-propios">Avatares propios</h2>
      <p className="field__help">
        Los que añadas aparecen en «Editar mi perfil» para que cualquiera los elija. Máximo 40.
      </p>
      {arte.avatars.length === 0 ? (
        <p>Aún no has añadido ninguno.</p>
      ) : (
        <ul className="arte-avatars">
          {arte.avatars.map((a) => (
            <li key={a.id}>
              <span className="avatar avatar--md">
                <ArtImg image={a} />
              </span>
              <span>{a.label}</span>
              <button
                type="button"
                className="link-button link-button--danger"
                disabled={busy}
                aria-label={`Borrar el avatar ${a.label}`}
                onClick={() => {
                  remove(a.id, a.label)
                }}
              >
                Borrar
              </button>
            </li>
          ))}
        </ul>
      )}

      {arte.avatars.length < 40 && (
        <form key={formKey} className="arte-add" onSubmit={handleAdd}>
          <div className="field">
            <label htmlFor={ids.name}>Nombre del avatar</label>
            <input
              id={ids.name}
              required
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
              }}
            />
          </div>
          <div className="field">
            <label htmlFor={ids.file}>PNG (ideal {AVATAR_SLOT_INFO.size})</label>
            <input
              id={ids.file}
              type="file"
              required
              accept="image/png,image/webp,image/gif,image/jpeg"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null)
              }}
            />
          </div>
          <label className="switch switch--small">
            <input
              id={ids.pixel}
              type="checkbox"
              checked={pixel}
              onChange={(e) => {
                setPixel(e.target.checked)
              }}
            />
            <span>Pixel art (bordes nítidos)</span>
          </label>
          <button type="submit" className="button button--primary" disabled={busy || !file}>
            Añadir avatar
          </button>
        </form>
      )}
    </section>
  )
}
