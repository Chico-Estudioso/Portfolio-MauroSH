import { useCallback, useId, useState, type SubmitEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useAsync } from '@/shared/hooks/useAsync'
import { deleteCategory, listCategories, saveCategory } from '../api/categories'
import {
  AUDIENCE_LABEL,
  AUDIENCES,
  CATEGORY_TYPE_LABEL,
  CATEGORY_TYPES,
  LIMITS,
  isValidSuit,
  MAX_SUIT_LENGTH,
  SUITS,
  WHO_COMMENTS,
  WHO_COMMENTS_LABEL,
  WHO_POSTS,
  WHO_POSTS_LABEL,
  type Category,
} from '../types'
import { slugify } from '../utils/slugify'
import { ArteTab } from '../components/panel/ArteTab'
import { MedalsTab } from '../components/panel/MedalsTab'
import { MembersTab } from '../components/panel/MembersTab'
import { ModerationTab } from '../components/panel/ModerationTab'
import { PendingTab } from '../components/panel/PendingTab'
import { Tabs } from '../components/panel/Tabs'

type CategoryFields = Omit<Category, 'id'>

/** Valores de una categoría nueva: blog donde solo publicas tú y comentan todos */
const NEW_CATEGORY: Omit<CategoryFields, 'name' | 'slug' | 'order'> = {
  suit: '♠',
  type: 'blog',
  audience: 'members',
  whoPosts: 'admin',
  review: true,
  whoComments: 'members',
}

/** Lo que se guarda: todo menos el id (es el propio documento; las reglas no lo aceptan) */
function withoutId({ id: _id, ...fields }: Category): CategoryFields {
  return fields
}

const TABS = [
  { id: 'categorias', label: 'Categorías' },
  { id: 'pendientes', label: 'Pendientes' },
  { id: 'miembros', label: 'Miembros' },
  { id: 'moderacion', label: 'Moderación' },
  { id: 'medallas', label: 'Medallas' },
  { id: 'arte', label: 'Arte' },
] as const
type TabId = (typeof TABS)[number]['id']

const isTab = (value: string | null): value is TabId => TABS.some((t) => t.id === value)

/** Panel del blog. Solo admin (la ruta está protegida y las reglas lo exigen). */
export function BlogSettingsPage() {
  const [params, setParams] = useSearchParams()
  const param = params.get('pestana')
  const tab: TabId = isTab(param) ? param : 'categorias'

  return (
    <section className="settings" aria-labelledby="settings-title">
      <h1 id="settings-title">Panel del blog</h1>
      <Tabs
        label="Secciones del panel"
        tabs={TABS}
        selected={tab}
        onSelect={(id) => {
          setParams(id === 'categorias' ? {} : { pestana: id }, { replace: true })
        }}
      >
        {tab === 'categorias' && <CategoriesTab />}
        {tab === 'pendientes' && <PendingTab />}
        {tab === 'miembros' && <MembersTab />}
        {tab === 'moderacion' && <ModerationTab />}
        {tab === 'medallas' && <MedalsTab />}
        {tab === 'arte' && <ArteTab />}
      </Tabs>
    </section>
  )
}

function CategoriesTab() {
  // El admin ve todas, también las VIP
  const load = useCallback(() => listCategories(true), [])
  const data = useAsync(load)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [requested, setRequested] = useState<'existentes' | 'nueva'>('existentes')

  async function run(action: () => Promise<void>, failMessage: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
      data.reload()
    } catch {
      setError(failMessage)
    } finally {
      setBusy(false)
    }
  }

  if (data.status === 'loading') {
    return (
      <p role="status" className="blog__state">
        Cargando ajustes…
      </p>
    )
  }
  if (data.status === 'error') {
    return (
      <p role="alert" className="blog__state">
        No se han podido cargar los ajustes.
      </p>
    )
  }

  const categories = data.data
  // Sin categorías no hay nada que listar: directamente a crear
  const view = categories.length === 0 ? 'nueva' : requested

  return (
    <>
      <div className="card settings__block">
        <h2>Categorías</h2>
        <p className="field__help">
          Cada categoría decide qué se publica (posts, fichas de reseña o hilos), quién la ve, quién
          publica en ella y quién comenta. Lo que no sea tuyo puede quedar pendiente de tu revisión.
        </p>

        <div className="chip-row" role="group" aria-label="Ver categorías">
          <button
            type="button"
            className="chip"
            aria-pressed={view === 'existentes'}
            disabled={categories.length === 0}
            onClick={() => {
              setRequested('existentes')
            }}
          >
            Existentes ({categories.length})
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={view === 'nueva'}
            onClick={() => {
              setRequested('nueva')
              setInfo(null)
            }}
          >
            + Crear nueva
          </button>
        </div>

        {view === 'existentes' ? (
          <ul className="category-list">
            {categories.map((c) => (
              <li key={c.id}>
                <details className="category-item">
                  <summary>
                    <span aria-hidden="true">{c.suit}</span> <strong>{c.name}</strong>{' '}
                    <span className="category-item__meta">
                      {CATEGORY_TYPE_LABEL[c.type]} · {AUDIENCE_LABEL[c.audience]}
                    </span>
                  </summary>
                  <CategoryForm
                    initial={withoutId(c)}
                    busy={busy}
                    submitLabel="Guardar"
                    onSubmit={(next) =>
                      void run(() => saveCategory(next), 'No se ha podido guardar la categoría.')
                    }
                    onDelete={() => {
                      if (
                        window.confirm(
                          `¿Borrar la categoría «${c.name}»? Los posts que la usen se quedarán sin categoría.`,
                        )
                      ) {
                        void run(() => deleteCategory(c.id), 'No se ha podido borrar la categoría.')
                      }
                    }}
                  />
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <CategoryForm
            key={categories.length}
            initial={{
              ...NEW_CATEGORY,
              name: '',
              slug: '',
              order: (categories.at(-1)?.order ?? 0) + 1,
            }}
            busy={busy}
            submitLabel="Crear categoría"
            onSubmit={(next) => {
              const slug = slugify(next.name)
              if (!slug) {
                setError('El nombre necesita al menos una letra o número.')
                return
              }
              if (categories.some((c) => c.id === slug)) {
                setError(`Ya existe una categoría con el identificador «${slug}».`)
                return
              }
              void run(async () => {
                await saveCategory({ ...next, slug })
                setRequested('existentes')
                setInfo(`Categoría «${next.name}» creada.`)
              }, 'No se ha podido crear la categoría.')
            }}
          />
        )}
        {info && (
          <p role="status" className="field__help">
            {info}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </>
  )
}

interface CategoryFormProps {
  initial: CategoryFields
  busy: boolean
  submitLabel: string
  onSubmit: (category: CategoryFields) => void
  onDelete?: () => void
}

function CategoryForm({ initial, busy, submitLabel, onSubmit, onDelete }: CategoryFormProps) {
  const [values, setValues] = useState<CategoryFields>(initial)
  const [suitError, setSuitError] = useState<string | null>(null)
  const id = useId()
  const isNew = initial.slug === ''
  const dirty = JSON.stringify(values) !== JSON.stringify(initial)

  function set<K extends keyof CategoryFields>(key: K, value: CategoryFields[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = values.name.trim()
    const suit = values.suit.trim()
    if (!name) return
    if (!isValidSuit(suit)) {
      setSuitError('El palo tiene que ser un emoji o símbolo (uno o dos como mucho).')
      return
    }
    setSuitError(null)
    onSubmit({ ...values, name, suit })
  }

  const label = isNew ? 'nueva categoría' : `«${initial.name}»`

  return (
    <form className="category-form" onSubmit={handleSubmit} aria-label={`Ajustes de ${label}`}>
      <div className="category-form__row">
        <div className="field category-form__suit">
          <label htmlFor={`${id}-suit`}>Palo</label>
          <input
            id={`${id}-suit`}
            required
            maxLength={MAX_SUIT_LENGTH}
            aria-describedby={`${id}-suit-help`}
            value={values.suit}
            onChange={(e) => {
              set('suit', e.target.value)
            }}
          />
          <details className="suit-picker">
            <summary id={`${id}-suit-help`}>Elegir o pega cualquier emoji</summary>
            <div className="suit-picker__grid" role="group" aria-label="Atajos de palo">
              {SUITS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="suit-picker__option"
                  aria-pressed={values.suit === s}
                  aria-label={`Usar ${s}`}
                  onClick={() => {
                    set('suit', s)
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </details>
        </div>
        <div className="field category-form__name">
          <label htmlFor={`${id}-name`}>Nombre</label>
          <input
            id={`${id}-name`}
            required
            maxLength={LIMITS.categoryName}
            value={values.name}
            onChange={(e) => {
              set('name', e.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-order`}>Orden</label>
          <input
            id={`${id}-order`}
            type="number"
            step={1}
            value={values.order}
            onChange={(e) => {
              set('order', Math.trunc(Number(e.target.value)))
            }}
          />
        </div>
      </div>

      <div className="category-form__row">
        <Choice
          id={`${id}-type`}
          label="Qué se publica"
          value={values.type}
          options={CATEGORY_TYPES}
          labels={CATEGORY_TYPE_LABEL}
          onChange={(v) => {
            set('type', v)
          }}
        />
        <Choice
          id={`${id}-audience`}
          label="Quién la ve"
          value={values.audience}
          options={AUDIENCES}
          labels={AUDIENCE_LABEL}
          onChange={(v) => {
            set('audience', v)
          }}
        />
        <Choice
          id={`${id}-posts`}
          label="Quién publica"
          value={values.whoPosts}
          options={WHO_POSTS}
          labels={WHO_POSTS_LABEL}
          onChange={(v) => {
            set('whoPosts', v)
          }}
        />
        <Choice
          id={`${id}-comments`}
          label="Quién comenta"
          value={values.whoComments}
          options={WHO_COMMENTS}
          labels={WHO_COMMENTS_LABEL}
          onChange={(v) => {
            set('whoComments', v)
          }}
        />
      </div>

      <label className="switch">
        <input
          type="checkbox"
          checked={values.review}
          disabled={values.whoPosts === 'admin'}
          onChange={(e) => {
            set('review', e.target.checked)
          }}
        />
        Lo que publican los miembros queda pendiente de mi revisión
      </label>

      {suitError && (
        <p role="alert" className="form-error">
          {suitError}
        </p>
      )}

      <div className="category-row__actions">
        <button
          type="submit"
          className={isNew ? 'button button--primary' : 'button'}
          disabled={busy || (!isNew && !dirty) || values.name.trim() === ''}
        >
          {submitLabel}
        </button>
        {onDelete && (
          <button
            type="button"
            className="button button--danger"
            disabled={busy}
            onClick={onDelete}
          >
            Borrar
          </button>
        )}
      </div>
    </form>
  )
}

function Choice<T extends string>({
  id,
  label,
  value,
  options,
  labels,
  onChange,
}: {
  id: string
  label: string
  value: T
  options: readonly T[]
  labels: Record<T, string>
  onChange: (value: T) => void
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => {
          onChange(e.target.value as T)
        }}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {labels[o]}
          </option>
        ))}
      </select>
    </div>
  )
}
