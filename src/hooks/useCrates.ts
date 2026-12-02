import { useCallback, useEffect, useState } from 'react'
import { SAMPLE_CRATES } from '../data/sample-library'
import type { AppError } from '../types/errors'
import type { Crate } from '../types/crates'
import { listCrates } from '../services/crates'
import { isTauriRuntime } from '../services/runtime'

export interface CrateSnapshot {
  crates: Crate[]
  loading: boolean
  error: AppError | null
  /** True when the browser preview is standing in for the Rust backend. */
  preview: boolean
  reload: () => void
}

interface RemoteSnapshot {
  key: number
  crates: Crate[]
  error: AppError | null
}

function asAppError(error: unknown): AppError {
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    return error as AppError
  }
  return {
    code: 'internal',
    message: 'Crates could not be loaded',
    details: null,
  }
}

function previewCrates(): Crate[] {
  return SAMPLE_CRATES.map((crate) => ({
    id: crate.id,
    name: crate.name,
    description: crate.description,
    allowedMediaTypes: ['movie', 'tv_show', 'book'],
    itemCount: crate.count,
  }))
}

/** Loads crates through Rust, or the sample set in a plain browser. */
export function useCrates(): CrateSnapshot {
  const preview = !isTauriRuntime()
  const [revision, setRevision] = useState(0)
  const [remote, setRemote] = useState<RemoteSnapshot | null>(null)

  const reload = useCallback(() => {
    setRevision((value) => value + 1)
  }, [])

  useEffect(() => {
    if (preview) return

    let cancelled = false
    listCrates()
      .then((result) => {
        if (cancelled) return
        setRemote({ key: revision, crates: result.crates, error: null })
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setRemote({ key: revision, crates: [], error: asAppError(cause) })
      })

    return () => {
      cancelled = true
    }
  }, [preview, revision])

  if (preview) {
    return {
      crates: previewCrates(),
      loading: false,
      error: null,
      preview,
      reload,
    }
  }

  const current = remote?.key === revision ? remote : null
  return {
    crates: current?.crates ?? [],
    loading: current === null,
    error: current?.error ?? null,
    preview,
    reload,
  }
}
