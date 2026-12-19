import { useState, type SubmitEvent } from 'react'
import {
  GOAL_PRIORITIES,
  GOAL_PRIORITY_LABEL,
  GOAL_RECURRENCES,
  GOAL_RECURRENCE_LABEL,
  type GoalPriority,
  type GoalRecurrence,
  type ListAppBackup,
  type ListAppGoal,
  type ListAppSubtask,
} from '../types'
import { newId, parseTags, tagsToText } from '../utils/backup'

interface GoalsTabProps {
  backup: ListAppBackup
  onChange: (next: ListAppBackup) => void
}

function dateInputValue(millis: number | null): string {
  if (millis === null) return ''
  const date = new Date(millis)
  if (Number.isNaN(date.getTime())) return ''
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function dateInputToMillis(value: string): number | null {
  if (value === '') return null
  const parts = value.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null
  const year = parts[0] ?? 0
  const month = parts[1] ?? 1
  const day = parts[2] ?? 1
  return new Date(year, month - 1, day, 12, 0, 0, 0).getTime()
}

function formatDate(millis: number | null): string {
  if (millis === null) return 'Sin fecha'
  const date = new Date(millis)
  if (Number.isNaN(date.getTime())) return 'Sin fecha'
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function GoalsTab({ backup, onChange }: GoalsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  function updateGoals(goals: ListAppGoal[]) {
    onChange({ ...backup, goals })
  }

  function toggleCompleted(goal: ListAppGoal, now: number) {
    updateGoals(
      backup.goals.map((item) =>
        item.id === goal.id
          ? item.completed
            ? { ...item, completed: false, completedAt: null }
            : { ...item, completed: true, completedAt: now, lastCompletedAt: now }
          : item,
      ),
    )
  }

  function saveGoal(goal: ListAppGoal) {
    const exists = backup.goals.some((item) => item.id === goal.id)
    updateGoals(
      exists
        ? backup.goals.map((item) => (item.id === goal.id ? goal : item))
        : [...backup.goals, goal],
    )
    setEditingId(null)
    setCreating(false)
  }

  function deleteGoal(id: string) {
    if (!window.confirm('¿Eliminar este objetivo?')) return
    updateGoals(backup.goals.filter((item) => item.id !== id))
    if (editingId === id) setEditingId(null)
  }

  const goals = [...backup.goals].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
  const nextOrder = backup.goals.reduce((max, goal) => Math.max(max, goal.order), -1) + 1

  return (
    <div className="listapp-tab">
      <div className="listapp-tab__header">
        <h2>Objetivos</h2>
        <button
          type="button"
          className="button button--primary"
          onClick={() => {
            setCreating(true)
            setEditingId(null)
          }}
        >
          Nuevo objetivo
        </button>
      </div>

      {creating && (
        <GoalForm
          key="new"
          initial={null}
          nextOrder={nextOrder}
          onSave={saveGoal}
          onCancel={() => {
            setCreating(false)
          }}
        />
      )}

      {goals.length === 0 && !creating ? (
        <p className="listapp-empty">
          Todavía no hay objetivos. Crea el primero o sincroniza la app.
        </p>
      ) : (
        <ul className="listapp-list">
          {goals.map((goal) => (
            <li
              key={goal.id}
              className={goal.completed ? 'card listapp-card is-done' : 'card listapp-card'}
            >
              {editingId === goal.id ? (
                <GoalForm
                  key={goal.id}
                  initial={goal}
                  nextOrder={nextOrder}
                  onSave={saveGoal}
                  onCancel={() => {
                    setEditingId(null)
                  }}
                />
              ) : (
                <>
                  <div className="listapp-card__head">
                    <label className="listapp-check">
                      <input
                        type="checkbox"
                        checked={goal.completed}
                        onChange={() => {
                          toggleCompleted(goal, Date.now())
                        }}
                        aria-label={`Marcar «${goal.title || 'objetivo'}» como completado`}
                      />
                      <span className="listapp-card__title">
                        {goal.title || 'Objetivo sin título'}
                      </span>
                    </label>
                    <span className={`listapp-badge listapp-badge--${goal.priority.toLowerCase()}`}>
                      {GOAL_PRIORITY_LABEL[goal.priority]}
                    </span>
                  </div>
                  <p className="listapp-card__meta">
                    <span>{goal.category || 'General'}</span>
                    <span>{formatDate(goal.dueDate)}</span>
                    {goal.recurrence !== 'NONE' && (
                      <span>{GOAL_RECURRENCE_LABEL[goal.recurrence]}</span>
                    )}
                    {goal.streak > 0 && <span>🔥 {goal.streak}</span>}
                  </p>
                  {goal.subtasks.length > 0 && (
                    <ul className="listapp-subtasks">
                      {goal.subtasks.map((subtask) => (
                        <li key={subtask.id} className={subtask.done ? 'is-done' : undefined}>
                          <span aria-hidden="true">{subtask.done ? '☑' : '☐'}</span> {subtask.title}
                        </li>
                      ))}
                    </ul>
                  )}
                  {goal.tags.length > 0 && (
                    <p className="listapp-tags">
                      {goal.tags.map((tag) => (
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
                        setEditingId(goal.id)
                        setCreating(false)
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="button button--danger listapp-button-small"
                      onClick={() => {
                        deleteGoal(goal.id)
                      }}
                    >
                      Eliminar
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function GoalForm({
  initial,
  nextOrder,
  onSave,
  onCancel,
}: {
  initial: ListAppGoal | null
  nextOrder: number
  onSave: (goal: ListAppGoal) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [category, setCategory] = useState(initial?.category ?? 'General')
  const [priority, setPriority] = useState<GoalPriority>(initial?.priority ?? 'MEDIUM')
  const [dueDate, setDueDate] = useState(dateInputValue(initial?.dueDate ?? null))
  const [recurrence, setRecurrence] = useState<GoalRecurrence>(initial?.recurrence ?? 'NONE')
  const [tags, setTags] = useState(tagsToText(initial?.tags ?? []))
  const [subtasks, setSubtasks] = useState<ListAppSubtask[]>(initial?.subtasks ?? [])
  const [newSubtask, setNewSubtask] = useState('')

  function addSubtask() {
    const text = newSubtask.trim()
    if (text === '') return
    setSubtasks((prev) => [...prev, { id: newId(), title: text, done: false }])
    setNewSubtask('')
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (cleanTitle === '') return
    const now = Date.now()
    const base: ListAppGoal = initial ?? {
      id: newId(),
      title: cleanTitle,
      category: 'General',
      priority: 'MEDIUM',
      dueDate: null,
      completed: false,
      createdAt: now,
      subtasks: [],
      recurrence: 'NONE',
      tags: [],
      order: nextOrder,
      streak: 0,
      bestStreak: 0,
      lastCompletedAt: null,
      completedAt: null,
      reminderAt: null,
      completionLog: [],
    }
    onSave({
      ...base,
      title: cleanTitle,
      category: category.trim() || 'General',
      priority,
      dueDate: dateInputToMillis(dueDate),
      recurrence,
      tags: parseTags(tags),
      subtasks,
    })
  }

  return (
    <form
      className="listapp-form"
      onSubmit={handleSubmit}
      aria-label={initial ? 'Editar objetivo' : 'Nuevo objetivo'}
    >
      <div className="field">
        <label htmlFor="goal-title">Título</label>
        <input
          id="goal-title"
          required
          maxLength={200}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
          }}
        />
      </div>
      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="goal-category">Categoría</label>
          <input
            id="goal-category"
            maxLength={60}
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="goal-priority">Prioridad</label>
          <select
            id="goal-priority"
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value as GoalPriority)
            }}
          >
            {GOAL_PRIORITIES.map((option) => (
              <option key={option} value={option}>
                {GOAL_PRIORITY_LABEL[option]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="goal-due">Fecha límite</label>
          <input
            id="goal-due"
            type="date"
            value={dueDate}
            onChange={(event) => {
              setDueDate(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="goal-recurrence">Repetición</label>
          <select
            id="goal-recurrence"
            value={recurrence}
            onChange={(event) => {
              setRecurrence(event.target.value as GoalRecurrence)
            }}
          >
            {GOAL_RECURRENCES.map((option) => (
              <option key={option} value={option}>
                {GOAL_RECURRENCE_LABEL[option]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="goal-tags">Etiquetas (separadas por comas)</label>
        <input
          id="goal-tags"
          value={tags}
          onChange={(event) => {
            setTags(event.target.value)
          }}
        />
      </div>

      <fieldset className="listapp-fieldset">
        <legend>Subtareas</legend>
        {subtasks.length > 0 && (
          <ul className="listapp-checklist-editor">
            {subtasks.map((subtask) => (
              <li key={subtask.id}>
                <label className="listapp-check">
                  <input
                    type="checkbox"
                    checked={subtask.done}
                    onChange={(event) => {
                      setSubtasks((prev) =>
                        prev.map((item) =>
                          item.id === subtask.id ? { ...item, done: event.target.checked } : item,
                        ),
                      )
                    }}
                  />
                  <span className="visually-hidden">Subtarea hecha</span>
                </label>
                <input
                  value={subtask.title}
                  aria-label="Texto de la subtarea"
                  onChange={(event) => {
                    setSubtasks((prev) =>
                      prev.map((item) =>
                        item.id === subtask.id ? { ...item, title: event.target.value } : item,
                      ),
                    )
                  }}
                />
                <button
                  type="button"
                  className="button listapp-button-small"
                  onClick={() => {
                    setSubtasks((prev) => prev.filter((item) => item.id !== subtask.id))
                  }}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="listapp-inline-add">
          <input
            aria-label="Nueva subtarea"
            placeholder="Añadir subtarea"
            value={newSubtask}
            onChange={(event) => {
              setNewSubtask(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addSubtask()
              }
            }}
          />
          <button type="button" className="button listapp-button-small" onClick={addSubtask}>
            Añadir
          </button>
        </div>
      </fieldset>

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
