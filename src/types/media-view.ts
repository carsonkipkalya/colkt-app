/**
 * Presentation-only media types shared by cards and shelves.
 *
 * This keeps reusable display components independent of the sample data module
 * while remaining structurally compatible with `MediaItem`.
 */

export type MediaKind = 'movie' | 'show' | 'book'

export type MediaStatus = 'watching' | 'reading' | 'up-next' | 'finished'

export interface MediaCardItem {
  id: string
  title: string
  kind: MediaKind
  year?: number | null
  creator?: string | null
  status?: MediaStatus
  /** 0–1 completion, omitted when nothing has been started. */
  progress?: number
  /** Human label such as "S2 · E4" or "p. 118 of 245". */
  progressLabel?: string
  /** Video ratings are /10, book ratings are /5. */
  rating?: number
  local: boolean
  /** Poster gradient pair, kept local so the app works offline. */
  poster: [string, string]
}

export const KIND_LABEL: Record<MediaKind, string> = {
  movie: 'Film',
  show: 'Show',
  book: 'Book',
}

/** Presentation model for a crate card. */
export interface CrateCardItem {
  id: string
  name: string
  description: string
  count: number
  gradient: [string, string]
}

export function formatRating(item: Pick<MediaCardItem, 'rating' | 'kind'>): string | null {
  if (item.rating == null) return null
  return item.kind === 'book' ? `${item.rating} / 5` : `${item.rating} / 10`
}
