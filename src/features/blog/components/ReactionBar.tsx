import { CHIP_LABEL, CHIPS, type Chip } from '../types'
import type { ReactionSummary } from '../utils/reactions'

interface ReactionBarProps {
  summary: ReactionSummary
  onReact: (chip: Chip) => void
  /** Qué se reacciona, para lectores de pantalla: «el post», «el comentario de Ana»… */
  label: string
  compact?: boolean
}

/** Fichas de reacción: una por persona; pulsar la tuya otra vez la quita */
export function ReactionBar({ summary, onReact, label, compact = false }: ReactionBarProps) {
  return (
    <div
      className={compact ? 'reactions reactions--compact' : 'reactions'}
      role="group"
      aria-label={`Reacciones a ${label}`}
    >
      {CHIPS.map((chip) => {
        const count = summary.counts[chip]
        const mine = summary.mine === chip
        // En modo compacto solo se ven las fichas usadas (y todas al pasar o enfocar)
        return (
          <button
            key={chip}
            type="button"
            className="reaction"
            data-empty={count === 0 ? '' : undefined}
            aria-pressed={mine}
            aria-label={`${CHIP_LABEL[chip]}: ${String(count)}${mine ? ' (la tuya)' : ''}`}
            title={CHIP_LABEL[chip]}
            onClick={() => {
              onReact(chip)
            }}
          >
            <span aria-hidden="true" className="reaction__chip">
              {chip}
            </span>
            {/* La key hace que el número «salte» (animación CSS) cada vez que cambia */}
            <span aria-hidden="true" className="reaction__count" key={count}>
              {count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
