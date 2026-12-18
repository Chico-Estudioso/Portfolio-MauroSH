import { useMemo, useState } from 'react'
import type { ListAppBackup, ListAppMealEntry } from '../types'
import { newId } from '../utils/backup'

interface MealPlanTabProps {
  backup: ListAppBackup
  onChange: (next: ListAppBackup) => void
}

const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: '2-digit',
  month: 'short',
}

function dayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function mondayOf(offsetWeeks: number): Date {
  const now = new Date()
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const fromMonday = (base.getDay() + 6) % 7
  base.setDate(base.getDate() - fromMonday + offsetWeeks * 7)
  return base
}

function weekDays(offsetWeeks: number): { key: string; label: string }[] {
  const monday = mondayOf(offsetWeeks)
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday)
    day.setDate(monday.getDate() + index)
    return { key: dayKey(day), label: day.toLocaleDateString('es-ES', DAY_FORMAT) }
  })
}

export function MealPlanTab({ backup, onChange }: MealPlanTabProps) {
  const [weekOffset, setWeekOffset] = useState(0)
  const [newRecipeByDay, setNewRecipeByDay] = useState<Record<string, string>>({})
  const [copied, setCopied] = useState(false)
  const days = useMemo(() => weekDays(weekOffset), [weekOffset])

  const recipeTitle = (recipeId: string) =>
    backup.recipes.find((recipe) => recipe.id === recipeId)?.title ?? 'Receta borrada'

  function addEntry(day: string) {
    const recipeId = newRecipeByDay[day]
    if (!recipeId) return
    const entry: ListAppMealEntry = { id: newId(), date: day, recipeId }
    onChange({ ...backup, mealPlan: [...backup.mealPlan, entry] })
    setNewRecipeByDay((prev) => ({ ...prev, [day]: '' }))
  }

  function removeEntry(id: string) {
    onChange({ ...backup, mealPlan: backup.mealPlan.filter((entry) => entry.id !== id) })
  }

  const weekKeys = new Set(days.map((day) => day.key))
  const weekEntries = backup.mealPlan.filter((entry) => weekKeys.has(entry.date))

  // Lista de la compra: ingredientes de las recetas planificadas en esta semana, sin duplicados
  const shoppingList = (() => {
    const seen = new Set<string>()
    const items: string[] = []
    for (const entry of weekEntries) {
      const recipe = backup.recipes.find((item) => item.id === entry.recipeId)
      if (!recipe) continue
      for (const ingredient of recipe.ingredients) {
        const key = ingredient.trim().toLowerCase()
        if (key === '' || seen.has(key)) continue
        seen.add(key)
        items.push(ingredient.trim())
      }
    }
    return items
  })()

  async function copyShoppingList() {
    if (shoppingList.length === 0) return
    const text = shoppingList.map((item) => `- ${item}`).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="listapp-tab">
      <div className="listapp-tab__header">
        <h2>Menú semanal</h2>
        <div className="listapp-card__actions">
          <button
            type="button"
            className="button listapp-button-small"
            onClick={() => {
              setWeekOffset((value) => value - 1)
            }}
          >
            ← Semana anterior
          </button>
          <button
            type="button"
            className="button listapp-button-small"
            disabled={weekOffset === 0}
            onClick={() => {
              setWeekOffset(0)
            }}
          >
            Semana actual
          </button>
          <button
            type="button"
            className="button listapp-button-small"
            onClick={() => {
              setWeekOffset((value) => value + 1)
            }}
          >
            Semana siguiente →
          </button>
        </div>
      </div>

      {backup.recipes.length === 0 && (
        <p className="field__help">
          Crea o sincroniza alguna receta para poder planificar el menú.
        </p>
      )}

      <ul className="listapp-week">
        {days.map((day) => {
          const entries = backup.mealPlan.filter((entry) => entry.date === day.key)
          const selectId = `meal-${day.key}`
          return (
            <li key={day.key} className="card listapp-day">
              <h3 className="listapp-day__title">{day.label}</h3>
              {entries.length === 0 ? (
                <p className="listapp-muted">Sin comidas planificadas.</p>
              ) : (
                <ul className="listapp-day__entries">
                  {entries.map((entry) => (
                    <li key={entry.id}>
                      <span>{recipeTitle(entry.recipeId)}</span>
                      <button
                        type="button"
                        className="button button--danger listapp-button-small"
                        aria-label={`Quitar ${recipeTitle(entry.recipeId)} de ${day.label}`}
                        onClick={() => {
                          removeEntry(entry.id)
                        }}
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="listapp-inline-add">
                <label className="visually-hidden" htmlFor={selectId}>
                  Receta para {day.label}
                </label>
                <select
                  id={selectId}
                  value={newRecipeByDay[day.key] ?? ''}
                  onChange={(event) => {
                    const value = event.target.value
                    setNewRecipeByDay((prev) => ({ ...prev, [day.key]: value }))
                  }}
                >
                  <option value="">Elegir receta…</option>
                  {backup.recipes.map((recipe) => (
                    <option key={recipe.id} value={recipe.id}>
                      {recipe.title || 'Receta sin título'}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="button listapp-button-small"
                  disabled={!newRecipeByDay[day.key]}
                  onClick={() => {
                    addEntry(day.key)
                  }}
                >
                  Añadir
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      <section className="card listapp-detail">
        <div className="listapp-tab__header">
          <h3>Lista de la compra de la semana</h3>
          <button
            type="button"
            className="button listapp-button-small"
            disabled={shoppingList.length === 0}
            onClick={() => void copyShoppingList()}
          >
            {copied ? '¡Copiada!' : 'Copiar lista'}
          </button>
        </div>
        {shoppingList.length === 0 ? (
          <p className="listapp-muted">
            Cuando añadas recetas al menú de esta semana, aquí saldrán sus ingredientes.
          </p>
        ) : (
          <ul className="listapp-ingredients">
            {shoppingList.map((item) => (
              <li key={item}>
                <label className="listapp-check">
                  <input type="checkbox" />
                  <span>{item}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
