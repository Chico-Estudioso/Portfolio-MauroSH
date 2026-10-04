import type { Profile } from '../types'
import { safeUrl } from '../utils/format'
import { GithubIcon, LinkedinIcon, MailIcon } from './SocialIcons'

export function SocialLinks({ profile, className }: { profile: Profile; className?: string }) {
  const github = safeUrl(profile.github)
  const linkedin = safeUrl(profile.linkedin)
  const email = profile.email.trim()
  if (!github && !linkedin && !email) return null

  return (
    <ul className={`social-links ${className ?? ''}`} aria-label="Redes y contacto">
      {email && (
        <li>
          <a className="social-links__item" href={`mailto:${email}`} aria-label={`Email: ${email}`}>
            <MailIcon />
          </a>
        </li>
      )}
      {github && (
        <li>
          <a
            className="social-links__item"
            href={github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub (se abre en una pestaña nueva)"
          >
            <GithubIcon />
          </a>
        </li>
      )}
      {linkedin && (
        <li>
          <a
            className="social-links__item"
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn (se abre en una pestaña nueva)"
          >
            <LinkedinIcon />
          </a>
        </li>
      )}
    </ul>
  )
}
