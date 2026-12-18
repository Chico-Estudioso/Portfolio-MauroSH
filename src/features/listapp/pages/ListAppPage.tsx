import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useSearchParams } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { loadListAppData, saveListAppData } from '../api/listappData'
import { AiProjectsTab } from '../components/AiProjectsTab'
import { GoalsTab } from '../components/GoalsTab'
import { GuidesTab } from '../components/GuidesTab'
import { MealPlanTab } from '../components/MealPlanTab'
import { NotesTab } from '../components/NotesTab'
import { RecipesTab } from '../components/RecipesTab'
import type { ListAppBackup } from '../types'
import { emptyBackup, parseBackup, serializeBackup } from '../utils/backup'
import '../listapp.css'

const TABS = [
  { id: 'objetivos', label: 'Objetivos' },
  { id: 'notas', label: 'Notas' },
  { id: 'recetas', label: 'Recetas' },
  { id: 'menu', label: 'Menú semanal' },
  { id: 'proyectos', label: 'Proyectos IA' },
  { id: 'guias', label: 'Guías' },
  { id: 'copia', label: 'Copia y sincronización' },
] as const
type TabId = (typeof TABS)[number]['id']

const isTab = (value: string | null): value is TabId => TABS.some((tab) => tab.id === value)

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready' }

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

function formatSavedAt(millis: number | null): string {
  if (millis === null) return ''
  const date = new Date(millis)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * ListApp dentro del rincón secreto. Usa la misma cuenta del portfolio y guarda una copia de
 * los datos de la app en `listapp/{uid}` para compartirlos con la app Android.
 */
export function ListAppPage() {
  const { user, role } = useAuth()
  const uid = user?.uid ?? null
  const isAdmin = role === 'admin'
  const [params, setParams] = useSearchParams()
  const param = params.get('pestana')
  const tab: TabId = isTab(param) ? param : 'objetivos'

  const [backup, setBackup] = useState<ListAppBackup>(() => emptyBackup())
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null)
  const [importText, setImportText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const savingRef = useRef(false)
  const [loadVersion, setLoadVersion] = useState(0)

  useEffect(() => {
    if (!uid) return
    let active = true
    loadListAppData(uid).then(
      (cloud) => {
        if (!active) return
        try {
          if (cloud === null || cloud.payload === '') {
            setBackup(emptyBackup())
            setLastSavedAt(null)
            setDirty(false)
            setLoadState({ status: 'ready' })
            setSaveState('idle')
            return
          }
          const parsed = parseBackup(cloud.payload)
          setBackup(parsed)
          setLastSavedAt(cloud.updatedAt > 0 ? cloud.updatedAt : null)
          setDirty(false)
          setLoadState({ status: 'ready' })
          setSaveState('saved')
        } catch (error) {
          setLoadState({
            status: 'error',
            message:
              error instanceof Error && error.message !== ''
                ? error.message
                : 'No se han podido cargar los datos de ListApp.',
          })
        }
      },
      (error: unknown) => {
        if (!active) return
        setLoadState({
          status: 'error',
          message:
            error instanceof Error && error.message !== ''
              ? error.message
              : 'No se han podido cargar los datos de ListApp.',
        })
      },
    )
    return () => {
      active = false
    }
  }, [uid, loadVersion])

  const saveNow = useCallback(
    async (next: ListAppBackup) => {
      if (!uid) return
      if (savingRef.current) return
      savingRef.current = true
      setSaveState('saving')
      setSaveError(null)
      try {
        const payload = serializeBackup(next)
        const stamp = await saveListAppData(uid, payload)
        setLastSavedAt(stamp)
        setSaveState('saved')
        setDirty(false)
      } catch (error) {
        setSaveState('error')
        setSaveError(
          error instanceof Error && error.message !== ''
            ? error.message
            : 'No se han podido guardar los datos en la nube.',
        )
      } finally {
        savingRef.current = false
      }
    },
    [uid],
  )

  // Autoguardado con un pequeño retraso para no escribir en cada tecla
  useEffect(() => {
    if (!dirty || loadState.status !== 'ready') return
    const timer = window.setTimeout(() => {
      void saveNow(backup)
    }, 1200)
    return () => {
      window.clearTimeout(timer)
    }
  }, [backup, dirty, loadState.status, saveNow])

  const updateBackup = useCallback((next: ListAppBackup) => {
    setBackup(next)
    setDirty(true)
    setSaveState((current) => (current === 'error' ? 'idle' : current))
  }, [])

  const reloadCloud = () => {
    setLoadState({ status: 'loading' })
    setSaveError(null)
    setLoadVersion((version) => version + 1)
  }

  const handleReload = () => {
    if (
      dirty &&
      !window.confirm('Hay cambios sin guardar en la nube. ¿Descartarlos y recargar?')
    ) {
      return
    }
    setInfo(null)
    reloadCloud()
  }

  const handleExport = () => {
    const blob = new Blob([serializeBackup(backup)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `listapp-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const handleImportText = () => {
    setImportError(null)
    try {
      const parsed = parseBackup(importText)
      if (
        !window.confirm(
          'Se reemplazarán los datos actuales de ListApp por los del backup importado. ¿Continuar?',
        )
      ) {
        return
      }
      updateBackup(parsed)
      setImportText('')
      setInfo('Backup importado. Se guardará en la nube automáticamente.')
      setTab('objetivos')
    } catch (error) {
      setImportError(
        error instanceof Error && error.message !== '' ? error.message : 'No se pudo importar.',
      )
    }
  }

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setImportText(typeof reader.result === 'string' ? reader.result : '')
    }
    reader.onerror = () => {
      setImportError('No se pudo leer el archivo.')
    }
    reader.readAsText(file)
    event.target.value = ''
  }

  function setTab(id: TabId) {
    setParams(id === 'objetivos' ? {} : { pestana: id }, { replace: true })
  }

  const summary = useMemo(
    () => ({
      goals: backup.goals.length,
      pendingGoals: backup.goals.filter((goal) => !goal.completed).length,
      notes: backup.notes.length,
      recipes: backup.recipes.length,
      projects: backup.aiProjects.length,
      guides: backup.guides.length,
    }),
    [backup],
  )

  if (!uid) {
    return (
      <section className="listapp" aria-labelledby="listapp-title">
        <h1 id="listapp-title">ListApp</h1>
        <p className="blog__state">Inicia sesión con tu cuenta del portfolio para entrar.</p>
      </section>
    )
  }

  return (
    <section className="listapp" aria-labelledby="listapp-title">
      <header className="listapp__header">
        <div>
          <p className="listapp__kicker">Tu cuenta del portfolio</p>
          <h1 id="listapp-title">ListApp</h1>
          <p className="listapp__intro">
            Tu espacio de ListApp dentro del rincón secreto. Usa la misma cuenta que en la app
            Android: lo que guardes aquí se sincroniza con el móvil en <code>listapp/{'{uid}'}</code>.
            {isAdmin && ' Como admin tienes acceso aunque tu ficha no esté aprobada.'}
          </p>
        </div>
        <div className="listapp__sync" aria-live="polite">
          {loadState.status === 'ready' && (
            <>
              <p className="listapp__sync-status">
                {dirty || saveState === 'saving'
                  ? 'Guardando cambios…'
                  : saveState === 'error'
                    ? 'Error al guardar'
                    : lastSavedAt !== null
                      ? `Sincronizado: ${formatSavedAt(lastSavedAt)}`
                      : 'Aún no hay copia en la nube'}
              </p>
              {saveError && (
                <p role="alert" className="form-error">
                  {saveError}
                </p>
              )}
              <div className="listapp__sync-actions">
                <button
                  type="button"
                  className="button button--primary listapp-button-small"
                  disabled={saveState === 'saving'}
                  onClick={() => void saveNow(backup)}
                >
                  Guardar ahora
                </button>
                <button
                  type="button"
                  className="button listapp-button-small"
                  onClick={handleReload}
                >
                  Recargar de la nube
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {loadState.status === 'loading' && (
        <p role="status" className="blog__state">
          Cargando tus datos de ListApp…
        </p>
      )}

      {loadState.status === 'error' && (
        <div className="card listapp-dialog" role="alert">
          <p>{loadState.message}</p>
          <div className="listapp-form__actions">
            <button type="button" className="button" onClick={reloadCloud}>
              Reintentar
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={() => {
                setBackup(emptyBackup())
                setLoadState({ status: 'ready' })
                setDirty(false)
              }}
            >
              Empezar con datos vacíos
            </button>
          </div>
        </div>
      )}

      {loadState.status === 'ready' && (
        <>
          <ul className="listapp__summary">
            <li className="card listapp-summary">
              <strong>{summary.goals}</strong>
              <span>Objetivos ({summary.pendingGoals} pendientes)</span>
            </li>
            <li className="card listapp-summary">
              <strong>{summary.notes}</strong>
              <span>Notas</span>
            </li>
            <li className="card listapp-summary">
              <strong>{summary.recipes}</strong>
              <span>Recetas</span>
            </li>
            <li className="card listapp-summary">
              <strong>{summary.projects}</strong>
              <span>Proyectos IA</span>
            </li>
            <li className="card listapp-summary">
              <strong>{summary.guides}</strong>
              <span>Guías</span>
            </li>
          </ul>

          <nav className="listapp__tabs" aria-label="Secciones de ListApp">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="chip"
                aria-pressed={tab === item.id}
                onClick={() => {
                  setTab(item.id)
                }}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {info && (
            <p role="status" className="listapp__info">
              {info}
            </p>
          )}

          {tab === 'objetivos' && <GoalsTab backup={backup} onChange={updateBackup} />}
          {tab === 'notas' && <NotesTab backup={backup} onChange={updateBackup} />}
          {tab === 'recetas' && <RecipesTab backup={backup} onChange={updateBackup} />}
          {tab === 'menu' && <MealPlanTab backup={backup} onChange={updateBackup} />}
          {tab === 'proyectos' && <AiProjectsTab backup={backup} onChange={updateBackup} />}
          {tab === 'guias' && <GuidesTab backup={backup} onChange={updateBackup} />}
          {tab === 'copia' && (
            <div className="listapp-tab">
              <div className="listapp-tab__header">
                <h2>Copia y sincronización</h2>
              </div>
              <section className="card listapp-detail">
                <h3>Copias JSON</h3>
                <p className="field__help">
                  El mismo formato de backup de la app Android. Exporta o importa para pasar tus
                  datos entre dispositivos. Los adjuntos (fotos, audios y archivos) solo viven en
                  el móvil.
                </p>
                <div className="listapp-card__actions">
                  <button type="button" className="button button--primary" onClick={handleExport}>
                    Exportar backup
                  </button>
                  <button type="button" className="button" onClick={reloadCloud}>
                    Descargar de la nube
                  </button>
                </div>
              </section>

              <section className="card listapp-detail">
                <h3>Importar backup</h3>
                <div className="field">
                  <label htmlFor="listapp-import-file">Archivo JSON</label>
                  <input
                    id="listapp-import-file"
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                  />
                </div>
                <div className="field">
                  <label htmlFor="listapp-import-text">O pega aquí el JSON</label>
                  <textarea
                    id="listapp-import-text"
                    rows={8}
                    value={importText}
                    onChange={(event) => {
                      setImportText(event.target.value)
                    }}
                  />
                </div>
                {importError && (
                  <p role="alert" className="form-error">
                    {importError}
                  </p>
                )}
                <div className="listapp-form__actions">
                  <button
                    type="button"
                    className="button button--primary"
                    disabled={importText.trim() === ''}
                    onClick={handleImportText}
                  >
                    Importar y reemplazar
                  </button>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </section>
  )
}
