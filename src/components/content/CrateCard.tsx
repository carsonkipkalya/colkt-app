import type { CSSProperties } from 'react'
import type { Crate } from '../../data/sample-library'
import { Icon } from '../icons/Icon'
import styles from './crate-card.module.css'

interface CrateCardProps {
  crate: Crate
}

export function CrateCard({ crate }: CrateCardProps) {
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
        <span className={styles.open}>
          Open crate
          <Icon name="arrow-up-right" size={13} />
        </span>
      </div>
    </article>
  )
}
