import { Logo } from './brand/Logo'
import { Icon } from './icons/Icon'
import { MAIN_NAV, SETTINGS_NAV, type Screen } from '../app/navigation'
import styles from './AppSidebar.module.css'

interface AppSidebarProps {
  current: Screen
  onSelect: (screen: Screen) => void
  open?: boolean
  onClose?: () => void
  itemCount?: number
  localLabel?: string
}

function formatCount(count: number): string {
  return new Intl.NumberFormat('en-US').format(count)
}

export function AppSidebar({
  current,
  onSelect,
  open = false,
  onClose,
  itemCount = 0,
  localLabel = '142.6 GB',
}: AppSidebarProps) {
  function select(screen: Screen) {
    onSelect(screen)
    onClose?.()
  }

  return (
    <aside
      className={open ? `${styles.sidebar} ${styles['sidebar-open']}` : styles.sidebar}
      aria-label="Sidebar"
    >
      <div className={styles.brand}>
        <Logo size={24} />
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Close navigation"
        >
          <Icon name="close" size={16} />
        </button>
      </div>

      <div className={styles['section-label']}>Archive Space</div>

      <nav aria-label="Main navigation">
        <ul className={styles['nav-list']}>
          {MAIN_NAV.map((item) => {
            const active = current === item.id
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={active ? styles['nav-item-active'] : styles['nav-item']}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => select(item.id)}
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className={styles.spacer} />

      <div className={styles.vault}>
        <div className={styles['vault-label']}>Vault Node</div>
        <div className={styles['vault-stat']}>
          {formatCount(itemCount)} items
          <span className={styles['vault-dot']}>·</span>
          {localLabel} local
        </div>
        <div className={styles.indexed}>
          <span className={styles['indexed-dot']} />
          Indexed
        </div>
      </div>

      <div className={styles.divider} />

      <button
        type="button"
        className={
          current === 'settings' ? styles['nav-item-active'] : styles['nav-item']
        }
        aria-current={current === 'settings' ? 'page' : undefined}
        onClick={() => select(SETTINGS_NAV.id)}
      >
        <Icon name={SETTINGS_NAV.icon} size={17} />
        <span>{SETTINGS_NAV.label}</span>
      </button>
    </aside>
  )
}
