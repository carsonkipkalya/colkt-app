import { useEffect, useRef, useState } from 'react'
import { AppSidebar } from '../components/AppSidebar'
import { AppHeader } from '../components/AppHeader'
import { Home } from '../pages/Home'
import { Library } from '../pages/Library'
import { Crates } from '../pages/Crates'
import { Watchlist } from '../pages/Watchlist'
import { Reading } from '../pages/Reading'
import { LocalMedia } from '../pages/LocalMedia'
import { Settings } from '../pages/Settings'
import { useLibraryCount } from '../hooks/useLibrary'
import { useLocalResources } from '../hooks/useLocalResources'
import { formatBytes, totalResourceBytes } from '../data/local-resources-view'
import { watchSystemTheme } from '../services/theme'
import {
  SCREEN_META,
  type ContentFilter,
  type Screen,
} from '../app/navigation'
import styles from './AppLayout.module.css'

export function AppLayout() {
  const [screen, setScreen] = useState<Screen>('home')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ContentFilter>('all')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [libraryRevision, setLibraryRevision] = useState(0)
  const libraryCount = useLibraryCount(libraryRevision)
  const localResources = useLocalResources()
  const localLabel = formatBytes(totalResourceBytes(localResources.items))
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const meta = SCREEN_META[screen]
    document.title = `${meta.title} · Colkt`
    mainRef.current?.scrollTo({ top: 0 })
  }, [screen])

  useEffect(() => watchSystemTheme(), [])

  useEffect(() => {
    if (!sidebarOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sidebarOpen])

  function navigate(next: Screen) {
    setScreen(next)
    setSidebarOpen(false)
  }

  function renderScreen() {
    const pageProps = {
      query,
      filter,
      onNavigate: navigate,
      onLibraryChanged: () =>
        setLibraryRevision((revision) => revision + 1),
    }
    switch (screen) {
      case 'home':
        return <Home {...pageProps} />
      case 'library':
        return <Library {...pageProps} />
      case 'crates':
        return <Crates {...pageProps} />
      case 'watchlist':
        return <Watchlist {...pageProps} />
      case 'reading':
        return <Reading {...pageProps} />
      case 'local':
        return <LocalMedia {...pageProps} />
      case 'settings':
        return <Settings {...pageProps} />
    }
  }

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main-content">
        Skip to content
      </a>

      <AppSidebar
        current={screen}
        onSelect={navigate}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        itemCount={libraryCount}
        localLabel={localLabel}
      />

      {sidebarOpen ? (
        <button
          type="button"
          className={styles.overlay}
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <div className={styles.main}>
        <AppHeader
          query={query}
          onQueryChange={setQuery}
          filter={filter}
          onFilterChange={setFilter}
          onMenuToggle={() => setSidebarOpen(true)}
          onOpenSettings={() => navigate('settings')}
          itemCount={libraryCount}
        />

        <main
          id="main-content"
          ref={mainRef}
          className={styles.content}
          tabIndex={-1}
        >
          <div className={styles.inner}>{renderScreen()}</div>
        </main>
      </div>
    </div>
  )
}
