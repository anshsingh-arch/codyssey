import { useId } from 'react'

export type CodysseyLogoVariant = 'light' | 'dark'

/**
 * Official CODYSSEY overlapping-orb brand mark.
 * - `light` (Option A): Espresso ink `#111111` left orb + coral `#ea5467` intersection lens
 *   + golden amber `#f6a21a` right orb for crisp contrast on warm peach/cream surfaces.
 * - `dark`: Original pale-peach `#f5e2d6` left orb for dark `#111c1b` / `#141413` surfaces.
 */
export function CodysseyLogo({
  className = 'w-10 h-10',
  variant = 'light',
}: {
  className?: string
  variant?: CodysseyLogoVariant
}) {
  const uid = useId().replace(/:/g, '')
  const clipId = `codyssey-orb-clip-${uid}`
  const leftFill = variant === 'dark' ? '#f5e2d6' : '#111111'

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="23" cy="32" r="20" />
        </clipPath>
      </defs>
      {/* Larger left orb */}
      <circle cx="23" cy="32" r="20" fill={leftFill} />
      {/* Smaller right amber orb */}
      <circle cx="44" cy="29" r="14.5" fill="#f6a21a" />
      {/* Coral intersection lens */}
      <circle cx="44" cy="29" r="14.5" fill="#ea5467" clipPath={`url(#${clipId})`} />
    </svg>
  )
}
