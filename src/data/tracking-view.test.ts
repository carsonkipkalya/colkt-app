import { describe, expect, it } from 'vitest'
import {
  matchesTrackedQuery,
  trackedMatchesFilter,
  trackedToCard,
} from './tracking-view'
import type { TrackedBook, TrackedItem, TrackedMovie, TrackedShow } from '../types/tracking'

const movie: TrackedMovie = {
  id: 'med_movie',
  title: 'Perfect Days',
  posterUri: null,
  releaseYear: 2023,
  hasLocalFiles: true,
  updatedAt: '',
  mediaType: 'movie',
  status: 'watching',
  playbackSeconds: 3_600,
  durationSeconds: 7_200,
  rating10: 9,
}

const show: TrackedShow = {
  id: 'med_show',
  title: 'Station Eleven',
  posterUri: null,
  releaseYear: 2021,
  hasLocalFiles: false,
  updatedAt: '',
  mediaType: 'tv_show',
  status: 'want_to_watch',
  rating10: null,
  watchedEpisodes: 2,
  totalEpisodes: 10,
  nextEpisodeId: 'ep_3',
  nextSeasonNumber: 1,
  nextEpisodeNumber: 3,
}

const book: TrackedBook = {
  id: 'med_book',
  title: 'Piranesi',
  posterUri: null,
  releaseYear: 2020,
  hasLocalFiles: true,
  updatedAt: '',
  mediaType: 'book',
  status: 'reading',
  currentPage: 120,
  progressPercent: 42.5,
  ratingStars: 4,
  formatKind: 'physical',
  preferredEditionId: null,
}

describe('tracking view', () => {
  it('maps movie progress, rating, and status', () => {
    const card = trackedToCard(movie)

    expect(card.kind).toBe('movie')
    expect(card.status).toBe('watching')
    expect(card.progress).toBe(0.5)
    expect(card.progressLabel).toBe('60 min in')
    expect(card.rating).toBe(9)
    expect(card.local).toBe(true)
  })

  it('maps shows to an episode label and queued status', () => {
    const card = trackedToCard(show)

    expect(card.kind).toBe('show')
    expect(card.status).toBe('up-next')
    expect(card.progress).toBe(0.2)
    expect(card.progressLabel).toBe('S1 · E3 next')
    expect(card.rating).toBeUndefined()
  })

  it('maps book progress on a five-star scale', () => {
    const card = trackedToCard(book)

    expect(card.kind).toBe('book')
    expect(card.status).toBe('reading')
    expect(card.progress).toBeCloseTo(0.425)
    expect(card.progressLabel).toBe('43% read')
    expect(card.rating).toBe(4)
  })

  it('treats completed entries as finished cards', () => {
    const finished: TrackedItem = { ...show, status: 'completed' }
    expect(trackedToCard(finished).status).toBe('finished')
  })

  it('filters by query and content type', () => {
    expect(matchesTrackedQuery(movie, 'perfect')).toBe(true)
    expect(matchesTrackedQuery(movie, 'piranesi')).toBe(false)
    expect(matchesTrackedQuery(movie, '  ')).toBe(true)

    expect(trackedMatchesFilter(book, 'books')).toBe(true)
    expect(trackedMatchesFilter(book, 'cinema')).toBe(false)
    expect(trackedMatchesFilter(movie, 'cinema')).toBe(true)
    expect(trackedMatchesFilter(movie, 'local')).toBe(true)
    expect(trackedMatchesFilter(show, 'local')).toBe(false)
    expect(trackedMatchesFilter(movie, 'all')).toBe(true)
  })
})
