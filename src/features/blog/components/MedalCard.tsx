import type { Medal } from '../utils/levels'

/** Medalla en forma de carta: brillante si se tiene, apagada si aún no */
export function MedalCard({ medal, earned }: { medal: Medal; earned: boolean }) {
  return (
    <li
      className={['medal', earned && 'is-earned', medal.special && 'is-special']
        .filter(Boolean)
        .join(' ')}
    >
      <span className="medal__icon" aria-hidden="true">
        {medal.icon}
      </span>
      <span className="medal__name">{medal.name}</span>
      <span className="medal__desc">{medal.description}</span>
      <span className="visually-hidden">{earned ? '(conseguida)' : '(aún no)'}</span>
    </li>
  )
}
