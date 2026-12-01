import { useEffect, useRef } from 'react'
import { Icon } from './icons/Icon'
import { CONTENT_FILTERS, type ContentFilter } from '../app/navigation'
import styles from './AppHeader.module.css'

interface AppHeaderProps {
  query: string
  onQueryChange: (value: string) => void
  filter: ContentFilter
  onFilterChange: (filter: ContentFilter) => void
  onMenuToggle: () => void
  onOpenSettings: () => void
  itemCount?: number
}

export function AppHeader({
  query,
  onQueryChange,
  filter,
  onFilterChange,
  onMenuToggle,
  onOpenSettings,
  itemCount = 0,
}: AppHeaderProps) {
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isPalette =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'
      if (isPalette) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className={styles.topbar}>
      <button
        type="button"
        className={styles['menu-button']}
        onClick={onMenuToggle}
        aria-label="Open navigation"
      >
        <Icon name="list" size={20} />
      </button>

      <div className={styles.search}>
        <Icon name="search" size={16} className={styles['search-icon']} />
        <input
          ref={searchRef}
          type="search"
          className={styles['search-input']}
          placeholder="Search films, shows, books, crates…"
          aria-label="Search library"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        {query ? (
          <button
            type="button"
            className={styles.clear}
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
          >
            <Icon name="close" size={13} />
          </button>
        ) : (
          <kbd className={styles.kbd}>⌘K</kbd>
        )}
      </div>

      <nav className={styles.filters} aria-label="Content filters">
        {CONTENT_FILTERS.map((option) => {
          const active = filter === option.id
          return (
            <button
              key={option.id}
              type="button"
              className={active ? styles['filter-active'] : styles.filter}
              aria-pressed={active}
              onClick={() => onFilterChange(option.id)}
            >
              {option.label}
            </button>
          )
        })}
      </nav>

      <div className={styles.right}>
        <span className={styles.sync}>
          <span className={styles['sync-dot']} />
          Indexed · {itemCount}
        </span>
        <button
          type="button"
          className={styles.avatar}
          aria-label="Open settings"
          onClick={onOpenSettings}
        >
          C
        </button>
      </div>
    </header>
  )
}
