import { Link } from 'react-router'
import '@/features/admin/admin.css'
import { MembersBlock } from '@/features/admin/components/MembersBlock'
import { levelFor, xpOf } from '../../utils/levels'
import { LevelBadge } from '../LevelBadge'
import { useProfiles } from './useProfiles'

/** Miembros (aprobar, banear, VIP) con su nivel y actividad */
export function MembersTab() {
  const { profiles } = useProfiles()
  return (
    <MembersBlock
      renderExtra={(m) => {
        const profile = profiles?.get(m.uid)
        if (!profile) return null
        const { stats } = profile
        return (
          <p className="members__meta members__activity">
            <LevelBadge level={levelFor(xpOf(stats))} /> {stats.posts + stats.reviews} posts y
            fichas · {stats.threads} hilos · {stats.comments} comentarios ·{' '}
            {stats.reactionsReceived} fichas recibidas ·{' '}
            <Link to={`/secreto/miembro/${m.uid}`}>Ver perfil</Link>
          </p>
        )
      }}
    />
  )
}
