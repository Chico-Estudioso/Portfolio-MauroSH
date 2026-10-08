import { Link } from 'react-router'
import '@/features/admin/admin.css'
import { MembersBlock } from '@/features/admin/components/MembersBlock'
import { levelFor, xpOf } from '../../utils/levels'
import { LevelBadge } from '../LevelBadge'
import { useProfiles } from './useProfiles'

const count = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`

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
            <LevelBadge level={levelFor(xpOf(stats))} />{' '}
            {[
              count(stats.posts + stats.reviews, 'post o ficha', 'posts y fichas'),
              count(stats.threads, 'hilo', 'hilos'),
              count(stats.comments, 'comentario', 'comentarios'),
              count(stats.reactionsReceived, 'ficha recibida', 'fichas recibidas'),
            ].join(' · ')}{' '}
            · <Link to={`/secreto/miembro/${m.uid}`}>Ver perfil</Link>
          </p>
        )
      }}
    />
  )
}
