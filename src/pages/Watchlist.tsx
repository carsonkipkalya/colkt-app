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

type WatchTab = 'watching' | 'up-next' | 'finished' | 'all'

const TABS: Array<{ id: WatchTab; label: string; status?: MediaStatus }> = [
  { id: 'watching', label: 'Watching', status: 'watching' },
  { id: 'up-next', label: 'Up next', status: 'up-next' },
  { id: 'finished', label: 'Finished', status: 'finished' },
  { id: 'all', label: 'All' },
]

const TAB_STATUS: Record<Exclude<WatchTab, 'all'>, string> = {
  watching: 'watching',
  'up-next': 'want_to_watch',
  finished: 'completed',
}

function matchesTab(item: TrackedItem, tab: WatchTab): boolean {
  if (tab === 'all') return true
  return item.status === TAB_STATUS[tab]
}

export function Watchlist({ query, filter, onNavigate }: PageProps) {
  const tracked = useTracked()
  const [tab, setTab] = useState<WatchTab>('watching')
  const [selected, setSelected] = useState<TrackedItem | null>(null)

  if (filter === 'books') {
    return (
      <div className={styles['page-body']}>
        <PageHeader
          eyebrow={SCREEN_META.watchlist.eyebrow}
          title={SCREEN_META.watchlist.title}
          subtitle={SCREEN_META.watchlist.subtitle}
        />
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="book"
            title="The watchlist is for cinema"
            description="Your active book tracking lives in Reading, where the pages are."
            action={
              <Button variant="primary" onClick={() => onNavigate('reading')}>
                Go to Reading
              </Button>
            }
          />
        </div>
      </div>
    )
  }

  const cinemaPool = tracked.items.filter(
    (item) =>
      item.mediaType !== 'book' &&
      trackedMatchesFilter(item, filter) &&
      matchesTrackedQuery(item, query),
  )

  const counts = TABS.reduce<Record<WatchTab, number>>(
    (result, entry) => {
      result[entry.id] = cinemaPool.filter((item) => matchesTab(item, entry.id)).length
      return result
    },
    { watching: 0, 'up-next': 0, finished: 0, all: 0 },
  )

  const items = cinemaPool.filter((item) => matchesTab(item, tab))
  const searchActive = query.trim().length > 0

  return (
    <div className={styles['page-body']}>
      <PageHeader
        eyebrow={SCREEN_META.watchlist.eyebrow}
        title={SCREEN_META.watchlist.title}
        subtitle={SCREEN_META.watchlist.subtitle}
        actions={
          <Button
            variant="secondary"
            iconRight={<Icon name="arrow-right" size={15} />}
            onClick={() => onNavigate('reading')}
          >
            Reading
          </Button>
        }
      />

      {tracked.preview ? (
        <div className={styles['preview-banner']} role="note">
          <span className={styles['preview-dot']} aria-hidden="true" />
          <span>
            Browser preview: these are sample titles. Launch the desktop app to
            update status, ratings, and progress.
          </span>
        </div>
      ) : null}

      {tracked.error ? (
        <div className={styles['notice-error']} role="alert">
          <div>
            <strong>The watchlist could not be loaded.</strong>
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

      <div className={styles.tabs} role="tablist" aria-label="Watchlist status">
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
        <p className={styles['row-empty']}>Loading your watchlist…</p>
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
            icon={searchActive ? 'search' : 'watchlist'}
            title={
              searchActive
                ? `No ${TABS.find((entry) => entry.id === tab)?.label.toLowerCase()} matches “${query.trim()}”`
                : 'Nothing here on this tab'
            }
            description={
              searchActive
                ? 'Try a different title, or clear the search to see the full watchlist.'
                : tab === 'finished'
                  ? 'Finish something and it will settle here, quietly pleased with itself.'
                  : 'Add a film or show from your library to start tracking it.'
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
