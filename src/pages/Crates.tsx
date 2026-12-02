import { useState, type FormEvent } from 'react'
import { PageHeader } from '../components/content/PageHeader'
import { CrateCard } from '../components/content/CrateCard'
import { EmptyState } from '../components/content/EmptyState'
import { Icon } from '../components/icons/Icon'
import { Button } from '../components/ui/Button'
import { crateToCard } from '../data/crate-view'
import { useCrates } from '../hooks/useCrates'
import { useLibrary } from '../hooks/useLibrary'
import type { MediaType } from '../types/library'
import type { CrateCardItem } from '../types/media-view'
import {
  addToCrate,
  createCrate,
  deleteCrate,
  listCrateItems,
  removeFromCrate,
} from '../services/crates'
import { errorMessage } from './library/form-utils'
import { SCREEN_META, type PageProps } from '../app/navigation'
import styles from './pages.module.css'

type CrateFilter = 'all' | 'large' | 'new'

const CRATE_FILTERS: Array<{ id: CrateFilter; label: string }> = [
  { id: 'all', label: 'All crates' },
  { id: 'large', label: 'Ten or more' },
  { id: 'new', label: 'Under ten' },
]

const MEDIA_TYPE_OPTIONS: Array<{ value: MediaType; label: string }> = [
  { value: 'movie', label: 'Films' },
  { value: 'tv_show', label: 'Shows' },
  { value: 'book', label: 'Books' },
]

const ALL_TYPES: MediaType[] = ['movie', 'tv_show', 'book']

export function Crates({ query }: PageProps) {
  const crates = useCrates()
  const library = useLibrary('')
  const [crateFilter, setCrateFilter] = useState<CrateFilter>('all')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [allowedTypes, setAllowedTypes] = useState<MediaType[]>(ALL_TYPES)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [openCrateId, setOpenCrateId] = useState<string | null>(null)
  const [crateItems, setCrateItems] = useState<
    Awaited<ReturnType<typeof listCrateItems>>['items']
  >([])
  const [itemsLoading, setItemsLoading] = useState(false)
  const [itemError, setItemError] = useState<string | null>(null)
  const [pendingAdd, setPendingAdd] = useState('')
  const [deleteArmed, setDeleteArmed] = useState(false)

  const needle = query.trim().toLowerCase()

  const visible = crates.crates.filter((crate) => {
    const haystack = `${crate.name} ${crate.description ?? ''}`.toLowerCase()
    if (needle && !haystack.includes(needle)) return false
    if (crateFilter === 'large') return crate.itemCount >= 10
    if (crateFilter === 'new') return crate.itemCount < 10
    return true
  })

  const totalTitles = crates.crates.reduce(
    (sum, crate) => sum + crate.itemCount,
    0,
  )

  const openCrate = crates.crates.find((crate) => crate.id === openCrateId) ?? null
  const availableItems = openCrate
    ? library.items.filter(
        (item) =>
          openCrate.allowedMediaTypes.includes(item.mediaType) &&
          !crateItems.some((member) => member.id === item.id),
      )
    : []

  function toggleType(type: MediaType) {
    setAllowedTypes((current) =>
      current.includes(type)
        ? current.filter((value) => value !== type)
        : [...current, type],
    )
  }

  async function loadItems(crateId: string) {
    setItemsLoading(true)
    setItemError(null)
    try {
      const result = await listCrateItems(crateId)
      setCrateItems(result.items)
    } catch (cause) {
      setItemError(errorMessage(cause))
      setCrateItems([])
    } finally {
      setItemsLoading(false)
    }
  }

  function openCrateContents(crate: CrateCardItem) {
    setOpenCrateId(crate.id)
    setDeleteArmed(false)
    setPendingAdd('')
    void loadItems(crate.id)
  }

  function closeCrate() {
    setOpenCrateId(null)
    setCrateItems([])
    setPendingAdd('')
    setDeleteArmed(false)
    setItemError(null)
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (crates.preview) {
      setError('This browser preview is read-only. Run the desktop app to create crates.')
      return
    }
    const trimmed = name.trim()
    if (!trimmed) {
      setError('A crate name is required.')
      return
    }
    if (allowedTypes.length === 0) {
      setError('Choose at least one media type for the crate.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const created = await createCrate({
        name: trimmed,
        description: description.trim() || null,
        allowedMediaTypes: allowedTypes,
      })
      setName('')
      setDescription('')
      setAllowedTypes(ALL_TYPES)
      setCreating(false)
      setCrateFilter('all')
      crates.reload()
      setOpenCrateId(created.id)
      setCrateItems([])
      setDeleteArmed(false)
      setPendingAdd('')
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!openCrate || !pendingAdd) return

    setItemError(null)
    try {
      await addToCrate(openCrate.id, pendingAdd)
      setPendingAdd('')
      await loadItems(openCrate.id)
      crates.reload()
    } catch (cause) {
      setItemError(errorMessage(cause))
    }
  }

  async function handleRemove(mediaItemId: string) {
    if (!openCrate) return
    setItemError(null)
    try {
      await removeFromCrate(openCrate.id, mediaItemId)
      await loadItems(openCrate.id)
      crates.reload()
    } catch (cause) {
      setItemError(errorMessage(cause))
    }
  }

  async function handleDelete() {
    if (!openCrate) return
    if (!deleteArmed) {
      setDeleteArmed(true)
      return
    }

    setItemError(null)
    try {
      await deleteCrate(openCrate.id)
      closeCrate()
      crates.reload()
    } catch (cause) {
      setItemError(errorMessage(cause))
    }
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

      {crates.preview ? (
        <div className={styles['preview-banner']} role="note">
          <span className={styles['preview-dot']} aria-hidden="true" />
          <span>
            Browser preview: these are sample crates. Launch the desktop app to
            create crates and add titles.
          </span>
        </div>
      ) : null}

      {crates.error ? (
        <div className={styles['notice-error']} role="alert">
          <div>
            <strong>Crates could not be loaded.</strong>
            <p>{crates.error.message}</p>
          </div>
          <Button variant="secondary" onClick={crates.reload}>
            Try again
          </Button>
        </div>
      ) : null}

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
          {crates.crates.length} crates · {totalTitles} titles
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
              maxLength={200}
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
              maxLength={5_000}
            />
          </label>
          <div className={styles['type-options']} role="group" aria-label="Allowed media types">
            {MEDIA_TYPE_OPTIONS.map((option) => (
              <label key={option.value} className={styles['type-option']}>
                <input
                  type="checkbox"
                  checked={allowedTypes.includes(option.value)}
                  onChange={() => toggleType(option.value)}
                />
                {option.label}
              </label>
            ))}
          </div>
          {error ? (
            <p className={styles['form-error']} role="alert">
              {error}
            </p>
          ) : null}
          <div className={styles['form-actions']}>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={saving || !name.trim() || allowedTypes.length === 0}
            >
              {saving ? 'Creating…' : 'Create crate'}
            </Button>
          </div>
        </form>
      ) : null}

      {openCrate ? (
        <section className={styles['crate-panel']}>
          <div className={styles['form-panel-heading']}>
            <span className={styles['manage-title']}>
              {openCrate.name}
              <span className={styles['editor-kind']}>
                {openCrate.itemCount} {openCrate.itemCount === 1 ? 'title' : 'titles'}
              </span>
            </span>
            <div className={styles['manage-actions']}>
              <Button
                variant="ghost"
                className={styles['danger-button']}
                onClick={handleDelete}
              >
                {deleteArmed ? 'Confirm delete crate' : 'Delete crate'}
              </Button>
              <Button variant="ghost" onClick={closeCrate}>
                Close
              </Button>
            </div>
          </div>

          {openCrate.description ? (
            <p className={styles['manage-note']}>{openCrate.description}</p>
          ) : null}

          {deleteArmed ? (
            <p className={styles['form-hint']}>
              Deleting the crate removes its memberships. Library titles are not
              deleted.
            </p>
          ) : null}

          {itemsLoading ? (
            <p className={styles['row-empty']}>Opening crate…</p>
          ) : null}

          {!itemsLoading && crateItems.length === 0 ? (
            <p className={styles['row-empty']}>
              This crate is empty. Add a title below.
            </p>
          ) : null}

          {crateItems.length > 0 ? (
            <div className={styles['manage-rows']}>
              {crateItems.map((item) => (
                <div key={item.id} className={styles['manage-row']}>
                  <span className={styles['manage-label']}>
                    {item.title}
                    <span className={styles['manage-count']}>
                      {item.mediaType === 'tv_show'
                        ? 'Show'
                        : item.mediaType === 'book'
                          ? 'Book'
                          : 'Film'}
                    </span>
                  </span>
                  <button
                    type="button"
                    className={styles['icon-button']}
                    aria-label={`Remove ${item.title} from ${openCrate.name}`}
                    onClick={() => handleRemove(item.id)}
                  >
                    <Icon name="close" size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <form className={styles['add-row']} onSubmit={handleAdd}>
            <label className={styles['form-field']}>
              <span className={styles['form-label']}>Add a library title</span>
              <select
                className={styles.input}
                value={pendingAdd}
                onChange={(event) => setPendingAdd(event.target.value)}
              >
                <option value="">Choose a title…</option>
                {availableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            <Button
              variant="secondary"
              type="submit"
              disabled={!pendingAdd}
            >
              Add to crate
            </Button>
          </form>

          {itemError ? (
            <p className={styles['form-error']} role="alert">
              {itemError}
            </p>
          ) : null}
        </section>
      ) : null}

      {error && !creating ? (
        <p className={styles['form-error']} role="alert">
          {error}
        </p>
      ) : null}

      {visible.length > 0 ? (
        <div className={styles['crate-grid']}>
          {visible.map((crate) => (
            <CrateCard
              key={crate.id}
              crate={crateToCard(crate)}
              onOpen={crates.preview ? undefined : openCrateContents}
            />
          ))}
        </div>
      ) : !crates.loading ? (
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
      ) : null}
    </div>
  )
}
