import { useCallback, useEffect, useState } from 'react'
import { SAMPLE_LOCAL_FILES, type LocalFile } from '../data/sample-library'
import type { AppError } from '../types/errors'
import type { MediaType } from '../types/library'
import type { LocalResource } from '../types/local-resources'
import { listLocalResources } from '../services/local-resources'
import { isTauriRuntime } from '../services/runtime'

export interface LocalResourceSnapshot {
  items: LocalResource[]
  total: number
  loading: boolean
  error: AppError | null
  /** True when the browser preview is standing in for the Rust backend. */
  preview: boolean
  reload: () => void
}

interface RemoteSnapshot {
  key: number
  items: LocalResource[]
  total: number
  error: AppError | null
}

const SIZE_UNITS: Record<string, number> = {
  B: 1,
  KB: 1_000,
  MB: 1_000_000,
  GB: 1_000_000_000,
  TB: 1_000_000_000_000,
}

/** Parses the sample display sizes so the preview storage bar stays sensible. */
function parseSampleSize(value: string): number | null {
  const match = value.trim().match(/^([\d.]+)\s*(B|KB|MB|GB|TB)$/i)
  if (!match) return null
  const amount = Number.parseFloat(match[1])
  const unit = SIZE_UNITS[match[2].toUpperCase()]
  if (!Number.isFinite(amount) || unit === undefined) return null
  return Math.round(amount * unit)
}

function sampleMediaType(file: LocalFile): MediaType {
  if (file.kind === 'show') return 'tv_show'
  return file.kind
}

function sampleMime(file: LocalFile): string {
  const extension = file.name.split('.').pop()?.toLowerCase()
  switch (extension) {
    case 'epub':
      return 'application/epub+zip'
    case 'pdf':
      return 'application/pdf'
    case 'mp4':
      return 'video/mp4'
    default:
      return file.kind === 'book' ? 'application/octet-stream' : 'video/x-matroska'
  }
}

function previewResources(): LocalResource[] {
  return SAMPLE_LOCAL_FILES.map((file) => ({
    id: file.id,
    platformKind: 'file_path',
    displayName: file.name,
    sizeBytes: parseSampleSize(file.size),
    mimeHint: sampleMime(file),
    available: file.status !== 'missing',
    lastSeenAt: null,
    createdAt: '',
    links:
      file.linkedTo === null
        ? []
        : [
            {
              id: `lnk_${file.id}`,
              mediaItemId: `sample_${file.linkedTo.toLowerCase().replace(/\W+/g, '-')}`,
              mediaTitle: file.linkedTo,
              mediaType: sampleMediaType(file),
              kind: 'primary',
              subtitleLanguage: null,
              confirmedAt: '',
            },
          ],
  }))
}

function asAppError(error: unknown): AppError {
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    return error as AppError
  }
  return {
    code: 'internal',
    message: 'Local files could not be loaded',
    details: null,
  }
}

/** Loads indexed local resources through Rust, or the sample set in a browser. */
export function useLocalResources(): LocalResourceSnapshot {
  const preview = !isTauriRuntime()
  const [revision, setRevision] = useState(0)
  const [remote, setRemote] = useState<RemoteSnapshot | null>(null)

  const reload = useCallback(() => {
    setRevision((value) => value + 1)
  }, [])

  useEffect(() => {
    if (preview) return

    let cancelled = false
    listLocalResources()
      .then((result) => {
        if (cancelled) return
        setRemote({
          key: revision,
          items: result.items,
          total: result.total,
          error: null,
        })
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setRemote({ key: revision, items: [], total: 0, error: asAppError(cause) })
      })

    return () => {
      cancelled = true
    }
  }, [preview, revision])

  if (preview) {
    const items = previewResources()
    return {
      items,
      total: items.length,
      loading: false,
      error: null,
      preview,
      reload,
    }
  }

  const current = remote?.key === revision ? remote : null
  return {
    items: current?.items ?? [],
    total: current?.total ?? 0,
    loading: current === null,
    error: current?.error ?? null,
    preview,
    reload,
  }
}
