import { useEffect, useState } from 'react'
import { subscribeList, subscribeProfile, subscribeSiteSettings } from '../api/portfolio'
import { LIST_NAMES, type Item, type ListName, type Profile, type SiteSettings } from '../types'

export type Lists = { [N in ListName]: Item<N>[] }

export interface PortfolioState {
  status: 'loading' | 'ready' | 'error'
  profile: Profile | null
  lists: Lists
  settings: SiteSettings
}

const EMPTY_LISTS: Lists = {
  experience: [],
  education: [],
  projects: [],
  skills: [],
  languages: [],
}

const DEFAULT_SETTINGS: SiteSettings = { hiddenSections: [], updatedAt: null, updatedBy: '' }

/**
 * Todo el portfolio en tiempo real. Con `includeHidden` (solo admin) también llegan
 * los elementos ocultos, para poder editarlos.
 */
export function usePortfolio(includeHidden: boolean): PortfolioState {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [lists, setLists] = useState<Lists>(EMPTY_LISTS)
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState<Set<string>>(new Set())
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const markLoaded = (key: string) => {
      setLoaded((prev) => (prev.has(key) ? prev : new Set(prev).add(key)))
    }
    const onError = () => {
      setFailed(true)
    }

    const unsubs = [
      subscribeProfile((p) => {
        setProfile(p)
        markLoaded('profile')
      }, onError),
      subscribeSiteSettings((s) => {
        setSettings(s)
        markLoaded('settings')
      }, onError),
      ...LIST_NAMES.map((name) =>
        subscribeList(
          name,
          includeHidden,
          (items) => {
            setLists((prev) => ({ ...prev, [name]: items }))
            markLoaded(name)
          },
          onError,
        ),
      ),
    ]
    return () => {
      unsubs.forEach((u) => {
        u()
      })
    }
  }, [includeHidden])

  const ready = loaded.size >= LIST_NAMES.length + 2
  return {
    status: failed ? 'error' : ready ? 'ready' : 'loading',
    profile,
    lists,
    settings,
  }
}
