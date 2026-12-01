import { MediaCard } from './MediaCard'
import type { MediaCardItem } from '../../types/media-view'
import styles from './data-display.module.css'

interface MediaGridProps {
  items: MediaCardItem[]
  onOpen?: (item: MediaCardItem) => void
}

export function MediaGrid({ items, onOpen }: MediaGridProps) {
  return (
    <div className={styles['media-grid']}>
      {items.map((item) => (
        <MediaCard key={item.id} item={item} onOpen={onOpen} />
      ))}
    </div>
  )
}
