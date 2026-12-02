import { useState, type FormEvent } from 'react'
import { PageHeader } from '../components/content/PageHeader'
import { EmptyState } from '../components/content/EmptyState'
import { Icon } from '../components/icons/Icon'
import { Button } from '../components/ui/Button'
import { LAST_SCAN } from '../data/sample-library'
import {
  formatBytes,
  resourceName,
  resourceStatus,
  resourceType,
  type LocalStatus,
} from '../data/local-resources-view'
import { useLibrary } from '../hooks/useLibrary'
import { useLocalResources } from '../hooks/useLocalResources'
import { linkLocalResource, unlinkLocalResource } from '../services/local-resources'
import type {
  LocalResource,
  LocalResourceLink,
  ResourceLinkKind,
} from '../types/local-resources'
import { errorMessage } from './library/form-utils'
import {
  SCREEN_META,
  type ContentFilter,
  type PageProps,
} from '../app/navigation'
import styles from './pages.module.css'

const STATUS_LABEL: Record<LocalStatus, string> = {
  linked: 'Linked',
  unmatched: 'Needs review',
  missing: 'Missing',
}

const LINK_KIND_OPTIONS: Array<{ value: ResourceLinkKind; label: string }> = [
  { value: 'primary', label: 'Primary file' },
  { value: 'additional', label: 'Additional file' },
  { value: 'subtitle', label: 'Subtitle track' },
]

const LINK_KIND_LABEL: Record<ResourceLinkKind, string> = {
  primary: 'Primary',
  additional: 'Additional',
  subtitle: 'Subtitle',
}

function matchesFilter(resource: LocalResource, filter: ContentFilter): boolean {
  if (filter === 'all' || filter === 'local') return true
  const types = resource.links.map((link) => link.mediaType)
  if (filter === 'books') return types.includes('book')
  return types.some((type) => type !== 'book')
}

function matchesQuery(resource: LocalResource, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  if (resourceName(resource).toLowerCase().includes(needle)) return true
  return resource.links.some((link) => link.mediaTitle.toLowerCase().includes(needle))
}

function linkLabel(link: LocalResourceLink): string {
  const base = `${LINK_KIND_LABEL[link.kind]} · ${link.mediaTitle}`
  return link.subtitleLanguage ? `${base} (${link.subtitleLanguage})` : base
}

export function LocalMedia({ query, filter, onNavigate }: PageProps) {
  const local = useLocalResources()
  const library = useLibrary('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mediaItemId, setMediaItemId] = useState('')
  const [kind, setKind] = useState<ResourceLinkKind>('primary')
  const [language, setLanguage] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const files = local.items.filter(
    (resource) =>
      matchesFilter(resource, filter) && matchesQuery(resource, query),
  )
  const linked = local.items.filter(
    (resource) => resource.available && resource.links.length > 0,
  ).length
  const review = local.items.filter(
    (resource) => resource.available && resource.links.length === 0,
  ).length
  const missing = local.items.filter((resource) => !resource.available).length

  let totalBytes = 0
  let cinemaBytes = 0
  let bookBytes = 0
  let otherBytes = 0
  for (const resource of local.items) {
    const size = resource.sizeBytes ?? 0
    totalBytes += size
    if (resource.links.length === 0) {
      otherBytes += size
    } else if (resource.links.every((link) => link.mediaType === 'book')) {
      bookBytes += size
    } else if (resource.links.every((link) => link.mediaType !== 'book')) {
      cinemaBytes += size
    } else {
      otherBytes += size
    }
  }
  const percent = (value: number) =>
    totalBytes === 0 ? 0 : Math.round((value / totalBytes) * 100)

  const selected = local.items.find((resource) => resource.id === selectedId) ?? null
  const availableTitles = library.items.filter(
    (item) =>
      !selected?.links.some(
        (link) => link.mediaItemId === item.id && link.kind === kind,
      ),
  )

  function openResource(resource: LocalResource) {
    setSelectedId(resource.id)
    setMediaItemId('')
    setKind('primary')
    setLanguage('')
    setActionError(null)
  }

  function closePanel() {
    setSelectedId(null)
    setMediaItemId('')
    setLanguage('')
    setActionError(null)
  }

  async function handleLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || !mediaItemId) return
    if (local.preview) {
      setActionError('Linking is read-only in the browser preview.')
      return
    }

    setBusy(true)
    setActionError(null)
    try {
      await linkLocalResource({
        resourceId: selected.id,
        mediaItemId,
        kind,
        subtitleLanguage: kind === 'subtitle' ? language.trim() || null : null,
      })
      setMediaItemId('')
      setLanguage('')
      local.reload()
      library.reload()
    } catch (cause) {
      setActionError(errorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  async function handleUnlink(link: LocalResourceLink) {
    if (!selected) return
    if (local.preview) {
      setActionError('Unlinking is read-only in the browser preview.')
      return
    }

    setBusy(true)
    setActionError(null)
    try {
      await unlinkLocalResource({
        resourceId: selected.id,
        mediaItemId: link.mediaItemId,
        kind: link.kind,
      })
      local.reload()
      library.reload()
    } catch (cause) {
      setActionError(errorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles['page-body']}>
      <PageHeader
        eyebrow={SCREEN_META.local.eyebrow}
        title={SCREEN_META.local.title}
        subtitle={SCREEN_META.local.subtitle}
        actions={
          <Button
            variant="primary"
            iconLeft={<Icon name="refresh" size={15} />}
            disabled
            title="Folder scanning needs validated platform file access before it can be enabled."
          >
            Scan folder
          </Button>
        }
      />

      <div className={styles['preview-banner']} role="note">
        <span className={styles['preview-dot']} aria-hidden="true" />
        <span>
          {local.preview
            ? 'Browser preview: these are sample files. Run the desktop app to read indexed local files.'
            : 'Links are saved on this device. Folder scanning is not enabled yet, so new files must be indexed by a validated platform adapter.'}
        </span>
      </div>

      {local.error ? (
        <div className={styles['notice-error']} role="alert">
          <div>
            <strong>Local files could not be loaded.</strong>
            <p>{local.error.message}</p>
          </div>
          <Button variant="secondary" onClick={local.reload}>
            Try again
          </Button>
        </div>
      ) : null}

      <section className={styles.storage} aria-label="Vault storage">
        <div>
          <div className={styles['storage-value']}>{formatBytes(totalBytes)}</div>
          <p className={styles['storage-note']}>
            Indexed on this device. Original files stay exactly where they are.
          </p>
          <div className={styles['storage-bar']} role="img" aria-label="Storage split by media type">
            <span
              className={`${styles['storage-fill']} ${styles['storage-fill--cinema']}`}
              style={{ width: `${percent(cinemaBytes)}%` }}
            />
            <span
              className={`${styles['storage-fill']} ${styles['storage-fill--books']}`}
              style={{ width: `${percent(bookBytes)}%` }}
            />
            <span
              className={`${styles['storage-fill']} ${styles['storage-fill--other']}`}
              style={{ width: `${percent(otherBytes)}%` }}
            />
          </div>
          <div className={styles['storage-legend']}>
            <span className={styles['legend-item']}>
              <span className={`${styles['legend-dot']} ${styles['legend-dot--cinema']}`} />
              Cinema · {formatBytes(cinemaBytes)}
            </span>
            <span className={styles['legend-item']}>
              <span className={`${styles['legend-dot']} ${styles['legend-dot--books']}`} />
              Books · {formatBytes(bookBytes)}
            </span>
            <span className={styles['legend-item']}>
              <span className={`${styles['legend-dot']} ${styles['legend-dot--other']}`} />
              Other · {formatBytes(otherBytes)}
            </span>
          </div>
        </div>

        <div className={styles['storage-side']}>
          <div className={styles['storage-stat']}>
            <div className={styles['storage-stat-value']}>{local.total}</div>
            <div className={styles['storage-stat-label']}>Files indexed</div>
          </div>
          <div className={styles['storage-stat']}>
            <div className={styles['storage-stat-value']}>{linked}</div>
            <div className={styles['storage-stat-label']}>Linked</div>
          </div>
          <div className={styles['storage-stat']}>
            <div className={styles['storage-stat-value']}>{review}</div>
            <div className={styles['storage-stat-label']}>Needs review</div>
          </div>
          <div className={styles['storage-stat']}>
            <div className={styles['storage-stat-value']}>{missing}</div>
            <div className={styles['storage-stat-label']}>Missing</div>
          </div>
        </div>
      </section>

      <div className={styles.toolbar}>
        <div className={styles['toolbar-group']}>
          <span className={styles['toolbar-label']}>
            {local.preview ? 'Last scan' : 'Local index'}
          </span>
          <span className={styles['toolbar-note']}>
            {local.preview ? LAST_SCAN : 'Links only · scanning not enabled'}
          </span>
        </div>
        <span className={styles['toolbar-spacer']} />
        <span className={styles['toolbar-note']}>
          {files.length} of {local.total} files
        </span>
      </div>

      {selected ? (
        <section className={styles['local-panel']}>
          <div className={styles['form-panel-heading']}>
            <span className={styles['manage-title']}>
              {resourceName(selected)}
              <span className={styles['editor-kind']}>{resourceType(selected)}</span>
            </span>
            <Button variant="ghost" onClick={closePanel}>
              Close
            </Button>
          </div>
          <p className={styles['manage-note']}>
            Links connect this file to a library title. Removing a link never
            deletes the file or the title.
          </p>

          {selected.links.length > 0 ? (
            <div className={styles['manage-rows']}>
              {selected.links.map((link) => (
                <div key={link.id} className={styles['manage-row']}>
                  <span className={styles['manage-label']}>{linkLabel(link)}</span>
                  <button
                    type="button"
                    className={styles['icon-button']}
                    aria-label={`Unlink ${link.mediaTitle}`}
                    disabled={busy || local.preview}
                    onClick={() => handleUnlink(link)}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles['row-empty']}>
              This file is not linked to a library title yet.
            </p>
          )}

          <form className={styles['link-form']} onSubmit={handleLink}>
            <label className={styles['form-field']}>
              <span className={styles['form-label']}>Library title</span>
              <select
                className={styles.input}
                value={mediaItemId}
                onChange={(event) => setMediaItemId(event.target.value)}
              >
                <option value="">Choose a title…</option>
                {availableTitles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles['form-field']}>
              <span className={styles['form-label']}>Link kind</span>
              <select
                className={styles.input}
                value={kind}
                onChange={(event) => {
                  setKind(event.target.value as ResourceLinkKind)
                  setMediaItemId('')
                }}
              >
                {LINK_KIND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {kind === 'subtitle' ? (
              <label className={styles['form-field']}>
                <span className={styles['form-label']}>Subtitle language</span>
                <input
                  className={styles.input}
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  placeholder="en-GB"
                  maxLength={35}
                />
              </label>
            ) : null}
            <Button
              variant="secondary"
              type="submit"
              disabled={busy || !mediaItemId || local.preview}
            >
              {busy ? 'Linking…' : 'Link file'}
            </Button>
          </form>

          {local.preview ? (
            <p className={styles['form-hint']}>
              Linking and unlinking are disabled in the browser preview.
            </p>
          ) : null}

          {actionError ? (
            <p className={styles['form-error']} role="alert">
              {actionError}
            </p>
          ) : null}
        </section>
      ) : null}

      {files.length > 0 ? (
        <div className={styles['table-wrap']}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">File</th>
                <th scope="col">Type</th>
                <th scope="col">Size</th>
                <th scope="col">Linked title</th>
                <th scope="col">Status</th>
                <th scope="col">Links</th>
              </tr>
            </thead>
            <tbody>
              {files.map((resource) => {
                const status = resourceStatus(resource)
                return (
                  <tr key={resource.id}>
                    <td>
                      <span className={styles['file-cell']}>
                        <span className={styles['file-name']}>
                          {resourceName(resource)}
                        </span>
                        {resource.mimeHint ? (
                          <span className={styles['file-link']}>{resource.mimeHint}</span>
                        ) : null}
                      </span>
                    </td>
                    <td>{resourceType(resource)}</td>
                    <td>{formatBytes(resource.sizeBytes)}</td>
                    <td>
                      {resource.links.length === 0 ? (
                        <span className={styles.muted}>—</span>
                      ) : (
                        resource.links.map((link) => link.mediaTitle).join(', ')
                      )}
                    </td>
                    <td>
                      <span className={`${styles.status} ${styles[`status--${status}`]}`}>
                        <span className={styles['status-dot']} aria-hidden="true" />
                        {STATUS_LABEL[status]}
                      </span>
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openResource(resource)}
                      >
                        {resource.links.length > 0 ? 'Manage' : 'Link title'}
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : local.loading ? (
        <p className={styles['row-empty']}>Reading the local index…</p>
      ) : (
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="local"
            title={
              query.trim()
                ? `No file matches “${query.trim()}”`
                : local.items.length === 0
                  ? 'No local files indexed yet'
                  : 'No files of this kind'
            }
            description={
              query.trim()
                ? 'Try a different filename, or clear the search to see everything indexed.'
                : local.items.length === 0
                  ? 'Folder scanning is not enabled yet. Indexed files will appear here once platform file access has been validated.'
                  : 'Change the content filter to see the rest of the local index.'
            }
            action={
              <Button variant="secondary" onClick={() => onNavigate('settings')}>
                Check media settings
              </Button>
            }
          />
        </div>
      )}
    </div>
  )
}
