import { useState } from 'react'
import { PageHeader } from '../components/content/PageHeader'
import { EmptyState } from '../components/content/EmptyState'
import { MediaCard } from '../components/data-display/MediaCard'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/icons/Icon'
import {
  isCinema,
  matchesQuery,
  SAMPLE_LIBRARY,
  type MediaItem,
  type MediaStatus,
} from '../data/sample-library'
import { SCREEN_META, type PageProps } from '../app/navigation'
import dataStyles from '../components/data-display/data-display.module.css'
import styles from './pages.module.css'

type WatchTab = 'watching' | 'up-next' | 'finished' | 'all'

const TABS: Array<{ id: WatchTab; label: string; status?: MediaStatus }> = [
  { id: 'watching', label: 'Watching', status: 'watching' },
  { id: 'up-next', label: 'Up next', status: 'up-next' },
  { id: 'finished', label: 'Finished', status: 'finished' },
  { id: 'all', label: 'All' },
]

function matchesTab(item: MediaItem, tab: WatchTab): boolean {
  if (tab === 'all') return true
  return item.status === tab
}

export function Watchlist({ query, filter, onNavigate }: PageProps) {
  const [tab, setTab] = useState<WatchTab>('watching')

  const cinemaPool = SAMPLE_LIBRARY.filter((item) => {
    if (!isCinema(item)) return false
    if (filter === 'local' && !item.local) return false
    return matchesQuery(item, query)
  })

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

      {items.length > 0 ? (
        <div className={`${dataStyles['media-grid']} ${styles['tab-grid']}`}>
          {items.map((item) => (
            <MediaCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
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
      )}
    </div>
  )
}
