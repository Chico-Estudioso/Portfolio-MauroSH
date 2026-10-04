import { useId, useState } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useAuth } from '@/features/auth/useAuth'
import { saveSiteSettings } from '@/features/portfolio/api/portfolio'
import { resolveSectionOrder } from '@/features/portfolio/sectionOrder'
import { makeTexts, type TextKey } from '@/features/portfolio/texts'
import type { Item, SectionKey, SiteSettings, ThemeDefault } from '@/features/portfolio/types'
import { LastEdit } from './LastEdit'

const THEME_LABEL: Record<ThemeDefault, string> = {
  system: 'El del sistema del visitante',
  light: 'Claro',
  dark: 'Oscuro',
}

type SiteFields = Pick<SiteSettings, 'hiddenSections' | 'sectionOrder' | 'defaultTheme'>

interface SiteEditorProps {
  settings: SiteSettings
  customSections: Item<'customSections'>[]
  texts: Record<string, string>
  onEditCustom: () => void
}

/** Orden (arrastrando), visibilidad de las secciones de la home y tema por defecto */
export function SiteEditor({ settings, customSections, texts, onEditCustom }: SiteEditorProps) {
  const { user } = useAuth()
  const themeId = useId()
  const [error, setError] = useState<string | null>(null)
  // Cambio optimista; se descarta cuando llega la versión nueva de Firestore
  const [optimistic, setOptimistic] = useState<{ basis: SiteSettings; next: SiteFields } | null>(
    null,
  )
  const current: SiteFields =
    optimistic?.basis === settings
      ? optimistic.next
      : {
          hiddenSections: settings.hiddenSections,
          sectionOrder: settings.sectionOrder,
          defaultTheme: settings.defaultTheme,
        }
  const order = resolveSectionOrder(current.sectionOrder, customSections)
  const t = makeTexts(texts)
  const customById = new Map(customSections.map((c) => [c.id, c]))

  const labelOf = (key: SectionKey) => {
    if (!key.startsWith('custom:')) return t(`section_${key}` as TextKey)
    const item = customById.get(key.slice('custom:'.length))
    const title = item?.title.trim() ?? ''
    return `${title === '' ? '(sin título)' : title} · propia`
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function save(next: SiteFields) {
    if (!user) return
    setOptimistic({ basis: settings, next })
    setError(null)
    try {
      await saveSiteSettings(next, user.uid)
    } catch {
      setOptimistic(null)
      setError('No se ha podido guardar.')
    }
  }

  function toggle(key: SectionKey, visible: boolean) {
    const hidden = new Set(current.hiddenSections)
    if (visible) hidden.delete(key)
    else hidden.add(key)
    void save({ ...current, sectionOrder: order, hiddenSections: [...hidden] })
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = order.indexOf(active.id as SectionKey)
    const to = order.indexOf(over.id as SectionKey)
    if (from < 0 || to < 0) return
    void save({ ...current, sectionOrder: arrayMove(order, from, to) })
  }

  return (
    <div className="item-form">
      <LastEdit meta={settings} />
      <fieldset className="field">
        <legend>Orden y visibilidad de las secciones</legend>
        <p className="field__help">
          Arrastra ⠿ para ordenar (con teclado: enfoca ⠿, pulsa Espacio, mueve con las flechas y
          vuelve a pulsar Espacio).
        </p>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
          accessibility={{
            screenReaderInstructions: {
              draggable:
                'Pulsa Espacio para coger la sección, muévela con las flechas y pulsa Espacio para soltarla o Escape para cancelar.',
            },
            announcements: {
              onDragStart: () => 'Sección cogida.',
              onDragOver: ({ over }) =>
                over
                  ? `Sobre la posición de ${labelOf(over.id as SectionKey)}.`
                  : 'Fuera de la lista.',
              onDragEnd: ({ over }) => (over ? 'Sección soltada.' : 'Sección soltada fuera.'),
              onDragCancel: () => 'Movimiento cancelado.',
            },
          }}
        >
          <SortableContext items={order} strategy={verticalListSortingStrategy}>
            <ul className="sortable-list" aria-label="Secciones de la home">
              {order.map((key) => (
                <SectionRow
                  key={key}
                  id={key}
                  label={labelOf(key)}
                  visible={!current.hiddenSections.includes(key)}
                  onToggle={(visible) => {
                    toggle(key, visible)
                  }}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
        <p className="field__help">
          Los títulos se cambian en «Textos». Las secciones propias se crean en{' '}
          <button type="button" className="link-button" onClick={onEditCustom}>
            Secciones propias
          </button>
          .
        </p>
      </fieldset>

      <div className="field">
        <label htmlFor={themeId}>Tema por defecto de la web</label>
        <select
          id={themeId}
          value={current.defaultTheme}
          onChange={(e) => {
            void save({
              ...current,
              sectionOrder: order,
              defaultTheme: e.target.value as ThemeDefault,
            })
          }}
        >
          {(Object.keys(THEME_LABEL) as ThemeDefault[]).map((value) => (
            <option key={value} value={value}>
              {THEME_LABEL[value]}
            </option>
          ))}
        </select>
        <p className="field__help">
          Es el que ve quien entra por primera vez. Cada visitante puede cambiarlo con el botón de
          la cabecera.
        </p>
      </div>

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}

function SectionRow({
  id,
  label,
  visible,
  onToggle,
}: {
  id: SectionKey
  label: string
  visible: boolean
  onToggle: (visible: boolean) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      className={`sortable-row${isDragging ? ' is-dragging' : ''}${visible ? '' : ' is-off'}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="drag-handle"
        aria-label={`Mover «${label}»`}
        {...attributes}
        {...listeners}
      >
        ⠿
      </button>
      <span className="sortable-row__label">{label}</span>
      <label className="switch switch--small">
        <input
          type="checkbox"
          checked={visible}
          onChange={(e) => {
            onToggle(e.target.checked)
          }}
          aria-label={`Visible: ${label}`}
        />
        <span aria-hidden="true">Visible</span>
      </label>
    </li>
  )
}
