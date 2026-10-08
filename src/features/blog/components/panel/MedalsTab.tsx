import { useEffect, useState } from 'react'
import '@/features/admin/admin.css'
import { sortMembers, subscribeMembers, type Member } from '@/features/auth/api/members'
import { setSpecialMedals } from '../../api/profiles'
import { SPECIAL_MEDALS } from '../../utils/levels'
import { useProfiles } from './useProfiles'

/** Medallas especiales: el admin las da o las quita a mano (la lista está en utils/levels.ts) */
export function MedalsTab() {
  const [members, setMembers] = useState<Member[] | null>(null)
  const { profiles } = useProfiles()
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(
    () =>
      subscribeMembers(
        (list) => {
          setMembers(sortMembers(list).filter((m) => m.status === 'active'))
        },
        () => {
          setError('No se han podido cargar los miembros.')
        },
      ),
    [],
  )

  async function toggle(member: Member, medalId: string, on: boolean) {
    const current = profiles?.get(member.uid)?.medals ?? []
    const next = on ? [...new Set([...current, medalId])] : current.filter((m) => m !== medalId)
    setError(null)
    try {
      await setSpecialMedals(member.uid, next)
      const medal = SPECIAL_MEDALS.find((m) => m.id === medalId)
      setAnnouncement(
        `${member.displayName || member.email}: ${medal?.name ?? medalId} ${on ? 'dada' : 'quitada'}.`,
      )
    } catch {
      setError('No se ha podido guardar la medalla.')
    }
  }

  return (
    <section className="card admin__block panel-section" aria-labelledby="medals-title">
      <h2 id="medals-title">Medallas especiales</h2>
      <p className="field__help">
        Las normales se ganan solas. Estas solo las das tú, y nadie las ve hasta tenerlas. Al
        darlas, el miembro recibe el aviso con destello la próxima vez que entre.
      </p>
      <ul className="special-medals">
        {SPECIAL_MEDALS.map((m) => (
          <li key={m.id}>
            <span aria-hidden="true">{m.icon}</span> <strong>{m.name}</strong>: {m.description}
          </li>
        ))}
      </ul>
      {(members === null || profiles === null) && !error && <p role="status">Cargando…</p>}
      {members?.length === 0 && <p>Todavía no hay miembros aprobados.</p>}
      {members && profiles && members.length > 0 && (
        <ul className="medal-grid">
          {members.map((member) => {
            const name = member.displayName || 'Sin nombre'
            const owned = profiles.get(member.uid)?.medals ?? []
            return (
              <li key={member.uid} className="medal-grid__row">
                <fieldset>
                  <legend>{name}</legend>
                  {SPECIAL_MEDALS.map((m) => (
                    <label key={m.id} className="switch switch--small">
                      <input
                        type="checkbox"
                        checked={owned.includes(m.id)}
                        onChange={(e) => void toggle(member, m.id, e.target.checked)}
                      />
                      <span>
                        <span aria-hidden="true">{m.icon}</span> {m.name}
                      </span>
                    </label>
                  ))}
                </fieldset>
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
