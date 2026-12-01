import { MediaCard } from './MediaCard'
import type { MediaItem } from '../../data/sample-library'
import styles from './data-display.module.css'

interface MediaGridProps {
  items: MediaItem[]
}

export function MediaGrid({ items }: MediaGridProps) {
  return (
    <div className={styles['media-grid']}>
      {items.map((item) => (
        <MediaCard key={item.id} item={item} />
      ))}
    </div>
  )
}
