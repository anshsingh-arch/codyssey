import { useCallback, useEffect, useRef, useState } from 'react'
import { Orbit, RotateCcw } from 'lucide-react'
import { useReducedMotion } from '../../../world/config/useReducedMotion'
import type { DomainMetric } from './performanceMetrics'

export interface ReportCore3DProps {
  letterGrade: string
  overallScore: number
  domains: DomainMetric[]
  selectedDomainId: DomainMetric['id']
  onSelectDomain: (id: DomainMetric['id']) => void
}

interface Face3D {
  pts: Array<[number, number]>
  fill: string
  stroke?: string | undefined
  strokeWidth?: number | undefined
  depth: number
}

const DEFAULT_YAW = 0.36
const DEFAULT_PITCH = 0.28

export function ReportCore3D({
  letterGrade,
  overallScore,
  domains,
  selectedDomainId,
  onSelectDomain,
}: ReportCore3DProps) {
  const reducedMotion = useReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)

  const [autoOrbit, setAutoOrbit] = useState(false)
  const yawRef = useRef(DEFAULT_YAW)
  const targetYawRef = useRef(DEFAULT_YAW)
  const pitchRef = useRef(DEFAULT_PITCH)
  const targetPitchRef = useRef(DEFAULT_PITCH)
  const orbitPhaseRef = useRef(0)
  const rafRef = useRef<number>(0)
  const sizeRef = useRef<{ width: number; height: number }>({ width: 380, height: 312 })
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  })

  const drawFrame = useCallback((): boolean => {
    const canvas = canvasRef.current
    if (!canvas) return false
    const { width, height } = sizeRef.current
    if (width <= 0 || height <= 0) return false

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pw = Math.floor(width * dpr)
    const ph = Math.floor(height * dpr)
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw
      canvas.height = ph
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    let keepGoing = false
    if (autoOrbit && !reducedMotion && !dragRef.current.active) {
      orbitPhaseRef.current += 0.012
      targetYawRef.current = DEFAULT_YAW + Math.sin(orbitPhaseRef.current) * 0.72
      keepGoing = true
    }

    const lerp = reducedMotion ? 1 : 0.12
    const dy = targetYawRef.current - yawRef.current
    const dp = targetPitchRef.current - pitchRef.current
    if (Math.abs(dy) > 0.0008 || Math.abs(dp) > 0.0008) {
      yawRef.current += dy * lerp
      pitchRef.current += dp * lerp
      keepGoing = true
    } else {
      yawRef.current = targetYawRef.current
      pitchRef.current = targetPitchRef.current
    }

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    const yaw = yawRef.current
    const pitch = pitchRef.current
    const cosY = Math.cos(yaw)
    const sinY = Math.sin(yaw)
    const cosP = Math.cos(pitch)
    const sinP = Math.sin(pitch)

    const scale = Math.min(width / 340, height / 280, 1.15)
    const cx = width * 0.5
    const cy = height * 0.52

    const project = (wx: number, wy: number, wz: number): [number, number, number] => {
      const sx = wx * scale
      const sy = wy * scale
      const sz = wz * scale
      const rx = sx * cosY - sz * sinY
      const rz = sx * sinY + sz * cosY
      const ry = sy * cosP - rz * sinP
      const depth = sy * sinP + rz * cosP
      return [cx + rx, cy - ry, depth]
    }

    // 1. Stepped Architectural Pedestal + Calibrated Orbital Progress Ring on Floor
    const ringRadius = 112
    const ringSegs = 48
    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= ringSegs; i++) {
      const a = (i / ringSegs) * Math.PI * 2
      const [px, py] = project(Math.cos(a) * ringRadius, -68, Math.sin(a) * ringRadius)
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fillStyle = 'rgba(243, 223, 208, 0.7)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(48, 37, 29, 0.35)'
    ctx.lineWidth = 1.4
    ctx.stroke()

    // Filled mastery progress arc around pedestal
    const fillEnd = Math.max(2, Math.round((overallScore / 100) * ringSegs))
    ctx.beginPath()
    for (let i = 0; i <= fillEnd; i++) {
      const a = -Math.PI * 0.5 + (i / ringSegs) * Math.PI * 2
      const [px, py] = project(Math.cos(a) * (ringRadius - 6), -66, Math.sin(a) * (ringRadius - 6))
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.strokeStyle = '#ff675f'
    ctx.lineWidth = 4 * scale
    ctx.lineCap = 'round'
    ctx.stroke()
    ctx.restore()

    // 2. Sculpted 3D Hexagonal Knowledge Core Crystal (Gold/Amber/Coral Facets)
    const sides = 6
    const midR = 66
    const topY = 74
    const upperY = 26
    const lowerY = -28
    const botY = -58

    const apex = project(0, topY, 0)
    const nadir = project(0, botY, 0)
    const upperRing: Array<[number, number, number]> = []
    const lowerRing: Array<[number, number, number]> = []

    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 6
      upperRing.push(project(Math.cos(a) * midR, upperY, Math.sin(a) * midR))
      lowerRing.push(project(Math.cos(a) * (midR * 0.88), lowerY, Math.sin(a) * (midR * 0.88)))
    }

    const faces: Face3D[] = []
    const topShades = ['#ffe394', '#ffd369', '#f2ba43', '#e5a92f', '#f6c85c', '#ffdd82']
    const midShades = ['#ffc96d', '#f0b33e', '#d69524', '#ff7e76', '#e85a52', '#f7be55']
    const botShades = ['#d8966c', '#b8764f', '#9a5d3a', '#c94c44', '#ab3831', '#cc8358']

    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides
      const u0 = upperRing[i]!
      const u1 = upperRing[next]!
      const l0 = lowerRing[i]!
      const l1 = lowerRing[next]!

      faces.push({
        pts: [[apex[0], apex[1]], [u0[0], u0[1]], [u1[0], u1[1]]],
        fill: topShades[i]!,
        stroke: '#111111',
        strokeWidth: 1.4,
        depth: (apex[2] + u0[2] + u1[2]) / 3,
      })

      faces.push({
        pts: [[u0[0], u0[1]], [u1[0], u1[1]], [l1[0], l1[1]], [l0[0], l0[1]]],
        fill: midShades[i]!,
        stroke: '#111111',
        strokeWidth: 1.5,
        depth: (u0[2] + u1[2] + l1[2] + l0[2]) / 4,
      })

      faces.push({
        pts: [[l0[0], l0[1]], [l1[0], l1[1]], [nadir[0], nadir[1]]],
        fill: botShades[i]!,
        stroke: '#111111',
        strokeWidth: 1.3,
        depth: (l0[2] + l1[2] + nadir[2]) / 3,
      })
    }

    // 3. Orbiting 3D Domain Satellite Nodes around the Crystal
    const satPoints: Array<{ domain: DomainMetric; pt: [number, number, number] }> = []
    domains.forEach((d, idx) => {
      const a = (idx / domains.length) * Math.PI * 2 + 0.35
      const elev = -18 + (d.score / 100) * 58
      const r = 104
      satPoints.push({ domain: d, pt: project(Math.cos(a) * r, elev, Math.sin(a) * r) })
    })

    // Draw back satellites behind crystal
    for (const s of satPoints) {
      if (s.pt[2] < 0) {
        const isSel = s.domain.id === selectedDomainId
        ctx.save()
        ctx.fillStyle = s.domain.accent
        ctx.strokeStyle = '#111111'
        ctx.lineWidth = isSel ? 2 : 1.3
        ctx.beginPath()
        ctx.arc(s.pt[0], s.pt[1], (isSel ? 9 : 6.5) * scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
    }

    // Paint crystal faces depth-sorted
    faces.sort((a, b) => a.depth - b.depth)
    for (const f of faces) {
      const first = f.pts[0]
      if (!first) continue
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(first[0], first[1])
      for (let i = 1; i < f.pts.length; i++) {
        const pt = f.pts[i]
        if (pt) ctx.lineTo(pt[0], pt[1])
      }
      ctx.closePath()
      ctx.fillStyle = f.fill
      ctx.fill()
      if (f.stroke) {
        ctx.strokeStyle = f.stroke
        ctx.lineWidth = f.strokeWidth ?? 1.4
        ctx.lineJoin = 'round'
        ctx.stroke()
      }
      ctx.restore()
    }

    // Draw front satellites in front of crystal
    for (const s of satPoints) {
      if (s.pt[2] >= 0) {
        const isSel = s.domain.id === selectedDomainId
        ctx.save()
        ctx.fillStyle = s.domain.accent
        ctx.strokeStyle = '#111111'
        ctx.lineWidth = isSel ? 2.2 : 1.4
        ctx.beginPath()
        ctx.arc(s.pt[0], s.pt[1], (isSel ? 9.5 : 7) * scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
    }

    // 4. Crisp Engraved Grade Emblem Centered on the Core Crystal
    const [badgeX, badgeY] = project(0, 4, 70)
    ctx.save()
    ctx.fillStyle = '#fffaf4'
    ctx.strokeStyle = '#111111'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(badgeX - 34, badgeY - 22, 68, 44, 12)
    ctx.fill()
    ctx.stroke()

    ctx.font = '700 20px "Space Grotesk", Inter, sans-serif'
    ctx.fillStyle = '#111111'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letterGrade, badgeX, badgeY - 4)

    ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace'
    ctx.fillStyle = '#5c473a'
    ctx.fillText(`${overallScore}%`, badgeX, badgeY + 13)
    ctx.restore()

    // Bottom caption
    ctx.save()
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace'
    ctx.fillStyle = '#5c473a'
    ctx.textAlign = 'center'
    ctx.fillText('Knowledge Core Mastery Seal', cx, height - 14)
    ctx.restore()

    ctx.restore()
    return keepGoing
  }, [autoOrbit, domains, letterGrade, overallScore, reducedMotion, selectedDomainId])

  const scheduleDraw = useCallback(() => {
    if (rafRef.current) return
    const tick = () => {
      rafRef.current = 0
      const more = drawFrame()
      if (more) rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }, [drawFrame])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const syncSize = () => {
      const rect = stage.getBoundingClientRect()
      sizeRef.current = {
        width: Math.max(260, Math.floor(rect.width)),
        height: Math.max(260, Math.floor(rect.height)),
      }
      scheduleDraw()
    }
    syncSize()
    const observer = new ResizeObserver(syncSize)
    observer.observe(stage)
    return () => {
      observer.disconnect()
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = 0
      }
    }
  }, [scheduleDraw])

  useEffect(() => {
    scheduleDraw()
  }, [scheduleDraw, autoOrbit, letterGrade, overallScore, selectedDomainId])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return
    const dx = e.clientX - dragRef.current.lastX
    const dy = e.clientY - dragRef.current.lastY
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) setAutoOrbit(false)
    dragRef.current.lastX = e.clientX
    dragRef.current.lastY = e.clientY
    targetYawRef.current += dx * 0.009
    targetPitchRef.current = Math.max(-0.25, Math.min(0.65, targetPitchRef.current + dy * 0.005))
    scheduleDraw()
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  return (
    <div className="dash-card rp-core-panel">
      <div className="lb-stage-head">
        <div className="lb-stage-title-group">
          <h2 className="lb-panel-title">3D mastery seal</h2>
          <p className="lb-panel-sub">
            Drag to rotate your Knowledge Core crystal. Each node tracks a core domain.
          </p>
        </div>

        <div className="lb-stage-controls">
          {!reducedMotion && (
            <button
              type="button"
              className="lb-ctrl-btn"
              aria-pressed={autoOrbit}
              data-active={autoOrbit}
              onClick={() => setAutoOrbit((v) => !v)}
            >
              <Orbit size={14} strokeWidth={1.8} />
              <span>Orbit</span>
            </button>
          )}
          <button
            type="button"
            className="lb-ctrl-btn"
            onClick={() => {
              setAutoOrbit(false)
              targetYawRef.current = DEFAULT_YAW
              targetPitchRef.current = DEFAULT_PITCH
              scheduleDraw()
            }}
            aria-label="Reset 3D seal angle"
          >
            <RotateCcw size={14} strokeWidth={1.8} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="lb-canvas-frame rp-core-frame" ref={stageRef}>
        <canvas
          ref={canvasRef}
          className="lb-canvas"
          role="img"
          aria-label={`3D Codyssey mastery crystal displaying grade ${letterGrade} and ${overallScore}% overall mastery`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>

      <div className="rp-core-legend" role="group" aria-label="Domain mastery nodes">
        {domains.map((d) => (
          <button
            key={d.id}
            type="button"
            className="an-domain-pill"
            data-selected={d.id === selectedDomainId}
            aria-pressed={d.id === selectedDomainId}
            onClick={() => onSelectDomain(d.id)}
          >
            <span className="an-domain-dot" style={{ backgroundColor: d.accent }} aria-hidden="true" />
            <span>{d.shortLabel}</span>
            <span className="dash-mono">{d.score}%</span>
          </button>
        ))}
      </div>
    </div>
  )
}
