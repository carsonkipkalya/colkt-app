import { describe, expect, it } from 'vitest'
import type { MediaItemSummary } from '../types/library'
import {
  matchesSummaryQuery,
  summaryKind,
  summaryMatchesFilter,
  toCard,
} from './library-view'

const movie: MediaItemSummary = {
  id: 'med_movie',
  mediaType: 'movie',
  title: 'Perfect Days',
  posterUri: null,
  releaseYear: 2023,
  hasLocalFiles: true,
}

const show: MediaItemSummary = { ...movie, id: 'med_show', mediaType: 'tv_show' }
const book: MediaItemSummary = {
  ...movie,
  id: 'med_book',
  mediaType: 'book',
  title: 'Piranesi',
  hasLocalFiles: false,
}

describe('library view mapping', () => {
  it('maps wire media types onto card kinds', () => {
    expect(summaryKind(movie)).toBe('movie')
    expect(summaryKind(show)).toBe('show')
    expect(summaryKind(book)).toBe('book')
  })

  it('builds a card with a stable poster pair', () => {
    const first = toCard(movie)
    const second = toCard(movie)

    expect(first.poster).toEqual(second.poster)
    expect(first).toMatchObject({
      id: 'med_movie',
      title: 'Perfect Days',
      kind: 'movie',
      year: 2023,
      local: true,
    })
  })

  it('matches queries case-insensitively and ignores blank input', () => {
    expect(matchesSummaryQuery(book, 'pir')).toBe(true)
    expect(matchesSummaryQuery(book, 'PIR')).toBe(true)
    expect(matchesSummaryQuery(book, 'perfect')).toBe(false)
    expect(matchesSummaryQuery(book, '   ')).toBe(true)
  })

  it('applies the global content filters', () => {
    expect(summaryMatchesFilter(movie, 'all')).toBe(true)
    expect(summaryMatchesFilter(movie, 'cinema')).toBe(true)
    expect(summaryMatchesFilter(book, 'cinema')).toBe(false)
    expect(summaryMatchesFilter(book, 'books')).toBe(true)
    expect(summaryMatchesFilter(movie, 'books')).toBe(false)
    expect(summaryMatchesFilter(movie, 'local')).toBe(true)
    expect(summaryMatchesFilter(book, 'local')).toBe(false)
  })
})
