import { useState, type SubmitEvent } from 'react'
import { Markdown } from '@/shared/components/Markdown'
import type { ListAppBackup, ListAppGuide } from '../types'
import { newId, parseTags, tagsToText } from '../utils/backup'

interface GuidesTabProps {
  backup: ListAppBackup
  onChange: (next: ListAppBackup) => void
}

export function GuidesTab({ backup, onChange }: GuidesTabProps) {
  const [query, setQuery] = useState('')
  const [topicFilter, setTopicFilter] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  function updateGuides(guides: ListAppGuide[]) {
    onChange({ ...backup, guides })
  }

  function saveGuide(guide: ListAppGuide) {
    const exists = backup.guides.some((item) => item.id === guide.id)
    updateGuides(
      exists
        ? backup.guides.map((item) => (item.id === guide.id ? guide : item))
        : [...backup.guides, guide],
    )
    setEditingId(null)
    setCreating(false)
    setSelectedId(guide.id)
  }

  function deleteGuide(id: string) {
    if (!window.confirm('¿Eliminar esta guía?')) return
    updateGuides(backup.guides.filter((item) => item.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const selected = selectedId ? backup.guides.find((item) => item.id === selectedId) : undefined

  if ((selected && !editingId) || editingId || creating) {
    if (selected && !editingId) {
      return (
        <div className="listapp-tab">
          <div className="listapp-tab__header">
            <button
              type="button"
              className="button listapp-button-small"
              onClick={() => {
                setSelectedId(null)
              }}
            >
              ← Volver
            </button>
            <div className="listapp-card__actions">
              <button
                type="button"
                className="button button--primary listapp-button-small"
                onClick={() => {
                  setEditingId(selected.id)
                }}
              >
                Editar
              </button>
              <button
                type="button"
                className="button button--danger listapp-button-small"
                onClick={() => {
                  deleteGuide(selected.id)
                }}
              >
                Eliminar
              </button>
            </div>
          </div>
          <article className="card listapp-detail">
            {selected.topic && <p className="listapp-topic">{selected.topic}</p>}
            <h2>{selected.title || 'Guía sin título'}</h2>
            {selected.summary && <p className="listapp-card__preview">{selected.summary}</p>}
            {selected.tags.length > 0 && (
              <p className="listapp-tags">
                {selected.tags.map((tag) => (
                  <span key={tag} className="listapp-tag">
                    #{tag}
                  </span>
                ))}
              </p>
            )}
            {selected.sourceUrl && (
              <p>
                <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer">
                  Enlace original
                </a>
              </p>
            )}
            <Markdown>{selected.content}</Markdown>
          </article>
        </div>
      )
    }

    const initial = editingId ? (backup.guides.find((item) => item.id === editingId) ?? null) : null
    return (
      <div className="listapp-tab">
        <div className="listapp-tab__header">
          <h2>{initial ? 'Editar guía' : 'Nueva guía'}</h2>
        </div>
        <GuideForm
          key={editingId ?? 'new'}
          initial={initial}
          nextOrder={backup.guides.reduce((max, guide) => Math.max(max, guide.order), 0) + 1}
          onSave={saveGuide}
          onCancel={() => {
            setEditingId(null)
            setCreating(false)
          }}
        />
      </div>
    )
  }

  const topics = [...new Set(backup.guides.map((guide) => guide.topic || 'General'))].sort()
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = backup.guides
    .filter((guide) => {
      const topic = guide.topic || 'General'
      if (topicFilter !== '' && topic !== topicFilter) return false
      if (normalizedQuery === '') return true
      return [guide.title, guide.summary, guide.content, ...guide.tags]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery)
    })
    .sort((a, b) => (a.topic || 'General').localeCompare(b.topic || 'General') || a.order - b.order)

  const grouped = new Map<string, ListAppGuide[]>()
  for (const guide of filtered) {
    const topic = guide.topic || 'General'
    const list = grouped.get(topic) ?? []
    list.push(guide)
    grouped.set(topic, list)
  }

  return (
    <div className="listapp-tab">
      <div className="listapp-tab__header">
        <h2>Guías</h2>
        <button
          type="button"
          className="button button--primary"
          onClick={() => {
            setCreating(true)
            setEditingId(null)
            setSelectedId(null)
          }}
        >
          Nueva guía
        </button>
      </div>

      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="guide-search">Buscar guías</label>
          <input
            id="guide-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="guide-topic-filter">Tema</label>
          <select
            id="guide-topic-filter"
            value={topicFilter}
            onChange={(event) => {
              setTopicFilter(event.target.value)
            }}
          >
            <option value="">Todos los temas</option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>
      </div>

      {grouped.size === 0 ? (
        <p className="listapp-empty">
          {backup.guides.length === 0
            ? 'Todavía no hay guías. Sincroniza la app para traer las que tiene.'
            : 'Ninguna guía coincide con el filtro.'}
        </p>
      ) : (
        [...grouped.entries()].map(([topic, guides]) => (
          <section key={topic} className="listapp-topic-section">
            <h3>{topic}</h3>
            <ul className="listapp-list">
              {guides.map((guide) => (
                <li key={guide.id} className="card listapp-card">
                  <div className="listapp-card__head">
                    <button
                      type="button"
                      className="link-button listapp-card__title"
                      onClick={() => {
                        setSelectedId(guide.id)
                        setEditingId(null)
                      }}
                    >
                      {guide.title || 'Guía sin título'}
                    </button>
                  </div>
                  {guide.summary && <p className="listapp-card__preview">{guide.summary}</p>}
                  {guide.tags.length > 0 && (
                    <p className="listapp-tags">
                      {guide.tags.map((tag) => (
                        <span key={tag} className="listapp-tag">
                          #{tag}
                        </span>
                      ))}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

function GuideForm({
  initial,
  nextOrder,
  onSave,
  onCancel,
}: {
  initial: ListAppGuide | null
  nextOrder: number
  onSave: (guide: ListAppGuide) => void
  onCancel: () => void
}) {
  const [topic, setTopic] = useState(initial?.topic ?? 'General')
  const [title, setTitle] = useState(initial?.title ?? '')
  const [summary, setSummary] = useState(initial?.summary ?? '')
  const [content, setContent] = useState(initial?.content ?? '')
  const [tags, setTags] = useState(tagsToText(initial?.tags ?? []))
  const [sourceUrl, setSourceUrl] = useState(initial?.sourceUrl ?? '')
  const [order, setOrder] = useState(String(initial?.order ?? nextOrder))

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (cleanTitle === '') return
    const now = Date.now()
    const base: ListAppGuide = initial ?? {
      id: newId(),
      topic: '',
      title: '',
      summary: '',
      content: '',
      tags: [],
      order: nextOrder,
      sourceUrl: '',
      createdAt: now,
      updatedAt: now,
    }
    const parsedOrder = Number.parseInt(order, 10)
    onSave({
      ...base,
      topic: topic.trim() || 'General',
      title: cleanTitle,
      summary: summary.trim(),
      content,
      tags: parseTags(tags),
      sourceUrl: sourceUrl.trim(),
      order: Number.isFinite(parsedOrder) ? parsedOrder : nextOrder,
      updatedAt: now,
    })
  }

  return (
    <form
      className="listapp-form"
      onSubmit={handleSubmit}
      aria-label={initial ? 'Editar guía' : 'Nueva guía'}
    >
      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="guide-topic">Tema</label>
          <input
            id="guide-topic"
            value={topic}
            onChange={(event) => {
              setTopic(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="guide-title">Título</label>
          <input
            id="guide-title"
            required
            maxLength={150}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="guide-order">Orden</label>
          <input
            id="guide-order"
            type="number"
            value={order}
            onChange={(event) => {
              setOrder(event.target.value)
            }}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="guide-summary">Resumen</label>
        <textarea
          id="guide-summary"
          rows={2}
          value={summary}
          onChange={(event) => {
            setSummary(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="guide-content">Contenido (Markdown)</label>
        <textarea
          id="guide-content"
          rows={12}
          value={content}
          onChange={(event) => {
            setContent(event.target.value)
          }}
        />
      </div>
      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="guide-tags">Etiquetas (separadas por comas)</label>
          <input
            id="guide-tags"
            value={tags}
            onChange={(event) => {
              setTags(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="guide-source">Enlace original (opcional)</label>
          <input
            id="guide-source"
            type="url"
            value={sourceUrl}
            onChange={(event) => {
              setSourceUrl(event.target.value)
            }}
          />
        </div>
      </div>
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
