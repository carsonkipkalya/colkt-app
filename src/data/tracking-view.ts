/**
 * Presentation helpers that collapse tracked entries into the card model used
 * by shelves and grids.
 */

import type { ContentFilter } from '../app/navigation'
import type {
  TrackedBook,
  TrackedItem,
  TrackedMovie,
  TrackedShow,
} from '../types/tracking'
import type { MediaCardItem, MediaKind } from '../types/media-view'

const POSTER_PALETTE: Array<[string, string]> = [
  ['#243b3a', '#7ce0c3'],
  ['#3b241c', '#ff6b4a'],
  ['#23261f', '#c6f432'],
  ['#2a2119', '#e0b98a'],
  ['#1c2333', '#8fb3d9'],
  ['#2c2438', '#b7a4d8'],
]

function posterFor(item: TrackedItem): [string, string] {
  const key = `${item.id}:${item.title}`
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0
  }
  return POSTER_PALETTE[hash % POSTER_PALETTE.length]
}

export function trackedKind(item: TrackedItem): MediaKind {
  return item.mediaType === 'tv_show' ? 'show' : item.mediaType
}

function movieProgress(item: TrackedMovie): number | undefined {
  if (!item.durationSeconds || item.durationSeconds <= 0) return undefined
  return Math.min(1, Math.max(0, item.playbackSeconds / item.durationSeconds))
}

function movieLabel(item: TrackedMovie): string | undefined {
  if (item.playbackSeconds <= 0) return undefined
  const minutes = Math.max(1, Math.round(item.playbackSeconds / 60))
  return `${minutes} min in`
}

function showLabel(item: TrackedShow): string | undefined {
  if (item.nextSeasonNumber != null && item.nextEpisodeNumber != null) {
    return `S${item.nextSeasonNumber} · E${item.nextEpisodeNumber} next`
  }
  return undefined
}

function bookLabel(item: TrackedBook): string | undefined {
  if (item.progressPercent != null) {
    return `${Math.round(item.progressPercent)}% read`
  }
  if (item.currentPage != null) return `p. ${item.currentPage}`
  return undefined
}

function trackedStatus(item: TrackedItem): MediaCardItem['status'] {
  if (item.status === 'completed') return 'finished'
  if (item.status === 'watching') return 'watching'
  if (item.status === 'reading') return 'reading'
  return 'up-next'
}

/** Maps a tracked entry to the presentation card used by shelves. */
export function trackedToCard(item: TrackedItem): MediaCardItem {
  const common = {
    id: item.id,
    title: item.title,
    kind: trackedKind(item),
    year: item.releaseYear,
    creator: null,
    status: trackedStatus(item),
    local: item.hasLocalFiles,
    poster: posterFor(item),
  }

  if (item.mediaType === 'movie') {
    return {
      ...common,
      rating: item.rating10 ?? undefined,
      progress: movieProgress(item),
      progressLabel: movieLabel(item),
    }
  }

  if (item.mediaType === 'tv_show') {
    return {
      ...common,
      rating: item.rating10 ?? undefined,
      progress:
        item.totalEpisodes > 0
          ? Math.min(1, item.watchedEpisodes / item.totalEpisodes)
          : undefined,
      progressLabel: showLabel(item),
    }
  }

  return {
    ...common,
    rating: item.ratingStars ?? undefined,
    progress:
      item.progressPercent == null
        ? undefined
        : Math.min(1, Math.max(0, item.progressPercent / 100)),
    progressLabel: bookLabel(item),
  }
}

export function matchesTrackedQuery(item: TrackedItem, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return item.title.toLowerCase().includes(needle)
}

export function trackedMatchesFilter(
  item: TrackedItem,
  filter: ContentFilter,
): boolean {
  if (filter === 'cinema') return item.mediaType !== 'book'
  if (filter === 'books') return item.mediaType === 'book'
  if (filter === 'local') return item.hasLocalFiles
  return true
}
