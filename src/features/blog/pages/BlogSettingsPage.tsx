import { useId, useState, type SubmitEvent } from 'react'
import { useAsync } from '@/shared/hooks/useAsync'
import { deleteCategory, listCategories, saveCategory } from '../api/categories'
import { getBlogSettings, setMembersCanPost } from '../api/settings'
import { LIMITS, SUITS, type Category, type Suit } from '../types'
import { slugify } from '../utils/slugify'

const loadAll = () =>
  Promise.all([listCategories(), getBlogSettings()]).then(([categories, settings]) => ({
    categories,
    settings,
  }))

/** Solo admin (la ruta está protegida y las reglas lo exigen) */
export function BlogSettingsPage() {
  const data = useAsync(loadAll)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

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

  const { categories, settings } = data.data

  return (
    <section className="settings" aria-labelledby="settings-title">
      <h1 id="settings-title">Ajustes del blog</h1>

      <div className="card settings__block">
        <h2>Publicación de miembros</h2>
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.membersCanPost}
            disabled={busy}
            onChange={(e) => {
              const value = e.target.checked
              void run(
                () => setMembersCanPost(value),
                'No se ha podido cambiar el permiso de publicación.',
              )
            }}
          />
          Los miembros pueden proponer posts
        </label>
        <p className="field__help">
          Sus propuestas quedan como «Pendiente de revisión» y solo tú puedes publicarlas.
        </p>
      </div>

      <div className="card settings__block">
        <h2>Categorías</h2>
        {categories.length === 0 ? (
          <p>Aún no hay categorías.</p>
        ) : (
          <ul className="category-list">
            {categories.map((c) => (
              <li key={c.id}>
                <CategoryRow
                  category={c}
                  busy={busy}
                  onSave={(next) =>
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
              </li>
            ))}
          </ul>
        )}

        <h3>Nueva categoría</h3>
        <NewCategoryForm
          busy={busy}
          nextOrder={(categories.at(-1)?.order ?? 0) + 1}
          existingIds={categories.map((c) => c.id)}
          onError={setError}
          onCreate={(category) =>
            void run(() => saveCategory(category), 'No se ha podido crear la categoría.')
          }
        />
      </div>

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  )
}

function SuitSelect({
  id,
  value,
  onChange,
}: {
  id: string
  value: Suit
  onChange: (suit: Suit) => void
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => {
        onChange(e.target.value as Suit)
      }}
    >
      {SUITS.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  )
}

function CategoryRow({
  category,
  busy,
  onSave,
  onDelete,
}: {
  category: Category
  busy: boolean
  onSave: (category: Omit<Category, 'id'>) => void
  onDelete: () => void
}) {
  const [name, setName] = useState(category.name)
  const [suit, setSuit] = useState<Suit>(category.suit)
  const [order, setOrder] = useState(category.order)
  const ids = { name: useId(), suit: useId(), order: useId() }
  const dirty = name !== category.name || suit !== category.suit || order !== category.order

  return (
    <div className="category-row">
      <div className="field">
        <label htmlFor={ids.suit}>Palo</label>
        <SuitSelect id={ids.suit} value={suit} onChange={setSuit} />
      </div>
      <div className="field">
        <label htmlFor={ids.name}>Nombre</label>
        <input
          id={ids.name}
          required
          maxLength={LIMITS.categoryName}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor={ids.order}>Orden</label>
        <input
          id={ids.order}
          type="number"
          step={1}
          value={order}
          onChange={(e) => {
            setOrder(Math.trunc(Number(e.target.value)))
          }}
        />
      </div>
      <div className="category-row__actions">
        <button
          type="button"
          className="button"
          disabled={busy || !dirty || name.trim() === ''}
          onClick={() => {
            onSave({ name: name.trim(), slug: category.slug, suit, order })
          }}
        >
          Guardar
        </button>
        <button type="button" className="button button--danger" disabled={busy} onClick={onDelete}>
          Borrar
        </button>
      </div>
    </div>
  )
}

function NewCategoryForm({
  busy,
  nextOrder,
  existingIds,
  onCreate,
  onError,
}: {
  busy: boolean
  nextOrder: number
  existingIds: string[]
  onCreate: (category: Omit<Category, 'id'>) => void
  onError: (message: string) => void
}) {
  const [name, setName] = useState('')
  const [suit, setSuit] = useState<Suit>('♠')
  const ids = { name: useId(), suit: useId() }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const slug = slugify(name)
    if (!slug) {
      onError('El nombre necesita al menos una letra o número.')
      return
    }
    if (existingIds.includes(slug)) {
      onError(`Ya existe una categoría con el identificador «${slug}».`)
      return
    }
    onCreate({ name: name.trim(), slug, suit, order: nextOrder })
    setName('')
  }

  return (
    <form className="category-row" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor={ids.suit}>Palo</label>
        <SuitSelect id={ids.suit} value={suit} onChange={setSuit} />
      </div>
      <div className="field">
        <label htmlFor={ids.name}>Nombre</label>
        <input
          id={ids.name}
          required
          maxLength={LIMITS.categoryName}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
          }}
        />
      </div>
      <div className="category-row__actions">
        <button type="submit" className="button button--primary" disabled={busy}>
          Añadir
        </button>
      </div>
    </form>
  )
}
