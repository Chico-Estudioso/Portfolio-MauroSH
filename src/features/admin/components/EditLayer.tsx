import type { EditTarget } from '@/features/portfolio/editContext'
import type { Lists } from '@/features/portfolio/hooks/usePortfolio'
import type { ListName, Profile, SiteSettings } from '@/features/portfolio/types'
import { LIST_CONFIG } from '../editor/fields'
import { Drawer } from './Drawer'
import { ListEditor } from './ListEditor'
import { ProfileEditor } from './ProfileEditor'
import { SiteEditor } from './SiteEditor'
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
}

function titleOf(target: EditTarget): string {
  if (target.kind === 'profile') return 'Perfil'
  if (target.kind === 'site') return 'Secciones'
  return LIST_CONFIG[target.name].label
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
}: EditLayerProps) {
  return (
    <>
      <div className="edit-toolbar" role="region" aria-label="Herramientas de edición">
        {editing && (
          <>
            <button
              type="button"
              className="button"
              onClick={() => {
                onOpen({ kind: 'profile' })
              }}
            >
              Perfil
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                onOpen({ kind: 'site' })
              }}
            >
              Secciones
            </button>
          </>
        )}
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
          {target.kind === 'site' && <SiteEditor settings={settings} />}
          {target.kind === 'list' && renderList(target.name, lists)}
        </Drawer>
      )}
    </>
  )
}
