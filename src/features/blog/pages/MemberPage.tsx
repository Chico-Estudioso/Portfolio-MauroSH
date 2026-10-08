import { useCallback, useId, useState, type SubmitEvent } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { useAsync } from '@/shared/hooks/useAsync'
import { listAuthorPosts, saveMyProfile } from '../api/profiles'
import { Avatar } from '../components/Avatar'
import { AVATARS } from '../components/avatars'
import { Counter } from '../components/Counter'
import { LevelBadge } from '../components/LevelBadge'
import { MedalCard } from '../components/MedalCard'
import { RatingChip } from '../components/RatingChip'
import { useBlogAccess } from '../hooks/useBlogAccess'
import { useArte } from '../arte/useArte'
import { useProfile } from '../hooks/useProfile'
import { AVATAR_IDS, LIMITS, type AvatarId, type Post, type Profile } from '../types'
import { celebrate } from '../utils/celebrate'
import { displayName } from '../utils/displayName'
import { formatDate } from '../utils/formatDate'
import { levelFor, medalsToShow, xpOf } from '../utils/levels'

const EMPTY_STATS: Profile['stats'] = {
  posts: 0,
  reviews: 0,
  threads: 0,
  comments: 0,
  reactionsGiven: 0,
  reactionsReceived: 0,
}

/** Perfil de miembro: carta con avatar, nivel, medallas y lo que ha publicado */
export function MemberPage() {
  const { uid = '' } = useParams()
  const { user } = useAuth()
  const { isVip } = useBlogAccess()
  const isMe = user?.uid === uid
  const state = useProfile(uid)

  const load = useCallback(() => listAuthorPosts(uid, isVip), [uid, isVip])
  const posts = useAsync(load, `${uid}:${String(isVip)}`)

  if (state.status === 'loading') {
    return (
      <p role="status" className="blog__state">
        Buscando la carta del jugador…
      </p>
    )
  }
  if (state.status === 'error') {
    return (
      <p role="alert" className="blog__state">
        No se ha podido cargar el perfil.
      </p>
    )
  }

  const authored = posts.status === 'success' ? posts.data : []
  // Sin perfil todavía (aún no ha contado nada): nombre de sus posts o de la cuenta
  const profile: Profile = state.profile ?? {
    uid,
    displayName: user && isMe ? displayName(user) : (authored[0]?.authorName ?? 'Miembro'),
    avatar: 'joker',
    bio: '',
    vip: false,
    joinedAt: null,
    bestThread: 0,
    stats: EMPTY_STATS,
    medals: [],
  }
  const level = levelFor(xpOf(profile.stats))
  const { stats } = profile

  return (
    <section className="member" aria-labelledby="member-title">
      <p className="post__back">
        <Link to="/secreto">← Volver a la mesa</Link>
      </p>

      <article className="member-card">
        <Avatar id={profile.avatar} size="lg" />
        <div className="member-card__body">
          <h1 id="member-title">
            {profile.displayName}
            {profile.vip && <span className="pill">VIP</span>}
          </h1>
          {profile.joinedAt && (
            <p className="member-card__since">En la mesa desde {formatDate(profile.joinedAt)}</p>
          )}
          {profile.bio && <p className="member-card__bio">{profile.bio}</p>}
          <LevelBadge level={level} detailed />
        </div>
      </article>

      {isMe && <ProfileForm uid={uid} profile={profile} />}

      <h2>Jugadas</h2>
      <dl className="member-stats">
        <Stat label="Posts" value={stats.posts} />
        <Stat label="Fichas de reseña" value={stats.reviews} />
        <Stat label="Hilos" value={stats.threads} />
        <Stat label="Comentarios" value={stats.comments} />
        <Stat label="Fichas dadas" value={stats.reactionsGiven} />
        <Stat label="Fichas recibidas" value={stats.reactionsReceived} />
      </dl>

      <h2>Medallas</h2>
      <ul className="medals">
        {medalsToShow(profile).map((m) => (
          <MedalCard key={m.id} medal={m} earned={m.earned(profile)} />
        ))}
      </ul>

      <h2>Sobre la mesa</h2>
      {posts.status === 'loading' && <p role="status">Cargando…</p>}
      {posts.status === 'error' && <p role="alert">No se han podido cargar sus publicaciones.</p>}
      {posts.status === 'success' &&
        (authored.length === 0 ? (
          <p>Todavía no ha publicado nada.</p>
        ) : (
          <ul className="member-posts">
            {authored.map((post) => (
              <AuthoredPost key={post.slug} post={post} />
            ))}
          </ul>
        ))}
    </section>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="member-stats__item">
      <dt>{label}</dt>
      <dd>
        <Counter value={value} />
      </dd>
    </div>
  )
}

const KIND_LABEL: Record<Post['kind'], string> = { post: 'Post', review: 'Ficha', thread: 'Hilo' }

function AuthoredPost({ post }: { post: Post }) {
  const date = post.publishedAt ?? post.createdAt
  return (
    <li className="member-posts__item">
      {post.review && <RatingChip rating={post.review.rating} />}
      <span className="pill">{KIND_LABEL[post.kind]}</span>
      <Link to={`/secreto/${post.slug}`}>{post.title}</Link>
      <time dateTime={date?.toISOString()}>{formatDate(date)}</time>
    </li>
  )
}

/** Solo en tu perfil: elegir avatar y escribir una bio corta */
function ProfileForm({ uid, profile }: { uid: string; profile: Profile }) {
  const [avatar, setAvatar] = useState<AvatarId>(profile.avatar)
  const [bio, setBio] = useState(profile.bio)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const bioId = useId()
  const arte = useArte()
  // Los de serie y los que ha subido el admin
  const options = [
    ...AVATAR_IDS.map((id) => ({ id, label: AVATARS[id].label })),
    ...arte.avatars.map((a) => ({ id: a.id, label: a.label })),
  ]
  const dirty = avatar !== profile.avatar || bio.trim() !== profile.bio

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      await saveMyProfile(uid, { avatar, bio: bio.trim() })
      setMessage({ ok: true, text: 'Perfil guardado.' })
      celebrate('small')
    } catch {
      setMessage({ ok: false, text: 'No se ha podido guardar el perfil.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="card profile-form">
      <summary>Editar mi perfil</summary>
      <form onSubmit={(e) => void handleSubmit(e)}>
        <fieldset className="avatar-picker">
          <legend>Avatar</legend>
          {options.map(({ id, label }) => (
            <label key={id} className="avatar-picker__option">
              <input
                type="radio"
                name="avatar"
                value={id}
                checked={avatar === id}
                onChange={() => {
                  setAvatar(id)
                }}
              />
              <Avatar id={id} size="md" />
              <span className="visually-hidden">{label}</span>
            </label>
          ))}
        </fieldset>
        <div className="field">
          <label htmlFor={bioId}>Bio</label>
          <textarea
            id={bioId}
            rows={2}
            maxLength={LIMITS.bio}
            value={bio}
            onChange={(e) => {
              setBio(e.target.value)
            }}
          />
          <p className="field__help">
            {bio.length}/{LIMITS.bio}
          </p>
        </div>
        <button type="submit" className="button button--primary" disabled={busy || !dirty}>
          Guardar
        </button>
        {message && (
          <p role={message.ok ? 'status' : 'alert'} className={message.ok ? '' : 'form-error'}>
            {message.text}
          </p>
        )}
      </form>
    </details>
  )
}
