import styles from './data-display.module.css'

interface MediaListProps {
  items: Array<{
    title: string
    year?: number | null
    posterUri?: string | null
    mediaType: 'movie' | 'tv_show' | 'book'
  }>
}

export function MediaList({ items }: MediaListProps) {
  return (
    <div className={styles['media-list']}>
      {items.map((item, index) => (
        <div key={index} className={styles['media-item']}>
          <div className={styles['media-item-poster']}>
            {item.posterUri ? (
              <img src={item.posterUri} alt={item.title} className={styles['media-item-img']} />
            ) : (
              <div className={styles['media-item-placeholder']}>
                {item.mediaType.charAt(0)}
              </div>
            )}
          </div>
          <div className={styles['media-item-info']}>
            <h3 className={styles['media-item-title']}>{item.title}</h3>
            {item.year != null && (
              <p className={styles['media-item-meta']}>
                {item.year} · {item.mediaType}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}