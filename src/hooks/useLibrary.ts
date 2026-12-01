import { useCallback, useEffect, useState } from 'react'
import {
  matchesQuery,
  SAMPLE_LIBRARY,
  type MediaItem,
} from '../data/sample-library'
import type { MediaItemSummary, ListSort } from '../types/library'
import type { AppError } from '../types/errors'
import { listAllMediaItems, listMediaItems } from '../services/library'
import { isTauriRuntime } from '../services/runtime'

export interface LibrarySnapshot {
  items: MediaItemSummary[]
  total: number
  loading: boolean
  error: AppError | null
  /** True when the browser preview is standing in for the Rust backend. */
  preview: boolean
  reload: () => void
}

interface RemoteSnapshot {
  /** Search and revision the data belongs to. */
  key: string
  items: MediaItemSummary[]
  total: number
  error: AppError | null
}

function previewSummary(item: MediaItem): MediaItemSummary {
  return {
    id: item.id,
    mediaType: item.kind === 'show' ? 'tv_show' : item.kind,
    title: item.title,
    posterUri: null,
    releaseYear: item.year,
    hasLocalFiles: item.local,
  }
}

function previewList(search: string, sort: ListSort): MediaItemSummary[] {
  return SAMPLE_LIBRARY.filter((item) => matchesQuery(item, search))
    .slice()
    .sort((a, b) => {
      if (sort === 'title') {
        return a.title.localeCompare(b.title, 'en', { sensitivity: 'base' })
      }
      return 0
    })
    .map(previewSummary)
}

function asAppError(error: unknown): AppError {
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    return error as AppError
  }
  return {
    code: 'internal',
    message: 'The library could not be loaded',
    details: null,
  }
}

/**
 * Loads the library through Rust, or the sample set when running in a plain
 * browser. The preview adapter is read-only; writes still require Tauri.
 */
export function useLibrary(
  search: string,
  sort: ListSort = 'title',
): LibrarySnapshot {
  const preview = !isTauriRuntime()
  const [revision, setRevision] = useState(0)
  const [remote, setRemote] = useState<RemoteSnapshot | null>(null)
  const key = `${search}\u0000${sort}\u0000${revision}`

  const reload = useCallback(() => {
    setRevision((value) => value + 1)
  }, [])

  useEffect(() => {
    if (preview) return

    let cancelled = false
    listAllMediaItems(search, sort)
      .then((page) => {
        if (cancelled) return
        setRemote({
          key,
          items: page.items,
          total: page.total,
          error: null,
        })
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setRemote({ key, items: [], total: 0, error: asAppError(cause) })
      })

    return () => {
      cancelled = true
    }
  }, [key, preview, search, sort])

  if (preview) {
    const items = previewList(search, sort)
    return {
      items,
      total: items.length,
      loading: false,
      error: null,
      preview,
      reload,
    }
  }

  const current = remote?.key === key ? remote : null
  return {
    items: current?.items ?? [],
    total: current?.total ?? 0,
    loading: current === null,
    error: current?.error ?? null,
    preview,
    reload,
  }
}

/** Total number of library entries, refreshed when `revision` changes. */
export function useLibraryCount(revision: number): number {
  const preview = !isTauriRuntime()
  const [remote, setRemote] = useState<{ revision: number; count: number } | null>(
    null,
  )

  useEffect(() => {
    if (preview) return

    let cancelled = false
    listMediaItems({ limit: 1 })
      .then((page) => {
        if (!cancelled) setRemote({ revision, count: page.total })
      })
      .catch(() => {
        // Keep the last known count; the header is not a critical surface.
      })

    return () => {
      cancelled = true
    }
  }, [preview, revision])

  if (preview) return SAMPLE_LIBRARY.length
  return remote?.revision === revision ? remote.count : (remote?.count ?? 0)
}
