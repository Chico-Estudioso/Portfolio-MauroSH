import { useAuth } from '@/features/auth/useAuth'
import type { EditMeta } from '@/features/portfolio/types'

const formatter = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' })

/** Historial simple: cuándo y quién hizo la última edición */
export function LastEdit({ meta }: { meta: EditMeta }) {
  const { user } = useAuth()
  if (!meta.updatedAt) return null
  const who =
    meta.updatedBy === user?.uid
      ? 'tú'
      : meta.updatedBy === 'seed'
        ? 'importación inicial'
        : meta.updatedBy
  return (
    <p className="last-edit">
      Última edición: {formatter.format(meta.updatedAt)} · {who}
    </p>
  )
}
