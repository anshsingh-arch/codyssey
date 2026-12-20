import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { useReducedMotion } from '../../../world/config/useReducedMotion'

export const DASH_EASE = [0.16, 1, 0.3, 1] as const

export interface DashRevealProps {
  children: ReactNode
  delay?: number | undefined
  className?: string | undefined
  tilt?: boolean | undefined
  immediate?: boolean | undefined
  as?: 'div' | 'section' | 'article' | 'header' | 'aside' | undefined
}

/**
 * Landing-page-matched emerging viewport reveal (`SmoothMotion.tsx` / `WhyCodysseyExists.tsx`).
 * Animates GPU-composited opacity + transform only and disables motion when reduced-motion is set.
 * Pass `immediate` for above-the-fold blocks so they never wait for scroll intersection.
 */
export function DashReveal({
  children,
  delay = 0,
  className = '',
  tilt = false,
  immediate = false,
  as = 'div',
}: DashRevealProps) {
  const reducedMotion = useReducedMotion()

  if (reducedMotion) {
    const Tag = as
    return <Tag className={className}>{children}</Tag>
  }

  const MotionTag =
    as === 'section'
      ? motion.section
      : as === 'article'
        ? motion.article
        : as === 'header'
          ? motion.header
          : as === 'aside'
            ? motion.aside
            : motion.div

  const initialState = tilt
    ? { opacity: 0, y: 24, scale: 0.98, rotateX: 4 }
    : { opacity: 0, y: 20, scale: 0.99 }
  const visibleState = tilt
    ? { opacity: 1, y: 0, scale: 1, rotateX: 0 }
    : { opacity: 1, y: 0, scale: 1 }

  return (
    <MotionTag
      initial={initialState}
      {...(immediate
        ? { animate: visibleState }
        : {
            whileInView: visibleState,
            viewport: { once: true, amount: 0.01, margin: '0px 0px 48px 0px' },
          })}
      transition={{ duration: 0.6, delay, ease: DASH_EASE }}
      className={className}
      {...(tilt ? { style: { transformPerspective: 900 } } : {})}
    >
      {children}
    </MotionTag>
  )
}

export type FillingTone = 'amber' | 'coral' | 'sage' | 'silver' | 'bronze' | 'gradient' | 'ink'

export interface DashFillingLineProps {
  /** Normalized fill fraction in [0, 1] */
  ratio: number
  tone?: FillingTone
  delay?: number
  className?: string
}

/**
 * GPU-composited filling progress line (`scaleX: 0 -> ratio`) that sweeps smoothly left-to-right
 * on viewport entry and transitions cleanly when comparison targets change.
 */
export function DashFillingLine({
  ratio,
  tone = 'amber',
  delay = 0,
  className = '',
}: DashFillingLineProps) {
  const reducedMotion = useReducedMotion()
  const clamped = Math.max(0.03, Math.min(1, Number.isFinite(ratio) ? ratio : 0))

  if (reducedMotion) {
    return (
      <span
        className={`dash-fill-line ${className}`}
        data-tone={tone}
        style={{ transform: `scaleX(${clamped})` }}
        aria-hidden="true"
      />
    )
  }

  return (
    <motion.span
      className={`dash-fill-line ${className}`}
      data-tone={tone}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: clamped }}
      animate={{ scaleX: clamped }}
      viewport={{ once: true, amount: 0.01 }}
      transition={{ duration: 0.78, delay, ease: DASH_EASE }}
      style={{ transformOrigin: 'left center' }}
      aria-hidden="true"
    />
  )
}

export interface DashSectionRuleProps {
  delay?: number
  accent?: 'coral' | 'amber' | 'ink'
  className?: string
}

/**
 * Subtle section-header filling line that draws cleanly left-to-right as a section emerges.
 */
export function DashSectionRule({
  delay = 0.06,
  accent = 'amber',
  className = '',
}: DashSectionRuleProps) {
  const reducedMotion = useReducedMotion()

  if (reducedMotion) {
    return (
      <div className={`dash-section-rule ${className}`} aria-hidden="true">
        <span className="dash-section-rule-fill" data-accent={accent} />
      </div>
    )
  }

  return (
    <div className={`dash-section-rule ${className}`} aria-hidden="true">
      <motion.span
        className="dash-section-rule-fill"
        data-accent={accent}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.72, delay, ease: DASH_EASE }}
        style={{ transformOrigin: 'left center' }}
      />
    </div>
  )
}

/**
 * Crisp pixel-art bordered XP emblem badge matching the Rankings card reference.
 */
export function XpPixelBadge({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={`lb-xp-pixel-icon ${className}`}
      width="26"
      height="26"
      fill="none"
      aria-hidden="true"
    >
      {/* Stepped pixel outer ink silhouette */}
      <path
        d="M5 1H23V3H25V5H27V23H25V25H23V27H5V25H3V23H1V5H3V3H5V1Z"
        fill="#111111"
      />
      {/* Warm coral main tile */}
      <path
        d="M6 3H22V5H24V6H25V22H24V24H22V25H6V24H4V22H3V6H4V5H6V3Z"
        fill="#ff675f"
      />
      {/* Crisp inner top-left highlight & bottom-right shadow */}
      <path d="M6 4H22V6H6V4Z" fill="#ff9a92" />
      <path d="M6 22H22V24H6V22Z" fill="#d9443d" />
      {/* Bold XP text */}
      <text
        x="14"
        y="17.5"
        textAnchor="middle"
        fill="#111111"
        fontSize="10"
        fontWeight="800"
        fontFamily='"JetBrains Mono", ui-monospace, monospace'
        letterSpacing="-0.5"
      >
        XP
      </text>
    </svg>
  )
}
