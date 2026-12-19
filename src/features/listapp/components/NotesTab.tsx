import { useState, type SubmitEvent } from 'react'
import {
  NOTE_COLORS,
  NOTE_COLOR_LABEL,
  type ListAppBackup,
  type ListAppCheckItem,
  type ListAppNote,
  type NoteColor,
} from '../types'
import { newId, parseTags, tagsToText } from '../utils/backup'

interface NotesTabProps {
  backup: ListAppBackup
  onChange: (next: ListAppBackup) => void
}

export function NotesTab({ backup, onChange }: NotesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  function updateNotes(notes: ListAppNote[]) {
    onChange({ ...backup, notes })
  }

  function saveNote(note: ListAppNote) {
    const exists = backup.notes.some((item) => item.id === note.id)
    updateNotes(
      exists
        ? backup.notes.map((item) => (item.id === note.id ? note : item))
        : [...backup.notes, note],
    )
    setEditingId(null)
    setCreating(false)
  }

  function deleteNote(id: string) {
    if (!window.confirm('¿Eliminar esta nota?')) return
    updateNotes(backup.notes.filter((item) => item.id !== id))
    if (editingId === id) setEditingId(null)
  }

  const notes = [...backup.notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.updatedAt - a.updatedAt
  })

  return (
    <div className="listapp-tab">
      <div className="listapp-tab__header">
        <h2>Notas</h2>
        <button
          type="button"
          className="button button--primary"
          onClick={() => {
            setCreating(true)
            setEditingId(null)
          }}
        >
          Nueva nota
        </button>
      </div>

      {creating && (
        <NoteForm
          key="new"
          initial={null}
          onSave={saveNote}
          onCancel={() => {
            setCreating(false)
          }}
        />
      )}

      {notes.length === 0 && !creating ? (
        <p className="listapp-empty">
          No hay notas todavía. Las que crees aquí aparecerán en la app.
        </p>
      ) : (
        <ul className="listapp-list">
          {notes.map((note) => (
            <li key={note.id} className="card listapp-card">
              {editingId === note.id ? (
                <NoteForm
                  key={note.id}
                  initial={note}
                  onSave={saveNote}
                  onCancel={() => {
                    setEditingId(null)
                  }}
                />
              ) : (
                <>
                  <div className="listapp-card__head">
                    <span className="listapp-card__title">{note.title || 'Sin título'}</span>
                    <div className="listapp-badges">
                      {note.pinned && <span className="listapp-badge">📌 Fijada</span>}
                      {note.color !== 'DEFAULT' && (
                        <span className="listapp-badge">{NOTE_COLOR_LABEL[note.color]}</span>
                      )}
                    </div>
                  </div>
                  {note.isChecklist && note.checklist.length > 0 ? (
                    <ul className="listapp-subtasks">
                      {note.checklist.slice(0, 5).map((item) => (
                        <li key={item.id} className={item.done ? 'is-done' : undefined}>
                          <span aria-hidden="true">{item.done ? '☑' : '☐'}</span> {item.text}
                        </li>
                      ))}
                      {note.checklist.length > 5 && (
                        <li className="listapp-muted">y {note.checklist.length - 5} más…</li>
                      )}
                    </ul>
                  ) : (
                    note.content.trim() !== '' && (
                      <p className="listapp-card__preview">{note.content.slice(0, 260)}</p>
                    )
                  )}
                  {note.attachments.length > 0 && (
                    <p className="listapp-muted">
                      📎 {note.attachments.length} adjunto(s) (solo en la app)
                    </p>
                  )}
                  {note.tags.length > 0 && (
                    <p className="listapp-tags">
                      {note.tags.map((tag) => (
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
                        setEditingId(note.id)
                        setCreating(false)
                      }}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="button button--danger listapp-button-small"
                      onClick={() => {
                        deleteNote(note.id)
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

function NoteForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: ListAppNote | null
  onSave: (note: ListAppNote) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [content, setContent] = useState(initial?.content ?? '')
  const [isChecklist, setIsChecklist] = useState(initial?.isChecklist ?? false)
  const [checklist, setChecklist] = useState<ListAppCheckItem[]>(initial?.checklist ?? [])
  const [newItem, setNewItem] = useState('')
  const [color, setColor] = useState<NoteColor>(initial?.color ?? 'DEFAULT')
  const [pinned, setPinned] = useState(initial?.pinned ?? false)
  const [tags, setTags] = useState(tagsToText(initial?.tags ?? []))

  function addItem() {
    const text = newItem.trim()
    if (text === '') return
    setChecklist((prev) => [...prev, { id: newId(), text, done: false }])
    setNewItem('')
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    const cleanContent = content.trim()
    if (cleanTitle === '' && cleanContent === '' && checklist.length === 0) return
    const now = Date.now()
    const base: ListAppNote = initial ?? {
      id: newId(),
      title: '',
      content: '',
      createdAt: now,
      updatedAt: now,
      color: 'DEFAULT',
      pinned: false,
      isChecklist: false,
      checklist: [],
      tags: [],
      attachments: [],
    }
    onSave({
      ...base,
      title: cleanTitle,
      content: cleanContent,
      isChecklist,
      checklist: isChecklist ? checklist.filter((item) => item.text.trim() !== '') : [],
      color,
      pinned,
      tags: parseTags(tags),
      updatedAt: now,
    })
  }

  return (
    <form
      className="listapp-form"
      onSubmit={handleSubmit}
      aria-label={initial ? 'Editar nota' : 'Nueva nota'}
    >
      <div className="field">
        <label htmlFor="note-title">Título</label>
        <input
          id="note-title"
          maxLength={150}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="note-content">Contenido</label>
        <textarea
          id="note-content"
          rows={5}
          value={content}
          onChange={(event) => {
            setContent(event.target.value)
          }}
        />
      </div>
      <label className="switch">
        <input
          type="checkbox"
          checked={isChecklist}
          onChange={(event) => {
            setIsChecklist(event.target.checked)
          }}
        />
        Es una lista de comprobación (checklist)
      </label>

      {isChecklist && (
        <fieldset className="listapp-fieldset">
          <legend>Elementos de la checklist</legend>
          {checklist.length > 0 && (
            <ul className="listapp-checklist-editor">
              {checklist.map((item) => (
                <li key={item.id}>
                  <label className="listapp-check">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={(event) => {
                        setChecklist((prev) =>
                          prev.map((entry) =>
                            entry.id === item.id ? { ...entry, done: event.target.checked } : entry,
                          ),
                        )
                      }}
                    />
                    <span className="visually-hidden">Elemento hecho</span>
                  </label>
                  <input
                    value={item.text}
                    aria-label="Texto del elemento"
                    onChange={(event) => {
                      setChecklist((prev) =>
                        prev.map((entry) =>
                          entry.id === item.id ? { ...entry, text: event.target.value } : entry,
                        ),
                      )
                    }}
                  />
                  <button
                    type="button"
                    className="button listapp-button-small"
                    onClick={() => {
                      setChecklist((prev) => prev.filter((entry) => entry.id !== item.id))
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
              aria-label="Nuevo elemento"
              placeholder="Añadir elemento"
              value={newItem}
              onChange={(event) => {
                setNewItem(event.target.value)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addItem()
                }
              }}
            />
            <button type="button" className="button listapp-button-small" onClick={addItem}>
              Añadir
            </button>
          </div>
        </fieldset>
      )}

      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="note-color">Color</label>
          <select
            id="note-color"
            value={color}
            onChange={(event) => {
              setColor(event.target.value as NoteColor)
            }}
          >
            {NOTE_COLORS.map((option) => (
              <option key={option} value={option}>
                {NOTE_COLOR_LABEL[option]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="note-tags">Etiquetas (separadas por comas)</label>
          <input
            id="note-tags"
            value={tags}
            onChange={(event) => {
              setTags(event.target.value)
            }}
          />
        </div>
      </div>
      <label className="switch">
        <input
          type="checkbox"
          checked={pinned}
          onChange={(event) => {
            setPinned(event.target.checked)
          }}
        />
        Fijar arriba
      </label>

      <div className="listapp-form__actions">
        <button type="submit" className="button button--primary">
          Guardar
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
