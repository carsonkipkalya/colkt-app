import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { createMediaItem } from '../../services/library'
import type { CreateMediaItemInput, MediaType } from '../../types/library'
import { errorMessage, parseOptionalNumber } from './form-utils'
import styles from '../pages.module.css'

const TYPE_OPTIONS: Array<{ value: MediaType; label: string }> = [
  { value: 'movie', label: 'Film' },
  { value: 'tv_show', label: 'Show' },
  { value: 'book', label: 'Book' },
]

interface CreateTitleFormProps {
  preview: boolean
  onCancel: () => void
  onCreated: () => void
}

/** Inline form for adding a library entry without linking a local file. */
export function CreateTitleForm({
  preview,
  onCancel,
  onCreated,
}: CreateTitleFormProps) {
  const [mediaType, setMediaType] = useState<MediaType>('movie')
  const [title, setTitle] = useState('')
  const [year, setYear] = useState('')
  const [runtimeMinutes, setRuntimeMinutes] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (preview) {
      setError('This browser preview is read-only. Run the desktop app to save titles.')
      return
    }

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('A title is required.')
      return
    }

    const releaseYear = parseOptionalNumber(year)
    const runtimeSeconds =
      mediaType === 'movie'
        ? (() => {
            const minutes = parseOptionalNumber(runtimeMinutes)
            return minutes == null ? undefined : Math.round(minutes * 60)
          })()
        : undefined

    let input: CreateMediaItemInput
    if (mediaType === 'book') {
      input = {
        mediaType: 'book',
        title: trimmedTitle,
        description: description.trim() || undefined,
        firstPublishedYear: releaseYear,
      }
    } else if (mediaType === 'tv_show') {
      input = {
        mediaType: 'tv_show',
        title: trimmedTitle,
        description: description.trim() || undefined,
        releaseYear,
      }
    } else {
      input = {
        mediaType: 'movie',
        title: trimmedTitle,
        description: description.trim() || undefined,
        releaseYear,
        runtimeSeconds,
      }
    }

    setSaving(true)
    setError(null)
    try {
      await createMediaItem(input)
      onCreated()
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={styles['form-panel']} onSubmit={handleSubmit}>
      <div className={styles['form-panel-heading']}>
        <span className={styles['manage-title']}>Add a title</span>
        <span className={styles['manage-note']}>
          A library entry does not need a local file.
        </span>
      </div>

      <div className={styles['form-grid']}>
        <label className={styles['form-field']}>
          <span className={styles['form-label']}>Type</span>
          <select
            className={styles.input}
            value={mediaType}
            onChange={(event) => setMediaType(event.target.value as MediaType)}
          >
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className={styles['form-field']}>
          <span className={styles['form-label']}>Title</span>
          <input
            className={styles.input}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Perfect Days"
            maxLength={500}
            autoFocus
            required
          />
        </label>
      </div>

      <div className={styles['form-grid']}>
        <label className={styles['form-field']}>
          <span className={styles['form-label']}>
            {mediaType === 'book' ? 'First published year' : 'Release year'}
          </span>
          <input
            className={styles.input}
            value={year}
            onChange={(event) => setYear(event.target.value)}
            inputMode="numeric"
            placeholder={mediaType === 'book' ? '1969' : '2023'}
            min={1}
            max={9999}
            type="number"
          />
        </label>

        {mediaType === 'movie' ? (
          <label className={styles['form-field']}>
            <span className={styles['form-label']}>Runtime (minutes)</span>
            <input
              className={styles.input}
              value={runtimeMinutes}
              onChange={(event) => setRuntimeMinutes(event.target.value)}
              inputMode="numeric"
              placeholder="126"
              min={0}
              type="number"
            />
          </label>
        ) : null}
      </div>

      <label className={styles['form-field']}>
        <span className={styles['form-label']}>Description</span>
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="A sentence about why this belongs in your library."
          rows={2}
          maxLength={10_000}
        />
      </label>

      {preview ? (
        <p className={styles['form-hint']}>
          Read-only browser preview. Adding titles needs the desktop runtime.
        </p>
      ) : null}
      {error ? (
        <p className={styles['form-error']} role="alert">
          {error}
        </p>
      ) : null}

      <div className={styles['form-actions']}>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="primary"
          type="submit"
          disabled={saving || preview || !title.trim()}
        >
          {saving ? 'Adding…' : 'Add to library'}
        </Button>
      </div>
    </form>
  )
}
