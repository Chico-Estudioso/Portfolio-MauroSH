import { lazy, Suspense } from 'react'
import {
  EXPERIENCE_KIND_LABEL,
  SKILL_GROUPS,
  SKILL_GROUP_LABEL,
  type Item,
  type Profile,
} from '../types'
import { formatRange, safeUrl } from '../utils/format'
import { HiddenBadge, Section } from './Section'
import { MediaImage } from '@/shared/media/MediaImage'
import { SocialLinks } from './SocialLinks'

// react-markdown pesa: se carga aparte para no frenar la primera pintura de la home
const Markdown = lazy(async () => ({
  default: (await import('@/shared/components/Markdown')).Markdown,
}))

interface HeroProps {
  profile: Profile
  onDownloadCv: () => void
  cvBusy: boolean
}

export function Hero({ profile, onDownloadCv, cvBusy }: HeroProps) {
  return (
    <header className="hero">
      <MediaImage
        className="hero__photo"
        source={profile.photoUrl}
        alt={`Foto de ${profile.name}`}
        width={160}
        height={160}
      />
      <p className="hero__kicker">Portfolio</p>
      <h1 className="hero__title">{profile.name}</h1>
      {profile.headline && <p className="hero__headline">{profile.headline}</p>}
      {profile.location && <p className="hero__location">{profile.location}</p>}
      <div className="hero__actions">
        <a className="button button--primary" href="#contacto">
          Contactar
        </a>
        <button type="button" className="button" onClick={onDownloadCv} disabled={cvBusy}>
          {cvBusy ? 'Generando CV…' : 'Descargar CV'}
        </button>
      </div>
      <SocialLinks profile={profile} className="hero__social" />
    </header>
  )
}

export function AboutSection({ profile, hidden }: { profile: Profile; hidden: boolean }) {
  if (!profile.about.trim()) return null
  return (
    <Section id="sobre-mi" title="Sobre mí" editTarget={{ kind: 'profile' }} hidden={hidden}>
      <div className="about">
        <Suspense fallback={<p className="about__fallback">{profile.about}</p>}>
          <Markdown>{profile.about}</Markdown>
        </Suspense>
      </div>
    </Section>
  )
}

export function ExperienceSection({
  items,
  hidden,
}: {
  items: Item<'experience'>[]
  hidden: boolean
}) {
  return (
    <Section
      id="experiencia"
      title="Experiencia"
      editTarget={{ kind: 'list', name: 'experience' }}
      hidden={hidden}
    >
      <ol className="timeline">
        {items.map((item) => (
          <li
            key={item.id}
            className={item.visible ? 'timeline__item' : 'timeline__item is-hidden'}
          >
            <p className="timeline__date">{formatRange(item.start, item.end)}</p>
            <h3 className="timeline__title">
              {item.role} <HiddenBadge visible={item.visible} />
            </h3>
            <p className="timeline__place">
              {item.company}
              {item.location && ` · ${item.location}`}
              {item.kind !== 'empleo' && (
                <span className="pill">{EXPERIENCE_KIND_LABEL[item.kind]}</span>
              )}
            </p>
            {item.bullets.length > 0 && (
              <ul className="timeline__bullets">
                {item.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      {items.length === 0 && <p className="empty">Todavía no hay experiencia añadida.</p>}
    </Section>
  )
}

export function EducationSection({
  items,
  hidden,
}: {
  items: Item<'education'>[]
  hidden: boolean
}) {
  return (
    <Section
      id="formacion"
      title="Formación"
      editTarget={{ kind: 'list', name: 'education' }}
      hidden={hidden}
    >
      <ol className="timeline">
        {items.map((item) => (
          <li
            key={item.id}
            className={item.visible ? 'timeline__item' : 'timeline__item is-hidden'}
          >
            <p className="timeline__date">{formatRange(item.start, item.end)}</p>
            <h3 className="timeline__title">
              {item.title} <HiddenBadge visible={item.visible} />
            </h3>
            {(item.center || item.location) && (
              <p className="timeline__place">
                {[item.center, item.location].filter(Boolean).join(' · ')}
              </p>
            )}
            {item.thesis && <p className="timeline__note">Proyecto final: {item.thesis}</p>}
          </li>
        ))}
      </ol>
      {items.length === 0 && <p className="empty">Todavía no hay formación añadida.</p>}
    </Section>
  )
}

export function ProjectsSection({ items, hidden }: { items: Item<'projects'>[]; hidden: boolean }) {
  return (
    <Section
      id="proyectos"
      title="Proyectos"
      editTarget={{ kind: 'list', name: 'projects' }}
      hidden={hidden}
    >
      <ul className="project-grid">
        {items.map((item) => {
          const url = safeUrl(item.url)
          const repo = safeUrl(item.repoUrl)
          return (
            <li key={item.id}>
              <article
                className={[
                  'project-card',
                  item.featured ? 'project-card--featured' : '',
                  item.visible ? '' : 'is-hidden',
                ].join(' ')}
              >
                <MediaImage className="project-card__image" source={item.imageUrl} loading="lazy" />
                <div className="project-card__body">
                  <h3 className="project-card__title">
                    {item.title} <HiddenBadge visible={item.visible} />
                  </h3>
                  {item.description && <p>{item.description}</p>}
                  {item.stack.length > 0 && (
                    <ul className="tag-row" aria-label="Tecnologías">
                      {item.stack.map((t) => (
                        <li key={t} className="pill">
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                  {(url ?? repo) && (
                    <p className="project-card__links">
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          Ver proyecto<span className="visually-hidden">: {item.title}</span>
                        </a>
                      )}
                      {repo && (
                        <a href={repo} target="_blank" rel="noopener noreferrer">
                          Código<span className="visually-hidden">: {item.title}</span>
                        </a>
                      )}
                    </p>
                  )}
                </div>
              </article>
            </li>
          )
        })}
      </ul>
      {items.length === 0 && <p className="empty">Todavía no hay proyectos añadidos.</p>}
    </Section>
  )
}

export function SkillsSection({ items, hidden }: { items: Item<'skills'>[]; hidden: boolean }) {
  return (
    <Section
      id="skills"
      title="Skills"
      editTarget={{ kind: 'list', name: 'skills' }}
      hidden={hidden}
    >
      <div className="skill-groups">
        {SKILL_GROUPS.map((group) => {
          const groupItems = items.filter((s) => s.group === group)
          if (groupItems.length === 0) return null
          return (
            <div key={group} className="skill-group">
              <h3>{SKILL_GROUP_LABEL[group]}</h3>
              <ul className="chip-list">
                {groupItems.map((s) => (
                  <li
                    key={s.id}
                    className={[
                      'skill-chip',
                      s.primary ? 'skill-chip--primary' : '',
                      s.visible ? '' : 'is-hidden',
                    ].join(' ')}
                  >
                    {s.name}
                    {!s.visible && <span className="visually-hidden"> (oculto)</span>}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      {items.length === 0 && <p className="empty">Todavía no hay skills añadidas.</p>}
    </Section>
  )
}

export function LanguagesSection({
  items,
  hidden,
}: {
  items: Item<'languages'>[]
  hidden: boolean
}) {
  return (
    <Section
      id="idiomas"
      title="Idiomas"
      editTarget={{ kind: 'list', name: 'languages' }}
      hidden={hidden}
    >
      <ul className="language-list">
        {items.map((l) => (
          <li key={l.id} className={l.visible ? '' : 'is-hidden'}>
            <strong>{l.name}</strong>
            {l.level && <span> · {l.level}</span>} <HiddenBadge visible={l.visible} />
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function ContactSection({ profile, hidden }: { profile: Profile; hidden: boolean }) {
  const email = profile.email.trim()
  return (
    <Section id="contacto" title="Contacto" editTarget={{ kind: 'profile' }} hidden={hidden}>
      <div className="contact card">
        <p>¿Hablamos? Estoy abierto a nuevas oportunidades.</p>
        {email && (
          <p>
            <a className="button button--primary" href={`mailto:${email}`}>
              Escríbeme: {email}
            </a>
          </p>
        )}
        <SocialLinks profile={profile} />
      </div>
    </Section>
  )
}
