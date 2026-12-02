import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import {
  updateBookTracking,
  updateMovieTracking,
  updateShowTracking,
} from '../../services/tracking'
import type {
  BookStatus,
  MovieStatus,
  ReadingFormat,
  ShowStatus,
} from '../../types/library'
import type { TrackedItem } from '../../types/tracking'
import { errorMessage, parseOptionalNumber } from '../library/form-utils'
import styles from '../pages.module.css'

interface TrackingEditorProps {
  item: TrackedItem
  preview: boolean
  onClose: () => void
  onSaved: () => void
}

const MOVIE_STATUSES: Array<{ value: MovieStatus; label: string }> = [
  { value: 'want_to_watch', label: 'Up next' },
  { value: 'watching', label: 'Watching' },
  { value: 'completed', label: 'Finished' },
]

const BOOK_STATUSES: Array<{ value: BookStatus; label: string }> = [
  { value: 'want_to_read', label: 'Up next' },
  { value: 'reading', label: 'Reading' },
  { value: 'completed', label: 'Finished' },
]

function kindLabel(item: TrackedItem): string {
  if (item.mediaType === 'tv_show') return 'Show'
  return item.mediaType === 'book' ? 'Book' : 'Film'
}

/** Updates the status, rating and progress for one tracked entry. */
export function TrackingEditor({
  item,
  preview,
  onClose,
  onSaved,
}: TrackingEditorProps) {
  const [status, setStatus] = useState<string>(item.status)
  const [rating, setRating] = useState(
    item.mediaType === 'book'
      ? item.ratingStars == null
        ? ''
        : String(item.ratingStars)
      : item.rating10 == null
        ? ''
        : String(item.rating10),
  )
  const [page, setPage] = useState(
    item.mediaType === 'book' && item.currentPage != null
      ? String(item.currentPage)
      : '',
  )
  const [percent, setPercent] = useState(
    item.mediaType === 'book' && item.progressPercent != null
      ? String(item.progressPercent)
      : '',
  )
  const [format, setFormat] = useState<ReadingFormat | ''>(
    item.mediaType === 'book' ? (item.formatKind ?? '') : '',
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (preview) {
      setError('This browser preview is read-only. Run the desktop app to update tracking.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      if (item.mediaType === 'movie') {
        await updateMovieTracking({
          mediaItemId: item.id,
          status: status as MovieStatus,
          rating10: parseOptionalNumber(rating) ?? null,
        })
      } else if (item.mediaType === 'tv_show') {
        await updateShowTracking({
          mediaItemId: item.id,
          status: status as ShowStatus,
          rating10: parseOptionalNumber(rating) ?? null,
        })
      } else {
        await updateBookTracking({
          mediaItemId: item.id,
          status: status as BookStatus,
          currentPage: parseOptionalNumber(page) ?? null,
          progressPercent: parseOptionalNumber(percent) ?? null,
          ratingStars: parseOptionalNumber(rating) ?? null,
          formatKind: format === '' ? null : format,
        })
      }
      onSaved()
    } catch (cause) {
      setError(errorMessage(cause))
      setSaving(false)
    }
  }

  return (
    <form className={styles['form-panel']} onSubmit={handleSave}>
      <div className={styles['form-panel-heading']}>
        <span className={styles['manage-title']}>
          {item.title}
          <span className={styles['editor-kind']}>{kindLabel(item)} tracking</span>
        </span>
        <span className={styles['manage-note']}>
          Progress is kept on this device.
        </span>
      </div>

      <div className={styles['form-grid']}>
        <label className={styles['form-field']}>
          <span className={styles['form-label']}>Status</span>
          <select
            className={styles.input}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {(item.mediaType === 'book' ? BOOK_STATUSES : MOVIE_STATUSES).map(
              (option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ),
            )}
          </select>
        </label>

        <label className={styles['form-field']}>
          <span className={styles['form-label']}>
            {item.mediaType === 'book' ? 'Rating (out of 5)' : 'Rating (out of 10)'}
          </span>
          <input
            className={styles.input}
            value={rating}
            onChange={(event) => setRating(event.target.value)}
            type="number"
            inputMode="numeric"
            min={1}
            max={item.mediaType === 'book' ? 5 : 10}
            placeholder="Not rated"
          />
        </label>
      </div>

      {item.mediaType === 'book' ? (
        <>
          <div className={styles['form-grid']}>
            <label className={styles['form-field']}>
              <span className={styles['form-label']}>Current page</span>
              <input
                className={styles.input}
                value={page}
                onChange={(event) => setPage(event.target.value)}
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="Not started"
              />
            </label>

            <label className={styles['form-field']}>
              <span className={styles['form-label']}>Progress (%)</span>
              <input
                className={styles.input}
                value={percent}
                onChange={(event) => setPercent(event.target.value)}
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="0.1"
                placeholder="0"
              />
            </label>
          </div>

          <label className={styles['form-field']}>
            <span className={styles['form-label']}>Reading format</span>
            <select
              className={styles.input}
              value={format}
              onChange={(event) =>
                setFormat(event.target.value as ReadingFormat | '')
              }
            >
              <option value="">Not set</option>
              <option value="physical">Physical</option>
              <option value="digital">Digital</option>
            </select>
          </label>
        </>
      ) : null}

      {item.mediaType === 'movie' ? (
        <p className={styles['form-hint']}>
          Playback position is updated by the player. Status and rating are
          edited here.
        </p>
      ) : null}

      {preview ? (
        <p className={styles['form-hint']}>
          Read-only browser preview. Tracking changes need the desktop runtime.
        </p>
      ) : null}
      {error ? (
        <p className={styles['form-error']} role="alert">
          {error}
        </p>
      ) : null}

      <div className={styles['form-actions']}>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="primary"
          type="submit"
          disabled={saving || preview}
        >
          {saving ? 'Saving…' : 'Save tracking'}
        </Button>
      </div>
    </form>
  )
}
