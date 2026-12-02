/**
 * Wire types for the local-resource commands declared in `docs/API.md`.
 *
 * Raw platform identifiers (filesystem paths and Android content URIs) stay in
 * the backend. The frontend receives opaque ids and display metadata only.
 */

import type { MediaType } from './library'

export type PlatformKind = 'file_path' | 'content_uri'

export type ResourceLinkKind = 'primary' | 'additional' | 'subtitle'

export interface LocalResourceLink {
  id: string
  mediaItemId: string
  mediaTitle: string
  mediaType: MediaType
  kind: ResourceLinkKind
  subtitleLanguage: string | null
  confirmedAt: string
}

export interface LocalResource {
  id: string
  platformKind: PlatformKind
  displayName: string | null
  sizeBytes: number | null
  mimeHint: string | null
  available: boolean
  lastSeenAt: string | null
  createdAt: string
  links: LocalResourceLink[]
}

export interface LocalResourceList {
  items: LocalResource[]
  total: number
}

export interface LocalResourceQuery {
  offset?: number
  limit?: number
}

export interface LinkResourceInput {
  resourceId: string
  mediaItemId: string
  kind?: ResourceLinkKind
  subtitleLanguage?: string | null
}

export interface UnlinkResourceInput {
  resourceId: string
  mediaItemId: string
  kind: ResourceLinkKind
}
