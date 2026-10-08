import { useEffect, useState, type ReactNode } from 'react'
import {
  MEMBER_STATUS_LABEL,
  sortMembers,
  subscribeMembers,
  updateMember,
  type Member,
} from '@/features/auth/api/members'
import { useAuth } from '@/features/auth/useAuth'
import { formatDate } from '@/features/blog/utils/formatDate'

/** Cuentas del blog secreto: aprobar, banear y marcar VIP */
export function MembersBlock({
  renderExtra,
}: {
  /** Algo más por miembro (en el panel del blog: su nivel y actividad) */
  renderExtra?: (member: Member) => ReactNode
} = {}) {
  const { user, role } = useAuth()
  // Tu propia cuenta de admin no se aprueba ni se banea: ya lo puede todo
  const isMe = (m: Member) => role === 'admin' && m.uid === user?.uid
  const [members, setMembers] = useState<Member[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(
    () =>
      subscribeMembers(
        (list) => {
          setMembers(sortMembers(list))
        },
        () => {
          setError('No se han podido cargar los miembros.')
        },
      ),
    [],
  )

  async function change(member: Member, changes: Partial<Pick<Member, 'status' | 'vip'>>) {
    if (!user) return
    setError(null)
    try {
      await updateMember(member.uid, changes, user.uid)
      const name = member.displayName || member.email
      if (changes.status) setAnnouncement(`${name}: ${MEMBER_STATUS_LABEL[changes.status]}.`)
      if (changes.vip !== undefined) setAnnouncement(`${name}: VIP ${changes.vip ? 'sí' : 'no'}.`)
    } catch {
      setError('No se ha podido guardar el cambio.')
    }
  }

  const pending = members?.filter((m) => m.status === 'pending' && !isMe(m)).length ?? 0

  return (
    <section className="card admin__block members" aria-labelledby="members-title">
      <h2 id="members-title">
        Miembros del blog {pending > 0 && <span className="pill">{pending} pendientes</span>}
      </h2>
      <p className="field__help">
        Las cuentas nuevas no ven nada del blog hasta que las apruebas. Las baneadas pierden el
        acceso al momento.
      </p>
      {members === null && !error && <p role="status">Cargando…</p>}
      {members?.length === 0 && <p>Todavía no hay cuentas.</p>}
      {members && members.length > 0 && (
        <ul className="members__list">
          {members.map((m) => {
            const name = m.displayName || 'Sin nombre'
            return (
              <li key={m.uid} className={`members__item members__item--${m.status}`}>
                <div>
                  <p className="members__name">
                    {name}{' '}
                    <span className="members__status">
                      {isMe(m) ? 'Tú · Admin' : MEMBER_STATUS_LABEL[m.status]}
                    </span>
                    {m.vip && <span className="pill">VIP</span>}
                  </p>
                  <p className="members__meta">
                    {m.email} · alta {formatDate(m.createdAt)}
                  </p>
                  {renderExtra?.(m)}
                </div>
                {!isMe(m) && (
                  <div className="members__actions">
                    {m.status !== 'active' && (
                      <button
                        type="button"
                        className="button button--primary"
                        onClick={() => void change(m, { status: 'active' })}
                        aria-label={`${m.status === 'banned' ? 'Desbanear' : 'Aprobar'} a ${name}`}
                      >
                        {m.status === 'banned' ? 'Desbanear' : 'Aprobar'}
                      </button>
                    )}
                    {m.status !== 'banned' && (
                      <button
                        type="button"
                        className="button button--danger"
                        onClick={() => {
                          if (window.confirm(`¿Banear a ${name}? Perderá el acceso al blog.`)) {
                            void change(m, { status: 'banned' })
                          }
                        }}
                        aria-label={`Banear a ${name}`}
                      >
                        Banear
                      </button>
                    )}
                    <label className="switch switch--small">
                      <input
                        type="checkbox"
                        checked={m.vip}
                        onChange={(e) => void change(m, { vip: e.target.checked })}
                        aria-label={`VIP: ${name}`}
                      />
                      <span aria-hidden="true">VIP</span>
                    </label>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  )
}
