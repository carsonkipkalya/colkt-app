/**
 * Theme preference handling.
 *
 * The UI is dark by default (the primary Colkt environment). A light theme is
 * available for bright rooms. Preferences are stored locally; no data leaves
 * the device.
 */

export type Theme = 'dark' | 'light' | 'system'

const STORAGE_KEY = 'colkt.theme'

export function readStoredTheme(): Theme {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'system' || value === 'dark') {
      return value
    }
  } catch {
    // Storage can be unavailable (private mode, restricted webview).
  }
  return 'dark'
}

export function resolveTheme(theme: Theme): 'dark' | 'light' {
  if (theme !== 'system') return theme
  const prefersLight =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: light)').matches
  return prefersLight ? 'light' : 'dark'
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = resolveTheme(theme)
}

export function persistTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Preference simply will not survive a restart.
  }
}

/** Keep the "system" theme in step with OS changes. Returns an unsubscribe. */
export function watchSystemTheme(): () => void {
  if (typeof window.matchMedia !== 'function') return () => {}

  const media = window.matchMedia('(prefers-color-scheme: light)')
  const onChange = () => {
    if (readStoredTheme() === 'system') applyTheme('system')
  }
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}
