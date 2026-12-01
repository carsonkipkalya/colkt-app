import type { ReactNode } from 'react'
import type { MediaItem } from '../../data/sample-library'
import { MediaCard } from '../data-display/MediaCard'
import { SectionHeading } from './PageHeader'
import styles from './shelf.module.css'

interface ShelfProps {
  title: string
  meta?: ReactNode
  action?: ReactNode
  items: MediaItem[]
  emptyMessage?: string
  /** Short explanatory line shown under the heading. */
  note?: string
}

/** A horizontally scrolling row of media cards. */
export function Shelf({ title, meta, action, items, emptyMessage, note }: ShelfProps) {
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
              <MediaCard item={item} />
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.empty}>{emptyMessage ?? 'Nothing here yet.'}</p>
      )}
    </section>
  )
}
