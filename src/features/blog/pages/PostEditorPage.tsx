import { useCallback, useId, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { useAsync } from '@/shared/hooks/useAsync'
import { listCategories } from '../api/categories'
import { uploadCover, validateCover } from '../api/covers'
import { createPost, deletePost, getPost, postExists, updatePost } from '../api/posts'
import { ReviewFields } from '../components/ReviewFields'
import { useBlogAccess } from '../hooks/useBlogAccess'
import { canPostIn, memberStatusFor } from '../permissions'
import { Markdown } from '@/shared/components/Markdown'
import { isMediaRef } from '@/shared/media/encoding'
import { MediaImage } from '@/shared/media/MediaImage'
import {
  LIMITS,
  STATUS_LABEL,
  type Category,
  type Post,
  type PostStatus,
  type ReviewInfo,
} from '../types'
import { celebrate } from '../utils/celebrate'
import { displayName } from '../utils/displayName'
import { parseTags, slugify } from '../utils/slugify'

/** Rutas que no pueden usarse como slug porque chocan con /secreto/editor y /secreto/ajustes */
const RESERVED_SLUGS = ['editor', 'ajustes', 'miembro']

export function PostEditorPage() {
  const { slug: editingSlug } = useParams()
  const { user } = useAuth()
  const access = useBlogAccess()
  const { isAdmin, isVip } = access

  const load = useCallback(
    () =>
      Promise.all([
        editingSlug ? getPost(editingSlug) : Promise.resolve(null),
        listCategories(isVip),
      ]).then(([post, categories]) => ({ post, categories })),
    [editingSlug, isVip],
  )
  const data = useAsync(load, `${editingSlug ?? ''}:${String(isVip)}`)

  if (data.status === 'loading') {
    return (
      <p role="status" className="blog__state">
        Preparando la mesa…
      </p>
    )
  }

  if (data.status === 'error') {
    return (
      <p role="alert" className="blog__state">
        No se ha podido cargar el editor.
      </p>
    )
  }

  const { post, categories: all } = data.data
  // Solo las categorías donde este usuario puede publicar
  const categories = all.filter((c) => canPostIn(c, access))
  const canWrite = editingSlug ? isAdmin : categories.length > 0

  if (!user || !canWrite) {
    return (
      <section className="blog__state">
        <h1>Sin acceso</h1>
        <p>
          Ahora mismo no hay ninguna categoría donde puedas publicar.{' '}
          <Link to="/secreto">Volver a la mesa</Link>
        </p>
      </section>
    )
  }

  if (editingSlug && !post) {
    return (
      <section className="blog__state">
        <h1>Carta no encontrada</h1>
        <p>
          No existe el post «{editingSlug}». <Link to="/secreto">Volver a la mesa</Link>
        </p>
      </section>
    )
  }

  if (categories.length === 0) {
    return (
      <section className="blog__state">
        <h1>Faltan categorías</h1>
        <p>
          Antes de escribir hay que crear al menos una categoría.{' '}
          {isAdmin && (
            <Link to="/secreto/ajustes">Crea la primera en el Panel del blog → Categorías</Link>
          )}
        </p>
      </section>
    )
  }

  return (
    <PostForm
      key={post?.slug ?? 'nuevo'}
      existing={post}
      categories={categories}
      isAdmin={isAdmin}
      author={{ uid: user.uid, name: displayName(user) }}
    />
  )
}

interface PostFormProps {
  existing: Post | null
  categories: Category[]
  isAdmin: boolean
  author: { uid: string; name: string }
}

function PostForm({ existing, categories, isAdmin, author }: PostFormProps) {
  const navigate = useNavigate()
  const ids = {
    title: useId(),
    slug: useId(),
    category: useId(),
    tags: useId(),
    excerpt: useId(),
    content: useId(),
    coverUrl: useId(),
    coverFile: useId(),
    status: useId(),
  }

  const [title, setTitle] = useState(existing?.title ?? '')
  const [slug, setSlug] = useState(existing?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(existing !== null)
  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? categories[0]?.id ?? '')
  const category = categories.find((c) => c.id === categoryId)
  const [review, setReview] = useState<ReviewInfo>(
    existing?.review ?? { rating: 7, progress: 'terminado', platform: '', relatedSlug: null },
  )
  const isShelf = category?.type === 'estanteria'
  const [tagsRaw, setTagsRaw] = useState(existing?.tags.join(', ') ?? '')
  const [excerpt, setExcerpt] = useState(existing?.excerpt ?? '')
  const [content, setContent] = useState(existing?.content ?? '')
  const [coverUrl, setCoverUrl] = useState(existing?.coverUrl ?? '')
  const [coverMode, setCoverMode] = useState<'url' | 'upload'>('url')
  const [status, setStatus] = useState<PostStatus>(
    existing?.status ?? (isAdmin ? 'draft' : 'pending'),
  )
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isNew = existing === null
  const effectiveSlug = slugTouched ? slug : slugify(title)

  async function handleUpload(file: File | undefined) {
    if (!file) return
    const invalid = validateCover(file)
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    setError(null)
    try {
      setCoverUrl(await uploadCover(file, author.uid))
    } catch {
      setError('No se ha podido subir la imagen.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const finalSlug = existing ? existing.slug : slugify(effectiveSlug)
    if (!finalSlug) {
      setError('El slug no puede estar vacío.')
      return
    }
    if (RESERVED_SLUGS.includes(finalSlug)) {
      setError(`«${finalSlug}» está reservado. Elige otro slug.`)
      return
    }
    const cover = coverUrl.trim()
    if (cover && !/^https?:\/\//.test(cover) && !isMediaRef(cover)) {
      setError('La URL de la portada debe empezar por http:// o https://')
      return
    }

    const input = {
      title: title.trim(),
      slug: finalSlug,
      content,
      excerpt: excerpt.trim(),
      categoryId,
      tags: parseTags(tagsRaw, LIMITS.tags),
      coverUrl: cover || null,
      status: isAdmin || !category ? status : memberStatusFor(category),
      review: isShelf
        ? {
            ...review,
            platform: review.platform.trim(),
            relatedSlug: review.relatedSlug ? slugify(review.relatedSlug) || null : null,
          }
        : null,
    }
    if (!category) {
      setError('Elige una categoría.')
      return
    }

    setBusy(true)
    try {
      if (existing) {
        await updatePost(existing, input, category)
      } else {
        // Solo el admin puede leer cualquier post para comprobarlo. Para un member, si el slug
        // ya existe la escritura cuenta como "update" y las reglas la rechazan.
        if (isAdmin && (await postExists(finalSlug))) {
          setError('Ya existe un post con ese slug. Cambia el título o el slug.')
          return
        }
        await createPost(input, author, category)
        // Carta nueva sobre la mesa: confeti (si se publica ya, a lo grande)
        celebrate(input.status === 'published' ? 'big' : 'small')
      }
      void navigate(`/secreto/${finalSlug}`)
    } catch {
      setError(
        isAdmin
          ? 'No se ha podido guardar el post. Revisa los campos e inténtalo de nuevo.'
          : 'No se ha podido enviar la propuesta. Puede que ya exista un post con ese título: prueba con otro.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!existing) return
    if (
      !window.confirm(`¿Borrar «${existing.title}» y todos sus comentarios? No se puede deshacer.`)
    )
      return
    setBusy(true)
    try {
      await deletePost(existing.slug)
      void navigate('/secreto')
    } catch {
      setError('No se ha podido borrar el post.')
      setBusy(false)
    }
  }

  // Un miembro no elige: lo decide la categoría (con revisión, pendiente; sin ella, publicado)
  const memberStatus = category ? memberStatusFor(category) : 'pending'
  const statusOptions: PostStatus[] = isAdmin ? ['draft', 'published', 'pending'] : [memberStatus]

  return (
    <section className="editor" aria-labelledby="editor-title">
      <h1 id="editor-title">{isNew ? (isAdmin ? 'Nuevo post' : 'Publicar') : 'Editar post'}</h1>
      {!isAdmin && memberStatus === 'pending' && (
        <p className="editor__note">
          En esta categoría, lo que publicas queda <strong>pendiente de revisión</strong> hasta que
          el administrador lo apruebe.
        </p>
      )}

      <form className="editor__form card" onSubmit={(e) => void handleSubmit(e)}>
        <div className="field">
          <label htmlFor={ids.title}>Título</label>
          <input
            id={ids.title}
            required
            maxLength={LIMITS.title}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
            }}
          />
        </div>

        <div className="field">
          <label htmlFor={ids.slug}>Slug (URL)</label>
          <input
            id={ids.slug}
            value={effectiveSlug}
            readOnly={!isNew}
            aria-describedby={`${ids.slug}-ayuda`}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(e.target.value)
            }}
          />
          <p id={`${ids.slug}-ayuda`} className="field__help">
            {isNew
              ? `Quedará en /secreto/${slugify(effectiveSlug) || '…'}`
              : 'El slug no se puede cambiar una vez creado.'}
          </p>
        </div>

        <div className="editor__row">
          <div className="field">
            <label htmlFor={ids.category}>Categoría</label>
            <select
              id={ids.category}
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value)
              }}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.suit} {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor={ids.status}>Estado</label>
            <select
              id={ids.status}
              value={isAdmin ? status : memberStatus}
              disabled={!isAdmin}
              onChange={(e) => {
                setStatus(e.target.value as PostStatus)
              }}
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isShelf && <ReviewFields value={review} onChange={setReview} />}

        <div className="field">
          <label htmlFor={ids.tags}>Tags (separados por comas, máximo {LIMITS.tags})</label>
          <input
            id={ids.tags}
            value={tagsRaw}
            onChange={(e) => {
              setTagsRaw(e.target.value)
            }}
          />
        </div>

        <div className="field">
          <label htmlFor={ids.excerpt}>Extracto</label>
          <textarea
            id={ids.excerpt}
            rows={2}
            maxLength={LIMITS.excerpt}
            value={excerpt}
            onChange={(e) => {
              setExcerpt(e.target.value)
            }}
          />
        </div>

        <fieldset className="field editor__cover">
          <legend>Portada (opcional)</legend>
          {isAdmin && (
            <div className="chip-row" role="group" aria-label="Origen de la portada">
              <button
                type="button"
                className="chip"
                aria-pressed={coverMode === 'url'}
                onClick={() => {
                  setCoverMode('url')
                }}
              >
                Pegar URL
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={coverMode === 'upload'}
                onClick={() => {
                  setCoverMode('upload')
                }}
              >
                Subir archivo
              </button>
            </div>
          )}
          {coverMode === 'url' || !isAdmin ? (
            <>
              <label htmlFor={ids.coverUrl}>URL de la imagen</label>
              <input
                id={ids.coverUrl}
                type="url"
                inputMode="url"
                placeholder="https://…"
                value={coverUrl}
                onChange={(e) => {
                  setCoverUrl(e.target.value)
                }}
              />
            </>
          ) : (
            <>
              <label htmlFor={ids.coverFile}>
                Imagen (PNG, JPG, WebP, GIF o AVIF, menos de 5 MB)
              </label>
              <input
                id={ids.coverFile}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                disabled={busy}
                onChange={(e) => void handleUpload(e.target.files?.[0])}
              />
            </>
          )}
          {coverUrl && (
            <div className="editor__cover-preview">
              <MediaImage source={coverUrl} alt="Vista previa de la portada" />
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setCoverUrl('')
                }}
              >
                Quitar portada
              </button>
            </div>
          )}
        </fieldset>

        <div className="field">
          <div className="chip-row" role="group" aria-label="Modo del contenido">
            <button
              type="button"
              className="chip"
              aria-pressed={tab === 'write'}
              onClick={() => {
                setTab('write')
              }}
            >
              Escribir
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={tab === 'preview'}
              onClick={() => {
                setTab('preview')
              }}
            >
              Vista previa
            </button>
          </div>
          {tab === 'write' ? (
            <>
              <label htmlFor={ids.content}>Contenido (Markdown)</label>
              <textarea
                id={ids.content}
                className="editor__content"
                rows={16}
                maxLength={LIMITS.content}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value)
                }}
              />
            </>
          ) : (
            <div className="editor__preview" aria-label="Vista previa del contenido">
              {content ? <Markdown>{content}</Markdown> : <p>Nada que previsualizar todavía.</p>}
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}

        <div className="editor__actions">
          <button type="submit" className="button button--primary" disabled={busy}>
            {isAdmin ? 'Guardar' : memberStatus === 'pending' ? 'Enviar a revisión' : 'Publicar'}
          </button>
          <Link className="button" to={existing ? `/secreto/${existing.slug}` : '/secreto'}>
            Cancelar
          </Link>
          {existing && isAdmin && (
            <button
              type="button"
              className="button button--danger"
              disabled={busy}
              onClick={() => void handleDelete()}
            >
              Borrar post
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
