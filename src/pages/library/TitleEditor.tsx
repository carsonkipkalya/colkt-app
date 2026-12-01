import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import {
  deleteMediaItem,
  getMediaItem,
  updateMediaItem,
} from '../../services/library'
import type {
  MediaItemDetail,
  MediaItemSummary,
  UpdateMediaItemInput,
} from '../../types/library'
import { errorMessage, parseOptionalNumber } from './form-utils'
import styles from '../pages.module.css'

interface TitleEditorProps {
  summary: MediaItemSummary
  preview: boolean
  onClose: () => void
  onChanged: () => void
}

function previewDetail(item: MediaItemSummary): MediaItemDetail {
  const base = {
    id: item.id,
    title: item.title,
    description: null,
    posterUri: item.posterUri,
    addedAt: '',
    updatedAt: '',
    localResources: [],
  }

  if (item.mediaType === 'tv_show') {
    return {
      ...base,
      mediaType: 'tv_show',
      releaseYear: item.releaseYear,
      seasons: [],
      tracking: null,
    }
  }
  if (item.mediaType === 'book') {
    return {
      ...base,
      mediaType: 'book',
      releaseYear: item.releaseYear,
      firstPublishedYear: item.releaseYear,
      editions: [],
      tracking: null,
    }
  }
  return {
    ...base,
    mediaType: 'movie',
    releaseYear: item.releaseYear,
    runtimeSeconds: null,
    tracking: null,
  }
}

/** Loads and edits a single library entry, including a two-step delete. */
export function TitleEditor({
  summary,
  preview,
  onClose,
  onChanged,
}: TitleEditorProps) {
  const [detail, setDetail] = useState<MediaItemDetail | null>(
    preview ? previewDetail(summary) : null,
  )
  const [loading, setLoading] = useState(!preview)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [title, setTitle] = useState(preview ? summary.title : '')
  const [year, setYear] = useState(
    preview ? String(summary.releaseYear ?? '') : '',
  )
  const [description, setDescription] = useState('')
  const [runtimeMinutes, setRuntimeMinutes] = useState('')
  const [deleteArmed, setDeleteArmed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (preview) return

    let cancelled = false
    getMediaItem(summary.id)
      .then((loaded) => {
        if (cancelled) return
        setDetail(loaded)
        setTitle(loaded.title)
        setDescription(loaded.description ?? '')
        if (loaded.mediaType === 'movie') {
          setYear(String(loaded.releaseYear ?? ''))
          setRuntimeMinutes(
            loaded.runtimeSeconds == null
              ? ''
              : String(Math.round(loaded.runtimeSeconds / 60)),
          )
        } else if (loaded.mediaType === 'book') {
          setYear(String(loaded.firstPublishedYear ?? loaded.releaseYear ?? ''))
        } else {
          setYear(String(loaded.releaseYear ?? ''))
        }
        setLoading(false)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setLoadError(errorMessage(cause))
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [preview, summary.id])

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!detail) return
    if (preview) {
      setError('This browser preview is read-only. Run the desktop app to save changes.')
      return
    }

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('A title is required.')
      return
    }

    const input: UpdateMediaItemInput = {
      id: detail.id,
      title: trimmedTitle,
      description: description.trim() || null,
      releaseYear: parseOptionalNumber(year) ?? null,
    }

    if (detail.mediaType === 'movie') {
      const minutes = parseOptionalNumber(runtimeMinutes)
      input.runtimeSeconds = minutes == null ? null : Math.round(minutes * 60)
    }
    if (detail.mediaType === 'book') {
      input.firstPublishedYear = parseOptionalNumber(year) ?? null
    }

    setSaving(true)
    setError(null)
    try {
      await updateMediaItem(input)
      onChanged()
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!detail) return
    if (preview) {
      setError('This browser preview is read-only. Run the desktop app to delete titles.')
      return
    }
    if (!deleteArmed) {
      setDeleteArmed(true)
      return
    }

    setSaving(true)
    setError(null)
    try {
      await deleteMediaItem(detail.id)
      onChanged()
    } catch (cause) {
      setError(errorMessage(cause))
      setSaving(false)
    }
  }

  if (loading) {
    return <p className={styles['row-empty']}>Opening title…</p>
  }

  if (loadError || !detail) {
    return (
      <div className={styles['notice-error']} role="alert">
        <div>
          <strong>The title could not be opened.</strong>
          <p>{loadError ?? 'It may have been removed.'}</p>
        </div>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    )
  }

  return (
    <form className={styles['form-panel']} onSubmit={handleSave}>
      <div className={styles['form-panel-heading']}>
        <span className={styles['manage-title']}>
          {detail.title}
          <span className={styles['editor-kind']}>
            {detail.mediaType === 'tv_show'
              ? 'Show'
              : detail.mediaType === 'book'
                ? 'Book'
                : 'Film'}
          </span>
        </span>
        <span className={styles['manage-note']}>
          {detail.localResources.length > 0
            ? `${detail.localResources.length} linked ${
                detail.localResources.length === 1 ? 'file' : 'files'
              }`
            : 'No local files linked'}
        </span>
      </div>

      <div className={styles['form-grid']}>
        <label className={styles['form-field']}>
          <span className={styles['form-label']}>Title</span>
          <input
            className={styles.input}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={500}
            autoFocus
            required
          />
        </label>

        <label className={styles['form-field']}>
          <span className={styles['form-label']}>
            {detail.mediaType === 'book' ? 'First published year' : 'Release year'}
          </span>
          <input
            className={styles.input}
            value={year}
            onChange={(event) => setYear(event.target.value)}
            inputMode="numeric"
            min={1}
            max={9999}
            type="number"
          />
        </label>
      </div>

      {detail.mediaType === 'movie' ? (
        <label className={styles['form-field']}>
          <span className={styles['form-label']}>Runtime (minutes)</span>
          <input
            className={styles.input}
            value={runtimeMinutes}
            onChange={(event) => setRuntimeMinutes(event.target.value)}
            inputMode="numeric"
            min={0}
            type="number"
          />
        </label>
      ) : null}

      <label className={styles['form-field']}>
        <span className={styles['form-label']}>Description</span>
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          maxLength={10_000}
        />
      </label>

      {preview ? (
        <p className={styles['form-hint']}>
          Read-only browser preview. Editing and deleting need the desktop
          runtime.
        </p>
      ) : null}
      {error ? (
        <p className={styles['form-error']} role="alert">
          {error}
        </p>
      ) : null}

      <div className={styles['form-actions']}>
        <Button
          variant="ghost"
          className={styles['danger-button']}
          onClick={handleDelete}
          disabled={saving || preview}
        >
          {deleteArmed ? 'Confirm delete' : 'Delete title'}
        </Button>
        <span className={styles['toolbar-spacer']} />
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="primary"
          type="submit"
          disabled={saving || preview || !title.trim()}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
      {deleteArmed ? (
        <p className={styles['form-hint']}>
          Deleting removes the library entry and its links. Your original files
          are never touched.
        </p>
      ) : null}
    </form>
  )
}
