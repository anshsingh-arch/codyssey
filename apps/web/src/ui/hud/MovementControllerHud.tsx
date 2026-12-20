import { useEffect, useRef } from 'react'
import { Keyboard, Search } from 'lucide-react'
import { CAMERA_ZOOM_MAX, CAMERA_ZOOM_MIN, readControlTelemetry } from '../../world/player/walkInput'
import './MovementControllerHud.css'

const STATE_LABELS: Record<string, string> = {
  idle: 'IDLE',
  walk: 'WALK',
  sprint: 'SPRINT',
  crouch: 'CROUCH',
  jump: 'JUMP',
  fall: 'AIR',
  land: 'LAND',
}

export function MovementControllerHud({
  elevated = false,
}: {
  elevated?: boolean
}) {
  const puckRef = useRef<HTMLDivElement>(null)
  const lookPipRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef<HTMLSpanElement>(null)
  const zoomLabelRef = useRef<HTMLSpanElement>(null)
  const zoomFillRef = useRef<HTMLSpanElement>(null)

  const keyWRef = useRef<HTMLSpanElement>(null)
  const keyARef = useRef<HTMLSpanElement>(null)
  const keySRef = useRef<HTMLSpanElement>(null)
  const keyDRef = useRef<HTMLSpanElement>(null)
  const keyShiftRef = useRef<HTMLSpanElement>(null)
  const keySpaceRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let rafId = 0
    let smoothX = 0
    let smoothZ = 0
    let lastTime = performance.now()
    let lastPuckTransform = ''
    let lastLookTransform = ''
    let lastLookOpacity = ''
    let lastZoomTransform = ''

    const setPressed = (el: HTMLElement | null, pressed: boolean) => {
      if (!el) return
      const next = pressed ? 'true' : 'false'
      if (el.dataset.pressed !== next) el.dataset.pressed = next
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      const alpha = 1 - Math.exp(-18 * dt)
      const telemetry = readControlTelemetry()
      smoothX += (telemetry.moveX - smoothX) * alpha
      smoothZ += (telemetry.moveZ - smoothZ) * alpha
      if (Math.abs(smoothX) < 0.004) smoothX = 0
      if (Math.abs(smoothZ) < 0.004) smoothZ = 0

      const moving = Math.hypot(telemetry.moveX, telemetry.moveZ) > 0.06 || telemetry.motionState !== 'idle'

      if (puckRef.current) {
        const px = (smoothX * 19).toFixed(2)
        const pz = (smoothZ * 19).toFixed(2)
        const nextTransform = `translate3d(${px}px, ${pz}px, 0)`
        if (nextTransform !== lastPuckTransform) {
          lastPuckTransform = nextTransform
          puckRef.current.style.transform = nextTransform
        }
        const activeStr = moving ? 'true' : 'false'
        if (puckRef.current.dataset.active !== activeStr) {
          puckRef.current.dataset.active = activeStr
        }
      }

      const lookMag = Math.hypot(telemetry.lookX, telemetry.lookY)
      if (lookPipRef.current) {
        if (lookMag > 0.04) {
          const norm = Math.max(1, lookMag)
          const lx = ((telemetry.lookX / norm) * 29).toFixed(2)
          const ly = ((telemetry.lookY / norm) * 29).toFixed(2)
          const nextLook = `translate3d(${lx}px, ${ly}px, 0)`
          const nextOpacity = Math.min(1, lookMag * 1.4).toFixed(2)
          if (nextLook !== lastLookTransform) {
            lastLookTransform = nextLook
            lookPipRef.current.style.transform = nextLook
          }
          if (nextOpacity !== lastLookOpacity) {
            lastLookOpacity = nextOpacity
            lookPipRef.current.style.opacity = nextOpacity
          }
        } else if (lastLookOpacity !== '0') {
          lastLookOpacity = '0'
          lookPipRef.current.style.opacity = '0'
        }
      }

      if (stateRef.current) {
        const label = STATE_LABELS[telemetry.motionState] ?? 'IDLE'
        if (stateRef.current.textContent !== label) {
          stateRef.current.textContent = label
        }
        const movingAttr = telemetry.motionState !== 'idle' || moving ? 'true' : 'false'
        if (stateRef.current.dataset.moving !== movingAttr) {
          stateRef.current.dataset.moving = movingAttr
        }
      }

      if (zoomLabelRef.current) {
        const zoomText = `${telemetry.zoom.toFixed(1)}×`
        if (zoomLabelRef.current.textContent !== zoomText) {
          zoomLabelRef.current.textContent = zoomText
        }
      }

      if (zoomFillRef.current) {
        const ratio = Math.max(0, Math.min(1, (telemetry.zoom - CAMERA_ZOOM_MIN) / (CAMERA_ZOOM_MAX - CAMERA_ZOOM_MIN)))
        const nextZoom = `scaleX(${Math.max(0.06, ratio).toFixed(3)})`
        if (nextZoom !== lastZoomTransform) {
          lastZoomTransform = nextZoom
          zoomFillRef.current.style.transform = nextZoom
        }
      }

      setPressed(keyWRef.current, telemetry.keys.forward)
      setPressed(keyARef.current, telemetry.keys.left)
      setPressed(keySRef.current, telemetry.keys.backward)
      setPressed(keyDRef.current, telemetry.keys.right)
      setPressed(keyShiftRef.current, telemetry.keys.sprint)
      setPressed(keySpaceRef.current, telemetry.keys.jump)

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [])

  return (
    <aside
      className="move-hud"
      data-elevated={elevated}
      aria-label="Character movement controller"
    >
      <div className="move-hud-head">
        <span className="move-hud-mode">
          <Keyboard size={12} strokeWidth={2.4} />
          <span>Controls</span>
        </span>
        <span ref={stateRef} className="move-hud-state" data-moving="false">
          IDLE
        </span>
      </div>

      <div className="move-hud-body">
        <div className="move-hud-stick-ring" aria-hidden="true">
          <span className="move-hud-axis-h" />
          <span className="move-hud-axis-v" />
          <span className="move-hud-cardinal move-hud-cardinal-n">▲</span>
          <span className="move-hud-cardinal move-hud-cardinal-s">▼</span>
          <span className="move-hud-cardinal move-hud-cardinal-w">◀</span>
          <span className="move-hud-cardinal move-hud-cardinal-e">▶</span>
          <div ref={lookPipRef} className="move-hud-look-pip" />
          <div ref={puckRef} className="move-hud-puck" data-active="false" />
        </div>

        <div className="move-hud-keys" aria-hidden="true">
          <div className="move-hud-key-row">
            <span ref={keyWRef} className="move-hud-key" data-pressed="false">W</span>
          </div>
          <div className="move-hud-key-row">
            <span ref={keyARef} className="move-hud-key" data-pressed="false">A</span>
            <span ref={keySRef} className="move-hud-key" data-pressed="false">S</span>
            <span ref={keyDRef} className="move-hud-key" data-pressed="false">D</span>
          </div>
          <div className="move-hud-key-row">
            <span ref={keyShiftRef} className="move-hud-key move-hud-key-wide" data-pressed="false">SHIFT</span>
            <span ref={keySpaceRef} className="move-hud-key move-hud-key-wide" data-pressed="false">SPACE</span>
          </div>
        </div>
      </div>

      <div className="move-hud-zoom-row" aria-hidden="true">
        <span className="move-hud-zoom-label">
          <Search size={10} strokeWidth={2.5} />
          <span>Zoom</span>
        </span>
        <span className="move-hud-zoom-track">
          <span ref={zoomFillRef} className="move-hud-zoom-fill" />
        </span>
        <span ref={zoomLabelRef} className="move-hud-zoom-val">1.0×</span>
      </div>

      <p className="move-hud-foot">WASD: Move · Drag: Look · Scroll: Zoom</p>
    </aside>
  )
}
