import { useEffect, useRef } from 'react'

const SRC =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260826_041744_63efcd78-bf7d-4039-99e2-2461e8a61903.mp4'
const SENSITIVITY = 0.8

/** Felt-tracker style damping: 1 - exp(-dt * 9), applied to a pointer-driven parallax. */
const DAMP = 9
const PARALLAX_PX = 18

export default function ScrubVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const video = videoRef.current
    const wrap = wrapRef.current
    if (!video || !wrap) return

    let prevX: number | null = null
    let targetTime = 0
    let seeking = false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: 0, y: 0 }
    const smooth = { x: 0, y: 0 }

    const seek = () => {
      if (!isFinite(video.duration)) return
      seeking = true
      video.currentTime = targetTime
    }

    const onSeeked = () => {
      seeking = false
      if (Math.abs(video.currentTime - targetTime) > 0.001) seek()
    }

    const onMove = (e: MouseEvent) => {
      pointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      pointer.y = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
      const d = video.duration
      if (!isFinite(d) || d <= 0) return
      if (prevX === null) prevX = e.clientX
      const delta = e.clientX - prevX
      prevX = e.clientX
      targetTime = Math.min(d, Math.max(0, targetTime + (delta / window.innerWidth) * SENSITIVITY * d))
      if (!seeking) seek()
    }

    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const f = 1 - Math.exp(-dt * DAMP)
      smooth.x += (pointer.x - smooth.x) * f
      smooth.y += (pointer.y - smooth.y) * f
      wrap.style.transform = `translate3d(${-smooth.x * PARALLAX_PX}px, ${-smooth.y * PARALLAX_PX * 0.6}px, 0) scale(1.06)`
      raf = requestAnimationFrame(tick)
    }
    if (!reduced) raf = requestAnimationFrame(tick)

    video.addEventListener('seeked', onSeeked)
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      video.removeEventListener('seeked', onSeeked)
      window.removeEventListener('mousemove', onMove)
    }
  }, [])

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#111111]">
      <div ref={wrapRef} className="absolute inset-0 will-change-transform">
        <video
          ref={videoRef}
          src={SRC}
          muted
          playsInline
          preload="auto"
          className="h-full w-full"
          style={{ objectFit: 'cover', objectPosition: '70% center' }}
        />
      </div>
      {/* warm felt-peach grade to tie into the Codyssey palette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111111]/55 via-[#111111]/10 to-[#f7e2d4]/10" />
    </div>
  )
}
