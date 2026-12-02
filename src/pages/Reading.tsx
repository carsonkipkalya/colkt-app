import { useState } from 'react'
import { PageHeader } from '../components/content/PageHeader'
import { EmptyState } from '../components/content/EmptyState'
import { MediaCard } from '../components/data-display/MediaCard'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/icons/Icon'
import {
  matchesTrackedQuery,
  trackedMatchesFilter,
  trackedToCard,
} from '../data/tracking-view'
import { useTracked } from '../hooks/useTracked'
import type { MediaStatus } from '../types/media-view'
import type { TrackedItem } from '../types/tracking'
import { SCREEN_META, type PageProps } from '../app/navigation'
import { TrackingEditor } from './tracking/TrackingEditor'
import dataStyles from '../components/data-display/data-display.module.css'
import styles from './pages.module.css'

type ReadTab = 'reading' | 'up-next' | 'finished' | 'all'

const TABS: Array<{ id: ReadTab; label: string; status?: MediaStatus }> = [
  { id: 'reading', label: 'Reading', status: 'reading' },
  { id: 'up-next', label: 'Up next', status: 'up-next' },
  { id: 'finished', label: 'Finished', status: 'finished' },
  { id: 'all', label: 'All' },
]

const TAB_STATUS: Record<Exclude<ReadTab, 'all'>, string> = {
  reading: 'reading',
  'up-next': 'want_to_read',
  finished: 'completed',
}

function matchesTab(item: TrackedItem, tab: ReadTab): boolean {
  if (tab === 'all') return true
  return item.status === TAB_STATUS[tab]
}

export function Reading({ query, filter, onNavigate }: PageProps) {
  const tracked = useTracked()
  const [tab, setTab] = useState<ReadTab>('reading')
  const [selected, setSelected] = useState<TrackedItem | null>(null)

  if (filter === 'cinema') {
    return (
      <div className={styles['page-body']}>
        <PageHeader
          eyebrow={SCREEN_META.reading.eyebrow}
          title={SCREEN_META.reading.title}
          subtitle={SCREEN_META.reading.subtitle}
        />
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="watchlist"
            title="Reading is for books"
            description="Films and shows are tracked in the watchlist, where the credits roll."
            action={
              <Button variant="primary" onClick={() => onNavigate('watchlist')}>
                Go to Watchlist
              </Button>
            }
          />
        </div>
      </div>
    )
  }

  const bookPool = tracked.items.filter(
    (item) =>
      item.mediaType === 'book' &&
      trackedMatchesFilter(item, filter) &&
      matchesTrackedQuery(item, query),
  )

  const counts = TABS.reduce<Record<ReadTab, number>>(
    (result, entry) => {
      result[entry.id] = bookPool.filter((item) => matchesTab(item, entry.id)).length
      return result
    },
    { reading: 0, 'up-next': 0, finished: 0, all: 0 },
  )

  const items = bookPool.filter((item) => matchesTab(item, tab))
  const searchActive = query.trim().length > 0

  const readingNow = counts.reading
  const finished = counts.finished

  return (
    <div className={styles['page-body']}>
      <PageHeader
        eyebrow={SCREEN_META.reading.eyebrow}
        title={SCREEN_META.reading.title}
        subtitle={SCREEN_META.reading.subtitle}
        actions={
          <Button
            variant="secondary"
            iconRight={<Icon name="arrow-right" size={15} />}
            onClick={() => onNavigate('watchlist')}
          >
            Watchlist
          </Button>
        }
      />

      {tracked.preview ? (
        <div className={styles['preview-banner']} role="note">
          <span className={styles['preview-dot']} aria-hidden="true" />
          <span>
            Browser preview: these are sample books. Launch the desktop app to
            update status, pages, and ratings.
          </span>
        </div>
      ) : null}

      {tracked.error ? (
        <div className={styles['notice-error']} role="alert">
          <div>
            <strong>Reading progress could not be loaded.</strong>
            <p>{tracked.error.message}</p>
          </div>
          <Button variant="secondary" onClick={tracked.reload}>
            Try again
          </Button>
        </div>
      ) : null}

      {selected ? (
        <TrackingEditor
          key={selected.id}
          item={selected}
          preview={tracked.preview}
          onClose={() => setSelected(null)}
          onSaved={() => {
            setSelected(null)
            tracked.reload()
          }}
        />
      ) : null}

      <div className={styles['reading-note']}>
        <span className={styles['reading-note-item']}>
          <strong>{readingNow}</strong> open {readingNow === 1 ? 'book' : 'books'}
        </span>
        <span className={styles['reading-note-divider']} aria-hidden="true" />
        <span className={styles['reading-note-item']}>
          <strong>{finished}</strong> finished
        </span>
        <span className={styles['reading-note-divider']} aria-hidden="true" />
        <span className={styles['reading-note-item']}>
          <strong>{counts['up-next']}</strong> waiting
        </span>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Reading status">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            className={tab === entry.id ? styles['tab-active'] : styles.tab}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
            <span className={styles['tab-count']}>{counts[entry.id]}</span>
          </button>
        ))}
      </div>

      {tracked.loading ? (
        <p className={styles['row-empty']}>Loading your reading…</p>
      ) : null}

      {!tracked.loading && items.length > 0 ? (
        <div className={`${dataStyles['media-grid']} ${styles['tab-grid']}`}>
          {items.map((item) => (
            <MediaCard
              key={item.id}
              item={trackedToCard(item)}
              onOpen={() => setSelected(item)}
            />
          ))}
        </div>
      ) : null}

      {!tracked.loading && items.length === 0 ? (
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon={searchActive ? 'search' : 'book'}
            title={
              searchActive
                ? `No ${TABS.find((entry) => entry.id === tab)?.label.toLowerCase()} matches “${query.trim()}”`
                : 'This shelf is waiting for its first story'
            }
            description={
              searchActive
                ? 'Try a different title, or clear the search to see every book.'
                : tab === 'reading'
                  ? 'Open a book and Colkt will keep the page warm for you.'
                  : 'Add a book to the library to start tracking it.'
            }
            action={
              searchActive ? undefined : (
                <Button variant="secondary" onClick={() => onNavigate('library')}>
                  Open library
                </Button>
              )
            }
          />
        </div>
      ) : null}
    </div>
  )
}
