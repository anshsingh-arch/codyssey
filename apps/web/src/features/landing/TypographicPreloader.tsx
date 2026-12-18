import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from '../../world/config/useReducedMotion'

export interface TypographicPreloaderTiming {
  /** Max time to wait for display font before starting with fallback (ms) */
  fontRaceMs: number
  /** Pause before unused auxiliary letters begin fading (ms) */
  highlightHoldMs: number
  /** Duration for unused letters to fade out (ms) */
  auxFadeMs: number
  /** Max stagger across unused letters (ms) */
  auxStaggerMs: number
  /** Delay after highlight before FLIP flight starts (ms) */
  flipStartMs: number
  /** Duration of the FLIP glide into the real brand wordmark (ms) */
  flipDurationMs: number
  /** Per-letter stagger during FLIP glide (ms) */
  flipStaggerMs: number
  /** Delay before background veil fades out to reveal the hero (ms) */
  veilFadeStartMs: number
  /** Duration of the veil fade-out (ms) */
  veilFadeMs: number
}

/**
 * Default timing profile targeting ~1.18s total once the hero is ready
 * (within the 0.9s–1.4s target window). Adjust any value here or via props.
 */
export const PRELOADER_TIMING: TypographicPreloaderTiming = {
  fontRaceMs: 120,
  highlightHoldMs: 90,
  auxFadeMs: 280,
  auxStaggerMs: 140,
  flipStartMs: 300,
  flipDurationMs: 620,
  flipStaggerMs: 22,
  veilFadeStartMs: 820,
  veilFadeMs: 340,
}

const WORDMARK = ['C', 'O', 'D', 'Y', 'S', 'S', 'E', 'Y'] as const

// Deterministic auxiliary letter pool (no random scrambling or flicker)
const AUX_LETTERS = [
  'A', 'R', 'K', 'N', 'M', 'T', 'L', 'P', 'V', 'X',
  'E', 'H', 'B', 'G', 'F', 'I', 'U', 'W', 'Z', 'Q',
  'R', 'N', 'T', 'K', 'A', 'M', 'P', 'L', 'H', 'V',
  'G', 'B', 'U', 'I', 'F', 'W', 'X', 'Q', 'Z', 'A',
  'M', 'N', 'R', 'T', 'K', 'L', 'P', 'V', 'H', 'G',
  'B', 'E', 'U', 'F', 'I', 'W', 'X', 'A', 'N', 'R',
] as const

interface GridLayout {
  cols: number
  rows: number
  wordmarkCells: readonly number[]
}

function getGridLayout(width: number): GridLayout {
  if (width < 640) {
    // 6 x 5 = 30 cells on mobile (375px) — spacious and legible
    return { cols: 6, rows: 5, wordmarkCells: [1, 4, 8, 11, 14, 16, 20, 25] }
  }
  if (width < 1024) {
    // 8 x 5 = 40 cells on tablet (768px)
    return { cols: 8, rows: 5, wordmarkCells: [2, 6, 11, 14, 19, 22, 26, 33] }
  }
  // 12 x 5 = 60 cells on desktop (1440px)
  return { cols: 12, rows: 5, wordmarkCells: [3, 8, 15, 20, 26, 31, 39, 44] }
}

let introPlayedInMemory = false

function shouldPlayIntro(): boolean {
  if (typeof window === 'undefined') return false
  if (introPlayedInMemory) return false

  const params = new URLSearchParams(window.location.search)
  if (params.get('intro') === '1') return true

  try {
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    const navType = navEntries[0]?.type
    if (navType === 'reload') return true
    if (window.sessionStorage.getItem('codyssey_typo_intro_seen') === '1') {
      return false
    }
  } catch {
    // Ignore storage/performance API restrictions
  }
  return true
}

function markIntroPlayed(): void {
  introPlayedInMemory = true
  try {
    window.sessionStorage.setItem('codyssey_typo_intro_seen', '1')
  } catch {
    // Ignore restricted storage
  }
}

type Stage = 'idle' | 'highlight' | 'flip' | 'reveal' | 'done'

export function TypographicPreloader({
  timing = PRELOADER_TIMING,
  targetSelector = '[data-wordmark-char]',
}: {
  timing?: TypographicPreloaderTiming
  targetSelector?: string
}) {
  const reducedMotion = useReducedMotion()
  const [active, setActive] = useState<boolean>(() => shouldPlayIntro())
  const [stage, setStage] = useState<Stage>('idle')
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  )
  const [flipTransforms, setFlipTransforms] = useState<Record<number, string>>({})
  const sourceRefs = useRef<Array<HTMLSpanElement | null>>([])

  const layout = useMemo(() => getGridLayout(viewportWidth), [viewportWidth])

  // Build deterministic grid cells
  const cells = useMemo(() => {
    const total = layout.cols * layout.rows
    const wordmarkMap = new Map<number, number>()
    layout.wordmarkCells.forEach((cellIdx, wordIdx) => {
      wordmarkMap.set(cellIdx, wordIdx)
    })

    return Array.from({ length: total }, (_, idx) => {
      const wordIdx = wordmarkMap.get(idx)
      const isSelected = wordIdx !== undefined
      const char = isSelected
        ? WORDMARK[wordIdx] ?? ''
        : AUX_LETTERS[idx % AUX_LETTERS.length] ?? 'A'
      // Deterministic calm stagger index for unused letters
      const staggerRatio = ((idx * 7 + (idx % layout.cols) * 3) % 10) / 10
      return { idx, char, isSelected, wordIdx, staggerRatio }
    })
  }, [layout])

  // Keep layout responsive if resized before FLIP begins
  useEffect(() => {
    if (!active || stage === 'flip' || stage === 'reveal' || stage === 'done') return
    const onResize = () => setViewportWidth(window.innerWidth)
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [active, stage])

  // Measure FLIP transforms right before entering the 'flip' stage
  const computeFlipTransforms = (): Record<number, string> => {
    const targets = document.querySelectorAll<HTMLElement>(targetSelector)
    const next: Record<number, string> = {}

    WORDMARK.forEach((_, wordIdx) => {
      const sourceEl = sourceRefs.current[wordIdx]
      const targetEl = targets[wordIdx]
      if (!sourceEl || !targetEl) return

      const sRect = sourceEl.getBoundingClientRect()
      const tRect = targetEl.getBoundingClientRect()
      if (sRect.width === 0 || sRect.height === 0 || tRect.width === 0 || tRect.height === 0) {
        return
      }

      const sCenterX = sRect.left + sRect.width / 2
      const sCenterY = sRect.top + sRect.height / 2
      const tCenterX = tRect.left + tRect.width / 2
      const tCenterY = tRect.top + tRect.height / 2

      const dx = tCenterX - sCenterX
      const dy = tCenterY - sCenterY
      const scale = Math.max(0.28, Math.min(1.5, tRect.height / sRect.height))

      next[wordIdx] = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
    })

    return next
  }

  useLayoutEffect(() => {
    if (!active) return
    markIntroPlayed()

    let cancelled = false
    const timers: number[] = []
    let raf1 = 0
    let raf2 = 0

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn()
      }, ms)
      timers.push(id)
    }

    if (reducedMotion) {
      // Gentle immediate fade reveal for reduced-motion users
      raf1 = window.requestAnimationFrame(() => {
        if (!cancelled) setStage('reveal')
      })
      schedule(() => {
        setStage('done')
        setActive(false)
      }, 200)

      return () => {
        cancelled = true
        if (raf1) window.cancelAnimationFrame(raf1)
        timers.forEach((id) => window.clearTimeout(id))
      }
    }

    const startTimeline = () => {
      if (cancelled) return

      // Phase 1: Highlight CODYSSEY letters & stagger-fade unused letters
      raf1 = window.requestAnimationFrame(() => {
        if (cancelled) return
        setStage('highlight')
      })

      // Phase 2: Measure target wordmark character rects & glide via FLIP transforms
      schedule(() => {
        const transforms = computeFlipTransforms()
        setFlipTransforms(transforms)
        raf2 = window.requestAnimationFrame(() => {
          if (!cancelled) setStage('flip')
        })
      }, timing.highlightHoldMs + timing.flipStartMs)

      // Phase 3: Fade the background veil away to reveal the already-mounted hero
      schedule(() => {
        setStage('reveal')
      }, timing.highlightHoldMs + timing.veilFadeStartMs)

      // Phase 4: Remove all temporary preloader elements cleanly from the DOM
      schedule(() => {
        setStage('done')
        setActive(false)
      }, timing.highlightHoldMs + timing.veilFadeStartMs + timing.veilFadeMs + 40)
    }

    // Non-blocking essential font check with fast fallback race
    let fontSettled = false
    const kickOff = () => {
      if (fontSettled || cancelled) return
      fontSettled = true
      startTimeline()
    }

    const fontRaceTimer = window.setTimeout(kickOff, timing.fontRaceMs)
    timers.push(fontRaceTimer)

    if (document.fonts && typeof document.fonts.load === 'function') {
      document.fonts
        .load('700 1em "Space Grotesk"')
        .then(kickOff, kickOff)
    } else {
      kickOff()
    }

    return () => {
      cancelled = true
      if (raf1) window.cancelAnimationFrame(raf1)
      if (raf2) window.cancelAnimationFrame(raf2)
      timers.forEach((id) => window.clearTimeout(id))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reducedMotion])

  if (!active || stage === 'done') return null

  const isHighlighting = stage === 'highlight' || stage === 'flip' || stage === 'reveal'
  const isFlipping = stage === 'flip' || stage === 'reveal'
  const isRevealing = stage === 'reveal'

  return (
    <div
      data-codyssey-preloader="true"
      data-stage={stage}
      aria-hidden="true"
      className="fixed inset-0 z-50 overflow-hidden select-none"
      style={{
        pointerEvents: isRevealing ? 'none' : 'auto',
        opacity: isRevealing ? 0 : 1,
        transition: `opacity ${timing.veilFadeMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      }}
    >
      {/* Warm Codyssey peach/cream backdrop */}
      <div
        className="absolute inset-0 bg-[var(--bg-peach)]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 60% at 50% 45%, #fff8f0 0%, #f7e2d4 75%)',
          opacity: isRevealing ? 0 : 1,
          transition: `opacity ${timing.veilFadeMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      />

      {/* Responsive Typographic Field */}
      <div
        className="relative z-10 grid h-full w-full items-center justify-items-center px-4 py-12 sm:px-8 sm:py-16"
        style={{
          gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))`,
        }}
      >
        {cells.map((cell) => {
          if (cell.isSelected && cell.wordIdx !== undefined) {
            const flipTransform = isFlipping ? flipTransforms[cell.wordIdx] : undefined
            const flipDelay = cell.wordIdx * timing.flipStaggerMs
            const isFirst = cell.wordIdx === 0

            return (
              <span
                key={cell.idx}
                ref={(el) => {
                  sourceRefs.current[cell.wordIdx!] = el
                }}
                data-preloader-letter={cell.char}
                className="font-display inline-flex items-center justify-center font-bold leading-none tracking-[-0.03em]"
                style={{
                  fontSize: 'clamp(1.65rem, 4.4vw, 3.35rem)',
                  color: isHighlighting ? (isFirst ? '#ff5a5f' : '#111111') : 'rgba(48, 37, 29, 0.32)',
                  transform: flipTransform ?? 'translate3d(0, 0, 0) scale(1)',
                  opacity: isRevealing ? 0 : 1,
                  willChange: 'transform, opacity',
                  transition: isFlipping
                    ? `transform ${timing.flipDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${flipDelay}ms, color 220ms ease, opacity ${Math.round(timing.veilFadeMs * 0.7)}ms ease`
                    : 'color 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
                }}
              >
                {cell.char}
              </span>
            )
          }

          const fadeDelay = Math.round(cell.staggerRatio * timing.auxStaggerMs)

          return (
            <span
              key={cell.idx}
              className="font-display inline-flex items-center justify-center font-semibold leading-none tracking-[-0.02em]"
              style={{
                fontSize: 'clamp(1.35rem, 3.4vw, 2.5rem)',
                color: 'rgba(48, 37, 29, 0.22)',
                opacity: isHighlighting ? 0 : 1,
                transform: isHighlighting ? 'scale(0.92)' : 'scale(1)',
                willChange: 'transform, opacity',
                transition: `opacity ${timing.auxFadeMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${fadeDelay}ms, transform ${timing.auxFadeMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${fadeDelay}ms`,
              }}
            >
              {cell.char}
            </span>
          )
        })}
      </div>
    </div>
  )
}
