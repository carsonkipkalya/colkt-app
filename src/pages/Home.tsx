import { PageHeader, SectionHeading } from '../components/content/PageHeader'
import { Shelf } from '../components/content/Shelf'
import { CrateCard } from '../components/content/CrateCard'
import { EmptyState } from '../components/content/EmptyState'
import { Icon } from '../components/icons/Icon'
import { Button } from '../components/ui/Button'
import {
  isCinema,
  KIND_LABEL,
  matchesQuery,
  SAMPLE_CRATES,
  SAMPLE_LIBRARY,
  type MediaItem,
} from '../data/sample-library'
import { matchesSummaryQuery, summaryMatchesFilter, toCard } from '../data/library-view'
import { useLibrary } from '../hooks/useLibrary'
import { SCREEN_META, type ContentFilter, type PageProps } from '../app/navigation'
import styles from './pages.module.css'

function visible(items: MediaItem[], query: string, filter: ContentFilter): MediaItem[] {
  return items.filter((item) => {
    if (!matchesQuery(item, query)) return false
    if (filter === 'cinema') return isCinema(item)
    if (filter === 'books') return item.kind === 'book'
    if (filter === 'local') return item.local
    return true
  })
}

const RECENTLY_ADDED_LIMIT = 4

export function Home({ query, filter, onNavigate }: PageProps) {
  const library = useLibrary('', 'added')
  const cinemaAllowed = filter === 'all' || filter === 'cinema' || filter === 'local'
  const booksAllowed = filter === 'all' || filter === 'books' || filter === 'local'
  const searchActive = query.trim().length > 0

  const watching = visible(
    SAMPLE_LIBRARY.filter((item) => isCinema(item) && item.status === 'watching'),
    query,
    filter,
  )
  const reading = visible(
    SAMPLE_LIBRARY.filter((item) => item.kind === 'book' && item.status === 'reading'),
    query,
    filter,
  )
  const upNextWatching = visible(
    SAMPLE_LIBRARY.filter((item) => isCinema(item) && item.status === 'up-next'),
    query,
    filter,
  ).slice(0, 5)
  const upNextReading = visible(
    SAMPLE_LIBRARY.filter((item) => item.kind === 'book' && item.status === 'up-next'),
    query,
    filter,
  ).slice(0, 5)
  const recentlyAdded = library.items
    .filter(
      (item) =>
        matchesSummaryQuery(item, query) && summaryMatchesFilter(item, filter),
    )
    .slice(0, RECENTLY_ADDED_LIMIT)
    .map(toCard)
  const crates = SAMPLE_CRATES.filter((crate) => {
    const needle = query.trim().toLowerCase()
    return !needle || crate.name.toLowerCase().includes(needle)
  }).slice(0, 3)

  const showUpNextWatching = upNextWatching.length > 0 || !searchActive
  const showUpNextReading = upNextReading.length > 0 || !searchActive

  const watchingNow = SAMPLE_LIBRARY.filter(
    (item) => isCinema(item) && item.status === 'watching',
  ).length
  const readingNow = SAMPLE_LIBRARY.filter(
    (item) => item.kind === 'book' && item.status === 'reading',
  ).length
  const localCount = library.items.filter((item) => item.hasLocalFiles).length
  const films = library.items.filter((item) => item.mediaType === 'movie').length
  const shows = library.items.filter((item) => item.mediaType === 'tv_show').length
  const books = library.items.filter((item) => item.mediaType === 'book').length

  const visibleSections =
    (cinemaAllowed ? watching.length + upNextWatching.length : 0) +
    (booksAllowed ? reading.length + upNextReading.length : 0)
  const noMatches =
    searchActive && visibleSections === 0 && recentlyAdded.length === 0 && crates.length === 0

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
          {library.preview
            ? 'Browser preview: library entries are sample titles. Run the desktop app to add, edit, or delete them.'
            : 'Library entries are saved on this device. Tracking, crates, and local-file data are still sample previews.'}
        </span>
      </div>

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
                <span className={styles['panel-note']}>{upNextWatching.length} queued</span>
              </div>
              <UpNextList items={upNextWatching} empty="The watchlist is clear." />
            </div>
          ) : null}
          {booksAllowed && showUpNextReading ? (
            <div className={styles.panel}>
              <div className={styles['panel-header']}>
                <h3 className={styles['panel-title']}>Up next · Reading</h3>
                <span className={styles['panel-note']}>{upNextReading.length} queued</span>
              </div>
              <UpNextList items={upNextReading} empty="No books queued yet." />
            </div>
          ) : null}
        </div>
      ) : null}

      {crates.length > 0 ? (
        <>
          <SectionHeading
            title="Your crates"
            meta={`${SAMPLE_CRATES.length} collections`}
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

function UpNextList({ items, empty }: { items: MediaItem[]; empty: string }) {
  if (items.length === 0) {
    return <p className={styles['panel-note']}>{empty}</p>
  }

  return (
    <div className={styles['next-list']}>
      {items.map((item, index) => (
        <div key={item.id} className={styles['next-item']}>
          <span className={styles['next-index']} aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className={styles['next-body']}>
            <span className={styles['next-title']}>{item.title}</span>
            <span className={styles['next-meta']}>
              {item.creator} · {item.year}
            </span>
          </span>
          <span className={styles['next-chip']}>
            {item.progressLabel ?? KIND_LABEL[item.kind]}
          </span>
        </div>
      ))}
    </div>
  )
}
