/**
 * Wire types for the library commands declared in `docs/API.md`.
 *
 * These mirror the Rust models in `src-tauri/src/library/models.rs`. Keep both
 * sides in step; the backend remains responsible for authoritative validation.
 */

export type MediaType = 'movie' | 'tv_show' | 'book'

export type ListSort = 'title' | 'added' | 'recent'

export interface ListQuery {
  mediaType?: MediaType
  search?: string
  sort?: ListSort
  offset?: number
  limit?: number
}

export interface MediaItemSummary {
  id: string
  mediaType: MediaType
  title: string
  posterUri: string | null
  releaseYear: number | null
  hasLocalFiles: boolean
}

export interface MediaItemList {
  items: MediaItemSummary[]
  total: number
}

export type MovieStatus = 'want_to_watch' | 'watching' | 'completed'
export type ShowStatus = 'want_to_watch' | 'watching' | 'completed'
export type BookStatus = 'want_to_read' | 'reading' | 'completed'
export type ReadingFormat = 'physical' | 'digital'
export type EditionFormat = 'physical' | 'ebook' | 'pdf' | 'other'

export interface MovieTracking {
  mediaItemId: string
  status: MovieStatus
  playbackSeconds: number
  durationSeconds: number | null
  rating10: number | null
  updatedAt: string
}

export interface ShowTracking {
  mediaItemId: string
  status: ShowStatus
  rating10: number | null
  updatedAt: string
}

export interface BookTracking {
  mediaItemId: string
  status: BookStatus
  currentPage: number | null
  progressPercent: number | null
  ratingStars: number | null
  formatKind: ReadingFormat | null
  preferredEditionId: string | null
  updatedAt: string
}

export interface Episode {
  id: string
  episodeNumber: number
  title: string | null
  description: string | null
  runtimeSeconds: number | null
}

export interface Season {
  id: string
  seasonNumber: number
  title: string | null
  episodes: Episode[]
}

export interface BookEdition {
  id: string
  title: string | null
  publisher: string | null
  publicationYear: number | null
  isbn13: string | null
  format: EditionFormat | null
}

export type ResourceLinkKind = 'primary' | 'additional' | 'subtitle'

export interface LocalResourceSummary {
  id: string
  kind: ResourceLinkKind
  displayName: string | null
  sizeBytes: number | null
  mimeHint: string | null
  available: boolean
}

interface DetailBase {
  id: string
  title: string
  description: string | null
  posterUri: string | null
  addedAt: string
  updatedAt: string
  localResources: LocalResourceSummary[]
}

export interface MovieDetail extends DetailBase {
  mediaType: 'movie'
  releaseYear: number | null
  runtimeSeconds: number | null
  tracking: MovieTracking | null
}

export interface TvShowDetail extends DetailBase {
  mediaType: 'tv_show'
  releaseYear: number | null
  seasons: Season[]
  tracking: ShowTracking | null
}

export interface BookDetail extends DetailBase {
  mediaType: 'book'
  releaseYear: number | null
  firstPublishedYear: number | null
  editions: BookEdition[]
  tracking: BookTracking | null
}

export type MediaItemDetail = MovieDetail | TvShowDetail | BookDetail

export interface EpisodeInput {
  episodeNumber: number
  title: string
  description?: string
  runtimeSeconds?: number
}

export interface SeasonInput {
  seasonNumber: number
  title?: string
  episodes?: EpisodeInput[]
}

export interface EditionInput {
  title?: string
  publisher?: string
  publicationYear?: number
  isbn13?: string
  format: EditionFormat
}

export type CreateMediaItemInput =
  | {
      mediaType: 'movie'
      title: string
      description?: string
      releaseYear?: number
      runtimeSeconds?: number
    }
  | {
      mediaType: 'tv_show'
      title: string
      description?: string
      releaseYear?: number
      seasons?: SeasonInput[]
    }
  | {
      mediaType: 'book'
      title: string
      description?: string
      firstPublishedYear?: number
      editions?: EditionInput[]
    }

/**
 * Partial update. Omitted fields stay unchanged; explicit `null` clears a
 * nullable field. `title` cannot be cleared.
 */
export interface UpdateMediaItemInput {
  id: string
  title?: string | null
  description?: string | null
  releaseYear?: number | null
  posterUri?: string | null
  /** Movies only. */
  runtimeSeconds?: number | null
  /** Books only. Also sets the entry's release year. */
  firstPublishedYear?: number | null
}

export interface MutationResult {
  ok: true
}
