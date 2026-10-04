import type { EditTarget } from '@/features/portfolio/editContext'
import type { Lists } from '@/features/portfolio/hooks/usePortfolio'
import type { ListName, Profile, SeoSettings, SiteSettings } from '@/features/portfolio/types'
import { LIST_CONFIG } from '../editor/fields'
import { Drawer } from './Drawer'
import { ListEditor } from './ListEditor'
import { ProfileEditor } from './ProfileEditor'
import { SeoEditor } from './SeoEditor'
import { SiteEditor } from './SiteEditor'
import { TextsEditor } from './TextsEditor'
import '../admin.css'

interface EditLayerProps {
  editing: boolean
  onToggle: () => void
  target: EditTarget | null
  onOpen: (target: EditTarget) => void
  onClose: () => void
  profile: Profile | null
  lists: Lists
  settings: SiteSettings
  texts: Record<string, string>
  seo: SeoSettings
}

const TOOLBAR: { label: string; target: EditTarget }[] = [
  { label: 'Perfil', target: { kind: 'profile' } },
  { label: 'Secciones', target: { kind: 'site' } },
  { label: 'Textos', target: { kind: 'texts' } },
  { label: 'Redes', target: { kind: 'list', name: 'socials' } },
  { label: 'Secciones propias', target: { kind: 'list', name: 'customSections' } },
  { label: 'SEO', target: { kind: 'seo' } },
]

function titleOf(target: EditTarget): string {
  switch (target.kind) {
    case 'profile':
      return 'Perfil'
    case 'site':
      return 'Secciones y tema'
    case 'texts':
      return 'Textos de la web'
    case 'seo':
      return 'SEO'
    case 'list':
      return LIST_CONFIG[target.name].label
  }
}

function renderList(name: ListName, lists: Lists) {
  switch (name) {
    case 'experience':
      return <ListEditor name="experience" items={lists.experience} />
    case 'education':
      return <ListEditor name="education" items={lists.education} />
    case 'projects':
      return <ListEditor name="projects" items={lists.projects} />
    case 'skills':
      return <ListEditor name="skills" items={lists.skills} />
    case 'languages':
      return <ListEditor name="languages" items={lists.languages} />
    case 'socials':
      return <ListEditor name="socials" items={lists.socials} />
    case 'customSections':
      return <ListEditor name="customSections" items={lists.customSections} />
  }
}

/** Interruptor flotante + panel lateral. Solo se carga para el admin. */
export default function EditLayer({
  editing,
  onToggle,
  target,
  onOpen,
  onClose,
  profile,
  lists,
  settings,
  texts,
  seo,
}: EditLayerProps) {
  return (
    <>
      <div className="edit-toolbar" role="region" aria-label="Herramientas de edición">
        {editing &&
          TOOLBAR.map((entry) => (
            <button
              key={entry.label}
              type="button"
              className="button"
              onClick={() => {
                onOpen(entry.target)
              }}
            >
              {entry.label}
            </button>
          ))}
        <button
          type="button"
          className="button button--primary edit-toolbar__toggle"
          aria-pressed={editing}
          onClick={onToggle}
        >
          <span aria-hidden="true">✏️</span> Modo edición: {editing ? 'activado' : 'desactivado'}
        </button>
      </div>

      {editing && target && (
        <Drawer title={titleOf(target)} onClose={onClose}>
          {target.kind === 'profile' && <ProfileEditor profile={profile} onDone={onClose} />}
          {target.kind === 'site' && (
            <SiteEditor
              settings={settings}
              customSections={lists.customSections}
              texts={texts}
              onEditCustom={() => {
                onOpen({ kind: 'list', name: 'customSections' })
              }}
            />
          )}
          {target.kind === 'texts' && <TextsEditor texts={texts} onDone={onClose} />}
          {target.kind === 'seo' && <SeoEditor seo={seo} onDone={onClose} />}
          {target.kind === 'list' && renderList(target.name, lists)}
        </Drawer>
      )}
    </>
  )
}
