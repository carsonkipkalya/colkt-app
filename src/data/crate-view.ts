import type { Crate } from '../types/crates'
import type { CrateCardItem } from '../types/media-view'

const GRADIENTS: Array<[string, string]> = [
  ['#c6f432', '#7ce0c3'],
  ['#ff6b4a', '#f2b36b'],
  ['#7ce0c3', '#8fb3d9'],
  ['#9aa9d6', '#b7a4d8'],
  ['#e0b98a', '#c6f432'],
]

function gradientFor(crate: Crate): [string, string] {
  let hash = 0
  for (let index = 0; index < crate.id.length; index += 1) {
    hash = (hash * 31 + crate.id.charCodeAt(index)) >>> 0
  }
  return GRADIENTS[hash % GRADIENTS.length]
}

/** Maps a wire crate to the presentation card. */
export function crateToCard(crate: Crate): CrateCardItem {
  return {
    id: crate.id,
    name: crate.name,
    description:
      crate.description ?? 'A crate waiting for its first story.',
    count: crate.itemCount,
    gradient: gradientFor(crate),
  }
}
