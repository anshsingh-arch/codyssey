import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../world/config/useReducedMotion'
import { CodysseyLogo } from '../../components/CodysseyLogo'
import './LogoCutoutPreloader.css'

export interface LogoCutoutTiming {
  /** Monogram + wordmark entrance hold duration (ms) */
  markInMs: number
  /** Horizontal aperture expansion duration (ms) */
  expandXMs: number
  /** Vertical aperture expansion duration (ms) */
  expandYMs: number
  /** Overlap between horizontal end and vertical start for fluid flow (ms) */
  phaseOverlapMs: number
  /** Logo FLIP glide duration into target logo slot (ms) */
  logoFlipMs: number
  /** Fraction of opening motion at which hero/content overlap triggers (0.78 = last ~22%) */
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

const MAX_READY_WAIT_MS = 5500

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

function shouldPlayCutoutIntro(alwaysPlay: boolean): boolean {
  if (typeof window === 'undefined') return false
  if (alwaysPlay) return true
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
  ready = true,
  alwaysPlay = false,
  subtitle = '3D Knowledge Campus',
  onHeroRevealOverlap,
  onComplete,
}: {
  timing?: LogoCutoutTiming
  logoTargetSelector?: string
  ready?: boolean
  alwaysPlay?: boolean
  subtitle?: string
  onHeroRevealOverlap?: () => void
  onComplete?: () => void
}) {
  const reducedMotion = useReducedMotion()
  const [active, setActive] = useState<boolean>(() => shouldPlayCutoutIntro(alwaysPlay))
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

  const readyRef = useRef(ready)
  const overlapFiredRef = useRef(false)
  const completeFiredRef = useRef(false)
  const onOverlapRef = useRef(onHeroRevealOverlap)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    readyRef.current = ready
  }, [ready])

  useEffect(() => {
    onOverlapRef.current = onHeroRevealOverlap
  }, [onHeroRevealOverlap])

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  // If preloader does not run (e.g., SPA back navigation on landing), signal immediately
  useEffect(() => {
    if (!active) {
      if (!overlapFiredRef.current) {
        overlapFiredRef.current = true
        onOverlapRef.current?.()
      }
      if (!completeFiredRef.current) {
        completeFiredRef.current = true
        onCompleteRef.current?.()
      }
    }
  }, [active])

  useLayoutEffect(() => {
    if (!active) return
    if (!alwaysPlay) {
      markCutoutIntroPlayed()
    }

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

    const fireComplete = () => {
      if (completeFiredRef.current) return
      completeFiredRef.current = true
      onCompleteRef.current?.()
    }

    if (reducedMotion) {
      const startReducedWait = performance.now()
      const waitUntilReady = (now: number) => {
        if (cancelled) return
        if (readyRef.current || now - startReducedWait >= MAX_READY_WAIT_MS) {
          fireOverlap()
          setReducedFading(true)
          schedule(() => {
            fireComplete()
            setActive(false)
          }, timing.reducedFadeMs + 40)
          return
        }
        rafId = window.requestAnimationFrame(waitUntilReady)
      }
      rafId = window.requestAnimationFrame(waitUntilReady)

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

    const expandYOffset = timing.expandXMs - timing.phaseOverlapMs
    const expandTotalMs = expandYOffset + timing.expandYMs
    const mountStartTime = performance.now()
    let openStartTime: number | null = null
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
      const elapsedSinceMount = now - mountStartTime

      if (openStartTime === null) {
        const minEntranceDone = elapsedSinceMount >= timing.markInMs
        const isReadyOrTimedOut = readyRef.current || elapsedSinceMount >= MAX_READY_WAIT_MS
        if (!minEntranceDone || !isReadyOrTimedOut) {
          applyAperture(0, 0, 0)
          rafId = window.requestAnimationFrame(tick)
          return
        }
        openStartTime = now
      }

      const openElapsed = now - openStartTime
      const progress = openElapsed / expandTotalMs

      // Overlap hero/scene reveal with the final ~22% of the opening motion
      if (progress >= timing.overlapAt) {
        fireOverlap()
      }

      if (openElapsed < expandTotalMs) {
        triggerLogoFlip()

        const isNarrow = window.innerWidth < 640
        const midW = isNarrow ? 0.86 : 0.78
        const slitH = isNarrow ? 0.13 : 0.11

        // Horizontal progress (0 -> 1 across expandXMs)
        const tx = Math.min(1, openElapsed / timing.expandXMs)
        const ex = easeInOutQuart(tx)

        // Vertical progress (starts smoothly during the final phaseOverlapMs of horizontal)
        const ty =
          openElapsed > expandYOffset
            ? Math.min(1, (openElapsed - expandYOffset) / timing.expandYMs)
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
        fireComplete()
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
      className="codyssey-preloader"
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
        <div data-aperture-curtains="true" className="codyssey-preloader-layer">
          <div ref={topCurtainRef} className="codyssey-preloader-curtain codyssey-preloader-curtain-top" />
          <div ref={bottomCurtainRef} className="codyssey-preloader-curtain codyssey-preloader-curtain-bottom" />
          <div ref={leftCurtainRef} className="codyssey-preloader-curtain codyssey-preloader-curtain-left" />
          <div ref={rightCurtainRef} className="codyssey-preloader-curtain codyssey-preloader-curtain-right" />

          {/* Subtle architectural hairline frame outlining the expanding aperture */}
          <div ref={frameRef} className="codyssey-preloader-frame" />
        </div>
      ) : (
        <div className="codyssey-preloader-solid" />
      )}

      {/* Centered Monogram + Restrained Brand Lockup */}
      <div className="codyssey-preloader-center">
        <div
          ref={logoWrapRef}
          data-preloader-monogram="true"
          className="codyssey-preloader-monogram"
          style={{
            opacity: logoFadingOut ? 0 : 1,
            transform: logoFlipTransform ?? 'translate3d(0, 0, 0) scale(1)',
            animation: logoFlipTransform || reducedMotion ? 'none' : undefined,
            transition: logoFlipTransform
              ? `transform ${timing.logoFlipMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease`
              : undefined,
          }}
        >
          <CodysseyLogo className="codyssey-preloader-logo-svg" variant="light" />
        </div>

        {/* Restrained Wordmark + Coral-to-Amber Hairline Sweep (fades out as aperture opens) */}
        {!reducedMotion && (
          <div
            className="codyssey-preloader-lockup"
            style={{
              opacity: apertureOpening ? 0 : 1,
              transform: apertureOpening
                ? 'translate3d(0, -6px, 0)'
                : 'translate3d(0, 0, 0)',
              animation: apertureOpening ? 'none' : undefined,
              transition: apertureOpening
                ? 'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
                : undefined,
            }}
          >
            <span className="codyssey-preloader-wordmark">CODYSSEY</span>
            <span className="codyssey-preloader-subtitle">{subtitle}</span>
            <span className="codyssey-preloader-track">
              <span
                className={`codyssey-preloader-bar${!ready && markVisible ? ' codyssey-preloader-bar-waiting' : ''}`}
              />
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
