import styles from './data-display.module.css'

type TrackingStatus = 'want_to_watch' | 'watching' | 'completed' | 'want_to_read' | 'reading'

interface TrackingBadgeProps {
  status: TrackingStatus
}

const STATUS_LABELS: Record<TrackingStatus, string> = {
  want_to_watch: 'Want to Watch',
  watching: 'Watching',
  completed: 'Completed',
  want_to_read: 'Want to Read',
  reading: 'Reading',
}

export function TrackingBadge({ status }: TrackingBadgeProps) {
  return (
    <span className={`${styles['tracking-badge']} ${styles[`tracking-badge--${status}`]}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}