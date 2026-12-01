import type { ReactNode } from 'react'
import styles from './page.module.css'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: ReactNode
}

export function PageHeader({ eyebrow, title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className={styles['page-header']}>
      <div className={styles['page-header-text']}>
        {eyebrow ? <div className={styles.eyebrow}>{eyebrow}</div> : null}
        <h1 className={styles['page-title']}>{title}</h1>
        {subtitle ? <p className={styles['page-subtitle']}>{subtitle}</p> : null}
      </div>
      {actions ? <div className={styles['page-actions']}>{actions}</div> : null}
    </header>
  )
}

interface SectionHeadingProps {
  title: string
  meta?: ReactNode
  action?: ReactNode
}

export function SectionHeading({ title, meta, action }: SectionHeadingProps) {
  return (
    <div className={styles['section-heading']}>
      <div className={styles['section-heading-left']}>
        <h2 className={styles['section-title']}>{title}</h2>
        {meta ? <span className={styles['section-meta']}>{meta}</span> : null}
      </div>
      {action ? <div className={styles['section-action']}>{action}</div> : null}
    </div>
  )
}
