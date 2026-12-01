import { BrandMark } from './BrandMark'
import styles from './brand.module.css'

interface LogoProps {
  size?: number
  showCrates?: boolean
  className?: string
}

/** Full wordmark: mark + "colkt" + muted "crates". */
export function Logo({ size = 26, showCrates = true, className }: LogoProps) {
  return (
    <span className={`${styles.logo} ${className ?? ''}`}>
      <BrandMark size={size} />
      <span className={styles.word}>
        <span className={styles.name}>colkt</span>
        {showCrates ? <span className={styles.crates}>crates</span> : null}
      </span>
    </span>
  )
}
