import { useState, type FormEvent } from 'react'
import { PageHeader } from '../components/content/PageHeader'
import { CrateCard } from '../components/content/CrateCard'
import { EmptyState } from '../components/content/EmptyState'
import { Icon } from '../components/icons/Icon'
import { Button } from '../components/ui/Button'
import { SAMPLE_CRATES, type Crate } from '../data/sample-library'
import { SCREEN_META, type PageProps } from '../app/navigation'
import styles from './pages.module.css'

type CrateFilter = 'all' | 'large' | 'new'

const CRATE_FILTERS: Array<{ id: CrateFilter; label: string }> = [
  { id: 'all', label: 'All crates' },
  { id: 'large', label: 'Ten or more' },
  { id: 'new', label: 'Under ten' },
]

const NEW_CRATE_GRADIENTS: Array<[string, string]> = [
  ['#c6f432', '#7ce0c3'],
  ['#ff6b4a', '#f2b36b'],
  ['#7ce0c3', '#8fb3d9'],
  ['#9aa9d6', '#b7a4d8'],
]

export function Crates({ query }: PageProps) {
  const [crates, setCrates] = useState<Crate[]>(SAMPLE_CRATES)
  const [crateFilter, setCrateFilter] = useState<CrateFilter>('all')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const needle = query.trim().toLowerCase()

  const visible = crates.filter((crate) => {
    const matchesSearch =
      !needle ||
      crate.name.toLowerCase().includes(needle) ||
      crate.description.toLowerCase().includes(needle)
    if (!matchesSearch) return false
    if (crateFilter === 'large') return crate.count >= 10
    if (crateFilter === 'new') return crate.count < 10
    return true
  })

  const totalTitles = crates.reduce((sum, crate) => sum + crate.count, 0)

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return

    const id = `${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`
    const gradient = NEW_CRATE_GRADIENTS[crates.length % NEW_CRATE_GRADIENTS.length]
    setCrates((current) => [
      {
        id,
        name: trimmed,
        description:
          description.trim() || 'A new crate, waiting for its first story.',
        count: 0,
        gradient,
      },
      ...current,
    ])
    setName('')
    setDescription('')
    setCreating(false)
    setCrateFilter('all')
  }

  return (
    <div className={styles['page-body']}>
      <PageHeader
        eyebrow={SCREEN_META.crates.eyebrow}
        title={SCREEN_META.crates.title}
        subtitle={SCREEN_META.crates.subtitle}
        actions={
          <Button
            variant="primary"
            iconLeft={
              <Icon name={creating ? 'close' : 'plus'} size={15} />
            }
            onClick={() => setCreating((value) => !value)}
          >
            {creating ? 'Cancel' : 'New crate'}
          </Button>
        }
      />

      <div className={styles.toolbar}>
        <div className={styles['toolbar-group']} role="group" aria-label="Filter crates">
          {CRATE_FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={
                crateFilter === option.id
                  ? `${styles.chip} ${styles['chip-active']}`
                  : styles.chip
              }
              aria-pressed={crateFilter === option.id}
              onClick={() => setCrateFilter(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className={styles['toolbar-spacer']} />
        <span className={styles['toolbar-note']}>
          {crates.length} crates · {totalTitles} titles
        </span>
      </div>

      {creating ? (
        <form className={styles['form-panel']} onSubmit={handleCreate}>
          <div className={styles['form-panel-heading']}>
            <span className={styles['manage-title']}>Build a crate</span>
            <span className={styles['manage-note']}>
              Name it after the idea, not the genre.
            </span>
          </div>
          <label className={styles['form-field']}>
            <span className={styles['form-label']}>Crate name</span>
            <input
              className={styles.input}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Sunday Slow Cinema"
              maxLength={60}
              autoFocus
            />
          </label>
          <label className={styles['form-field']}>
            <span className={styles['form-label']}>Description</span>
            <textarea
              className={`${styles.input} ${styles.textarea}`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What belongs in here, and why?"
              rows={2}
              maxLength={160}
            />
          </label>
          <div className={styles['form-actions']}>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={!name.trim()}>
              Create crate
            </Button>
          </div>
        </form>
      ) : null}

      {visible.length > 0 ? (
        <div className={styles['crate-grid']}>
          {visible.map((crate) => (
            <CrateCard key={crate.id} crate={crate} />
          ))}
        </div>
      ) : (
        <div className={styles['empty-wrap']}>
          <EmptyState
            icon="crates"
            title={needle ? `No crate matches “${query.trim()}”` : 'No crates here yet'}
            description={
              needle
                ? 'Try a different word, or clear the search to see every crate.'
                : 'This shelf is waiting for its first collection.'
            }
            action={
              <Button
                variant="primary"
                iconLeft={<Icon name="plus" size={15} />}
                onClick={() => setCreating(true)}
              >
                New crate
              </Button>
            }
          />
        </div>
      )}
    </div>
  )
}
