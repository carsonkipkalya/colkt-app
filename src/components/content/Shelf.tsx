import type { ReactNode } from 'react'
import type { MediaCardItem } from '../../types/media-view'
import { MediaCard } from '../data-display/MediaCard'
import { SectionHeading } from './PageHeader'
import styles from './shelf.module.css'

interface ShelfProps {
  title: string
  meta?: ReactNode
  action?: ReactNode
  items: MediaCardItem[]
  emptyMessage?: string
  /** Short explanatory line shown under the heading. */
  note?: string
  onOpen?: (item: MediaCardItem) => void
}

/** A horizontally scrolling row of media cards. */
export function Shelf({
  title,
  meta,
  action,
  items,
  emptyMessage,
  note,
  onOpen,
}: ShelfProps) {
  return (
    <section className={styles.shelf}>
      <SectionHeading
        title={title}
        meta={meta}
        action={action}
      />
      {note ? <p className={styles.note}>{note}</p> : null}
      {items.length > 0 ? (
        <div className={styles.track}>
          {items.map((item) => (
            <div key={item.id} className={styles.slot}>
              <MediaCard item={item} onOpen={onOpen} />
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.empty}>{emptyMessage ?? 'Nothing here yet.'}</p>
      )}
    </section>
  )
}
