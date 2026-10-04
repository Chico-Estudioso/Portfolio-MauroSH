import { useState } from 'react'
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
import {
  deleteItem,
  reorderItems,
  saveItem,
  setItemVisible,
} from '@/features/portfolio/api/portfolio'
import type { Item, ListFields, ListName } from '@/features/portfolio/types'
import { LIST_CONFIG, fieldsOf } from '../editor/fields'
import { ItemForm } from './ItemForm'
import { LastEdit } from './LastEdit'

interface ListEditorProps<N extends ListName> {
  name: N
  items: Item<N>[]
}

type Mode = { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; id: string }

export function ListEditor<N extends ListName>({ name, items }: ListEditorProps<N>) {
  const { user } = useAuth()
  const uid = user?.uid ?? ''
  const config = LIST_CONFIG[name]
  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  // Orden optimista mientras se guarda; se descarta en cuanto llegan datos nuevos de Firestore
  const [optimistic, setOptimistic] = useState<{ basis: Item<N>[]; order: Item<N>[] } | null>(null)
  const order = optimistic?.basis === items ? optimistic.order : items
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  async function run(action: () => Promise<unknown>, failMessage: string) {
    setError(null)
    try {
      await action()
    } catch {
      setError(failMessage)
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = order.findIndex((i) => i.id === active.id)
    const to = order.findIndex((i) => i.id === over.id)
    if (from < 0 || to < 0) return
    const next = arrayMove(order, from, to)
    setOptimistic({ basis: items, order: next })
    void run(() => reorderItems(name, next, uid), 'No se ha podido guardar el nuevo orden.')
  }

  function handleDelete(item: Item<N>) {
    const label = config.summary(item) || config.singular
    if (!window.confirm(`¿Borrar «${label}»? No se puede deshacer.`)) return
    void run(() => deleteItem(name, item.id), 'No se ha podido borrar.')
    setAnnouncement(`«${label}» borrado.`)
  }

  function handleToggle(item: Item<N>) {
    void run(
      () => setItemVisible(name, item, !item.visible, uid),
      'No se ha podido cambiar la visibilidad.',
    )
    setAnnouncement(`«${config.summary(item)}» ${item.visible ? 'oculto' : 'visible'}.`)
  }

  if (mode.kind === 'new') {
    return (
      <div>
        <h3>Añadir {config.singular}</h3>
        <ItemForm
          name={name}
          initial={config.empty()}
          submitLabel="Añadir"
          onCancel={() => {
            setMode({ kind: 'list' })
          }}
          onSubmit={async (values: ListFields[N]) => {
            await saveItem(name, null, values, { order: order.length, visible: true }, uid)
            setMode({ kind: 'list' })
          }}
        />
      </div>
    )
  }

  if (mode.kind === 'edit') {
    const item = order.find((i) => i.id === mode.id)
    if (item) {
      return (
        <div>
          <h3>Editar {config.singular}</h3>
          <LastEdit meta={item} />
          <ItemForm
            name={name}
            initial={fieldsOf(name, item)}
            submitLabel="Guardar"
            onCancel={() => {
              setMode({ kind: 'list' })
            }}
            onSubmit={async (values: ListFields[N]) => {
              await saveItem(
                name,
                item.id,
                values,
                { order: item.order, visible: item.visible },
                uid,
              )
              setMode({ kind: 'list' })
            }}
          />
        </div>
      )
    }
  }

  return (
    <div className="list-editor">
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
              'Pulsa Espacio para coger el elemento, muévelo con las flechas y pulsa Espacio para soltarlo o Escape para cancelar.',
          },
          announcements: {
            onDragStart: () => 'Elemento cogido.',
            onDragOver: ({ over }) =>
              over ? `Sobre la posición de ${String(over.id)}.` : 'Fuera de la lista.',
            onDragEnd: ({ over }) => (over ? 'Elemento soltado.' : 'Elemento soltado fuera.'),
            onDragCancel: () => 'Movimiento cancelado.',
          },
        }}
      >
        <SortableContext items={order.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <ul className="sortable-list" aria-label={config.label}>
            {order.map((item) => (
              <SortableRow
                key={item.id}
                id={item.id}
                label={config.summary(item) || '(sin título)'}
                visible={item.visible}
                onEdit={() => {
                  setMode({ kind: 'edit', id: item.id })
                }}
                onToggle={() => {
                  handleToggle(item)
                }}
                onDelete={() => {
                  handleDelete(item)
                }}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {order.length === 0 && <p>No hay elementos todavía.</p>}

      <button
        type="button"
        className="button button--primary"
        onClick={() => {
          setMode({ kind: 'new' })
        }}
      >
        Añadir {config.singular}
      </button>

      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}

interface SortableRowProps {
  id: string
  label: string
  visible: boolean
  onEdit: () => void
  onToggle: () => void
  onDelete: () => void
}

function SortableRow({ id, label, visible, onEdit, onToggle, onDelete }: SortableRowProps) {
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
          onChange={onToggle}
          aria-label={`Visible: ${label}`}
        />
        <span aria-hidden="true">Visible</span>
      </label>
      <button
        type="button"
        className="link-button"
        onClick={onEdit}
        aria-label={`Editar «${label}»`}
      >
        Editar
      </button>
      <button
        type="button"
        className="link-button link-button--danger"
        onClick={onDelete}
        aria-label={`Borrar «${label}»`}
      >
        Borrar
      </button>
    </li>
  )
}
