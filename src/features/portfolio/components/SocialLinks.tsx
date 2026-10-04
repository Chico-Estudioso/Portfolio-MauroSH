import type { Item, Profile, SocialIcon } from '../types'
import { SOCIAL_ICON_LABEL } from '../types'
import { safeUrl } from '../utils/format'
import { SocialIconSvg } from './SocialIcons'

interface Link {
  key: string
  href: string
  label: string
  icon: SocialIcon
  external: boolean
}

function linkFor(url: string): { href: string; external: boolean } | null {
  const value = url.trim()
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(value)) return { href: value, external: false }
  const safe = safeUrl(value)
  return safe ? { href: safe, external: true } : null
}

/** Email, GitHub y LinkedIn del perfil + las redes extra (lista «socials») */
function buildLinks(profile: Profile, socials: Item<'socials'>[]): Link[] {
  const links: Link[] = []
  const email = profile.email.trim()
  if (email) {
    links.push({
      key: 'email',
      href: `mailto:${email}`,
      label: `Email: ${email}`,
      icon: 'mail',
      external: false,
    })
  }
  const github = safeUrl(profile.github)
  if (github)
    links.push({ key: 'github', href: github, label: 'GitHub', icon: 'github', external: true })
  const linkedin = safeUrl(profile.linkedin)
  if (linkedin) {
    links.push({
      key: 'linkedin',
      href: linkedin,
      label: 'LinkedIn',
      icon: 'linkedin',
      external: true,
    })
  }
  for (const s of socials) {
    const link = linkFor(s.url)
    if (link) {
      links.push({
        key: s.id,
        ...link,
        label: s.label || SOCIAL_ICON_LABEL[s.icon],
        icon: s.icon,
      })
    }
  }
  return links
}

interface SocialLinksProps {
  profile: Profile
  socials: Item<'socials'>[]
  className?: string
}

export function SocialLinks({ profile, socials, className }: SocialLinksProps) {
  const links = buildLinks(profile, socials)
  if (links.length === 0) return null

  return (
    <ul className={`social-links ${className ?? ''}`} aria-label="Redes y contacto">
      {links.map((link) => (
        <li key={link.key}>
          <a
            className="social-links__item"
            href={link.href}
            aria-label={link.external ? `${link.label} (se abre en una pestaña nueva)` : link.label}
            title={link.label}
            {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            <SocialIconSvg icon={link.icon} />
          </a>
        </li>
      ))}
    </ul>
  )
}
