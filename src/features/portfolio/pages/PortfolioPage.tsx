import { lazy, Suspense, useMemo, useState } from 'react'
import { useHasRole } from '@/features/auth/useAuth'
import { EditContext, type EditTarget } from '../editContext'
import { useActiveSection } from '../hooks/useActiveSection'
import { usePortfolio, type Lists } from '../hooks/usePortfolio'
import {
  AboutSection,
  ContactSection,
  EducationSection,
  ExperienceSection,
  Hero,
  LanguagesSection,
  ProjectsSection,
  SkillsSection,
} from '../components/Sections'
import { SECTIONS, type SectionId } from '../types'
import '../portfolio.css'

// El modo edición solo se descarga si eres admin
const EditLayer = lazy(() => import('@/features/admin/components/EditLayer'))

function onlyVisible(lists: Lists): Lists {
  return {
    experience: lists.experience.filter((i) => i.visible),
    education: lists.education.filter((i) => i.visible),
    projects: lists.projects.filter((i) => i.visible),
    skills: lists.skills.filter((i) => i.visible),
    languages: lists.languages.filter((i) => i.visible),
  }
}

export function PortfolioPage() {
  const isAdmin = useHasRole('admin')
  const [editing, setEditing] = useState(false)
  const [target, setTarget] = useState<EditTarget | null>(null)
  const [cvBusy, setCvBusy] = useState(false)
  const [cvError, setCvError] = useState(false)
  const editMode = isAdmin && editing
  const data = usePortfolio(editMode)

  const editContext = useMemo(() => ({ editing: editMode, open: setTarget }), [editMode])

  const publicLists = useMemo(() => onlyVisible(data.lists), [data.lists])
  const lists = editMode ? data.lists : publicLists
  const hiddenSet = new Set<SectionId>(data.settings.hiddenSections)
  const show = (id: SectionId) => editMode || !hiddenSet.has(id)
  const isHidden = (id: SectionId) => hiddenSet.has(id)

  const navSections = SECTIONS.filter((s) => show(s.id))
  const active = useActiveSection(navSections.map((s) => s.id))

  async function handleDownloadCv() {
    if (!data.profile) return
    setCvBusy(true)
    setCvError(false)
    try {
      if (data.profile.cvFile) {
        // CV subido por Mauro (PDF guardado en Firestore)
        const [{ downloadMedia }, { cvFileName }] = await Promise.all([
          import('@/shared/media/media'),
          import('../cv/cvData'),
        ])
        await downloadMedia(data.profile.cvFile, cvFileName(data.profile.name, false))
        return
      }
      const { downloadCv } = await import('../cv/downloadCv')
      await downloadCv({ profile: data.profile, lists: publicLists, privateData: null })
    } catch {
      setCvError(true)
    } finally {
      setCvBusy(false)
    }
  }

  if (data.status === 'loading') {
    return (
      <p role="status" className="page">
        Cargando…
      </p>
    )
  }

  if (data.status === 'error') {
    return (
      <p role="alert" className="page">
        No se ha podido cargar el portfolio. Recarga la página.
      </p>
    )
  }

  const { profile } = data

  return (
    <EditContext.Provider value={editContext}>
      {!profile ? (
        <section className="page">
          <h1>Portfolio en construcción</h1>
          <p>Vuelve pronto.</p>
        </section>
      ) : (
        <div className="portfolio">
          <Hero profile={profile} onDownloadCv={() => void handleDownloadCv()} cvBusy={cvBusy} />
          {cvError && (
            <p role="alert" className="form-error">
              No se ha podido generar el CV. Inténtalo de nuevo.
            </p>
          )}

          <nav className="section-nav" aria-label="Secciones">
            <ul>
              {navSections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} aria-current={active === s.id ? 'location' : undefined}>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {show('sobre-mi') && <AboutSection profile={profile} hidden={isHidden('sobre-mi')} />}
          <div className="trajectory">
            {show('experiencia') && (
              <ExperienceSection items={lists.experience} hidden={isHidden('experiencia')} />
            )}
            {show('formacion') && (
              <EducationSection items={lists.education} hidden={isHidden('formacion')} />
            )}
          </div>
          {show('proyectos') && (
            <ProjectsSection items={lists.projects} hidden={isHidden('proyectos')} />
          )}
          {show('skills') && <SkillsSection items={lists.skills} hidden={isHidden('skills')} />}
          {show('idiomas') && lists.languages.length > 0 && (
            <LanguagesSection items={lists.languages} hidden={isHidden('idiomas')} />
          )}
          {show('contacto') && <ContactSection profile={profile} hidden={isHidden('contacto')} />}
        </div>
      )}

      {isAdmin && (
        <Suspense fallback={null}>
          <EditLayer
            editing={editing}
            onToggle={() => {
              setEditing((v) => !v)
              setTarget(null)
            }}
            target={target}
            onOpen={setTarget}
            onClose={() => {
              setTarget(null)
            }}
            profile={profile}
            lists={data.lists}
            settings={data.settings}
          />
        </Suspense>
      )}
    </EditContext.Provider>
  )
}
