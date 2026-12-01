import type { ContentFilter } from '../app/navigation'
import type { MediaItemSummary } from '../types/library'
import type { MediaCardItem, MediaKind } from '../types/media-view'

const POSTER_PALETTE: Array<[string, string]> = [
  ['#243b3a', '#7ce0c3'],
  ['#3b241c', '#ff6b4a'],
  ['#23261f', '#c6f432'],
  ['#2a2119', '#e0b98a'],
  ['#1c2333', '#8fb3d9'],
  ['#2c2438', '#b7a4d8'],
]

/** Collapses the wire media type onto the two card kinds used by the UI. */
export function summaryKind(item: MediaItemSummary): MediaKind {
  return item.mediaType === 'tv_show' ? 'show' : item.mediaType
}

function posterFor(item: MediaItemSummary): [string, string] {
  const key = `${item.id}:${item.title}`
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0
  }
  return POSTER_PALETTE[hash % POSTER_PALETTE.length]
}

/** Maps a backend summary to the presentation card used by shelves. */
export function toCard(item: MediaItemSummary): MediaCardItem {
  return {
    id: item.id,
    title: item.title,
    kind: summaryKind(item),
    year: item.releaseYear,
    creator: null,
    local: item.hasLocalFiles,
    poster: posterFor(item),
  }
}

export function matchesSummaryQuery(
  item: MediaItemSummary,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return item.title.toLowerCase().includes(needle)
}

export function summaryMatchesFilter(
  item: MediaItemSummary,
  filter: ContentFilter,
): boolean {
  if (filter === 'cinema') return item.mediaType !== 'book'
  if (filter === 'books') return item.mediaType === 'book'
  if (filter === 'local') return item.hasLocalFiles
  return true
}
