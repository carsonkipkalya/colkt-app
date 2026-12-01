import type { IconName } from '../components/icons/Icon'

/** The seven screens of Colkt V1. */
export type Screen =
  | 'home'
  | 'library'
  | 'crates'
  | 'watchlist'
  | 'reading'
  | 'local'
  | 'settings'

export interface NavItem {
  id: Screen
  label: string
  icon: IconName
}

/** Primary archive-space navigation (settings is pinned separately). */
export const MAIN_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'library', label: 'Library', icon: 'library' },
  { id: 'crates', label: 'Crates', icon: 'crates' },
  { id: 'watchlist', label: 'Watchlist', icon: 'watchlist' },
  { id: 'reading', label: 'Reading', icon: 'reading' },
  { id: 'local', label: 'Local', icon: 'local' },
]

export const SETTINGS_NAV: NavItem = {
  id: 'settings',
  label: 'Settings',
  icon: 'settings',
}

export interface ScreenMeta {
  eyebrow: string
  title: string
  subtitle: string
}

export const SCREEN_META: Record<Screen, ScreenMeta> = {
  home: {
    eyebrow: 'Your shelf',
    title: 'Welcome back',
    subtitle: 'Pick up where you left off, or find something new for tonight.',
  },
  library: {
    eyebrow: 'Archive Space / Library',
    title: 'Your Library',
    subtitle: 'Everything you own and want to experience, in one place.',
  },
  crates: {
    eyebrow: 'Curated taxonomy / Crates',
    title: 'Your Crates',
    subtitle: 'Personal collections shaped the way you think about media.',
  },
  watchlist: {
    eyebrow: 'Archive Space / Watchlist',
    title: 'Watchlist',
    subtitle: 'Shows and films you are tracking right now.',
  },
  reading: {
    eyebrow: 'Archive Space / Reading',
    title: 'Reading',
    subtitle: 'Books in progress, finished, and waiting on the shelf.',
  },
  local: {
    eyebrow: 'Archive Space / Local',
    title: 'Local Media',
    subtitle: 'Files stored on this device, linked to your library.',
  },
  settings: {
    eyebrow: 'Archive Space / Settings',
    title: 'Settings',
    subtitle: 'Configure Colkt, security, and your vault.',
  },
}

/** Global content filters shown in the top bar. */
export type ContentFilter = 'all' | 'cinema' | 'books' | 'local'

export interface FilterOption {
  id: ContentFilter
  label: string
}

export const CONTENT_FILTERS: FilterOption[] = [
  { id: 'all', label: 'All' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'books', label: 'Books' },
  { id: 'local', label: 'Local' },
]

/** Props shared by every screen component. */
export interface PageProps {
  query: string
  filter: ContentFilter
  onNavigate: (screen: Screen) => void
  /** Called after a write so the shell can refresh its library count. */
  onLibraryChanged?: () => void
}
