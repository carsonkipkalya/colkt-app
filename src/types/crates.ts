/**
 * Wire types for crate commands declared in `docs/API.md`.
 *
 * These mirror the Rust models in `src-tauri/src/crates/models.rs`.
 */

import type { MediaItemSummary, MediaType } from './library'

export interface Crate {
  id: string
  name: string
  description: string | null
  allowedMediaTypes: MediaType[]
  itemCount: number
}

export interface CrateList {
  crates: Crate[]
}

export interface CreateCrateInput {
  name: string
  description?: string | null
  allowedMediaTypes: MediaType[]
}

/** Omitted fields stay unchanged; explicit `null` clears `description`. */
export interface CratePatch {
  id: string
  name?: string
  description?: string | null
  allowedMediaTypes?: MediaType[]
}

export interface CrateItems {
  items: MediaItemSummary[]
}
