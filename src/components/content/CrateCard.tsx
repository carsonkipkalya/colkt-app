import type { CSSProperties } from 'react'
import type { CrateCardItem } from '../../types/media-view'
import { Icon } from '../icons/Icon'
import styles from './crate-card.module.css'

interface CrateCardProps {
  crate: CrateCardItem
  /** When provided, the card footer becomes a button that opens the crate. */
  onOpen?: (crate: CrateCardItem) => void
}

export function CrateCard({ crate, onOpen }: CrateCardProps) {
  const coverStyle = {
    '--crate-a': crate.gradient[0],
    '--crate-b': crate.gradient[1],
  } as CSSProperties

  return (
    <article className={styles.crate}>
      <div className={styles.cover} style={coverStyle}>
        <span className={styles.count}>
          {crate.count} title{crate.count === 1 ? '' : 's'}
        </span>
        <div className={styles.slats} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
      <div className={styles.body}>
        <h3 className={styles.name}>{crate.name}</h3>
        <p className={styles.description}>{crate.description}</p>
        {onOpen ? (
          <button
            type="button"
            className={styles.open}
            onClick={() => onOpen(crate)}
          >
            Open crate
            <Icon name="arrow-up-right" size={13} />
          </button>
        ) : (
          <span className={styles.open}>
            Open crate
            <Icon name="arrow-up-right" size={13} />
          </span>
        )}
      </div>
    </article>
  )
}
