import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../world/config/useReducedMotion'
import { CodysseyLogo } from '../../components/CodysseyLogo'

export interface LogoCutoutTiming {
  /** Monogram + wordmark entrance hold duration (ms) */
  markInMs: number
  /** Horizontal aperture expansion duration (ms) */
  expandXMs: number
  /** Vertical aperture expansion duration (ms) */
  expandYMs: number
  /** Overlap between horizontal end and vertical start for fluid flow (ms) */
  phaseOverlapMs: number
  /** Logo FLIP glide duration into Navbar logo slot (ms) */
  logoFlipMs: number
  /** Fraction of total opening at which hero headline overlap triggers (0.78 = last ~22%) */
  overlapAt: number
  /** Reduced-motion gentle fade duration (ms) */
  reducedFadeMs: number
}

/**
 * Default timing profile (~1.65s total) tuned for a calm, fluid, luxury opening.
 * Adjust any value here or pass a `timing` prop.
 */
export const LOGO_CUTOUT_TIMING: LogoCutoutTiming = {
  markInMs: 420,
  expandXMs: 560,
  expandYMs: 780,
  phaseOverlapMs: 140,
  logoFlipMs: 820,
  overlapAt: 0.78,
  reducedFadeMs: 200,
}

/** Smooth S-curve with gentle acceleration and long luxury deceleration */
function easeInOutQuart(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2
}

/** Controlled expo-out deceleration */
function easeOutQuint(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return 1 - Math.pow(1 - x, 5)
}

let cutoutPlayedInMemory = false

function shouldPlayCutoutIntro(): boolean {
  if (typeof window === 'undefined') return false
  if (cutoutPlayedInMemory) return false

  const params = new URLSearchParams(window.location.search)
  if (params.get('intro') === '1') return true

  try {
    const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    if (navEntries[0]?.type === 'reload') return true
    if (window.sessionStorage.getItem('codyssey_cutout_intro_seen') === '1') {
      return false
    }
  } catch {
    // Ignore storage/performance restrictions
  }
  return true
}

function markCutoutIntroPlayed(): void {
  cutoutPlayedInMemory = true
  try {
    window.sessionStorage.setItem('codyssey_cutout_intro_seen', '1')
  } catch {
    // Ignore restricted storage
  }
}

export function LogoCutoutPreloader({
  timing = LOGO_CUTOUT_TIMING,
  logoTargetSelector = '[data-brand-logo="true"]',
  onHeroRevealOverlap,
}: {
  timing?: LogoCutoutTiming
  logoTargetSelector?: string
  onHeroRevealOverlap?: () => void
}) {
  const reducedMotion = useReducedMotion()
  const [active, setActive] = useState<boolean>(() => shouldPlayCutoutIntro())
  const [markVisible, setMarkVisible] = useState(false)
  const [apertureOpening, setApertureOpening] = useState(false)
  const [logoFlipTransform, setLogoFlipTransform] = useState<string | null>(null)
  const [logoFadingOut, setLogoFadingOut] = useState(false)
  const [reducedFading, setReducedFading] = useState(false)

  // 4 GPU-composited curtain panels forming a genuine rectangular cutout aperture
  const topCurtainRef = useRef<HTMLDivElement>(null)
  const bottomCurtainRef = useRef<HTMLDivElement>(null)
  const leftCurtainRef = useRef<HTMLDivElement>(null)
  const rightCurtainRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const logoWrapRef = useRef<HTMLDivElement>(null)

  const overlapFiredRef = useRef(false)
  const onOverlapRef = useRef(onHeroRevealOverlap)

  useEffect(() => {
    onOverlapRef.current = onHeroRevealOverlap
  }, [onHeroRevealOverlap])

  // If preloader does not run (e.g., SPA back navigation), signal hero immediately
  useEffect(() => {
    if (!active && !overlapFiredRef.current) {
      overlapFiredRef.current = true
      onOverlapRef.current?.()
    }
  }, [active])

  useLayoutEffect(() => {
    if (!active) return
    markCutoutIntroPlayed()

    let cancelled = false
    let rafId = 0
    const timers: number[] = []

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn()
      }, ms)
      timers.push(id)
    }

    const fireOverlap = () => {
      if (overlapFiredRef.current) return
      overlapFiredRef.current = true
      onOverlapRef.current?.()
    }

    if (reducedMotion) {
      fireOverlap()
      rafId = window.requestAnimationFrame(() => {
        if (!cancelled) setReducedFading(true)
      })
      schedule(() => setActive(false), timing.reducedFadeMs + 40)

      return () => {
        cancelled = true
        if (rafId) window.cancelAnimationFrame(rafId)
        timers.forEach((id) => window.clearTimeout(id))
      }
    }

    // Phase 1: Restrained monogram + micro-wordmark entrance
    rafId = window.requestAnimationFrame(() => {
      if (!cancelled) setMarkVisible(true)
    })

    const expandYStart = timing.markInMs + timing.expandXMs - timing.phaseOverlapMs
    const totalMs = expandYStart + timing.expandYMs
    const startTime = performance.now()
    let openingStarted = false

    /**
     * Updates all 4 GPU-composited curtain panels + architectural aperture frame
     * using ONLY `transform` and `opacity` (zero layout/paint per frame).
     */
    const applyAperture = (wFrac: number, hFrac: number, frameOpacity: number) => {
      const sideScale = Math.max(0, 1 - wFrac)
      const capScale = Math.max(0, 1 - hFrac)

      if (leftCurtainRef.current) {
        leftCurtainRef.current.style.transform = `scaleX(${sideScale.toFixed(5)})`
      }
      if (rightCurtainRef.current) {
        rightCurtainRef.current.style.transform = `scaleX(${sideScale.toFixed(5)})`
      }
      if (topCurtainRef.current) {
        topCurtainRef.current.style.transform = `scaleY(${capScale.toFixed(5)})`
      }
      if (bottomCurtainRef.current) {
        bottomCurtainRef.current.style.transform = `scaleY(${capScale.toFixed(5)})`
      }
      if (frameRef.current) {
        frameRef.current.style.transform = `scale3d(${Math.max(0.001, wFrac).toFixed(5)}, ${Math.max(0.001, hFrac).toFixed(5)}, 1)`
        frameRef.current.style.opacity = frameOpacity.toFixed(3)
      }
    }

    applyAperture(0, 0, 0)

    const triggerLogoFlip = () => {
      if (openingStarted) return
      openingStarted = true
      setApertureOpening(true)

      const sourceEl = logoWrapRef.current
      const targetEl = document.querySelector<HTMLElement>(logoTargetSelector)
      if (sourceEl && targetEl) {
        const sRect = sourceEl.getBoundingClientRect()
        const tRect = targetEl.getBoundingClientRect()
        if (sRect.width > 0 && tRect.width > 0) {
          const dx = tRect.left + tRect.width / 2 - (sRect.left + sRect.width / 2)
          const dy = tRect.top + tRect.height / 2 - (sRect.top + sRect.height / 2)
          const scale = Math.max(0.45, Math.min(1.15, tRect.width / sRect.width))
          setLogoFlipTransform(
            `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
          )
        }
      }
    }

    const tick = (now: number) => {
      if (cancelled) return
      const elapsed = now - startTime
      const progress = elapsed / totalMs

      // Overlap hero headline reveal with the final ~22% of the opening motion
      if (progress >= timing.overlapAt) {
        fireOverlap()
      }

      if (elapsed < timing.markInMs) {
        applyAperture(0, 0, 0)
      } else if (elapsed < totalMs) {
        triggerLogoFlip()

        const isNarrow = window.innerWidth < 640
        const midW = isNarrow ? 0.86 : 0.78
        const slitH = isNarrow ? 0.13 : 0.11

        // Horizontal progress (0 -> 1 across expandXMs)
        const tx = Math.min(1, (elapsed - timing.markInMs) / timing.expandXMs)
        const ex = easeInOutQuart(tx)

        // Vertical progress (starts smoothly during the final phaseOverlapMs of horizontal)
        const ty =
          elapsed > expandYStart
            ? Math.min(1, (elapsed - expandYStart) / timing.expandYMs)
            : 0
        const ey = easeOutQuint(ty)

        // Continuous width & height with zero velocity kink
        const wFrac = ex * midW + ey * (1.02 - midW)
        const hFrac = Math.min(1, ex * 1.45) * slitH + ey * (1.02 - slitH)

        // Crisp hairline aperture border fades in as slit opens and dissolves near full reveal
        const frameIn = Math.min(1, tx * 2.2)
        const frameOut = Math.max(0, 1 - ey * 1.45)
        const frameOpacity = frameIn * frameOut * 0.55

        applyAperture(wFrac, hFrac, frameOpacity)

        if (ty > 0.52) {
          setLogoFadingOut(true)
        }
      } else {
        applyAperture(1.02, 1.02, 0)
        fireOverlap()
        setActive(false)
        return
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      cancelled = true
      if (rafId) window.cancelAnimationFrame(rafId)
      timers.forEach((id) => window.clearTimeout(id))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reducedMotion])

  if (!active) return null

  return (
    <div
      data-codyssey-preloader="true"
      aria-hidden="true"
      className="fixed inset-0 z-50 overflow-hidden select-none"
      style={{
        pointerEvents: logoFadingOut || reducedFading ? 'none' : 'auto',
        opacity: reducedFading ? 0 : 1,
        transition: reducedMotion
          ? `opacity ${timing.reducedFadeMs}ms cubic-bezier(0.16, 1, 0.3, 1)`
          : undefined,
      }}
    >
      {/* 4 GPU-composited brand curtains forming a genuine rectangular cutout aperture */}
      {!reducedMotion ? (
        <div data-aperture-curtains="true" className="absolute inset-0">
          <div
            ref={topCurtainRef}
            className="absolute top-0 left-0 right-0 bg-[var(--bg-peach)]"
            style={{
              height: '50.5%',
              transformOrigin: 'top center',
              willChange: 'transform',
            }}
          />
          <div
            ref={bottomCurtainRef}
            className="absolute bottom-0 left-0 right-0 bg-[var(--bg-peach)]"
            style={{
              height: '50.5%',
              transformOrigin: 'bottom center',
              willChange: 'transform',
            }}
          />
          <div
            ref={leftCurtainRef}
            className="absolute top-0 bottom-0 left-0 bg-[var(--bg-peach)]"
            style={{
              width: '50.5%',
              transformOrigin: 'left center',
              willChange: 'transform',
            }}
          />
          <div
            ref={rightCurtainRef}
            className="absolute top-0 bottom-0 right-0 bg-[var(--bg-peach)]"
            style={{
              width: '50.5%',
              transformOrigin: 'right center',
              willChange: 'transform',
            }}
          />

          {/* Subtle architectural hairline frame outlining the expanding aperture */}
          <div
            ref={frameRef}
            className="pointer-events-none absolute inset-0 border border-[#30251d]/40"
            style={{
              transformOrigin: 'center center',
              opacity: 0,
              willChange: 'transform, opacity',
            }}
          />
        </div>
      ) : (
        <div className="absolute inset-0 bg-[var(--bg-peach)]" />
      )}

      {/* Centered Monogram + Restrained Brand Lockup */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <div
          ref={logoWrapRef}
          data-preloader-monogram="true"
          className="inline-flex items-center justify-center"
          style={{
            opacity: logoFadingOut ? 0 : markVisible || reducedMotion ? 1 : 0,
            transform:
              logoFlipTransform ??
              (markVisible || reducedMotion
                ? 'translate3d(0, 0, 0) scale(1)'
                : 'translate3d(0, 10px, 0) scale(0.86)'),
            willChange: 'transform, opacity',
            transition: logoFlipTransform
              ? `transform ${timing.logoFlipMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease`
              : `transform ${timing.markInMs}ms cubic-bezier(0.16, 1, 0.3, 1), opacity ${timing.markInMs}ms cubic-bezier(0.16, 1, 0.3, 1)`,
          }}
        >
          <CodysseyLogo className="h-16 w-16 sm:h-[72px] sm:w-[72px]" variant="light" />
        </div>

        {/* Restrained Wordmark + Coral-to-Amber Hairline Sweep (fades out as aperture opens) */}
        {!reducedMotion && (
          <div
            className="mt-4 flex flex-col items-center"
            style={{
              opacity: apertureOpening ? 0 : markVisible ? 1 : 0,
              transform: apertureOpening
                ? 'translate3d(0, -6px, 0)'
                : markVisible
                  ? 'translate3d(0, 0, 0)'
                  : 'translate3d(0, 8px, 0)',
              willChange: 'transform, opacity',
              transition: apertureOpening
                ? 'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
                : `opacity ${timing.markInMs}ms cubic-bezier(0.16, 1, 0.3, 1) 60ms, transform ${timing.markInMs}ms cubic-bezier(0.16, 1, 0.3, 1) 60ms`,
            }}
          >
            <span className="font-display text-lg font-bold tracking-[0.14em] text-[#111]">
              CODYSSEY
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#5a4638]/80">
              3D Knowledge Campus
            </span>
            <span className="mt-3 block h-[2px] w-24 overflow-hidden rounded-full bg-[#30251d]/12">
              <span
                className="block h-full w-full rounded-full bg-gradient-to-r from-[#ff5a5f] via-[#f6a21a] to-[#ffc96d]"
                style={{
                  transformOrigin: 'left center',
                  transform: markVisible ? 'scaleX(1)' : 'scaleX(0)',
                  transition: `transform ${timing.markInMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                }}
              />
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
