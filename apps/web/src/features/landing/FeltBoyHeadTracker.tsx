import { useEffect, useRef } from 'react'

const VIDEO_SRC =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260826_041744_63efcd78-bf7d-4039-99e2-2461e8a61903.mp4'
const SENSITIVITY = 0.8

export default function FeltBoyHeadTracker() {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let prevX: number | null = null
    let targetTime = 0
    let seeking = false

    const seekToTarget = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return
      seeking = true
      video.currentTime = targetTime
    }

    const onLoadedMetadata = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return
      targetTime = video.duration * 0.5
      if (!seeking) seekToTarget()
    }

    const onSeeked = () => {
      seeking = false
      if (Math.abs(video.currentTime - targetTime) > 0.001) {
        seekToTarget()
      }
    }

    const onMouseMove = (event: MouseEvent) => {
      const duration = video.duration
      if (!Number.isFinite(duration) || duration <= 0) return

      if (prevX === null) {
        prevX = event.clientX
        return
      }

      const delta = event.clientX - prevX
      prevX = event.clientX

      const timeOffset = (delta / Math.max(window.innerWidth, 1)) * SENSITIVITY * duration
      targetTime = Math.min(duration, Math.max(0, targetTime + timeOffset))

      if (!seeking) {
        seekToTarget()
      }
    }

    if (video.readyState >= 1) {
      onLoadedMetadata()
    }

    video.addEventListener('loadedmetadata', onLoadedMetadata)
    video.addEventListener('seeked', onSeeked)
    window.addEventListener('mousemove', onMouseMove, { passive: true })

    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata)
      video.removeEventListener('seeked', onSeeked)
      window.removeEventListener('mousemove', onMouseMove)
    }
  }, [])

  return (
    <div className="pointer-events-none absolute inset-0 select-none overflow-hidden" aria-hidden="true">
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        muted
        playsInline
        preload="auto"
        className="h-full w-full object-cover"
        style={{ objectPosition: '70% center' }}
      />
      {/* Warm peach glaze to harmonize video tones with Codyssey's #f7e2d4 palette */}
      <div className="absolute inset-0 bg-[#f7e2d4]/15 mix-blend-soft-light" />
      {/* Desktop left-to-right peach scrim: crisp #111 text on left, clear character on right */}
      <div
        className="hidden lg:block absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, #f7e2d4 0%, rgba(247, 226, 212, 0.94) 36%, rgba(247, 226, 212, 0.55) 54%, rgba(247, 226, 212, 0.08) 72%, rgba(247, 226, 212, 0) 100%)',
        }}
      />
      {/* Mobile top-to-bottom peach scrim so hero copy remains legible */}
      <div
        className="lg:hidden absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(247, 226, 212, 0.92) 0%, rgba(247, 226, 212, 0.78) 48%, rgba(247, 226, 212, 0.25) 100%)',
        }}
      />
      {/* Seamless bottom melt into the peach Campus Teaser Bar below */}
      <div
        className="absolute inset-x-0 bottom-0 h-24"
        style={{
          background: 'linear-gradient(to top, #f7e2d4 0%, rgba(247, 226, 212, 0) 100%)',
        }}
      />
    </div>
  )
}
