import { Fragment, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useHasRole } from '@/features/auth/useAuth'
import { useTheme } from '@/shared/theme/ThemeContext'
import { EditContext, type EditTarget } from '../editContext'
import { useActiveSection } from '../hooks/useActiveSection'
import { onlyVisible, usePortfolio } from '../hooks/usePortfolio'
import { useSeo } from '../hooks/useSeo'
import {
  AboutSection,
  ContactSection,
  CustomSection,
  EducationSection,
  ExperienceSection,
  Hero,
  LanguagesSection,
  ProjectsSection,
  SiteFooter,
  SkillsSection,
} from '../components/Sections'
import { resolveSectionOrder } from '../sectionOrder'
import { makeTexts, type TextKey } from '../texts'
import type { SectionId, SectionKey } from '../types'
import '../portfolio.css'

// El modo edición solo se descarga si eres admin
const EditLayer = lazy(() => import('@/features/admin/components/EditLayer'))

const anchorOf = (key: SectionKey) =>
  key.startsWith('custom:') ? `seccion-${key.slice('custom:'.length)}` : key

export function PortfolioPage() {
  const isAdmin = useHasRole('admin')
  const { setSiteDefault } = useTheme()
  const [editing, setEditing] = useState(false)
  const [target, setTarget] = useState<EditTarget | null>(null)
  const [cvBusy, setCvBusy] = useState(false)
  const [cvError, setCvError] = useState(false)
  const editMode = isAdmin && editing
  const data = usePortfolio(editMode)

  const editContext = useMemo(() => ({ editing: editMode, open: setTarget }), [editMode])
  const publicLists = useMemo(() => onlyVisible(data.lists), [data.lists])
  const lists = editMode ? data.lists : publicLists
  const t = useMemo(() => makeTexts(data.texts), [data.texts])

  useSeo(data.seo, data.profile)

  const { defaultTheme } = data.settings
  useEffect(() => {
    setSiteDefault(defaultTheme)
  }, [defaultTheme, setSiteDefault])

  const hiddenSet = new Set<SectionKey>(data.settings.hiddenSections)
  const order = resolveSectionOrder(data.settings.sectionOrder, lists.customSections)
  const customById = new Map(lists.customSections.map((c) => [c.id, c]))
  const fixedTitle = (id: SectionId) => t(`section_${id}` as TextKey)

  /** Contenido de cada sección; null si no hay nada que mostrar */
  function render(key: SectionKey, profile: NonNullable<typeof data.profile>): ReactNode {
    const hidden = hiddenSet.has(key)
    switch (key) {
      case 'sobre-mi':
        return <AboutSection profile={profile} hidden={hidden} title={fixedTitle(key)} />
      case 'experiencia':
        return (
          <ExperienceSection items={lists.experience} hidden={hidden} title={fixedTitle(key)} />
        )
      case 'formacion':
        return <EducationSection items={lists.education} hidden={hidden} title={fixedTitle(key)} />
      case 'proyectos':
        return <ProjectsSection items={lists.projects} hidden={hidden} title={fixedTitle(key)} />
      case 'skills':
        return <SkillsSection items={lists.skills} hidden={hidden} title={fixedTitle(key)} />
      case 'idiomas':
        return lists.languages.length > 0 || editMode ? (
          <LanguagesSection items={lists.languages} hidden={hidden} title={fixedTitle(key)} />
        ) : null
      case 'contacto':
        return (
          <ContactSection
            profile={profile}
            socials={lists.socials}
            hidden={hidden}
            title={fixedTitle(key)}
            t={t}
          />
        )
      default: {
        const item = customById.get(key.slice('custom:'.length))
        return item ? <CustomSection item={item} hidden={hidden} /> : null
      }
    }
  }

  const shown = order.filter((key) => {
    if (!editMode && hiddenSet.has(key)) return false
    if (key.startsWith('custom:')) return customById.has(key.slice('custom:'.length))
    if (key === 'sobre-mi') return Boolean(data.profile?.about.trim())
    if (key === 'idiomas') return lists.languages.length > 0 || editMode
    return true
  })

  const navLabel = (key: SectionKey) =>
    key.startsWith('custom:')
      ? (customById.get(key.slice('custom:'.length))?.title ?? 'Sección')
      : fixedTitle(key as SectionId)

  const active = useActiveSection(shown.map(anchorOf))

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

  // Experiencia y formación seguidas se muestran juntas en dos columnas
  const blocks: ReactNode[] = []
  if (profile) {
    for (let i = 0; i < shown.length; i++) {
      const key = shown[i]
      const next = shown[i + 1]
      if (!key) continue
      const pair =
        (key === 'experiencia' && next === 'formacion') ||
        (key === 'formacion' && next === 'experiencia')
      if (pair) {
        blocks.push(
          <div className="trajectory" key={`${key}+${next}`}>
            {render(key, profile)}
            {render(next, profile)}
          </div>,
        )
        i++
      } else {
        blocks.push(<Fragment key={key}>{render(key, profile)}</Fragment>)
      }
    }
  }

  return (
    <EditContext.Provider value={editContext}>
      {!profile ? (
        <section className="page">
          <h1>{t('underConstructionTitle')}</h1>
          <p>{t('underConstructionText')}</p>
        </section>
      ) : (
        <div className="portfolio">
          <Hero
            profile={profile}
            socials={lists.socials}
            t={t}
            onDownloadCv={() => void handleDownloadCv()}
            cvBusy={cvBusy}
          />
          {cvError && (
            <p role="alert" className="form-error">
              No se ha podido descargar el CV. Inténtalo de nuevo.
            </p>
          )}

          <nav className="section-nav" aria-label="Secciones">
            <ul>
              {shown.map((key) => (
                <li key={key}>
                  <a
                    href={`#${anchorOf(key)}`}
                    aria-current={active === anchorOf(key) ? 'location' : undefined}
                  >
                    {navLabel(key)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {blocks}

          <SiteFooter profile={profile} socials={lists.socials} t={t} />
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
            texts={data.texts}
            seo={data.seo}
          />
        </Suspense>
      )}
    </EditContext.Provider>
  )
}
