import type { ReactNode } from 'react'
import styles from './content.module.css'

interface SectionProps {
  title: string
  subtitle?: string
  children: ReactNode
  className?: string
}

export function Section({ title, subtitle, children, className }: SectionProps) {
  return (
    <div className={`${styles.section} ${className || ''}`}>
      <div className={styles['section-header']}>
        <h2 className={styles['section-title']}>{title}</h2>
        {subtitle ? <p className={styles['section-subtitle']}>{subtitle}</p> : null}
      </div>
      <div className={styles['section-content']}>{children}</div>
    </div>
  )
}