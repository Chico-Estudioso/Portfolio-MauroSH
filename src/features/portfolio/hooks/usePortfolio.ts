import { useEffect, useState } from 'react'
import {
  subscribeList,
  subscribeProfile,
  subscribeSeo,
  subscribeSiteSettings,
  subscribeTexts,
} from '../api/portfolio'
import {
  LIST_NAMES,
  type Item,
  type ListName,
  type Profile,
  type SeoSettings,
  type SiteSettings,
} from '../types'

export type Lists = { [N in ListName]: Item<N>[] }

export interface PortfolioState {
  status: 'loading' | 'ready' | 'error'
  profile: Profile | null
  lists: Lists
  settings: SiteSettings
  texts: Record<string, string>
  seo: SeoSettings
}

const EMPTY_LISTS: Lists = {
  experience: [],
  education: [],
  projects: [],
  skills: [],
  languages: [],
  socials: [],
  customSections: [],
}

/** Solo los elementos visibles (lo que ve el público) */
export function onlyVisible(lists: Lists): Lists {
  const out = { ...lists }
  for (const name of LIST_NAMES) {
    ;(out as Record<ListName, Item<ListName>[]>)[name] = lists[name].filter((i) => i.visible)
  }
  return out
}

const DEFAULT_SETTINGS: SiteSettings = {
  hiddenSections: [],
  sectionOrder: [],
  defaultTheme: 'system',
  updatedAt: null,
  updatedBy: '',
}

const DEFAULT_SEO: SeoSettings = {
  title: '',
  description: '',
  image: '',
  updatedAt: null,
  updatedBy: '',
}

/**
 * Todo el portfolio en tiempo real. Con `includeHidden` (solo admin) también llegan
 * los elementos ocultos, para poder editarlos.
 */
export function usePortfolio(includeHidden: boolean): PortfolioState {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [lists, setLists] = useState<Lists>(EMPTY_LISTS)
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS)
  const [texts, setTexts] = useState<Record<string, string>>({})
  const [seo, setSeo] = useState<SeoSettings>(DEFAULT_SEO)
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
      subscribeTexts((t) => {
        setTexts(t)
        markLoaded('texts')
      }, onError),
      subscribeSeo(setSeo, onError),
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

  const ready = loaded.size >= LIST_NAMES.length + 3
  return {
    status: failed ? 'error' : ready ? 'ready' : 'loading',
    profile,
    lists,
    settings,
    texts,
    seo,
  }
}
