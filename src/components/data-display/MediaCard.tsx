import type { CSSProperties } from 'react'
import { formatRating, KIND_LABEL, type MediaItem } from '../../data/sample-library'
import { Icon } from '../icons/Icon'
import styles from './data-display.module.css'

interface MediaCardProps {
  item: MediaItem
  /** Show the media kind on the poster (defaults to true). */
  showKind?: boolean
}

const KIND_ICON = {
  movie: 'film',
  show: 'tv',
  book: 'book',
} as const

export function MediaCard({ item, showKind = true }: MediaCardProps) {
  const posterStyle = {
    '--poster-a': item.poster[0],
    '--poster-b': item.poster[1],
  } as CSSProperties

  const rating = formatRating(item)
  const initial = item.title.charAt(0).toUpperCase()

  return (
    <article className={styles['media-card']}>
      <div className={styles['media-poster']} style={posterStyle}>
        <span className={styles['media-poster-initial']} aria-hidden="true">
          {initial}
        </span>

        {showKind ? (
          <span className={styles['media-poster-kind']}>{KIND_LABEL[item.kind]}</span>
        ) : null}

        <span
          className={
            item.local
              ? styles['media-poster-local']
              : `${styles['media-poster-local']} ${styles['media-poster-local--remote']}`
          }
          title={item.local ? 'Available locally' : 'Not stored locally'}
        >
          <Icon name={item.local ? 'local' : KIND_ICON[item.kind]} size={13} />
        </span>

        <span className={styles['media-poster-slats']} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      </div>

      <div className={styles['media-info']}>
        <h3 className={styles['media-title']}>{item.title}</h3>
        <p className={styles['media-meta']}>
          {item.creator} · {item.year}
        </p>

        {item.progress != null ? (
          <div
            className={styles['media-progress']}
            role="progressbar"
            aria-label={`${item.title} progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(item.progress * 100)}
          >
            <span
              className={styles['media-progress-fill']}
              style={{ width: `${Math.round(item.progress * 100)}%` }}
            />
          </div>
        ) : null}

        <div className={styles['media-footer']}>
          <span className={styles['media-progress-label']}>
            {item.progressLabel ??
              (item.status === 'finished' ? 'Finished' : item.status === 'reading' ? 'Reading' : 'Up next')}
          </span>
          {rating ? (
            <span className={styles['media-rating']}>
              <Icon name="star" size={11} />
              {rating}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
}
