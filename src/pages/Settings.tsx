import { useState } from 'react'
import { PageHeader } from '../components/content/PageHeader'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/icons/Icon'
import {
  applyTheme,
  persistTheme,
  readStoredTheme,
  type Theme,
} from '../services/theme'
import { SCREEN_META, type PageProps } from '../app/navigation'
import styles from './pages.module.css'

const THEMES: Array<{ id: Theme; label: string }> = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'system', label: 'System' },
]

const SWATCHES = [
  { name: 'Lime', value: '#C6F432' },
  { name: 'Coral', value: '#FF6B4A' },
  { name: 'Mint', value: '#7CE0C3' },
]

function includes(haystack: string, query: string): boolean {
  const needle = query.trim().toLowerCase()
  return !needle || haystack.toLowerCase().includes(needle)
}

export function Settings({ query }: PageProps) {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme())

  function changeTheme(next: Theme) {
    setTheme(next)
    applyTheme(next)
    persistTheme(next)
  }

  const showAppearance = includes('appearance theme accent dark light system colour', query)
  const showSecurity = includes('security passcode lock privacy attempts', query)
  const showVault = includes('library vault storage database backup files', query)
  const showAbout = includes('about version platform engines license', query)

  return (
    <div className={styles['page-body']}>
      <PageHeader
        eyebrow={SCREEN_META.settings.eyebrow}
        title={SCREEN_META.settings.title}
        subtitle={SCREEN_META.settings.subtitle}
      />

      <div className={styles['settings-grid']}>
        {showAppearance ? (
          <section className={styles['settings-card']}>
            <h2 className={styles['settings-card-title']}>Appearance</h2>
            <p className={styles['settings-card-description']}>
              Colkt is dark by default. Choose what feels right for the room.
            </p>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Theme</span>
                <span className={styles['settings-row-note']}>
                  Applies to the whole application.
                </span>
              </div>
              <div className={styles['theme-toggle']} role="group" aria-label="Theme">
                {THEMES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={
                      theme === option.id
                        ? styles['theme-option-active']
                        : styles['theme-option']
                    }
                    aria-pressed={theme === option.id}
                    onClick={() => changeTheme(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Accent</span>
                <span className={styles['settings-row-note']}>
                  Lime leads. Coral signs, mint cools.
                </span>
              </div>
              <span className={styles.swatches}>
                {SWATCHES.map((swatch) => (
                  <span
                    key={swatch.name}
                    className={styles.swatch}
                    style={{ background: swatch.value }}
                    title={swatch.name}
                  />
                ))}
              </span>
            </div>
          </section>
        ) : null}

        {showSecurity ? (
          <section className={styles['settings-card']}>
            <h2 className={styles['settings-card-title']}>Security</h2>
            <p className={styles['settings-card-description']}>
              The passcode guards access to Colkt. It does not encrypt the database.
            </p>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>App passcode</span>
                <span className={styles['settings-row-note']}>
                  Salted hash · Argon2id
                </span>
              </div>
              <Button variant="secondary" size="sm" disabled title="Passcode setup is not wired up yet.">
                Set passcode
              </Button>
            </div>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Auto-lock</span>
                <span className={styles['settings-row-note']}>
                  Lock after a quiet spell.
                </span>
              </div>
              <span className={styles['settings-value']}>After 5 minutes</span>
            </div>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Passcode attempts</span>
                <span className={styles['settings-row-note']}>
                  Throttling slows repeated guesses.
                </span>
              </div>
              <span className={styles['settings-value']}>Throttled after 5</span>
            </div>
          </section>
        ) : null}

        {showVault ? (
          <section className={styles['settings-card']}>
            <h2 className={styles['settings-card-title']}>Library &amp; vault</h2>
            <p className={styles['settings-card-description']}>
              Your catalogue lives in a local SQLite database. Original media is
              never moved or changed.
            </p>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Vault location</span>
                <span className={styles['settings-row-note']}>
                  Managed by Colkt on this device.
                </span>
              </div>
              <span className={styles['settings-value']}>Local app data</span>
            </div>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Backups</span>
                <span className={styles['settings-row-note']}>
                  Consistent SQLite snapshots, including WAL state.
                </span>
              </div>
              <Button variant="secondary" size="sm" disabled title="Backup arrives with library storage.">
                Back up now
              </Button>
            </div>

            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Database</span>
                <span className={styles['settings-row-note']}>
                  SQLite · WAL · foreign keys enforced
                </span>
              </div>
              <span className={styles['settings-value']}>SQLite</span>
            </div>
          </section>
        ) : null}

        {showAbout ? (
          <section className={styles['settings-card']}>
            <h2 className={styles['settings-card-title']}>About Colkt</h2>
            <p className={styles['settings-card-description']}>
              A private, offline-first home for the things you watch and read.
            </p>

            <div className={styles['settings-row']}>
              <span className={styles['settings-row-title']}>Version</span>
              <span className={styles['settings-value']}>0.1.0 · preview</span>
            </div>
            <div className={styles['settings-row']}>
              <span className={styles['settings-row-title']}>Desktop</span>
              <span className={styles['settings-value']}>Linux · Tauri 2</span>
            </div>
            <div className={styles['settings-row']}>
              <span className={styles['settings-row-title']}>Mobile</span>
              <span className={styles['settings-value']}>Android · Tauri 2</span>
            </div>
            <div className={styles['settings-row']}>
              <span className={styles['settings-row-title']}>Media engines</span>
              <span className={styles['settings-value']}>Provisional</span>
            </div>
          </section>
        ) : null}

        {showVault || showAbout ? (
          <section className={`${styles['settings-card']} ${styles['settings-card-wide']}`}>
            <h2 className={styles['settings-card-title']}>This preview build</h2>
            <p className={styles['settings-card-description']}>
              The interface is complete enough to use; the data layer is next.
            </p>
            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Working today</span>
                <span className={styles['settings-row-note']}>
                  Navigation, search, media filters, row customisation, crate
                  creation, tracking views, and theme switching.
                </span>
              </div>
              <Icon name="check" size={16} />
            </div>
            <div className={styles['settings-row']}>
              <div className={styles['settings-row-text']}>
                <span className={styles['settings-row-title']}>Arriving next</span>
                <span className={styles['settings-row-note']}>
                  Persistent library storage, local file scanning, playback, and
                  the EPUB/PDF readers.
                </span>
              </div>
              <Icon name="clock" size={16} />
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
