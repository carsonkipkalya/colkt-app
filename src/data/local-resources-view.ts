import type { LocalResource } from '../types/local-resources'

export type LocalStatus = 'linked' | 'unmatched' | 'missing'

const TYPE_LABEL = {
  movie: 'Film',
  tv_show: 'Show',
  book: 'Book',
} as const

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

/** Formats a byte count using decimal units, matching how file sizes are shown. */
export function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—'
  if (bytes === 0) return '0 B'
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < UNITS.length - 1) {
    value /= 1000
    unit += 1
  }
  const digits = unit === 0 ? 0 : 1
  return `${value.toFixed(digits)} ${UNITS[unit]}`
}

export function totalResourceBytes(items: LocalResource[]): number {
  return items.reduce((sum, resource) => sum + (resource.sizeBytes ?? 0), 0)
}

export function resourceName(resource: LocalResource): string {
  return resource.displayName ?? 'Unnamed file'
}

export function resourceType(resource: LocalResource): string {
  const types = new Set(resource.links.map((link) => link.mediaType))
  if (types.size === 0) return 'Unlinked'
  if (types.size > 1) return 'Mixed'
  const [type] = [...types]
  return TYPE_LABEL[type]
}

export function resourceStatus(resource: LocalResource): LocalStatus {
  if (!resource.available) return 'missing'
  return resource.links.length > 0 ? 'linked' : 'unmatched'
}
