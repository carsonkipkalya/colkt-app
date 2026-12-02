import { PageHeader, SectionHeading } from '../components/content/PageHeader'
import { Shelf } from '../components/content/Shelf'
import { CrateCard } from '../components/content/CrateCard'
import { EmptyState } from '../components/content/EmptyState'
import { Icon } from '../components/icons/Icon'
import { Button } from '../components/ui/Button'
import { KIND_LABEL } from '../data/sample-library'
import { matchesSummaryQuery, summaryMatchesFilter, toCard } from '../data/library-view'
import {
  matchesTrackedQuery,
  trackedKind,
  trackedMatchesFilter,
  trackedToCard,
} from '../data/tracking-view'
import { crateToCard } from '../data/crate-view'
import { useLibrary } from '../hooks/useLibrary'
import { useTracked } from '../hooks/useTracked'
import { useCrates } from '../hooks/useCrates'
import type { TrackedItem } from '../types/tracking'
import type { MediaCardItem } from '../types/media-view'
import { SCREEN_META, type PageProps } from '../app/navigation'
import styles from './pages.module.css'

const RECENTLY_ADDED_LIMIT = 4
const UP_NEXT_LIMIT = 5

function isCinema(item: TrackedItem): boolean {
  return item.mediaType !== 'book'
}

export function Home({ query, filter, onNavigate }: PageProps) {
  const library = useLibrary('', 'added')
  const tracked = useTracked()
  const cratesData = useCrates()
  const cinemaAllowed = filter === 'all' || filter === 'cinema' || filter === 'local'
  const booksAllowed = filter === 'all' || filter === 'books' || filter === 'local'
  const searchActive = query.trim().length > 0

  const trackedVisible = tracked.items.filter(
    (item) =>
      matchesTrackedQuery(item, query) && trackedMatchesFilter(item, filter),
  )

  const watchingItems = trackedVisible.filter(
    (item) => isCinema(item) && item.status === 'watching',
  )
  const readingItems = trackedVisible.filter(
    (item) => item.mediaType === 'book' && item.status === 'reading',
  )
  const upNextWatchingItems = trackedVisible
    .filter((item) => isCinema(item) && item.status === 'want_to_watch')
    .slice(0, UP_NEXT_LIMIT)
  const upNextReadingItems = trackedVisible
    .filter((item) => item.mediaType === 'book' && item.status === 'want_to_read')
    .slice(0, UP_NEXT_LIMIT)

  const watching = watchingItems.map(trackedToCard)
  const reading = readingItems.map(trackedToCard)

  const recentlyAdded: MediaCardItem[] = library.items
    .filter(
      (item) =>
        matchesSummaryQuery(item, query) && summaryMatchesFilter(item, filter),
    )
    .slice(0, RECENTLY_ADDED_LIMIT)
    .map(toCard)

  const needle = query.trim().toLowerCase()
  const crates = cratesData.crates
    .filter(
      (crate) =>
        !needle ||
        crate.name.toLowerCase().includes(needle) ||
        (crate.description ?? '').toLowerCase().includes(needle),
    )
    .slice(0, 3)
    .map(crateToCard)

  const showUpNextWatching = upNextWatchingItems.length > 0 || !searchActive
  const showUpNextReading = upNextReadingItems.length > 0 || !searchActive

  const watchingNow = tracked.items.filter(
    (item) => isCinema(item) && item.status === 'watching',
  ).length
  const readingNow = tracked.items.filter(
    (item) => item.mediaType === 'book' && item.status === 'reading',
  ).length
  const localCount = library.items.filter((item) => item.hasLocalFiles).length
  const films = library.items.filter((item) => item.mediaType === 'movie').length
  const shows = library.items.filter((item) => item.mediaType === 'tv_show').length
  const books = library.items.filter((item) => item.mediaType === 'book').length

  const visibleSections =
    (cinemaAllowed ? watchingItems.length + upNextWatchingItems.length : 0) +
    (booksAllowed ? readingItems.length + upNextReadingItems.length : 0)
  const noMatches =
    searchActive &&
    visibleSections === 0 &&
    recentlyAdded.length === 0 &&
    crates.length === 0

  const preview = library.preview || tracked.preview || cratesData.preview
  const error = library.error ?? tracked.error ?? cratesData.error

  return (
    <div className={styles['page-body']}>
      <PageHeader
        eyebrow={SCREEN_META.home.eyebrow}
        title={SCREEN_META.home.title}
        subtitle={SCREEN_META.home.subtitle}
        actions={
          <Button
            variant="primary"
            iconRight={<Icon name="arrow-right" size={15} />}
            onClick={() => onNavigate('library')}
          >
            Browse library
          </Button>
        }
      />

      <div className={styles['preview-banner']} role="note">
        <span className={styles['preview-dot']} aria-hidden="true" />
        <span>
          {preview
            ? 'Browser preview: library, tracking, and crate data are sample content. Run the desktop app for saved data.'
            : 'Library, tracking, and crates are saved on this device. Local-file scanning is still sample content.'}
        </span>
      </div>

      {error ? (
        <div className={styles['notice-error']} role="alert">
          <div>
            <strong>Some of the home screen could not be loaded.</strong>
            <p>{error.message}</p>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              library.reload()
              tracked.reload()
              cratesData.reload()
            }}
          >
            Try again
          </Button>
        </div>
      ) : null}

      <div className={styles['stat-grid']}>
        <div className={styles['stat-card']}>
          <div className={styles['stat-label']}>In the library</div>
          <div className={styles['stat-value']}>{library.items.length}</div>
          <div className={styles['stat-detail']}>
            {films} films · {shows} shows · {books} books
          </div>
        </div>
        <div className={styles['stat-card']}>
          <div className={styles['stat-label']}>Watching now</div>
          <div className={styles['stat-value']}>{watchingNow}</div>
          <div className={styles['stat-detail']}>Across film and television</div>
        </div>
        <div className={styles['stat-card']}>
          <div className={styles['stat-label']}>Reading now</div>
          <div className={styles['stat-value']}>{readingNow}</div>
          <div className={styles['stat-detail']}>Progress kept page by page</div>
        </div>
        <div className={styles['stat-card']}>
          <div className={styles['stat-label']}>On this device</div>
          <div className={styles['stat-value']}>{localCount}</div>
          <div className={styles['stat-detail']}>Titles with local files</div>
        </div>
      </div>

      {noMatches ? (
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="search"
            title={`Nothing matches “${query.trim()}”`}
            description="Try a different title, or clear the search to see your shelf again."
            action={
              <Button variant="secondary" onClick={() => onNavigate('library')}>
                Open library
              </Button>
            }
          />
        </div>
      ) : null}

      {cinemaAllowed && (watching.length > 0 || !searchActive) ? (
        <Shelf
          title="Continue watching"
          meta={`${watching.length} in progress`}
          items={watching}
          emptyMessage="Nothing part-watched. Your next film is waiting in the watchlist."
          action={
            <Button
              variant="ghost"
              size="sm"
              iconRight={<Icon name="chevron-right" size={14} />}
              onClick={() => onNavigate('watchlist')}
            >
              Watchlist
            </Button>
          }
        />
      ) : null}

      {booksAllowed && (reading.length > 0 || !searchActive) ? (
        <Shelf
          title="Continue reading"
          meta={`${reading.length} in progress`}
          items={reading}
          emptyMessage="No book open right now. The shelf is patient."
          action={
            <Button
              variant="ghost"
              size="sm"
              iconRight={<Icon name="chevron-right" size={14} />}
              onClick={() => onNavigate('reading')}
            >
              Reading
            </Button>
          }
        />
      ) : null}

      {(cinemaAllowed && showUpNextWatching) ||
      (booksAllowed && showUpNextReading) ? (
        <div className={styles.split}>
          {cinemaAllowed && showUpNextWatching ? (
            <div className={styles.panel}>
              <div className={styles['panel-header']}>
                <h3 className={styles['panel-title']}>Up next · Watching</h3>
                <span className={styles['panel-note']}>
                  {upNextWatchingItems.length} queued
                </span>
              </div>
              <UpNextList
                items={upNextWatchingItems}
                empty="The watchlist is clear."
              />
            </div>
          ) : null}
          {booksAllowed && showUpNextReading ? (
            <div className={styles.panel}>
              <div className={styles['panel-header']}>
                <h3 className={styles['panel-title']}>Up next · Reading</h3>
                <span className={styles['panel-note']}>
                  {upNextReadingItems.length} queued
                </span>
              </div>
              <UpNextList
                items={upNextReadingItems}
                empty="No books queued yet."
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {crates.length > 0 ? (
        <>
          <SectionHeading
            title="Your crates"
            meta={`${cratesData.crates.length} collections`}
            action={
              <Button
                variant="ghost"
                size="sm"
                iconRight={<Icon name="chevron-right" size={14} />}
                onClick={() => onNavigate('crates')}
              >
                All crates
              </Button>
            }
          />
          <div className={styles['crate-grid']}>
            {crates.map((crate) => (
              <CrateCard key={crate.id} crate={crate} />
            ))}
          </div>
        </>
      ) : null}

      {recentlyAdded.length > 0 ? (
        <Shelf
          title="Recently added"
          meta={`${recentlyAdded.length} newest`}
          items={recentlyAdded}
          action={
            <Button
              variant="ghost"
              size="sm"
              iconRight={<Icon name="chevron-right" size={14} />}
              onClick={() => onNavigate('library')}
            >
              Library
            </Button>
          }
        />
      ) : null}
    </div>
  )
}

function UpNextList({ items, empty }: { items: TrackedItem[]; empty: string }) {
  if (items.length === 0) {
    return <p className={styles['panel-note']}>{empty}</p>
  }

  return (
    <div className={styles['next-list']}>
      {items.map((item, index) => {
        const card = trackedToCard(item)
        return (
          <div key={item.id} className={styles['next-item']}>
            <span className={styles['next-index']} aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className={styles['next-body']}>
              <span className={styles['next-title']}>{item.title}</span>
              <span className={styles['next-meta']}>
                {KIND_LABEL[trackedKind(item)]}
                {item.releaseYear == null ? '' : ` · ${item.releaseYear}`}
              </span>
            </span>
            <span className={styles['next-chip']}>
              {card.progressLabel ?? KIND_LABEL[trackedKind(item)]}
            </span>
          </div>
        )
      })}
    </div>
  )
}
