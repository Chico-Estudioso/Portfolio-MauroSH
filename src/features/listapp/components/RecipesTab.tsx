import { useState, type SubmitEvent } from 'react'
import type { ListAppBackup, ListAppRecipe, ListAppSuggestion } from '../types'
import { newId, parseLines, parseTags, tagsToText } from '../utils/backup'

interface RecipesTabProps {
  backup: ListAppBackup
  onChange: (next: ListAppBackup) => void
}

function formatDateTime(millis: number | null): string {
  if (millis === null) return 'Nunca'
  const date = new Date(millis)
  if (Number.isNaN(date.getTime())) return 'Nunca'
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function RecipesTab({ backup, onChange }: RecipesTabProps) {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  function updateRecipes(recipes: ListAppRecipe[]) {
    onChange({ ...backup, recipes })
  }

  function saveRecipe(recipe: ListAppRecipe) {
    const exists = backup.recipes.some((item) => item.id === recipe.id)
    updateRecipes(
      exists
        ? backup.recipes.map((item) => (item.id === recipe.id ? recipe : item))
        : [...backup.recipes, recipe],
    )
    setEditingId(null)
    setCreating(false)
    setSelectedId(recipe.id)
  }

  function deleteRecipe(id: string) {
    if (!window.confirm('¿Eliminar esta receta? También se quitará del menú semanal.')) return
    onChange({
      ...backup,
      recipes: backup.recipes.filter((item) => item.id !== id),
      mealPlan: backup.mealPlan.filter((entry) => entry.recipeId !== id),
    })
    if (selectedId === id) setSelectedId(null)
  }

  function patchRecipe(id: string, patch: Partial<ListAppRecipe>) {
    updateRecipes(
      backup.recipes.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item,
      ),
    )
  }

  const selected = selectedId ? backup.recipes.find((item) => item.id === selectedId) : undefined

  if (selected && !editingId) {
    return (
      <RecipeDetail
        recipe={selected}
        onBack={() => {
          setSelectedId(null)
        }}
        onEdit={() => {
          setEditingId(selected.id)
        }}
        onDelete={() => {
          deleteRecipe(selected.id)
        }}
        onToggleFavorite={() => {
          patchRecipe(selected.id, { favorite: !selected.favorite })
        }}
        onMarkCooked={() => {
          patchRecipe(selected.id, {
            cookCount: selected.cookCount + 1,
            lastCookedAt: Date.now(),
          })
        }}
        onAddSuggestion={(text) => {
          const suggestion: ListAppSuggestion = { id: newId(), text, createdAt: Date.now() }
          patchRecipe(selected.id, { suggestions: [...selected.suggestions, suggestion] })
        }}
      />
    )
  }

  if (editingId || creating || (selected && editingId)) {
    const initial = editingId
      ? (backup.recipes.find((item) => item.id === editingId) ?? null)
      : null
    return (
      <div className="listapp-tab">
        <div className="listapp-tab__header">
          <h2>{initial ? 'Editar receta' : 'Nueva receta'}</h2>
        </div>
        <RecipeForm
          key={editingId ?? 'new'}
          initial={initial}
          onSave={saveRecipe}
          onCancel={() => {
            setEditingId(null)
            setCreating(false)
          }}
        />
      </div>
    )
  }

  const normalizedQuery = query.trim().toLowerCase()
  const recipes = [...backup.recipes]
    .filter((recipe) => {
      if (normalizedQuery === '') return true
      const haystack = [recipe.title, recipe.description, ...recipe.tags, ...recipe.ingredients]
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalizedQuery)
    })
    .sort((a, b) => {
      if (a.favorite !== b.favorite) return a.favorite ? -1 : 1
      return b.updatedAt - a.updatedAt
    })

  return (
    <div className="listapp-tab">
      <div className="listapp-tab__header">
        <h2>Recetas</h2>
        <button
          type="button"
          className="button button--primary"
          onClick={() => {
            setCreating(true)
            setEditingId(null)
            setSelectedId(null)
          }}
        >
          Nueva receta
        </button>
      </div>

      <div className="field">
        <label htmlFor="recipe-search">Buscar recetas</label>
        <input
          id="recipe-search"
          type="search"
          placeholder="Título, etiqueta o ingrediente"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
          }}
        />
      </div>

      {recipes.length === 0 ? (
        <p className="listapp-empty">
          {backup.recipes.length === 0
            ? 'Todavía no hay recetas. Crea una aquí o sincroniza la app.'
            : 'Ninguna receta coincide con la búsqueda.'}
        </p>
      ) : (
        <ul className="listapp-list">
          {recipes.map((recipe) => (
            <li key={recipe.id} className="card listapp-card">
              <div className="listapp-card__head">
                <button
                  type="button"
                  className="link-button listapp-card__title"
                  onClick={() => {
                    setSelectedId(recipe.id)
                    setEditingId(null)
                  }}
                >
                  {recipe.favorite ? '⭐ ' : ''}
                  {recipe.title || 'Receta sin título'}
                </button>
                <span className="listapp-badge">🍳 {recipe.cookCount}</span>
              </div>
              {recipe.description.trim() !== '' && (
                <p className="listapp-card__preview">{recipe.description.slice(0, 240)}</p>
              )}
              <p className="listapp-card__meta">
                {recipe.servings && <span>👥 {recipe.servings}</span>}
                {recipe.prepTime && <span>⏱ {recipe.prepTime}</span>}
                {recipe.cookTime && <span>🔥 {recipe.cookTime}</span>}
                {recipe.difficulty && <span>{recipe.difficulty}</span>}
              </p>
              {recipe.tags.length > 0 && (
                <p className="listapp-tags">
                  {recipe.tags.map((tag) => (
                    <span key={tag} className="listapp-tag">
                      #{tag}
                    </span>
                  ))}
                </p>
              )}
              <div className="listapp-card__actions">
                <button
                  type="button"
                  className="button listapp-button-small"
                  onClick={() => {
                    setSelectedId(recipe.id)
                  }}
                >
                  Abrir
                </button>
                <button
                  type="button"
                  className="button button--danger listapp-button-small"
                  onClick={() => {
                    deleteRecipe(recipe.id)
                  }}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="field__help">
        Las fotos y adjuntos de las recetas solo se guardan en la app Android.
      </p>
    </div>
  )
}

function RecipeDetail({
  recipe,
  onBack,
  onEdit,
  onDelete,
  onToggleFavorite,
  onMarkCooked,
  onAddSuggestion,
}: {
  recipe: ListAppRecipe
  onBack: () => void
  onEdit: () => void
  onDelete: () => void
  onToggleFavorite: () => void
  onMarkCooked: () => void
  onAddSuggestion: (text: string) => void
}) {
  const [checked, setChecked] = useState<Set<number>>(() => new Set())
  const [suggestion, setSuggestion] = useState('')

  function toggleIngredient(index: number) {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  function submitSuggestion(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = suggestion.trim()
    if (clean === '') return
    onAddSuggestion(clean)
    setSuggestion('')
  }

  return (
    <div className="listapp-tab">
      <div className="listapp-tab__header">
        <button type="button" className="button listapp-button-small" onClick={onBack}>
          ← Volver
        </button>
        <div className="listapp-card__actions">
          <button type="button" className="button listapp-button-small" onClick={onToggleFavorite}>
            {recipe.favorite ? '⭐ Quitar favorita' : '☆ Favorita'}
          </button>
          <button
            type="button"
            className="button button--primary listapp-button-small"
            onClick={onEdit}
          >
            Editar
          </button>
          <button
            type="button"
            className="button button--danger listapp-button-small"
            onClick={onDelete}
          >
            Eliminar
          </button>
        </div>
      </div>

      <article className="card listapp-detail">
        <h2>{recipe.title || 'Receta sin título'}</h2>
        {recipe.description.trim() !== '' && <p>{recipe.description}</p>}
        <p className="listapp-card__meta">
          <span>
            🍳 Cocinada {recipe.cookCount} {recipe.cookCount === 1 ? 'vez' : 'veces'}
          </span>
          <span>Última vez: {formatDateTime(recipe.lastCookedAt)}</span>
          {recipe.servings && <span>👥 {recipe.servings}</span>}
          {recipe.prepTime && <span>⏱ {recipe.prepTime}</span>}
          {recipe.cookTime && <span>🔥 {recipe.cookTime}</span>}
          {recipe.difficulty && <span>{recipe.difficulty}</span>}
        </p>
        <div className="listapp-card__actions">
          <button
            type="button"
            className="button button--primary listapp-button-small"
            onClick={onMarkCooked}
          >
            Marcar como cocinada
          </button>
        </div>

        {recipe.tags.length > 0 && (
          <p className="listapp-tags">
            {recipe.tags.map((tag) => (
              <span key={tag} className="listapp-tag">
                #{tag}
              </span>
            ))}
          </p>
        )}

        {recipe.ingredients.length > 0 && (
          <section className="listapp-detail__section">
            <h3>Lista de la compra</h3>
            <ul className="listapp-ingredients">
              {recipe.ingredients.map((ingredient, index) => (
                <li key={`${ingredient}-${index}`}>
                  <label className="listapp-check">
                    <input
                      type="checkbox"
                      checked={checked.has(index)}
                      onChange={() => {
                        toggleIngredient(index)
                      }}
                    />
                    <span className={checked.has(index) ? 'is-done' : undefined}>{ingredient}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        {recipe.steps.length > 0 && (
          <section className="listapp-detail__section">
            <h3>Pasos</h3>
            <ol className="listapp-steps">
              {recipe.steps.map((step, index) => (
                <li key={`${step}-${index}`}>{step}</li>
              ))}
            </ol>
          </section>
        )}

        {recipe.recommendations.length > 0 && (
          <section className="listapp-detail__section">
            <h3>Recomendaciones</h3>
            <ul>
              {recipe.recommendations.map((item, index) => (
                <li key={`${item}-${index}`}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="listapp-detail__section">
          <h3>Sugerencias para la próxima vez</h3>
          {recipe.suggestions.length === 0 ? (
            <p className="listapp-muted">Aún no hay sugerencias.</p>
          ) : (
            <ul>
              {recipe.suggestions.map((item) => (
                <li key={item.id}>
                  {item.text}{' '}
                  <span className="listapp-muted">({formatDateTime(item.createdAt)})</span>
                </li>
              ))}
            </ul>
          )}
          <form className="listapp-inline-add" onSubmit={submitSuggestion}>
            <input
              aria-label="Nueva sugerencia"
              placeholder="Apuntar una sugerencia"
              value={suggestion}
              onChange={(event) => {
                setSuggestion(event.target.value)
              }}
            />
            <button type="submit" className="button listapp-button-small">
              Añadir
            </button>
          </form>
        </section>
      </article>
    </div>
  )
}

function RecipeForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: ListAppRecipe | null
  onSave: (recipe: ListAppRecipe) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [servings, setServings] = useState(initial?.servings ?? '')
  const [prepTime, setPrepTime] = useState(initial?.prepTime ?? '')
  const [cookTime, setCookTime] = useState(initial?.cookTime ?? '')
  const [difficulty, setDifficulty] = useState(initial?.difficulty ?? '')
  const [tags, setTags] = useState(tagsToText(initial?.tags ?? []))
  const [ingredients, setIngredients] = useState((initial?.ingredients ?? []).join('\n'))
  const [steps, setSteps] = useState((initial?.steps ?? []).join('\n'))
  const [recommendations, setRecommendations] = useState(
    (initial?.recommendations ?? []).join('\n'),
  )
  const [favorite, setFavorite] = useState(initial?.favorite ?? false)

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (cleanTitle === '') return
    const now = Date.now()
    const base: ListAppRecipe = initial ?? {
      id: newId(),
      title: '',
      description: '',
      servings: '',
      prepTime: '',
      cookTime: '',
      difficulty: '',
      tags: [],
      ingredients: [],
      steps: [],
      recommendations: [],
      suggestions: [],
      favorite: false,
      cookCount: 0,
      lastCookedAt: null,
      createdAt: now,
      updatedAt: now,
    }
    onSave({
      ...base,
      title: cleanTitle,
      description: description.trim(),
      servings: servings.trim(),
      prepTime: prepTime.trim(),
      cookTime: cookTime.trim(),
      difficulty: difficulty.trim(),
      tags: parseTags(tags),
      ingredients: parseLines(ingredients),
      steps: parseLines(steps),
      recommendations: parseLines(recommendations),
      favorite,
      updatedAt: now,
    })
  }

  return (
    <form
      className="listapp-form"
      onSubmit={handleSubmit}
      aria-label={initial ? 'Editar receta' : 'Nueva receta'}
    >
      <div className="field">
        <label htmlFor="recipe-title">Título</label>
        <input
          id="recipe-title"
          required
          maxLength={150}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="recipe-description">Descripción</label>
        <textarea
          id="recipe-description"
          rows={3}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value)
          }}
        />
      </div>
      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="recipe-servings">Porciones</label>
          <input
            id="recipe-servings"
            value={servings}
            onChange={(event) => {
              setServings(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="recipe-prep">Preparación</label>
          <input
            id="recipe-prep"
            placeholder="15 min"
            value={prepTime}
            onChange={(event) => {
              setPrepTime(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="recipe-cook">Cocción</label>
          <input
            id="recipe-cook"
            placeholder="30 min"
            value={cookTime}
            onChange={(event) => {
              setCookTime(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="recipe-difficulty">Dificultad</label>
          <input
            id="recipe-difficulty"
            placeholder="Fácil"
            value={difficulty}
            onChange={(event) => {
              setDifficulty(event.target.value)
            }}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="recipe-tags">Etiquetas (separadas por comas)</label>
        <input
          id="recipe-tags"
          value={tags}
          onChange={(event) => {
            setTags(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="recipe-ingredients">Lista de la compra (una línea por ingrediente)</label>
        <textarea
          id="recipe-ingredients"
          rows={5}
          value={ingredients}
          onChange={(event) => {
            setIngredients(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="recipe-steps">Pasos (uno por línea)</label>
        <textarea
          id="recipe-steps"
          rows={5}
          value={steps}
          onChange={(event) => {
            setSteps(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="recipe-recommendations">Recomendaciones (una por línea)</label>
        <textarea
          id="recipe-recommendations"
          rows={3}
          value={recommendations}
          onChange={(event) => {
            setRecommendations(event.target.value)
          }}
        />
      </div>
      <label className="switch">
        <input
          type="checkbox"
          checked={favorite}
          onChange={(event) => {
            setFavorite(event.target.checked)
          }}
        />
        Marcar como favorita
      </label>
      <div className="listapp-form__actions">
        <button type="submit" className="button button--primary" disabled={title.trim() === ''}>
          Guardar
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
