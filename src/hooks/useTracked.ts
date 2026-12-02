import { useCallback, useEffect, useState } from 'react'
import { SAMPLE_LIBRARY, type MediaItem } from '../data/sample-library'
import type { AppError } from '../types/errors'
import type { TrackedItem } from '../types/tracking'
import { listTrackedItems } from '../services/tracking'
import { isTauriRuntime } from '../services/runtime'

export interface TrackedSnapshot {
  items: TrackedItem[]
  loading: boolean
  error: AppError | null
  /** True when the browser preview is standing in for the Rust backend. */
  preview: boolean
  reload: () => void
}

interface RemoteSnapshot {
  key: number
  items: TrackedItem[]
  error: AppError | null
}

function asAppError(error: unknown): AppError {
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    return error as AppError
  }
  return {
    code: 'internal',
    message: 'Tracking could not be loaded',
    details: null,
  }
}

function previewTracked(item: MediaItem): TrackedItem {
  const base = {
    id: item.id,
    title: item.title,
    posterUri: null,
    releaseYear: item.year,
    hasLocalFiles: item.local,
    updatedAt: '',
  }

  if (item.kind === 'book') {
    return {
      ...base,
      mediaType: 'book',
      status:
        item.status === 'reading'
          ? 'reading'
          : item.status === 'finished'
            ? 'completed'
            : 'want_to_read',
      currentPage:
        item.progress == null ? null : Math.round(item.progress * 300),
      progressPercent:
        item.progress == null ? null : Math.round(item.progress * 1000) / 10,
      ratingStars: item.rating ?? null,
      formatKind: null,
      preferredEditionId: null,
    }
  }

  const status =
    item.status === 'watching'
      ? 'watching'
      : item.status === 'finished'
        ? 'completed'
        : 'want_to_watch'

  if (item.kind === 'show') {
    const totalEpisodes = 10
    const watchedEpisodes =
      item.progress == null ? 0 : Math.round(item.progress * totalEpisodes)
    return {
      ...base,
      mediaType: 'tv_show',
      status,
      rating10: item.rating ?? null,
      watchedEpisodes,
      totalEpisodes,
      nextEpisodeId: null,
      nextSeasonNumber: null,
      nextEpisodeNumber: status === 'completed' ? null : watchedEpisodes + 1,
    }
  }

  return {
    ...base,
    mediaType: 'movie',
    status,
    playbackSeconds:
      item.progress == null ? 0 : Math.round(item.progress * 7_200),
    durationSeconds: 7_200,
    rating10: item.rating ?? null,
  }
}

/**
 * Loads tracked entries through Rust, or maps the sample set when running in
 * a plain browser. The preview adapter is read-only.
 */
export function useTracked(): TrackedSnapshot {
  const preview = !isTauriRuntime()
  const [revision, setRevision] = useState(0)
  const [remote, setRemote] = useState<RemoteSnapshot | null>(null)

  const reload = useCallback(() => {
    setRevision((value) => value + 1)
  }, [])

  useEffect(() => {
    if (preview) return

    let cancelled = false
    listTrackedItems()
      .then((result) => {
        if (cancelled) return
        setRemote({ key: revision, items: result.items, error: null })
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setRemote({ key: revision, items: [], error: asAppError(cause) })
      })

    return () => {
      cancelled = true
    }
  }, [preview, revision])

  if (preview) {
    return {
      items: SAMPLE_LIBRARY.map(previewTracked),
      loading: false,
      error: null,
      preview,
      reload,
    }
  }

  const current = remote?.key === revision ? remote : null
  return {
    items: current?.items ?? [],
    loading: current === null,
    error: current?.error ?? null,
    preview,
    reload,
  }
}
