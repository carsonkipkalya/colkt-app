import type { ReactNode } from 'react'
import { Icon, type IconName } from '../icons/Icon'
import styles from './content.module.css'

interface EmptyStateProps {
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className={styles['empty-state']}>
      {icon ? (
        <span className={styles['empty-icon']}>
          <Icon name={icon} size={22} />
        </span>
      ) : null}
      <p className={styles['empty-title']}>{title}</p>
      {description ? <p className={styles['empty-description']}>{description}</p> : null}
      {action ? <div className={styles['empty-action']}>{action}</div> : null}
    </div>
  )
}
