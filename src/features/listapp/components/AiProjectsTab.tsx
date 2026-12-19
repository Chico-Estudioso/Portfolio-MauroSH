import { useState, type SubmitEvent } from 'react'
import { Markdown } from '@/shared/components/Markdown'
import {
  AI_PROJECT_STATUSES,
  AI_PROJECT_STATUS_LABEL,
  type AiProjectStatus,
  type ListAppAiProject,
  type ListAppBackup,
  type ListAppStep,
  type ListAppTemplate,
  type ListAppTranscript,
} from '../types'
import { newId, parseTags, tagsToText } from '../utils/backup'

interface AiProjectsTabProps {
  backup: ListAppBackup
  onChange: (next: ListAppBackup) => void
}

export function AiProjectsTab({ backup, onChange }: AiProjectsTabProps) {
  const [section, setSection] = useState<'projects' | 'templates'>('projects')

  return (
    <div className="listapp-tab">
      <div className="listapp-tab__header">
        <h2>Proyectos IA</h2>
        <div className="chip-row" role="group" aria-label="Sección de proyectos IA">
          <button
            type="button"
            className="chip"
            aria-pressed={section === 'projects'}
            onClick={() => {
              setSection('projects')
            }}
          >
            Proyectos ({backup.aiProjects.length})
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={section === 'templates'}
            onClick={() => {
              setSection('templates')
            }}
          >
            Plantillas ({backup.aiTemplates.length})
          </button>
        </div>
      </div>
      {section === 'projects' ? (
        <ProjectsSection backup={backup} onChange={onChange} />
      ) : (
        <TemplatesSection backup={backup} onChange={onChange} />
      )}
    </div>
  )
}

function ProjectsSection({ backup, onChange }: AiProjectsTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  function updateProjects(aiProjects: ListAppAiProject[]) {
    onChange({ ...backup, aiProjects })
  }

  function saveProject(project: ListAppAiProject) {
    const exists = backup.aiProjects.some((item) => item.id === project.id)
    updateProjects(
      exists
        ? backup.aiProjects.map((item) => (item.id === project.id ? project : item))
        : [...backup.aiProjects, project],
    )
    setEditingId(null)
    setCreating(false)
    setSelectedId(project.id)
  }

  function deleteProject(id: string) {
    if (!window.confirm('¿Eliminar este proyecto?')) return
    updateProjects(backup.aiProjects.filter((item) => item.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const selected = selectedId ? backup.aiProjects.find((item) => item.id === selectedId) : undefined

  if (selected && !editingId && !creating) {
    const templates = backup.aiTemplates.filter((template) =>
      selected.structureTemplateIds.includes(template.id),
    )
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
                deleteProject(selected.id)
              }}
            >
              Eliminar
            </button>
          </div>
        </div>
        <article className="card listapp-detail">
          <div className="listapp-card__head">
            <h2>{selected.title || 'Proyecto sin título'}</h2>
            <span className="listapp-badge">{AI_PROJECT_STATUS_LABEL[selected.status]}</span>
          </div>
          {selected.description.trim() !== '' && <p>{selected.description}</p>}
          {selected.tags.length > 0 && (
            <p className="listapp-tags">
              {selected.tags.map((tag) => (
                <span key={tag} className="listapp-tag">
                  #{tag}
                </span>
              ))}
            </p>
          )}

          {selected.prompt.trim() !== '' && (
            <section className="listapp-detail__section">
              <h3>Prompt</h3>
              <pre className="listapp-pre">{selected.prompt}</pre>
            </section>
          )}

          {selected.steps.length > 0 && (
            <section className="listapp-detail__section">
              <h3>Pasos</h3>
              <ul className="listapp-ingredients">
                {selected.steps.map((step) => (
                  <li key={step.id}>
                    <span aria-hidden="true">{step.done ? '☑' : '☐'}</span>{' '}
                    <span className={step.done ? 'is-done' : undefined}>{step.title}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {selected.ideas.length > 0 && (
            <section className="listapp-detail__section">
              <h3>Ideas</h3>
              <ul>
                {selected.ideas.map((idea, index) => (
                  <li key={`${idea}-${index}`}>{idea}</li>
                ))}
              </ul>
            </section>
          )}

          {selected.transcripts.length > 0 && (
            <section className="listapp-detail__section">
              <h3>Transcripciones</h3>
              {selected.transcripts.map((transcript) => (
                <div key={transcript.id} className="listapp-transcript">
                  <p>{transcript.text}</p>
                  {transcript.audio && (
                    <p className="listapp-muted">🎙 Audio disponible solo en la app Android</p>
                  )}
                </div>
              ))}
            </section>
          )}

          {selected.files.length > 0 && (
            <section className="listapp-detail__section">
              <h3>Archivos</h3>
              <ul>
                {selected.files.map((file) => (
                  <li key={file.id}>
                    📎 {file.name}{' '}
                    <span className="listapp-muted">(solo disponible en la app Android)</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {templates.length > 0 && (
            <section className="listapp-detail__section">
              <h3>Plantillas vinculadas</h3>
              {templates.map((template) => (
                <details key={template.id} className="listapp-template">
                  <summary>{template.title || 'Plantilla sin título'}</summary>
                  <Markdown>{template.content}</Markdown>
                </details>
              ))}
            </section>
          )}
        </article>
      </div>
    )
  }

  if (editingId || creating) {
    const initial = editingId
      ? (backup.aiProjects.find((item) => item.id === editingId) ?? null)
      : null
    return (
      <ProjectForm
        key={editingId ?? 'new'}
        initial={initial}
        templates={backup.aiTemplates}
        onSave={saveProject}
        onCancel={() => {
          setEditingId(null)
          setCreating(false)
        }}
      />
    )
  }

  const projects = [...backup.aiProjects].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <>
      <div className="listapp-tab__header">
        <p className="field__help">
          Los proyectos se sincronizan con la app; los audios y archivos adjuntos se quedan en el
          móvil.
        </p>
        <button
          type="button"
          className="button button--primary"
          onClick={() => {
            setCreating(true)
            setEditingId(null)
            setSelectedId(null)
          }}
        >
          Nuevo proyecto
        </button>
      </div>
      {projects.length === 0 ? (
        <p className="listapp-empty">
          Todavía no hay proyectos IA. Crea uno aquí o sincroniza la app.
        </p>
      ) : (
        <ul className="listapp-list">
          {projects.map((project) => {
            const doneSteps = project.steps.filter((step) => step.done).length
            return (
              <li key={project.id} className="card listapp-card">
                <div className="listapp-card__head">
                  <button
                    type="button"
                    className="link-button listapp-card__title"
                    onClick={() => {
                      setSelectedId(project.id)
                    }}
                  >
                    {project.title || 'Proyecto sin título'}
                  </button>
                  <span className="listapp-badge">{AI_PROJECT_STATUS_LABEL[project.status]}</span>
                </div>
                {project.description.trim() !== '' && (
                  <p className="listapp-card__preview">{project.description.slice(0, 240)}</p>
                )}
                {project.steps.length > 0 && (
                  <p className="listapp-card__meta">
                    <span>
                      Pasos: {doneSteps}/{project.steps.length}
                    </span>
                  </p>
                )}
                {project.tags.length > 0 && (
                  <p className="listapp-tags">
                    {project.tags.map((tag) => (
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
                      setSelectedId(project.id)
                    }}
                  >
                    Abrir
                  </button>
                  <button
                    type="button"
                    className="button button--danger listapp-button-small"
                    onClick={() => {
                      deleteProject(project.id)
                    }}
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

function ProjectForm({
  initial,
  templates,
  onSave,
  onCancel,
}: {
  initial: ListAppAiProject | null
  templates: ListAppTemplate[]
  onSave: (project: ListAppAiProject) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [prompt, setPrompt] = useState(initial?.prompt ?? '')
  const [status, setStatus] = useState<AiProjectStatus>(initial?.status ?? 'IDEA')
  const [tags, setTags] = useState(tagsToText(initial?.tags ?? []))
  const [steps, setSteps] = useState<ListAppStep[]>(initial?.steps ?? [])
  const [newStep, setNewStep] = useState('')
  const [ideas, setIdeas] = useState((initial?.ideas ?? []).join('\n'))
  const [templateIds, setTemplateIds] = useState<string[]>(initial?.structureTemplateIds ?? [])
  const [transcripts, setTranscripts] = useState<ListAppTranscript[]>(initial?.transcripts ?? [])
  const [newTranscript, setNewTranscript] = useState('')

  function addStep() {
    const clean = newStep.trim()
    if (clean === '') return
    setSteps((prev) => [...prev, { id: newId(), title: clean, done: false }])
    setNewStep('')
  }

  function addTranscript() {
    const clean = newTranscript.trim()
    if (clean === '') return
    setTranscripts((prev) => [...prev, { id: newId(), text: clean, createdAt: Date.now() }])
    setNewTranscript('')
  }

  function toggleTemplate(id: string) {
    setTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (cleanTitle === '') return
    const now = Date.now()
    const base: ListAppAiProject = initial ?? {
      id: newId(),
      title: '',
      description: '',
      prompt: '',
      status: 'IDEA',
      createdAt: now,
      updatedAt: now,
      tags: [],
      structureTemplateIds: [],
      steps: [],
      ideas: [],
      files: [],
      transcripts: [],
    }
    onSave({
      ...base,
      title: cleanTitle,
      description: description.trim(),
      prompt,
      status,
      tags: parseTags(tags),
      steps: steps.filter((step) => step.title.trim() !== ''),
      ideas: ideas
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line !== ''),
      structureTemplateIds: templateIds,
      transcripts,
      updatedAt: now,
    })
  }

  return (
    <form
      className="listapp-form"
      onSubmit={handleSubmit}
      aria-label={initial ? 'Editar proyecto' : 'Nuevo proyecto'}
    >
      <div className="listapp-form__row">
        <div className="field">
          <label htmlFor="project-title">Título</label>
          <input
            id="project-title"
            required
            maxLength={150}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor="project-status">Estado</label>
          <select
            id="project-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as AiProjectStatus)
            }}
          >
            {AI_PROJECT_STATUSES.map((option) => (
              <option key={option} value={option}>
                {AI_PROJECT_STATUS_LABEL[option]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="project-description">Descripción</label>
        <textarea
          id="project-description"
          rows={3}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="project-tags">Etiquetas (separadas por comas)</label>
        <input
          id="project-tags"
          value={tags}
          onChange={(event) => {
            setTags(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="project-prompt">Prompt</label>
        <textarea
          id="project-prompt"
          rows={5}
          value={prompt}
          onChange={(event) => {
            setPrompt(event.target.value)
          }}
        />
      </div>

      <fieldset className="listapp-fieldset">
        <legend>Pasos</legend>
        {steps.length > 0 && (
          <ul className="listapp-checklist-editor">
            {steps.map((step) => (
              <li key={step.id}>
                <label className="listapp-check">
                  <input
                    type="checkbox"
                    checked={step.done}
                    onChange={(event) => {
                      setSteps((prev) =>
                        prev.map((item) =>
                          item.id === step.id ? { ...item, done: event.target.checked } : item,
                        ),
                      )
                    }}
                  />
                  <span className="visually-hidden">Paso hecho</span>
                </label>
                <input
                  value={step.title}
                  aria-label="Texto del paso"
                  onChange={(event) => {
                    setSteps((prev) =>
                      prev.map((item) =>
                        item.id === step.id ? { ...item, title: event.target.value } : item,
                      ),
                    )
                  }}
                />
                <button
                  type="button"
                  className="button listapp-button-small"
                  onClick={() => {
                    setSteps((prev) => prev.filter((item) => item.id !== step.id))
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
            aria-label="Nuevo paso"
            placeholder="Añadir paso"
            value={newStep}
            onChange={(event) => {
              setNewStep(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addStep()
              }
            }}
          />
          <button type="button" className="button listapp-button-small" onClick={addStep}>
            Añadir
          </button>
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="project-ideas">Ideas (una por línea)</label>
        <textarea
          id="project-ideas"
          rows={4}
          value={ideas}
          onChange={(event) => {
            setIdeas(event.target.value)
          }}
        />
      </div>

      {templates.length > 0 && (
        <fieldset className="listapp-fieldset">
          <legend>Plantillas de estructura vinculadas</legend>
          <ul className="listapp-checklist-editor">
            {templates.map((template) => (
              <li key={template.id}>
                <label className="listapp-check">
                  <input
                    type="checkbox"
                    checked={templateIds.includes(template.id)}
                    onChange={() => {
                      toggleTemplate(template.id)
                    }}
                  />
                  <span>{template.title || 'Plantilla sin título'}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <fieldset className="listapp-fieldset">
        <legend>Transcripciones</legend>
        {transcripts.length > 0 && (
          <ul className="listapp-checklist-editor">
            {transcripts.map((transcript) => (
              <li key={transcript.id}>
                <input
                  value={transcript.text}
                  aria-label="Texto de la transcripción"
                  onChange={(event) => {
                    setTranscripts((prev) =>
                      prev.map((item) =>
                        item.id === transcript.id ? { ...item, text: event.target.value } : item,
                      ),
                    )
                  }}
                />
                <button
                  type="button"
                  className="button listapp-button-small"
                  onClick={() => {
                    setTranscripts((prev) => prev.filter((item) => item.id !== transcript.id))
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
            aria-label="Nueva transcripción"
            placeholder="Añadir transcripción"
            value={newTranscript}
            onChange={(event) => {
              setNewTranscript(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addTranscript()
              }
            }}
          />
          <button type="button" className="button listapp-button-small" onClick={addTranscript}>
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

function TemplatesSection({ backup, onChange }: AiProjectsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  function updateTemplates(aiTemplates: ListAppTemplate[]) {
    onChange({ ...backup, aiTemplates })
  }

  function saveTemplate(template: ListAppTemplate) {
    const exists = backup.aiTemplates.some((item) => item.id === template.id)
    updateTemplates(
      exists
        ? backup.aiTemplates.map((item) => (item.id === template.id ? template : item))
        : [...backup.aiTemplates, template],
    )
    setEditingId(null)
    setCreating(false)
  }

  function deleteTemplate(id: string) {
    if (!window.confirm('¿Eliminar esta plantilla?')) return
    onChange({
      ...backup,
      aiTemplates: backup.aiTemplates.filter((item) => item.id !== id),
      aiProjects: backup.aiProjects.map((project) => ({
        ...project,
        structureTemplateIds: project.structureTemplateIds.filter((item) => item !== id),
      })),
    })
    if (editingId === id) setEditingId(null)
  }

  async function copyTemplate(template: ListAppTemplate) {
    try {
      await navigator.clipboard.writeText(template.content)
      setCopiedId(template.id)
      window.setTimeout(() => {
        setCopiedId((current) => (current === template.id ? null : current))
      }, 2000)
    } catch {
      setCopiedId(null)
    }
  }

  if (editingId || creating) {
    const initial = editingId
      ? (backup.aiTemplates.find((item) => item.id === editingId) ?? null)
      : null
    return (
      <TemplateForm
        key={editingId ?? 'new'}
        initial={initial}
        onSave={saveTemplate}
        onCancel={() => {
          setEditingId(null)
          setCreating(false)
        }}
      />
    )
  }

  return (
    <>
      <div className="listapp-tab__header">
        <p className="field__help">
          Plantillas de estructura y prompts reutilizables en proyectos.
        </p>
        <button
          type="button"
          className="button button--primary"
          onClick={() => {
            setCreating(true)
            setEditingId(null)
          }}
        >
          Nueva plantilla
        </button>
      </div>
      {backup.aiTemplates.length === 0 ? (
        <p className="listapp-empty">Todavía no hay plantillas.</p>
      ) : (
        <ul className="listapp-list">
          {backup.aiTemplates.map((template) => (
            <li key={template.id} className="card listapp-card">
              <div className="listapp-card__head">
                <span className="listapp-card__title">
                  {template.title || 'Plantilla sin título'}
                </span>
              </div>
              <pre className="listapp-pre">{template.content.slice(0, 600)}</pre>
              <div className="listapp-card__actions">
                <button
                  type="button"
                  className="button listapp-button-small"
                  onClick={() => void copyTemplate(template)}
                >
                  {copiedId === template.id ? '¡Copiada!' : 'Copiar'}
                </button>
                <button
                  type="button"
                  className="button listapp-button-small"
                  onClick={() => {
                    setEditingId(template.id)
                    setCreating(false)
                  }}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="button button--danger listapp-button-small"
                  onClick={() => {
                    deleteTemplate(template.id)
                  }}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function TemplateForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: ListAppTemplate | null
  onSave: (template: ListAppTemplate) => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [content, setContent] = useState(initial?.content ?? '')

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (cleanTitle === '') return
    const now = Date.now()
    onSave({
      id: initial?.id ?? newId(),
      title: cleanTitle,
      content,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    })
  }

  return (
    <form
      className="listapp-form"
      onSubmit={handleSubmit}
      aria-label={initial ? 'Editar plantilla' : 'Nueva plantilla'}
    >
      <div className="field">
        <label htmlFor="template-title">Título</label>
        <input
          id="template-title"
          required
          maxLength={150}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="template-content">Contenido</label>
        <textarea
          id="template-content"
          rows={12}
          value={content}
          onChange={(event) => {
            setContent(event.target.value)
          }}
        />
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
