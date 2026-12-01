/**
 * Colkt brand mark: three stacked rounded slats forming a blocky "c".
 * Top and bottom slats are the dark negative; the shortened middle slat is
 * the coral signature, set on a lime tile.
 */
interface BrandMarkProps {
  size?: number
  className?: string
  title?: string
}

export function BrandMark({ size = 28, className, title = 'Colkt' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      role="img"
      aria-label={title}
    >
      <rect x="0" y="0" width="32" height="32" rx="8" fill="var(--brand-lime)" />
      <rect x="7" y="7" width="18" height="5" rx="2.5" fill="#0e0f0c" />
      <rect x="7" y="13.5" width="10" height="5" rx="2.5" fill="var(--brand-coral)" />
      <rect x="7" y="20" width="18" height="5" rx="2.5" fill="#0e0f0c" />
    </svg>
  )
}
