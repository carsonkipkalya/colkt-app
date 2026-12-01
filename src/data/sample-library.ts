/**
 * Sample content for the Colkt interface preview.
 *
 * The Rust backend does not expose library commands yet, so the screens render
 * this clearly-labelled sample set. Nothing here is persisted. Replace with
 * real Tauri command results once Phase 4 (Library CRUD) lands.
 */

export type MediaKind = 'movie' | 'show' | 'book'

export type MediaStatus = 'watching' | 'reading' | 'up-next' | 'finished'

export interface MediaItem {
  id: string
  title: string
  kind: MediaKind
  year: number
  creator: string
  status: MediaStatus
  /** 0–1 completion, omitted when nothing has been started. */
  progress?: number
  /** Human label such as "S2 · E4" or "p. 118 of 245". */
  progressLabel?: string
  /** Video ratings are /10, book ratings are /5. */
  rating?: number
  local: boolean
  /** Poster gradient pair, kept local so the preview works offline. */
  poster: [string, string]
}

export interface Crate {
  id: string
  name: string
  description: string
  count: number
  gradient: [string, string]
}

export interface LocalFile {
  id: string
  name: string
  kind: MediaKind
  size: string
  duration: string
  linkedTo: string | null
  status: 'linked' | 'unmatched' | 'missing'
}

export const SAMPLE_LIBRARY: MediaItem[] = [
  // Shows
  {
    id: 'severance',
    title: 'Severance',
    kind: 'show',
    year: 2022,
    creator: 'Dan Erickson',
    status: 'watching',
    progress: 0.58,
    progressLabel: 'S2 · E4',
    local: true,
    poster: ['#243b3a', '#7ce0c3'],
  },
  {
    id: 'the-bear',
    title: 'The Bear',
    kind: 'show',
    year: 2022,
    creator: 'Christopher Storer',
    status: 'watching',
    progress: 0.32,
    progressLabel: 'S3 · E2',
    local: true,
    poster: ['#3b241c', '#ff6b4a'],
  },
  {
    id: 'slow-horses',
    title: 'Slow Horses',
    kind: 'show',
    year: 2022,
    creator: 'Will Smith',
    status: 'up-next',
    progressLabel: 'S4 · E5',
    local: false,
    poster: ['#23261f', '#c6f432'],
  },
  {
    id: 'shogun',
    title: 'Shōgun',
    kind: 'show',
    year: 2024,
    creator: 'Rachel Kondo',
    status: 'up-next',
    progressLabel: 'S1 · E3',
    local: true,
    poster: ['#2a2119', '#e0b98a'],
  },
  {
    id: 'andor',
    title: 'Andor',
    kind: 'show',
    year: 2022,
    creator: 'Tony Gilroy',
    status: 'finished',
    rating: 9,
    local: false,
    poster: ['#1c2333', '#8fb3d9'],
  },
  {
    id: 'station-eleven',
    title: 'Station Eleven',
    kind: 'show',
    year: 2021,
    creator: 'Patrick Somerville',
    status: 'finished',
    rating: 9,
    local: true,
    poster: ['#1e2a25', '#95c9a8'],
  },

  // Movies
  {
    id: 'perfect-days',
    title: 'Perfect Days',
    kind: 'movie',
    year: 2023,
    creator: 'Wim Wenders',
    status: 'watching',
    progress: 0.41,
    progressLabel: '44 min in',
    local: true,
    poster: ['#2b2c24', '#c6f432'],
  },
  {
    id: 'past-lives',
    title: 'Past Lives',
    kind: 'movie',
    year: 2023,
    creator: 'Celine Song',
    status: 'up-next',
    local: false,
    poster: ['#2c2438', '#b7a4d8'],
  },
  {
    id: 'aftersun',
    title: 'Aftersun',
    kind: 'movie',
    year: 2022,
    creator: 'Charlotte Wells',
    status: 'finished',
    rating: 9,
    local: true,
    poster: ['#1f3036', '#7ce0c3'],
  },
  {
    id: 'drive-my-car',
    title: 'Drive My Car',
    kind: 'movie',
    year: 2021,
    creator: 'Ryūsuke Hamaguchi',
    status: 'finished',
    rating: 8,
    local: false,
    poster: ['#30261f', '#d2b48c'],
  },
  {
    id: 'the-taste-of-things',
    title: 'The Taste of Things',
    kind: 'movie',
    year: 2023,
    creator: 'Trần Anh Hùng',
    status: 'up-next',
    local: false,
    poster: ['#33261f', '#e8b06a'],
  },
  {
    id: 'decision-to-leave',
    title: 'Decision to Leave',
    kind: 'movie',
    year: 2022,
    creator: 'Park Chan-wook',
    status: 'up-next',
    local: true,
    poster: ['#1b2a2c', '#89c2c9'],
  },

  // Books
  {
    id: 'piranesi',
    title: 'Piranesi',
    kind: 'book',
    year: 2020,
    creator: 'Susanna Clarke',
    status: 'reading',
    progress: 0.46,
    progressLabel: 'p. 118 of 245',
    local: true,
    poster: ['#232b2f', '#a9c7cf'],
  },
  {
    id: 'left-hand-of-darkness',
    title: 'The Left Hand of Darkness',
    kind: 'book',
    year: 1969,
    creator: 'Ursula K. Le Guin',
    status: 'reading',
    progress: 0.72,
    progressLabel: 'p. 218 of 304',
    local: true,
    poster: ['#20242c', '#9aa9d6'],
  },
  {
    id: 'tomorrow',
    title: 'Tomorrow, and Tomorrow, and Tomorrow',
    kind: 'book',
    year: 2022,
    creator: 'Gabrielle Zevin',
    status: 'finished',
    rating: 4,
    local: false,
    poster: ['#2c2230', '#ff9ecb'],
  },
  {
    id: 'project-hail-mary',
    title: 'Project Hail Mary',
    kind: 'book',
    year: 2021,
    creator: 'Andy Weir',
    status: 'up-next',
    local: false,
    poster: ['#1f2a30', '#f2d06b'],
  },
  {
    id: 'klara-and-the-sun',
    title: 'Klara and the Sun',
    kind: 'book',
    year: 2021,
    creator: 'Kazuo Ishiguro',
    status: 'up-next',
    local: true,
    poster: ['#2b2a24', '#f0c987'],
  },
  {
    id: 'a-psalm-for-the-wild-built',
    title: 'A Psalm for the Wild-Built',
    kind: 'book',
    year: 2021,
    creator: 'Becky Chambers',
    status: 'finished',
    rating: 5,
    local: true,
    poster: ['#1f2c22', '#7ce0c3'],
  },
  {
    id: 'the-overstory',
    title: 'The Overstory',
    kind: 'book',
    year: 2018,
    creator: 'Richard Powers',
    status: 'up-next',
    local: false,
    poster: ['#1f2a1c', '#a8c46a'],
  },
]

export const SAMPLE_CRATES: Crate[] = [
  {
    id: 'sunday-slow-cinema',
    name: 'Sunday Slow Cinema',
    description: 'Long takes, quiet rooms, and nowhere to be afterwards.',
    count: 9,
    gradient: ['#c6f432', '#7ce0c3'],
  },
  {
    id: 'books-that-rewire-you',
    name: 'Books That Rewire You',
    description: 'Essays and novels that leave the furniture rearranged.',
    count: 14,
    gradient: ['#ff6b4a', '#f2b36b'],
  },
  {
    id: 'comfort-rewatches',
    name: 'Comfort Rewatches',
    description: 'For nights when the plot should be a friend, not a puzzle.',
    count: 21,
    gradient: ['#7ce0c3', '#8fb3d9'],
  },
  {
    id: 'the-long-take',
    name: 'The Long Take',
    description: 'Films and shows that refuse to blink.',
    count: 7,
    gradient: ['#e0b98a', '#c6f432'],
  },
  {
    id: 'speculative-futures',
    name: 'Speculative Futures',
    description: 'Science fiction with its feet on the ground and its head elsewhere.',
    count: 18,
    gradient: ['#9aa9d6', '#b7a4d8'],
  },
]

export const SAMPLE_LOCAL_FILES: LocalFile[] = [
  {
    id: 'perfect-days-mkv',
    name: 'Perfect.Days.2023.1080p.mkv',
    kind: 'movie',
    size: '8.4 GB',
    duration: '2h 06m',
    linkedTo: 'Perfect Days',
    status: 'linked',
  },
  {
    id: 'severance-s02e04',
    name: 'Severance.S02E04.Woe.mkv',
    kind: 'show',
    size: '2.1 GB',
    duration: '47m',
    linkedTo: 'Severance',
    status: 'linked',
  },
  {
    id: 'the-bear-s03e02',
    name: 'The.Bear.S03E02.Next.mkv',
    kind: 'show',
    size: '1.7 GB',
    duration: '33m',
    linkedTo: 'The Bear',
    status: 'linked',
  },
  {
    id: 'piranesi-epub',
    name: 'Piranesi - Susanna Clarke.epub',
    kind: 'book',
    size: '2.4 MB',
    duration: '245 pages',
    linkedTo: 'Piranesi',
    status: 'linked',
  },
  {
    id: 'aftersun-mp4',
    name: 'Aftersun.2022.720p.mp4',
    kind: 'movie',
    size: '3.9 GB',
    duration: '1h 42m',
    linkedTo: 'Aftersun',
    status: 'linked',
  },
  {
    id: 'klara-epub',
    name: 'Klara and the Sun.epub',
    kind: 'book',
    size: '1.9 MB',
    duration: '320 pages',
    linkedTo: 'Klara and the Sun',
    status: 'linked',
  },
  {
    id: 'unknown-doc',
    name: 'Nagisa.Oshima.Collected.1080p.mkv',
    kind: 'movie',
    size: '11.2 GB',
    duration: '4h 38m',
    linkedTo: null,
    status: 'unmatched',
  },
  {
    id: 'station-eleven-s01',
    name: 'Station.Eleven.S01.Complete.mkv',
    kind: 'show',
    size: '14.6 GB',
    duration: '8h 30m',
    linkedTo: 'Station Eleven',
    status: 'linked',
  },
  {
    id: 'missing-left-hand',
    name: 'The Left Hand of Darkness.pdf',
    kind: 'book',
    size: '—',
    duration: '—',
    linkedTo: 'The Left Hand of Darkness',
    status: 'missing',
  },
]

export const KIND_LABEL: Record<MediaKind, string> = {
  movie: 'Film',
  show: 'Show',
  book: 'Book',
}

/** Total run time of watched material, used for the Home overview. */
export const WATCHED_THIS_MONTH = '18h 40m'

export const LAST_SCAN = 'Today, 09:42'

export function isCinema(item: MediaItem): boolean {
  return item.kind === 'movie' || item.kind === 'show'
}

export function matchesStatus(item: MediaItem, status: MediaStatus): boolean {
  return item.status === status
}

export function matchesQuery(item: { title: string; creator?: string }, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return (
    item.title.toLowerCase().includes(needle) ||
    (item.creator?.toLowerCase().includes(needle) ?? false)
  )
}

export function formatRating(item: MediaItem): string | null {
  if (item.rating == null) return null
  return item.kind === 'book' ? `${item.rating} / 5` : `${item.rating} / 10`
}
