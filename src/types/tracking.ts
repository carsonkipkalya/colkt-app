/**
 * Wire types for tracking commands declared in `docs/API.md`.
 *
 * These mirror the Rust models in `src-tauri/src/tracking/models.rs`.
 */

import type {
  BookStatus,
  BookTracking,
  MovieStatus,
  MovieTracking,
  ReadingFormat,
  ShowStatus,
  ShowTracking,
} from './library'

export interface EpisodeTracking {
  episodeId: string
  watched: boolean
  watchedAt: string | null
  playbackSeconds: number
  durationSeconds: number | null
  updatedAt: string
}

export interface ShowProgress {
  watched: number
  total: number
  nextEpisodeId: string | null
  nextSeasonNumber: number | null
  nextEpisodeNumber: number | null
}

interface TrackedBase {
  id: string
  title: string
  posterUri: string | null
  releaseYear: number | null
  hasLocalFiles: boolean
  updatedAt: string
}

export interface TrackedMovie extends TrackedBase {
  mediaType: 'movie'
  status: MovieStatus
  playbackSeconds: number
  durationSeconds: number | null
  rating10: number | null
}

export interface TrackedShow extends TrackedBase {
  mediaType: 'tv_show'
  status: ShowStatus
  rating10: number | null
  watchedEpisodes: number
  totalEpisodes: number
  nextEpisodeId: string | null
  nextSeasonNumber: number | null
  nextEpisodeNumber: number | null
}

export interface TrackedBook extends TrackedBase {
  mediaType: 'book'
  status: BookStatus
  currentPage: number | null
  progressPercent: number | null
  ratingStars: number | null
  formatKind: ReadingFormat | null
  preferredEditionId: string | null
}

export type TrackedItem = TrackedMovie | TrackedShow | TrackedBook

export interface TrackedItemList {
  items: TrackedItem[]
}

/** Omitted fields stay unchanged; explicit `null` clears a nullable field. */
export interface MovieTrackingPatch {
  mediaItemId: string
  status?: MovieStatus
  playbackSeconds?: number
  durationSeconds?: number | null
  rating10?: number | null
}

export interface ShowTrackingPatch {
  mediaItemId: string
  status?: ShowStatus
  rating10?: number | null
}

export interface BookTrackingPatch {
  mediaItemId: string
  status?: BookStatus
  currentPage?: number | null
  progressPercent?: number | null
  ratingStars?: number | null
  formatKind?: ReadingFormat | null
  preferredEditionId?: string | null
}

export interface EpisodeTrackingPatch {
  episodeId: string
  watched?: boolean
  playbackSeconds?: number
  durationSeconds?: number | null
}

export type {
  BookTracking,
  MovieTracking,
  ShowTracking,
}
