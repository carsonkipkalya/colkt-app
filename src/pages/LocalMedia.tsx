import { PageHeader } from '../components/content/PageHeader'
import { EmptyState } from '../components/content/EmptyState'
import { Icon } from '../components/icons/Icon'
import { Button } from '../components/ui/Button'
import {
  KIND_LABEL,
  LAST_SCAN,
  SAMPLE_LOCAL_FILES,
  type LocalFile,
} from '../data/sample-library'
import { SCREEN_META, type PageProps } from '../app/navigation'
import styles from './pages.module.css'

const STATUS_LABEL: Record<LocalFile['status'], string> = {
  linked: 'Linked',
  unmatched: 'Needs review',
  missing: 'Missing',
}

const STORAGE = {
  total: '142.6 GB',
  cinema: '118.4 GB',
  books: '4.3 GB',
  other: '19.9 GB',
  cinemaPercent: 83,
  booksPercent: 3,
  otherPercent: 14,
}

function matchesFile(file: LocalFile, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return (
    file.name.toLowerCase().includes(needle) ||
    (file.linkedTo?.toLowerCase().includes(needle) ?? false)
  )
}

export function LocalMedia({ query, filter, onNavigate }: PageProps) {
  const files = SAMPLE_LOCAL_FILES.filter((file) => {
    if (filter === 'books' && file.kind !== 'book') return false
    if (filter === 'cinema' && file.kind === 'book') return false
    return matchesFile(file, query)
  })

  const linked = SAMPLE_LOCAL_FILES.filter((file) => file.status === 'linked').length
  const review = SAMPLE_LOCAL_FILES.filter((file) => file.status === 'unmatched').length
  const missing = SAMPLE_LOCAL_FILES.filter((file) => file.status === 'missing').length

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
            title="Folder scanning arrives with local media support (Phase 5)."
          >
            Scan folder
          </Button>
        }
      />

      <section className={styles.storage} aria-label="Vault storage">
        <div>
          <div className={styles['storage-value']}>{STORAGE.total}</div>
          <p className={styles['storage-note']}>
            Indexed on this device. Original files stay exactly where they are.
          </p>
          <div className={styles['storage-bar']} role="img" aria-label="Storage split by media type">
            <span
              className={`${styles['storage-fill']} ${styles['storage-fill--cinema']}`}
              style={{ width: `${STORAGE.cinemaPercent}%` }}
            />
            <span
              className={`${styles['storage-fill']} ${styles['storage-fill--books']}`}
              style={{ width: `${STORAGE.booksPercent}%` }}
            />
            <span
              className={`${styles['storage-fill']} ${styles['storage-fill--other']}`}
              style={{ width: `${STORAGE.otherPercent}%` }}
            />
          </div>
          <div className={styles['storage-legend']}>
            <span className={styles['legend-item']}>
              <span className={`${styles['legend-dot']} ${styles['legend-dot--cinema']}`} />
              Cinema · {STORAGE.cinema}
            </span>
            <span className={styles['legend-item']}>
              <span className={`${styles['legend-dot']} ${styles['legend-dot--books']}`} />
              Books · {STORAGE.books}
            </span>
            <span className={styles['legend-item']}>
              <span className={`${styles['legend-dot']} ${styles['legend-dot--other']}`} />
              Other · {STORAGE.other}
            </span>
          </div>
        </div>

        <div className={styles['storage-side']}>
          <div className={styles['storage-stat']}>
            <div className={styles['storage-stat-value']}>{SAMPLE_LOCAL_FILES.length}</div>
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
          <span className={styles['toolbar-label']}>Last scan</span>
          <span className={styles['toolbar-note']}>{LAST_SCAN}</span>
        </div>
        <span className={styles['toolbar-spacer']} />
        <span className={styles['toolbar-note']}>
          {files.length} of {SAMPLE_LOCAL_FILES.length} files
        </span>
      </div>

      {files.length > 0 ? (
        <div className={styles['table-wrap']}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">File</th>
                <th scope="col">Type</th>
                <th scope="col">Size</th>
                <th scope="col">Length</th>
                <th scope="col">Linked title</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {files.map((file) => (
                <tr key={file.id}>
                  <td>
                    <span className={styles['file-cell']}>
                      <span className={styles['file-name']}>{file.name}</span>
                    </span>
                  </td>
                  <td>{KIND_LABEL[file.kind]}</td>
                  <td>{file.size}</td>
                  <td>{file.duration}</td>
                  <td>{file.linkedTo ?? <span className={styles.muted}>—</span>}</td>
                  <td>
                    <span className={`${styles.status} ${styles[`status--${file.status}`]}`}>
                      <span className={styles['status-dot']} aria-hidden="true" />
                      {STATUS_LABEL[file.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="local"
            title={query.trim() ? `No file matches “${query.trim()}”` : 'No files of this kind'}
            description={
              query.trim()
                ? 'Try a different filename, or clear the search to see everything indexed.'
                : 'Change the content filter, or scan a folder to bring files in.'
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
