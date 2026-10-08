import type { LevelInfo } from '../utils/levels'
import { Counter } from './Counter'

/** Nivel con nombre de jugada de póker y barra hasta el siguiente */
export function LevelBadge({ level, detailed = false }: { level: LevelInfo; detailed?: boolean }) {
  if (!detailed) {
    return (
      <span className="level-pill" title={`Nivel ${String(level.number)}`}>
        {level.name}
      </span>
    )
  }
  const pct = Math.round(level.progress * 100)
  return (
    <div className="level">
      <p className="level__name">
        <span className="level__number">Nivel {level.number}</span> {level.name}
      </p>
      <div
        className="level__bar"
        role="progressbar"
        aria-label="Progreso hasta el siguiente nivel"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <span className="level__fill" style={{ inlineSize: `${String(pct)}%` }} />
      </div>
      <p className="level__xp">
        <Counter value={level.xp} /> puntos
        {level.next !== null ? ` · siguiente nivel a ${String(level.next)}` : ' · ¡nivel máximo!'}
      </p>
    </div>
  )
}
