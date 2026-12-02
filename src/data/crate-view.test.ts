import { describe, expect, it } from 'vitest'
import { crateToCard } from './crate-view'
import type { Crate } from '../types/crates'

const crate: Crate = {
  id: 'crate_1',
  name: 'Rainy Sunday',
  description: 'Long takes and quiet rooms.',
  allowedMediaTypes: ['movie'],
  itemCount: 4,
}

describe('crate view', () => {
  it('maps wire crates to card fields', () => {
    const card = crateToCard(crate)

    expect(card.id).toBe('crate_1')
    expect(card.name).toBe('Rainy Sunday')
    expect(card.description).toBe('Long takes and quiet rooms.')
    expect(card.count).toBe(4)
    expect(card.gradient).toHaveLength(2)
  })

  it('is deterministic for the same crate and falls back for empty descriptions', () => {
    const first = crateToCard(crate)
    const second = crateToCard({ ...crate })
    expect(first.gradient).toEqual(second.gradient)

    expect(crateToCard({ ...crate, description: null }).description).toContain(
      'waiting',
    )
  })
})
