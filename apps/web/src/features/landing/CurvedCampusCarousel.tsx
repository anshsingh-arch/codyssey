import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../world/config/useReducedMotion'

export interface CurvedZoneItem {
  id: string
  title: string
  image: string
  route: string
}

/**
 * Continuously gliding inner-cylinder 3D curved panorama screen with a clear,
 * uniform gap between every card and pronounced concave bow-tie curvature.
 * Never pauses on hover.
 */
export function CurvedCampusCarousel({
  zones,
  onNavigate,
}: {
  zones: readonly CurvedZoneItem[]
  onNavigate: (route: string) => void
}) {
  const reducedMotion = useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const total = zones.length
    const speed = reducedMotion ? 0 : 0.22
    let offset = 0
    let lastTime = performance.now()
    let rafId = 0

    const layout = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      offset = (offset + speed * dt) % total

      const stageW = stage.clientWidth || 1280
      const cardW = Math.min(395, Math.max(235, stageW * 0.285))
      // Generous arc gap so perspective projection preserves a crisp visible gap between every card
      const gapPx = Math.max(19, cardW * 0.068)
      const radius = cardW * 2.25
      const angleStep = (cardW + gapPx) / radius
      const half = total / 2

      for (let i = 0; i < total; i++) {
        const el = cardRefs.current[i]
        if (!el) continue

        let rel = (i - offset) % total
        if (rel > half) rel -= total
        if (rel < -half) rel += total

        const theta = rel * angleStep
        const absTheta = Math.abs(theta)
        const visible = absTheta < 1.38

        if (!visible) {
          el.style.opacity = '0'
          el.style.pointerEvents = 'none'
          continue
        }

        const x = radius * Math.sin(theta)
        const z = radius * (1 - Math.cos(theta)) - 170
        const rotY = -(theta * 180) / Math.PI

        el.style.width = `${cardW}px`
        el.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg)`
        el.style.opacity = absTheta > 1.12 ? String(Math.max(0, 1 - (absTheta - 1.12) / 0.26)) : '1'
        el.style.pointerEvents = 'auto'
        el.style.zIndex = String(Math.round(40 + absTheta * 30))
      }

      rafId = window.requestAnimationFrame(layout)
    }

    rafId = window.requestAnimationFrame(layout)
    return () => window.cancelAnimationFrame(rafId)
  }, [zones.length, reducedMotion])

  return (
    <div className="relative mt-1 w-full overflow-hidden py-2 sm:py-3">
      {/* Soft edge fades matching #fff8f0 section canvas */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-30 w-16 sm:w-32"
        style={{
          background:
            'linear-gradient(90deg, #fff8f0 0%, rgba(255, 248, 240, 0.78) 42%, rgba(255, 248, 240, 0) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-30 w-16 sm:w-32"
        style={{
          background:
            'linear-gradient(270deg, #fff8f0 0%, rgba(255, 248, 240, 0.78) 42%, rgba(255, 248, 240, 0) 100%)',
        }}
      />

      {/* Tight-perspective 3D concave cylinder stage */}
      <div
        ref={stageRef}
        className="relative mx-auto flex h-[205px] sm:h-[250px] lg:h-[280px] w-full items-center justify-center"
        style={{
          perspective: '480px',
          perspectiveOrigin: '50% 50%',
          transformStyle: 'preserve-3d',
        }}
      >
        {zones.map((zone, idx) => (
          <button
            key={zone.id}
            ref={(el) => {
              cardRefs.current[idx] = el
            }}
            type="button"
            onClick={() => onNavigate(zone.route)}
            title={zone.title}
            aria-label={`Open ${zone.title}`}
            style={{
              padding: 0,
              background: '#111817',
              border: '1px solid rgba(17, 17, 17, 0.14)',
              borderRadius: '14px',
              minHeight: 0,
            }}
            className="group absolute aspect-[16/9] overflow-hidden shadow-[0_12px_28px_rgba(48,37,29,0.14)] cursor-pointer will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
          >
            <img
              src={zone.image}
              alt={`${zone.title} inside Codyssey 3D Knowledge Campus`}
              loading="lazy"
              draggable={false}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/25 to-transparent opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 motion-reduce:transition-none"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#141413]/82 px-3 py-1 font-display text-[11px] font-bold tracking-tight text-white backdrop-blur-md opacity-0 translate-y-1.5 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:translate-y-0 motion-reduce:transition-none"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#ffc96d]" />
              {zone.title}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
