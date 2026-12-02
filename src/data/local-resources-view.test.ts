import { describe, expect, it } from 'vitest'
import {
  formatBytes,
  resourceName,
  resourceStatus,
  resourceType,
  totalResourceBytes,
} from './local-resources-view'
import type { LocalResource } from '../types/local-resources'

const base: LocalResource = {
  id: 'res_1',
  platformKind: 'file_path',
  displayName: null,
  sizeBytes: null,
  mimeHint: null,
  available: true,
  lastSeenAt: null,
  createdAt: '',
  links: [],
}

const link = {
  id: 'lnk_1',
  mediaItemId: 'med_1',
  mediaTitle: 'Perfect Days',
  mediaType: 'movie' as const,
  kind: 'primary' as const,
  subtitleLanguage: null,
  confirmedAt: '',
}

describe('local resource view', () => {
  it('formats byte counts with decimal units', () => {
    expect(formatBytes(null)).toBe('—')
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(999)).toBe('999 B')
    expect(formatBytes(1_000)).toBe('1.0 KB')
    expect(formatBytes(8_400_000_000)).toBe('8.4 GB')
  })

  it('totals only known resource sizes', () => {
    expect(
      totalResourceBytes([
        { ...base, sizeBytes: 1_000 },
        { ...base, id: 'res_2', sizeBytes: 2_500 },
        { ...base, id: 'res_3', sizeBytes: null },
      ]),
    ).toBe(3_500)
  })

  it('derives names, types, and statuses from links and availability', () => {
    expect(resourceName(base)).toBe('Unnamed file')
    expect(resourceName({ ...base, displayName: 'Film.mkv' })).toBe('Film.mkv')
    expect(resourceType(base)).toBe('Unlinked')
    expect(resourceType({ ...base, links: [link] })).toBe('Film')
    expect(
      resourceType({
        ...base,
        links: [
          link,
          {
            ...link,
            id: 'lnk_2',
            mediaItemId: 'med_2',
            mediaType: 'book',
          },
        ],
      }),
    ).toBe('Mixed')

    expect(resourceStatus(base)).toBe('unmatched')
    expect(resourceStatus({ ...base, links: [link] })).toBe('linked')
    expect(resourceStatus({ ...base, available: false, links: [link] })).toBe(
      'missing',
    )
  })
})
