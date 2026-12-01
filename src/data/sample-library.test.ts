import { describe, expect, it } from 'vitest'
import {
  formatRating,
  isCinema,
  matchesQuery,
  SAMPLE_LIBRARY,
} from './sample-library'

describe('sample library helpers', () => {
  it('matches titles case-insensitively', () => {
    const piranesi = SAMPLE_LIBRARY.find((item) => item.id === 'piranesi')!
    expect(matchesQuery(piranesi, 'PIRA')).toBe(true)
    expect(matchesQuery(piranesi, 'clarke')).toBe(true)
    expect(matchesQuery(piranesi, 'tarkovsky')).toBe(false)
  })

  it('treats an empty or whitespace query as matching everything', () => {
    const item = SAMPLE_LIBRARY[0]
    expect(matchesQuery(item, '')).toBe(true)
    expect(matchesQuery(item, '   ')).toBe(true)
  })

  it('separates cinema from books', () => {
    expect(SAMPLE_LIBRARY.filter(isCinema).every((item) => item.kind !== 'book')).toBe(
      true,
    )
    expect(SAMPLE_LIBRARY.filter(isCinema).length).toBeGreaterThan(0)
  })

  it('formats video ratings out of ten and book ratings out of five', () => {
    const film = SAMPLE_LIBRARY.find((item) => item.id === 'aftersun')!
    const book = SAMPLE_LIBRARY.find((item) => item.id === 'a-psalm-for-the-wild-built')!
    expect(formatRating(film)).toBe('9 / 10')
    expect(formatRating(book)).toBe('5 / 5')
    expect(formatRating(SAMPLE_LIBRARY.find((item) => item.id === 'severance')!)).toBeNull()
  })

  it('keeps item identifiers unique', () => {
    const ids = SAMPLE_LIBRARY.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
