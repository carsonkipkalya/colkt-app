import { useState } from 'react'
import { PageHeader, SectionHeading } from '../components/content/PageHeader'
import { Shelf } from '../components/content/Shelf'
import { EmptyState } from '../components/content/EmptyState'
import { MediaCard } from '../components/data-display/MediaCard'
import { Icon } from '../components/icons/Icon'
import { Button } from '../components/ui/Button'
import type { MediaKind } from '../data/sample-library'
import { summaryKind, toCard } from '../data/library-view'
import { useLibrary } from '../hooks/useLibrary'
import type { MediaItemSummary } from '../types/library'
import type { MediaCardItem } from '../types/media-view'
import { SCREEN_META, type ContentFilter, type PageProps } from '../app/navigation'
import { CreateTitleForm } from './library/CreateTitleForm'
import { TitleEditor } from './library/TitleEditor'
import dataStyles from '../components/data-display/data-display.module.css'
import styles from './pages.module.css'

type RowId = 'books' | 'films' | 'shows'

const ROW_META: Record<
  RowId,
  { label: string; kind: MediaKind; empty: string }
> = {
  books: {
    label: 'Books',
    kind: 'book',
    empty: 'No books match right now. The shelf is waiting for its first story.',
  },
  films: {
    label: 'Films',
    kind: 'movie',
    empty: 'No films match right now. Sunday is still open.',
  },
  shows: {
    label: 'Shows',
    kind: 'show',
    empty: 'No shows match right now. Nothing is mid-season.',
  },
}

const DEFAULT_ORDER: RowId[] = ['books', 'films', 'shows']

function rowAllowed(row: RowId, filter: ContentFilter): boolean {
  if (filter === 'cinema') return row !== 'books'
  if (filter === 'books') return row === 'books'
  return true
}

function itemsForRow(
  row: RowId,
  items: MediaItemSummary[],
  filter: ContentFilter,
): MediaCardItem[] {
  return items
    .filter((item) => {
      if (summaryKind(item) !== ROW_META[row].kind) return false
      if (filter === 'local' && !item.hasLocalFiles) return false
      return true
    })
    .map(toCard)
}

export function Library({ query, filter, onLibraryChanged }: PageProps) {
  const library = useLibrary(query)
  const [order, setOrder] = useState<RowId[]>(DEFAULT_ORDER)
  const [hidden, setHidden] = useState<RowId[]>([])
  const [managing, setManaging] = useState(false)
  const [view, setView] = useState<'shelf' | 'grid'>('shelf')
  const [creating, setCreating] = useState(false)
  const [selected, setSelected] = useState<MediaItemSummary | null>(null)

  const searchActive = query.trim().length > 0

  function moveRow(id: RowId, direction: -1 | 1) {
    setOrder((current) => {
      const index = current.indexOf(id)
      const target = index + direction
      if (index < 0 || target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  function toggleRow(id: RowId) {
    setHidden((current) =>
      current.includes(id) ? current.filter((row) => row !== id) : [...current, id],
    )
  }

  function reportChange() {
    library.reload()
    onLibraryChanged?.()
  }

  const allowedRows = order.filter(
    (row) => rowAllowed(row, filter) && !hidden.includes(row),
  )

  const visibleItems = allowedRows.flatMap((row) =>
    itemsForRow(row, library.items, filter),
  )

  const showEmptyLibrary =
    !library.loading &&
    !library.error &&
    !searchActive &&
    library.items.length === 0

  return (
    <div className={styles['page-body']}>
      <PageHeader
        eyebrow={SCREEN_META.library.eyebrow}
        title={SCREEN_META.library.title}
        subtitle={SCREEN_META.library.subtitle}
        actions={
          <div className={styles['header-actions']}>
            <Button
              variant="primary"
              iconLeft={
                <Icon name={creating ? 'close' : 'plus'} size={15} />
              }
              onClick={() => {
                setCreating((value) => !value)
                setSelected(null)
              }}
            >
              {creating ? 'Cancel' : 'Add title'}
            </Button>
            <Button
              variant={managing ? 'primary' : 'secondary'}
              iconLeft={<Icon name="grid" size={15} />}
              aria-pressed={managing}
              onClick={() => setManaging((value) => !value)}
            >
              {managing ? 'Done' : 'Customise rows'}
            </Button>
          </div>
        }
      />

      {library.preview ? (
        <div className={styles['preview-banner']} role="note">
          <span className={styles['preview-dot']} aria-hidden="true" />
          <span>
            Browser preview: these are sample titles. Launch the desktop app to
            add, edit, or delete library entries.
          </span>
        </div>
      ) : null}

      {creating ? (
        <CreateTitleForm
          preview={library.preview}
          onCancel={() => setCreating(false)}
          onCreated={() => {
            setCreating(false)
            reportChange()
          }}
        />
      ) : null}

      {selected ? (
        <TitleEditor
          key={selected.id}
          summary={selected}
          preview={library.preview}
          onClose={() => setSelected(null)}
          onChanged={() => {
            setSelected(null)
            reportChange()
          }}
        />
      ) : null}

      <div className={styles.toolbar}>
        <div className={styles['toolbar-group']}>
          <span className={styles['toolbar-label']}>Shelf</span>
          <span className={styles['toolbar-note']}>
            {library.loading
              ? 'Loading your library…'
              : `${searchActive ? 'Matching ' : ''}${
                  visibleItems.length
                } ${visibleItems.length === 1 ? 'title' : 'titles'} across ${
                  allowedRows.length
                } ${allowedRows.length === 1 ? 'row' : 'rows'}`}
          </span>
        </div>
        <span className={styles['toolbar-spacer']} />
        <div className={styles['view-toggle']} role="group" aria-label="Layout">
          <button
            type="button"
            className={view === 'shelf' ? styles['view-button-active'] : styles['view-button']}
            aria-label="Shelf layout"
            aria-pressed={view === 'shelf'}
            onClick={() => setView('shelf')}
          >
            <Icon name="list" size={15} />
          </button>
          <button
            type="button"
            className={view === 'grid' ? styles['view-button-active'] : styles['view-button']}
            aria-label="Grid layout"
            aria-pressed={view === 'grid'}
            onClick={() => setView('grid')}
          >
            <Icon name="grid" size={15} />
          </button>
        </div>
      </div>

      {managing ? (
        <div className={styles['manage-panel']}>
          <div className={styles['manage-heading']}>
            <span className={styles['manage-title']}>Arrange your rows</span>
            <span className={styles['manage-note']}>
              Reorder or hide rows. Filters still apply.
            </span>
          </div>
          <div className={styles['manage-rows']}>
            {order.map((row, index) => {
              const isHidden = hidden.includes(row)
              const count = itemsForRow(row, library.items, filter).length
              return (
                <div
                  key={row}
                  className={
                    isHidden
                      ? `${styles['manage-row']} ${styles['row-hidden']}`
                      : styles['manage-row']
                  }
                >
                  <span className={styles['manage-label']}>
                    {ROW_META[row].label}
                    <span className={styles['manage-count']}>{count} titles</span>
                  </span>
                  <div className={styles['manage-actions']}>
                    <button
                      type="button"
                      className={styles['icon-button']}
                      aria-label={`${isHidden ? 'Show' : 'Hide'} ${ROW_META[row].label}`}
                      aria-pressed={!isHidden}
                      onClick={() => toggleRow(row)}
                    >
                      <Icon name={isHidden ? 'close' : 'check'} size={14} />
                    </button>
                    <button
                      type="button"
                      className={styles['icon-button']}
                      aria-label={`Move ${ROW_META[row].label} up`}
                      disabled={index === 0}
                      onClick={() => moveRow(row, -1)}
                    >
                      <Icon name="chevron-up" size={14} />
                    </button>
                    <button
                      type="button"
                      className={styles['icon-button']}
                      aria-label={`Move ${ROW_META[row].label} down`}
                      disabled={index === order.length - 1}
                      onClick={() => moveRow(row, 1)}
                    >
                      <Icon name="chevron-down" size={14} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {library.error ? (
        <div className={styles['notice-error']} role="alert">
          <div>
            <strong>The library could not be loaded.</strong>
            <p>{library.error.message}</p>
          </div>
          <Button variant="secondary" onClick={library.reload}>
            Try again
          </Button>
        </div>
      ) : null}

      {library.loading ? (
        <p className={styles['row-empty']}>Loading your library…</p>
      ) : null}

      {showEmptyLibrary ? (
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="library"
            title="Your library is empty"
            description="Add the first film, show, or book. Colkt will keep the entry even when no local file is linked."
            action={
              <Button
                variant="primary"
                iconLeft={<Icon name="plus" size={15} />}
                onClick={() => setCreating(true)}
              >
                Add title
              </Button>
            }
          />
        </div>
      ) : null}

      {!library.loading && !library.error && !showEmptyLibrary ? (
        allowedRows.length === 0 ? (
          <div className={styles['empty-wrap']}>
            <EmptyState
              icon="library"
              title="Every row is hidden"
              description="Show a row from Customise rows, or clear the current filter."
              action={
                <Button variant="secondary" onClick={() => setManaging(true)}>
                  Customise rows
                </Button>
              }
            />
          </div>
        ) : (
          allowedRows.map((row) => {
            const items = itemsForRow(row, library.items, filter)
            const headingAction = managing ? (
              <span className={styles['manage-actions']}>
                <button
                  type="button"
                  className={styles['icon-button']}
                  aria-label={`Hide ${ROW_META[row].label}`}
                  onClick={() => toggleRow(row)}
                >
                  <Icon name="close" size={14} />
                </button>
              </span>
            ) : undefined

            if (view === 'grid') {
              return (
                <section key={row}>
                  <SectionHeading
                    title={ROW_META[row].label}
                    meta={`${items.length} titles`}
                    action={headingAction}
                  />
                  {items.length > 0 ? (
                    <div className={dataStyles['media-grid']}>
                      {items.map((item) => (
                        <MediaCard
                          key={item.id}
                          item={item}
                          onOpen={(card) => {
                            const summary = library.items.find(
                              (entry) => entry.id === card.id,
                            )
                            if (summary) setSelected(summary)
                          }}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className={styles['row-empty']}>{ROW_META[row].empty}</p>
                  )}
                </section>
              )
            }

            return (
              <Shelf
                key={row}
                title={ROW_META[row].label}
                meta={`${items.length} titles`}
                action={headingAction}
                items={items}
                emptyMessage={ROW_META[row].empty}
                onOpen={(card) => {
                  const summary = library.items.find(
                    (entry) => entry.id === card.id,
                  )
                  if (summary) setSelected(summary)
                }}
              />
            )
          })
        )
      ) : null}

      {searchActive &&
      !library.loading &&
      !library.error &&
      allowedRows.length > 0 &&
      visibleItems.length === 0 ? (
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="search"
            title={`No titles match “${query.trim()}”`}
            description="Try a different name, or clear the search in the top bar."
          />
        </div>
      ) : null}
    </div>
  )
}
