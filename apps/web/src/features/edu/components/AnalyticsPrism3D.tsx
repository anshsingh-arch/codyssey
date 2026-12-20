import { useCallback, useEffect, useRef, useState } from 'react'
import { BarChart3, Hexagon, Orbit, RotateCcw } from 'lucide-react'
import { useReducedMotion } from '../../../world/config/useReducedMotion'
import type { ComparisonBenchmarkId, DomainMetric } from './performanceMetrics'
import { BENCHMARK_OPTIONS } from './performanceMetrics'

export interface AnalyticsPrism3DProps {
  domains: DomainMetric[]
  benchmark: ComparisonBenchmarkId
  selectedDomainId: DomainMetric['id']
  onSelectDomain: (id: DomainMetric['id']) => void
}

interface Box3D {
  cx: number
  cy: number
  cz: number
  w: number
  h: number
  d: number
  top: string
  front: string
  side: string
  stroke?: string | undefined
  strokeWidth?: number | undefined
  alpha?: number | undefined
}

interface ProjectedFace {
  pts: Array<[number, number]>
  fill: string
  stroke?: string | undefined
  strokeWidth?: number | undefined
  alpha?: number | undefined
  depth: number
}

const DEFAULT_YAW = -0.3
const DEFAULT_PITCH = 0.36
const RADAR_YAW = 0.24
const RADAR_PITCH = 0.44

const DOMAIN_SHADES: Record<
  DomainMetric['id'],
  { top: string; front: string; side: string }
> = {
  dsa: { top: '#ff9088', front: '#ff675f', side: '#cc443d' },
  labs: { top: '#ffd978', front: '#f0b93b', side: '#c8901d' },
  projects: { top: '#cbb4f6', front: '#9b7be0', side: '#7354b8' },
  debugging: { top: '#7ed5c5', front: '#3ca896', side: '#267d6f' },
  teaching: { top: '#f4c5a4', front: '#d8966c', side: '#b06e47' },
}

const BENCH_SHADE = {
  top: '#dce6f2',
  front: '#b7c7da',
  side: '#8ea3bc',
}

export function AnalyticsPrism3D({
  domains,
  benchmark,
  selectedDomainId,
  onSelectDomain,
}: AnalyticsPrism3DProps) {
  const reducedMotion = useReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)

  const [visualMode, setVisualMode] = useState<'bars' | 'crystal'>('bars')
  const [autoOrbit, setAutoOrbit] = useState(false)
  const [hoveredId, setHoveredId] = useState<DomainMetric['id'] | null>(null)

  const yawRef = useRef(DEFAULT_YAW)
  const targetYawRef = useRef(DEFAULT_YAW)
  const pitchRef = useRef(DEFAULT_PITCH)
  const targetPitchRef = useRef(DEFAULT_PITCH)
  const orbitPhaseRef = useRef(0)
  const animScoresRef = useRef<Record<string, number>>({})
  const animBenchRef = useRef<Record<string, number>>({})
  const rafRef = useRef<number>(0)
  const sizeRef = useRef<{ width: number; height: number }>({ width: 620, height: 344 })
  const hitZonesRef = useRef<Array<{ id: DomainMetric['id']; x: number; y: number; w: number; h: number }>>([])
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  })

  const benchmarkLabel =
    BENCHMARK_OPTIONS.find((b) => b.id === benchmark)?.label ?? 'Cohort avg'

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
      orbitPhaseRef.current += 0.0085
      targetYawRef.current =
        (visualMode === 'crystal' ? RADAR_YAW : DEFAULT_YAW) +
        Math.sin(orbitPhaseRef.current) * 0.34
      keepGoing = true
    }

    const lerp = reducedMotion ? 1 : 0.14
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

    for (const d of domains) {
      const targetS = d.score
      const targetB = d.benchmarks[benchmark]
      const prevS = animScoresRef.current[d.id]
      const prevB = animBenchRef.current[d.id]
      if (prevS === undefined) {
        animScoresRef.current[d.id] = reducedMotion ? targetS : Math.max(8, targetS * 0.18)
        if (!reducedMotion) keepGoing = true
      } else if (Math.abs(targetS - prevS) > 0.3 && !reducedMotion) {
        animScoresRef.current[d.id] = prevS + (targetS - prevS) * 0.15
        keepGoing = true
      } else {
        animScoresRef.current[d.id] = targetS
      }

      if (prevB === undefined) {
        animBenchRef.current[d.id] = reducedMotion ? targetB : Math.max(8, targetB * 0.18)
        if (!reducedMotion) keepGoing = true
      } else if (Math.abs(targetB - prevB) > 0.3 && !reducedMotion) {
        animBenchRef.current[d.id] = prevB + (targetB - prevB) * 0.15
        keepGoing = true
      } else {
        animBenchRef.current[d.id] = targetB
      }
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
    const isCompact = width < 440

    const scale = Math.min(width / (isCompact ? 490 : 530), height / 300, 1.2)
    const originX = width * 0.5
    const originY = visualMode === 'crystal' ? height * 0.64 : height * 0.8

    const project = (wx: number, wy: number, wz: number): [number, number, number] => {
      const sx = wx * scale
      const sy = wy * scale
      const sz = wz * scale
      const rx = sx * cosY - sz * sinY
      const rz = sx * sinY + sz * cosY
      const ry = sy * cosP - rz * sinP
      const depth = sy * sinP + rz * cosP
      return [originX + rx, originY - ry, depth]
    }

    const nextHitZones: Array<{ id: DomainMetric['id']; x: number; y: number; w: number; h: number }> = []

    if (visualMode === 'bars') {
      const maxH = 166
      // Calibrated horizontal grid lines (0%, 50%, 100%)
      ctx.save()
      ctx.font = `600 ${Math.max(9.5, Math.round(10 * scale))}px "JetBrains Mono", ui-monospace, monospace`
      ctx.textBaseline = 'middle'
      for (const pct of [0, 50, 100]) {
        const wy = (pct / 100) * maxH
        const [lx, ly] = project(-244, wy, -64)
        const [rx, ry] = project(244, wy, -64)
        ctx.beginPath()
        ctx.setLineDash(pct === 0 ? [] : [4, 4])
        ctx.strokeStyle = pct === 0 ? 'rgba(48, 37, 29, 0.24)' : 'rgba(48, 37, 29, 0.14)'
        ctx.lineWidth = 1
        ctx.moveTo(Math.max(10, lx), ly)
        ctx.lineTo(Math.min(width - 10, rx), ry)
        ctx.stroke()
        ctx.setLineDash([])
        if (pct > 0) {
          ctx.fillStyle = 'rgba(92, 71, 58, 0.78)'
          ctx.textAlign = 'left'
          ctx.fillText(`${pct}%`, 12, Math.max(14, ly - 9))
        }
      }
      ctx.restore()

      const faces: ProjectedFace[] = []
      const pushBox = (b: Box3D) => {
        const x0 = b.cx - b.w * 0.5
        const x1 = b.cx + b.w * 0.5
        const y0 = b.cy
        const y1 = b.cy + b.h
        const z0 = b.cz - b.d * 0.5
        const z1 = b.cz + b.d * 0.5

        const p000 = project(x0, y0, z0)
        const p100 = project(x1, y0, z0)
        const p101 = project(x1, y0, z1)
        const p001 = project(x0, y0, z1)
        const p010 = project(x0, y1, z0)
        const p110 = project(x1, y1, z0)
        const p111 = project(x1, y1, z1)
        const p011 = project(x0, y1, z1)

        faces.push({
          pts: [[p010[0], p010[1]], [p110[0], p110[1]], [p111[0], p111[1]], [p011[0], p011[1]]],
          fill: b.top,
          stroke: b.stroke,
          strokeWidth: b.strokeWidth,
          alpha: b.alpha,
          depth: (p010[2] + p110[2] + p111[2] + p011[2]) * 0.25 + 0.03,
        })

        if (cosY >= 0) {
          faces.push({
            pts: [[p011[0], p011[1]], [p111[0], p111[1]], [p101[0], p101[1]], [p001[0], p001[1]]],
            fill: b.front,
            stroke: b.stroke,
            strokeWidth: b.strokeWidth,
            alpha: b.alpha,
            depth: (p011[2] + p111[2] + p101[2] + p001[2]) * 0.25,
          })
        } else {
          faces.push({
            pts: [[p010[0], p010[1]], [p110[0], p110[1]], [p100[0], p100[1]], [p000[0], p000[1]]],
            fill: b.front,
            stroke: b.stroke,
            strokeWidth: b.strokeWidth,
            alpha: b.alpha,
            depth: (p010[2] + p110[2] + p100[2] + p000[2]) * 0.25,
          })
        }

        if (sinY >= 0) {
          faces.push({
            pts: [[p010[0], p010[1]], [p011[0], p011[1]], [p001[0], p001[1]], [p000[0], p000[1]]],
            fill: b.side,
            stroke: b.stroke,
            strokeWidth: b.strokeWidth,
            alpha: b.alpha,
            depth: (p010[2] + p011[2] + p001[2] + p000[2]) * 0.25,
          })
        } else {
          faces.push({
            pts: [[p110[0], p110[1]], [p111[0], p111[1]], [p101[0], p101[1]], [p100[0], p100[1]]],
            fill: b.side,
            stroke: b.stroke,
            strokeWidth: b.strokeWidth,
            alpha: b.alpha,
            depth: (p110[2] + p111[2] + p101[2] + p100[2]) * 0.25,
          })
        }
      }

      // Architectural stage deck
      pushBox({
        cx: 0,
        cy: -14,
        cz: 0,
        w: 468,
        h: 14,
        d: 120,
        top: '#f3dfd0',
        front: '#e1c5b1',
        side: '#cba891',
        stroke: 'rgba(48, 37, 29, 0.55)',
        strokeWidth: 1.2,
      })

      const spacing = 88
      const startX = -((domains.length - 1) * spacing) / 2
      const anchors: Array<{
        domain: DomainMetric
        x: number
        myH: number
        benchH: number
        isSelected: boolean
      }> = []

      domains.forEach((d, idx) => {
        const cx = startX + idx * spacing
        const myScore = animScoresRef.current[d.id] ?? d.score
        const benchScore = animBenchRef.current[d.id] ?? d.benchmarks[benchmark]
        const myH = Math.max(12, (myScore / 100) * maxH)
        const benchH = Math.max(12, (benchScore / 100) * maxH)
        const isSelected = d.id === selectedDomainId
        const isHovered = d.id === hoveredId
        const shade = DOMAIN_SHADES[d.id]

        // Benchmark back comparison prism (cool silver-slate)
        pushBox({
          cx: cx + 10,
          cy: 0,
          cz: -24,
          w: 32,
          h: benchH,
          d: 26,
          top: BENCH_SHADE.top,
          front: BENCH_SHADE.front,
          side: BENCH_SHADE.side,
          stroke: isSelected ? '#111111' : 'rgba(48, 37, 29, 0.55)',
          strokeWidth: isSelected ? 1.5 : 1.1,
          alpha: isSelected ? 0.98 : 0.85,
        })

        // Your front mastery prism
        pushBox({
          cx: cx - 6,
          cy: 0,
          cz: 16,
          w: 44,
          h: myH,
          d: 36,
          top: shade.top,
          front: shade.front,
          side: shade.side,
          stroke: isSelected || isHovered ? '#111111' : 'rgba(17, 17, 17, 0.78)',
          strokeWidth: isSelected ? 2 : 1.4,
        })

        // Base plinth collar on selected domain
        if (isSelected) {
          pushBox({
            cx: cx - 6,
            cy: 0,
            cz: 16,
            w: 50,
            h: 6,
            d: 42,
            top: '#111111',
            front: '#111111',
            side: '#30251d',
            stroke: '#111111',
            strokeWidth: 1,
          })
        }

        const [bx, by] = project(cx, 0, 10)
        const [tx, ty] = project(cx, Math.max(myH, benchH) + 18, 0)
        nextHitZones.push({
          id: d.id,
          x: Math.min(bx, tx) - 34 * scale,
          y: ty - 16 * scale,
          w: 68 * scale,
          h: Math.abs(by - ty) + 28 * scale,
        })
        anchors.push({ domain: d, x: cx, myH, benchH, isSelected })
      })

      faces.sort((a, b) => a.depth - b.depth)
      for (const face of faces) {
        const first = face.pts[0]
        if (!first) continue
        ctx.save()
        if (face.alpha !== undefined) ctx.globalAlpha = face.alpha
        ctx.beginPath()
        ctx.moveTo(first[0], first[1])
        for (let i = 1; i < face.pts.length; i++) {
          const pt = face.pts[i]
          if (pt) ctx.lineTo(pt[0], pt[1])
        }
        ctx.closePath()
        ctx.fillStyle = face.fill
        ctx.fill()
        if (face.stroke) {
          ctx.strokeStyle = face.stroke
          ctx.lineWidth = face.strokeWidth ?? 1.4
          ctx.lineJoin = 'round'
          ctx.stroke()
        }
        ctx.restore()
      }

      // Draw crisp floor axis labels + selected domain delta callout
      const placedPills: Array<{ x0: number; x1: number; y0: number; y1: number }> = []
      for (const item of anchors) {
        const [lx, ly] = project(item.x - 4, -14, 62)
        ctx.save()
        ctx.font = `${item.isSelected ? 700 : 600} ${isCompact ? 10 : 11}px "Space Grotesk", Inter, sans-serif`
        ctx.fillStyle = item.isSelected ? '#111111' : '#5c473a'
        ctx.textAlign = 'center'
        ctx.fillText(item.domain.shortLabel, lx, Math.min(height - 10, ly + 8))
        ctx.restore()

        const topY = Math.max(item.myH, item.benchH) + 18
        const [px, py] = project(item.x, topY, 4)
        const delta = item.domain.score - item.domain.benchmarks[benchmark]
        const pillText = item.isSelected
          ? `${item.domain.score}% (${delta >= 0 ? '+' : ''}${delta}%)`
          : `${item.domain.score}%`

        ctx.save()
        ctx.font = `700 ${isCompact ? 10 : 11}px "JetBrains Mono", ui-monospace, monospace`
        const tw = ctx.measureText(pillText).width + 14
        const th = 22
        const tx = Math.min(Math.max(px, tw * 0.5 + 8), width - tw * 0.5 - 8)
        let ty = Math.max(16, py - 4)
        for (let k = 0; k < 3; k++) {
          const hit = placedPills.some(
            (p) =>
              tx - tw * 0.5 - 3 < p.x1 &&
              tx + tw * 0.5 + 3 > p.x0 &&
              ty - th * 0.5 - 3 < p.y1 &&
              ty + th * 0.5 + 3 > p.y0,
          )
          if (!hit) break
          ty = Math.max(16, ty - (th + 4))
        }
        placedPills.push({ x0: tx - tw * 0.5, x1: tx + tw * 0.5, y0: ty - th * 0.5, y1: ty + th * 0.5 })

        ctx.fillStyle = item.isSelected ? '#111111' : '#fffaf4'
        ctx.strokeStyle = '#111111'
        ctx.lineWidth = item.isSelected ? 1.8 : 1.3
        ctx.beginPath()
        ctx.roundRect(tx - tw * 0.5, ty - th * 0.5, tw, th, 8)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = item.isSelected ? (delta >= 0 ? '#7ce0b8' : '#ffc96d') : '#111111'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(pillText, tx, ty + 0.5)
        ctx.restore()
      }
    } else {
      // 3D RADAR CRYSTAL MODE — Extruded 3D pentagonal mastery polyhedron vs benchmark wireframe
      const radius = 148
      const count = domains.length
      const angleFor = (i: number) => -Math.PI * 0.5 + (i * Math.PI * 2) / count

      // 1. Concentric isometric calibration rings (25%, 50%, 75%, 100%)
      for (const ring of [0.25, 0.5, 0.75, 1]) {
        ctx.save()
        ctx.beginPath()
        for (let i = 0; i <= count; i++) {
          const a = angleFor(i % count)
          const [rx, ry] = project(Math.cos(a) * radius * ring, 0, Math.sin(a) * radius * ring)
          if (i === 0) ctx.moveTo(rx, ry)
          else ctx.lineTo(rx, ry)
        }
        ctx.closePath()
        if (ring === 1) {
          ctx.fillStyle = 'rgba(243, 223, 208, 0.55)'
          ctx.fill()
          ctx.strokeStyle = 'rgba(48, 37, 29, 0.48)'
          ctx.lineWidth = 1.5
        } else {
          ctx.setLineDash([4, 4])
          ctx.strokeStyle = 'rgba(48, 37, 29, 0.18)'
          ctx.lineWidth = 1
        }
        ctx.stroke()
        ctx.restore()
      }

      // Radial spokes
      ctx.save()
      ctx.strokeStyle = 'rgba(48, 37, 29, 0.18)'
      ctx.lineWidth = 1
      for (let i = 0; i < count; i++) {
        const a = angleFor(i)
        const [cx, cy] = project(0, 0, 0)
        const [ex, ey] = project(Math.cos(a) * radius, 0, Math.sin(a) * radius)
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(ex, ey)
        ctx.stroke()
      }
      ctx.restore()

      // 2. Benchmark 3D wireframe crystal shell (slate blue-grey dashed polygon extruded up)
      const benchH = 26
      const benchBot: Array<[number, number, number]> = []
      const benchTop: Array<[number, number, number]> = []
      domains.forEach((d, i) => {
        const a = angleFor(i)
        const r = (Math.max(12, animBenchRef.current[d.id] ?? d.benchmarks[benchmark]) / 100) * radius
        benchBot.push(project(Math.cos(a) * r, 0, Math.sin(a) * r))
        benchTop.push(project(Math.cos(a) * r, benchH, Math.sin(a) * r))
      })

      ctx.save()
      ctx.fillStyle = 'rgba(138, 164, 194, 0.18)'
      ctx.beginPath()
      benchTop.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])))
      ctx.closePath()
      ctx.fill()
      ctx.setLineDash([5, 4])
      ctx.strokeStyle = '#4e6785'
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      // 3. Your 3D extruded gold/coral mastery crystal prism
      const crystalFaces: ProjectedFace[] = []
      const myTopPts: Array<[number, number, number]> = []
      const myBotPts: Array<[number, number, number]> = []
      domains.forEach((d, i) => {
        const a = angleFor(i)
        const val = Math.max(12, animScoresRef.current[d.id] ?? d.score)
        const r = (val / 100) * radius
        const elev = 16 + (val / 100) * 44
        myBotPts.push(project(Math.cos(a) * r, 0, Math.sin(a) * r))
        myTopPts.push(project(Math.cos(a) * r, elev, Math.sin(a) * r))
      })

      // Side facets
      for (let i = 0; i < count; i++) {
        const next = (i + 1) % count
        const b0 = myBotPts[i]!
        const b1 = myBotPts[next]!
        const t1 = myTopPts[next]!
        const t0 = myTopPts[i]!
        crystalFaces.push({
          pts: [[b0[0], b0[1]], [b1[0], b1[1]], [t1[0], t1[1]], [t0[0], t0[1]]],
          fill: i % 2 === 0 ? 'rgba(240, 185, 59, 0.88)' : 'rgba(255, 103, 95, 0.84)',
          stroke: '#111111',
          strokeWidth: 1.4,
          depth: (b0[2] + b1[2] + t1[2] + t0[2]) * 0.25,
        })
      }

      // Top faceted cap converging to central apex
      const avgScore =
        domains.reduce((s, d) => s + (animScoresRef.current[d.id] ?? d.score), 0) / Math.max(1, count)
      const apex = project(0, 28 + (avgScore / 100) * 58, 0)
      for (let i = 0; i < count; i++) {
        const next = (i + 1) % count
        const t0 = myTopPts[i]!
        const t1 = myTopPts[next]!
        crystalFaces.push({
          pts: [[apex[0], apex[1]], [t0[0], t0[1]], [t1[0], t1[1]]],
          fill: i % 2 === 0 ? 'rgba(255, 217, 120, 0.94)' : 'rgba(255, 144, 136, 0.9)',
          stroke: '#111111',
          strokeWidth: 1.3,
          depth: (apex[2] + t0[2] + t1[2]) / 3 + 0.2,
        })
      }

      crystalFaces.sort((a, b) => a.depth - b.depth)
      for (const face of crystalFaces) {
        const first = face.pts[0]
        if (!first) continue
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(first[0], first[1])
        for (let i = 1; i < face.pts.length; i++) {
          const pt = face.pts[i]
          if (pt) ctx.lineTo(pt[0], pt[1])
        }
        ctx.closePath()
        ctx.fillStyle = face.fill
        ctx.fill()
        if (face.stroke) {
          ctx.strokeStyle = face.stroke
          ctx.lineWidth = face.strokeWidth ?? 1.3
          ctx.lineJoin = 'round'
          ctx.stroke()
        }
        ctx.restore()
      }

      // Axis labels + click hit zones
      domains.forEach((d, i) => {
        const a = angleFor(i)
        const [lx, ly] = project(Math.cos(a) * (radius + 32), 10, Math.sin(a) * (radius + 32))
        const isSelected = d.id === selectedDomainId
        const text = `${d.shortLabel} ${d.score}%`

        ctx.save()
        ctx.font = `700 ${isCompact ? 10 : 11}px "JetBrains Mono", ui-monospace, monospace`
        const tw = ctx.measureText(text).width + 14
        const th = 24
        const tx = Math.min(Math.max(lx, tw * 0.5 + 8), width - tw * 0.5 - 8)
        const ty = Math.min(Math.max(ly, 18), height - 18)

        nextHitZones.push({ id: d.id, x: tx - tw * 0.5, y: ty - th * 0.5, w: tw, h: th })

        ctx.fillStyle = isSelected ? '#111111' : '#fffaf4'
        ctx.strokeStyle = '#111111'
        ctx.lineWidth = isSelected ? 1.8 : 1.3
        ctx.beginPath()
        ctx.roundRect(tx - tw * 0.5, ty - th * 0.5, tw, th, 8)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = isSelected ? '#ffc96d' : '#111111'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, tx, ty + 0.5)
        ctx.restore()
      })
    }

    hitZonesRef.current = nextHitZones

    // Quiet legend pill in top-right of canvas
    ctx.save()
    ctx.font = '600 10.5px Inter, system-ui, sans-serif'
    const legendText = `Solid: You · Slate: ${benchmarkLabel}`
    const lw = ctx.measureText(legendText).width + 16
    const lx = width - lw - 10
    ctx.fillStyle = 'rgba(255, 250, 244, 0.92)'
    ctx.strokeStyle = 'rgba(48, 37, 29, 0.3)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.roundRect(lx, 10, lw, 22, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#30251d'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(legendText, lx + lw * 0.5, 21.5)
    ctx.restore()

    ctx.restore()
    return keepGoing
  }, [autoOrbit, benchmark, benchmarkLabel, domains, hoveredId, reducedMotion, selectedDomainId, visualMode])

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
        width: Math.max(300, Math.floor(rect.width)),
        height: Math.max(280, Math.floor(rect.height)),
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
  }, [scheduleDraw, domains, benchmark, selectedDomainId, visualMode, autoOrbit, hoveredId])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX
      const dy = e.clientY - dragRef.current.lastY
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragRef.current.moved = true
        setAutoOrbit(false)
      }
      dragRef.current.lastX = e.clientX
      dragRef.current.lastY = e.clientY
      targetYawRef.current = Math.max(-1.1, Math.min(1.1, targetYawRef.current + dx * 0.007))
      targetPitchRef.current = Math.max(0.14, Math.min(0.66, targetPitchRef.current + dy * 0.004))
      scheduleDraw()
      return
    }
    const rect = canvas.getBoundingClientRect()
    const cx = e.clientX - rect.left
    const cy = e.clientY - rect.top
    const hit = hitZonesRef.current.find(
      (z) => cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h,
    )
    setHoveredId(hit ? hit.id : null)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved
    dragRef.current.active = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (wasClick && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect()
      const cx = e.clientX - rect.left
      const cy = e.clientY - rect.top
      const hit = hitZonesRef.current.find(
        (z) => cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h,
      )
      if (hit) {
        setAutoOrbit(false)
        onSelectDomain(hit.id)
      }
    }
  }

  const switchMode = (mode: 'bars' | 'crystal') => {
    setVisualMode(mode)
    setAutoOrbit(false)
    targetYawRef.current = mode === 'crystal' ? RADAR_YAW : DEFAULT_YAW
    targetPitchRef.current = mode === 'crystal' ? RADAR_PITCH : DEFAULT_PITCH
    scheduleDraw()
  }

  const resetCamera = () => {
    setAutoOrbit(false)
    targetYawRef.current = visualMode === 'crystal' ? RADAR_YAW : DEFAULT_YAW
    targetPitchRef.current = visualMode === 'crystal' ? RADAR_PITCH : DEFAULT_PITCH
    scheduleDraw()
  }

  return (
    <div className="dash-card an-stage-panel">
      <div className="lb-stage-head">
        <div className="lb-stage-title-group">
          <div className="lb-stage-meta-row">
            <h2 className="lb-panel-title">3D performance matrix</h2>
            <span className="dash-badge dash-badge-amber">vs {benchmarkLabel}</span>
          </div>
          <p className="lb-panel-sub">
            Drag to rotate in 3D or select any competency pillar to compare against {benchmarkLabel.toLowerCase()}.
          </p>
        </div>

        <div className="lb-stage-controls" role="group" aria-label="3D analytics view controls">
          <button
            type="button"
            className="lb-ctrl-btn"
            aria-pressed={visualMode === 'bars'}
            data-active={visualMode === 'bars'}
            onClick={() => switchMode('bars')}
          >
            <BarChart3 size={14} strokeWidth={1.8} />
            <span>3D Bars</span>
          </button>
          <button
            type="button"
            className="lb-ctrl-btn"
            aria-pressed={visualMode === 'crystal'}
            data-active={visualMode === 'crystal'}
            onClick={() => switchMode('crystal')}
          >
            <Hexagon size={14} strokeWidth={1.8} />
            <span>3D Crystal</span>
          </button>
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
            onClick={resetCamera}
            aria-label="Reset 3D analytics camera"
          >
            <RotateCcw size={14} strokeWidth={1.8} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="lb-canvas-frame an-canvas-frame" ref={stageRef}>
        <canvas
          ref={canvasRef}
          className="lb-canvas"
          style={{ cursor: hoveredId ? 'pointer' : undefined }}
          role="img"
          aria-label={`Interactive 3D mastery comparison chart comparing your scores against ${benchmarkLabel}: ${domains.map((d) => `${d.label} ${d.score}% vs ${d.benchmarks[benchmark]}%`).join(', ')}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoveredId(null)}
        />
      </div>

      {/* Keyboard-accessible domain pill selector synced to 3D stage */}
      <div className="an-domain-pills" role="group" aria-label="Select competency domain">
        {domains.map((d) => {
          const isSelected = d.id === selectedDomainId
          const delta = d.score - d.benchmarks[benchmark]
          return (
            <button
              key={d.id}
              type="button"
              className="an-domain-pill"
              data-selected={isSelected}
              aria-pressed={isSelected}
              onClick={() => onSelectDomain(d.id)}
            >
              <span className="an-domain-dot" style={{ backgroundColor: d.accent }} aria-hidden="true" />
              <span className="an-domain-pill-label">{d.shortLabel}</span>
              <span className="dash-mono an-domain-pill-delta" data-positive={delta >= 0}>
                {delta >= 0 ? `+${delta}%` : `${delta}%`}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
