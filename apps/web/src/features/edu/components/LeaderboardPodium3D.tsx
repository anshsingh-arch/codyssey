import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Crown, Eye, Medal, Orbit, RotateCcw, Trophy } from 'lucide-react'
import type { LeaderboardBoardSnapshot, LeaderboardEntry } from '../types/api'
import { useReducedMotion } from '../../../world/config/useReducedMotion'
import { formatXpDelta } from './leaderboardData'
import { DashFillingLine } from './DashboardMotion'

export interface LeaderboardPodium3DProps {
  board: LeaderboardBoardSnapshot
  selectedRank: 1 | 2 | 3
  onSelectRank: (rank: 1 | 2 | 3) => void
  isOfflinePreview?: boolean
}

interface StageBar {
  id: string
  kind: 'podium' | 'comparison'
  rank: number
  label: string
  shortName: string
  fullName: string
  username: string
  initials: string
  xp: number
  level: number
  problemsSolved: number
  isMe: boolean
  x: number
  width: number
  depth: number
  palette: {
    top: string
    front: string
    side: string
    badgeBg: string
    badgeInk: string
  }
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

const ISO_YAW = -0.26
const ISO_PITCH = 0.34
const FRONT_YAW = 0
const FRONT_PITCH = 0.14

const RANK_PALETTES = {
  1: {
    top: '#ffd978',
    front: '#f0b93b',
    side: '#c8901d',
    badgeBg: '#ffc96d',
    badgeInk: '#111111',
  },
  2: {
    top: '#e6edf5',
    front: '#c2d0df',
    side: '#93a5b8',
    badgeBg: '#dce6f2',
    badgeInk: '#111111',
  },
  3: {
    top: '#f4c5a4',
    front: '#d8966c',
    side: '#b06e47',
    badgeBg: '#f6d4bc',
    badgeInk: '#111111',
  },
  me: {
    top: '#ff9088',
    front: '#ff675f',
    side: '#cc443d',
    badgeBg: '#ff675f',
    badgeInk: '#111111',
  },
  challenger: {
    top: '#e8d7ca',
    front: '#cfb8a6',
    side: '#b09784',
    badgeBg: '#efe1d5',
    badgeInk: '#30251d',
  },
} as const

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName
}

function niceScaleTop(maxXp: number): number {
  const safe = Math.max(100, maxXp)
  if (safe <= 250) return Math.ceil(safe / 50) * 50
  if (safe <= 600) return Math.ceil(safe / 100) * 100
  if (safe <= 1500) return Math.ceil(safe / 200) * 200
  return Math.ceil(safe / 500) * 500
}

export function LeaderboardPodium3D({
  board,
  selectedRank,
  onSelectRank,
  isOfflinePreview = false,
}: LeaderboardPodium3DProps) {
  const reducedMotion = useReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)

  const [cameraMode, setCameraMode] = useState<'iso' | 'front'>('iso')
  const [autoOrbit, setAutoOrbit] = useState(false)
  const [hoveredRank, setHoveredRank] = useState<number | null>(null)

  const yawRef = useRef(ISO_YAW)
  const targetYawRef = useRef(ISO_YAW)
  const pitchRef = useRef(ISO_PITCH)
  const targetPitchRef = useRef(ISO_PITCH)
  const orbitAngleRef = useRef(0)
  const heightsRef = useRef<Record<string, number>>({})
  const rafRef = useRef<number>(0)
  const stageSizeRef = useRef<{ width: number; height: number }>({ width: 640, height: 340 })
  const hitZonesRef = useRef<Array<{ rank: 1 | 2 | 3; x: number; y: number; w: number; h: number }>>([])
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  })

  const { bars, scaleTop, meBar, comparisonTargetBar } = useMemo(() => {
    const topThree = board.top_three.slice(0, 3)
    const me = board.me
    const fourthEntry: LeaderboardEntry | undefined = board.entries[3]

    const maxVal = Math.max(
      1,
      ...topThree.map((e) => e.xp),
      me.xp,
      fourthEntry?.xp ?? 0,
    )
    const computedTop = niceScaleTop(maxVal * 1.06)

    const result: StageBar[] = []
    const slots: Array<{ rank: 1 | 2 | 3; x: number }> = [
      { rank: 2, x: -158 },
      { rank: 1, x: -50 },
      { rank: 3, x: 58 },
    ]

    for (const slot of slots) {
      const entry = topThree[slot.rank - 1]
      if (!entry) continue
      const isMe = entry.user_id === me.user_id
      result.push({
        id: `rank-${slot.rank}`,
        kind: 'podium',
        rank: slot.rank,
        label: `#${slot.rank}`,
        shortName: firstName(entry.full_name),
        fullName: entry.full_name,
        username: entry.username,
        initials: entry.avatar_initials,
        xp: entry.xp,
        level: entry.level,
        problemsSolved: entry.problems_solved,
        isMe,
        x: slot.x,
        width: slot.rank === 1 ? 74 : 66,
        depth: slot.rank === 1 ? 64 : 58,
        palette: RANK_PALETTES[slot.rank],
      })
    }

    // 4th comparison column: "You" when outside Top 3, or "#4 Challenger" when already inside Top 3
    let resolvedMeBar: StageBar | null = result.find((b) => b.isMe) ?? null
    if (!me.in_top_three) {
      const myColumn: StageBar = {
        id: 'comparison-slot',
        kind: 'comparison',
        rank: me.rank,
        label: `You · #${me.rank}`,
        shortName: 'You',
        fullName: me.full_name,
        username: me.username,
        initials: me.avatar_initials,
        xp: me.xp,
        level: me.level,
        problemsSolved: me.problems_solved,
        isMe: true,
        x: 186,
        width: 68,
        depth: 58,
        palette: RANK_PALETTES.me,
      }
      result.push(myColumn)
      resolvedMeBar = myColumn
    } else if (fourthEntry) {
      result.push({
        id: 'comparison-slot',
        kind: 'comparison',
        rank: 4,
        label: '#4 Cutoff',
        shortName: firstName(fourthEntry.full_name),
        fullName: fourthEntry.full_name,
        username: fourthEntry.username,
        initials: fourthEntry.avatar_initials,
        xp: fourthEntry.xp,
        level: fourthEntry.level,
        problemsSolved: fourthEntry.problems_solved,
        isMe: false,
        x: 186,
        width: 64,
        depth: 56,
        palette: RANK_PALETTES.challenger,
      })
    }

    const targetBar =
      result.find((b) => b.kind === 'podium' && b.rank === selectedRank) ??
      result.find((b) => b.kind === 'podium' && b.rank === 3) ??
      result[0] ??
      null

    return {
      bars: result,
      scaleTop: computedTop,
      meBar: resolvedMeBar,
      comparisonTargetBar: targetBar,
    }
  }, [board, selectedRank])

  const drawFrame = useCallback((): boolean => {
    const canvas = canvasRef.current
    if (!canvas) return false

    const { width, height } = stageSizeRef.current
    if (width <= 0 || height <= 0) return false
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pixelW = Math.floor(width * dpr)
    const pixelH = Math.floor(height * dpr)
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW
      canvas.height = pixelH
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    // Smooth camera and bar height interpolation
    let stillAnimating = false
    if (autoOrbit && !reducedMotion && !dragRef.current.active) {
      orbitAngleRef.current += 0.008
      targetYawRef.current = ISO_YAW + Math.sin(orbitAngleRef.current) * 0.28
      stillAnimating = true
    }

    const lerpRate = reducedMotion ? 1 : 0.14
    const dyaw = targetYawRef.current - yawRef.current
    const dpitch = targetPitchRef.current - pitchRef.current
    if (Math.abs(dyaw) > 0.0008 || Math.abs(dpitch) > 0.0008) {
      yawRef.current += dyaw * lerpRate
      pitchRef.current += dpitch * lerpRate
      stillAnimating = true
    } else {
      yawRef.current = targetYawRef.current
      pitchRef.current = targetPitchRef.current
    }

    const maxBarHeight = 176
    const targetHeights: Record<string, number> = {}
    for (const bar of bars) {
      const ratio = scaleTop > 0 ? Math.max(0.08, Math.min(1, bar.xp / scaleTop)) : 0.12
      const desired = Math.round(ratio * maxBarHeight)
      targetHeights[bar.id] = desired
      const prev = heightsRef.current[bar.id]
      if (prev === undefined) {
        heightsRef.current[bar.id] = reducedMotion ? desired : Math.max(14, desired * 0.2)
        if (!reducedMotion) stillAnimating = true
      } else {
        const diff = desired - prev
        if (Math.abs(diff) > 0.35 && !reducedMotion) {
          heightsRef.current[bar.id] = prev + diff * 0.16
          stillAnimating = true
        } else {
          heightsRef.current[bar.id] = desired
        }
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

    const isCompactStage = width < 440
    const scale = Math.min(width / (isCompactStage ? 495 : 510), height / 292, 1.24)
    const originX = width * 0.48
    const originY = height * 0.82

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

    // 1. Calibrated 3D Back Elevation Grid (0, 50%, 100% XP planes)
    const gridLevels = [
      { ratio: 0, label: '0 XP' },
      { ratio: 0.5, label: `${Math.round(scaleTop * 0.5).toLocaleString()} XP` },
      { ratio: 1, label: `${scaleTop.toLocaleString()} XP` },
    ]
    const gridLeft = -246
    const gridRight = 252
    const gridBackZ = -62

    ctx.save()
    ctx.font = `600 ${Math.max(9.5, Math.round(10 * scale))}px "JetBrains Mono", ui-monospace, monospace`
    ctx.textBaseline = 'middle'
    for (const lvl of gridLevels) {
      const wy = lvl.ratio * maxBarHeight
      const [lx, ly] = project(gridLeft, wy, gridBackZ)
      const [rx, ry] = project(gridRight, wy, gridBackZ)
      ctx.beginPath()
      ctx.setLineDash(lvl.ratio === 0 ? [] : [4, 4])
      ctx.strokeStyle = lvl.ratio === 0 ? 'rgba(48, 37, 29, 0.24)' : 'rgba(48, 37, 29, 0.14)'
      ctx.lineWidth = 1
      ctx.moveTo(Math.max(10, lx), ly)
      ctx.lineTo(Math.min(width - 10, rx), ry)
      ctx.stroke()
      ctx.setLineDash([])

      if (lvl.ratio > 0) {
        ctx.fillStyle = 'rgba(92, 71, 58, 0.78)'
        ctx.textAlign = 'left'
        ctx.fillText(lvl.label, 12, Math.max(14, ly - 9))
      }
    }
    ctx.restore()

    // 2. Collect 3D Boxes for Painter's Depth Sort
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

      // Top face
      faces.push({
        pts: [
          [p010[0], p010[1]],
          [p110[0], p110[1]],
          [p111[0], p111[1]],
          [p011[0], p011[1]],
        ],
        fill: b.top,
        stroke: b.stroke,
        strokeWidth: b.strokeWidth,
        alpha: b.alpha,
        depth: (p010[2] + p110[2] + p111[2] + p011[2]) * 0.25 + 0.03,
      })

      // Front or back face
      if (cosY >= 0) {
        faces.push({
          pts: [
            [p011[0], p011[1]],
            [p111[0], p111[1]],
            [p101[0], p101[1]],
            [p001[0], p001[1]],
          ],
          fill: b.front,
          stroke: b.stroke,
          strokeWidth: b.strokeWidth,
          alpha: b.alpha,
          depth: (p011[2] + p111[2] + p101[2] + p001[2]) * 0.25,
        })
      } else {
        faces.push({
          pts: [
            [p010[0], p010[1]],
            [p110[0], p110[1]],
            [p100[0], p100[1]],
            [p000[0], p000[1]],
          ],
          fill: b.front,
          stroke: b.stroke,
          strokeWidth: b.strokeWidth,
          alpha: b.alpha,
          depth: (p010[2] + p110[2] + p100[2] + p000[2]) * 0.25,
        })
      }

      // Left or right side face
      if (sinY >= 0) {
        faces.push({
          pts: [
            [p010[0], p010[1]],
            [p011[0], p011[1]],
            [p001[0], p001[1]],
            [p000[0], p000[1]],
          ],
          fill: b.side,
          stroke: b.stroke,
          strokeWidth: b.strokeWidth,
          alpha: b.alpha,
          depth: (p010[2] + p011[2] + p001[2] + p000[2]) * 0.25,
        })
      } else {
        faces.push({
          pts: [
            [p110[0], p110[1]],
            [p111[0], p111[1]],
            [p101[0], p101[1]],
            [p100[0], p100[1]],
          ],
          fill: b.side,
          stroke: b.stroke,
          strokeWidth: b.strokeWidth,
          alpha: b.alpha,
          depth: (p110[2] + p111[2] + p101[2] + p100[2]) * 0.25,
        })
      }
    }

    // Architectural studio base deck (Top 3 plinth + You plinth separated clearly)
    pushBox({
      cx: -50,
      cy: -14,
      cz: 0,
      w: 312,
      h: 14,
      d: 104,
      top: '#f3dfd0',
      front: '#e1c5b1',
      side: '#cba891',
      stroke: 'rgba(48, 37, 29, 0.55)',
      strokeWidth: 1.2,
    })

    if (bars.some((b) => b.kind === 'comparison')) {
      pushBox({
        cx: 186,
        cy: -14,
        cz: 0,
        w: 108,
        h: 14,
        d: 104,
        top: board.me.in_top_three ? '#efe1d5' : '#ffe4e0',
        front: board.me.in_top_three ? '#dac5b4' : '#f2c1ba',
        side: board.me.in_top_three ? '#c1a794' : '#d89c94',
        stroke: 'rgba(48, 37, 29, 0.55)',
        strokeWidth: 1.2,
      })
    }

    const nextHitZones: Array<{ rank: 1 | 2 | 3; x: number; y: number; w: number; h: number }> = []
    const barMeta: Array<{
      bar: StageBar
      h: number
      frontCenter: [number, number]
      topAnchor: [number, number]
    }> = []

    for (const bar of bars) {
      const h = Math.max(12, heightsRef.current[bar.id] ?? 16)
      const isSelected = bar.kind === 'podium' && bar.rank === selectedRank
      const isHovered = bar.kind === 'podium' && bar.rank === hoveredRank

      // Main proportional XP prism
      pushBox({
        cx: bar.x,
        cy: 0,
        cz: 0,
        w: bar.width,
        h,
        d: bar.depth,
        top: bar.palette.top,
        front: bar.palette.front,
        side: bar.palette.side,
        stroke: isSelected || isHovered || bar.isMe ? '#111111' : 'rgba(17, 17, 17, 0.78)',
        strokeWidth: isSelected ? 2 : 1.4,
      })

      // Crisp stepped plinth collar at the base for architectural grounding
      pushBox({
        cx: bar.x,
        cy: 0,
        cz: 0,
        w: bar.width + 8,
        h: 7,
        d: bar.depth + 8,
        top: bar.isMe ? '#ff675f' : bar.palette.top,
        front: bar.isMe ? '#d94d45' : bar.palette.side,
        side: bar.isMe ? '#b53830' : '#30251d',
        stroke: '#111111',
        strokeWidth: 1.2,
      })

      // Subtle architectural crest on #1 (clean geometric crown block — no random glitter)
      if (bar.kind === 'podium' && bar.rank === 1) {
        const crownBase = h + 8
        pushBox({
          cx: bar.x,
          cy: crownBase,
          cz: 0,
          w: 24,
          h: 7,
          d: 18,
          top: '#ffe694',
          front: '#ffc94a',
          side: '#d49a1e',
          stroke: '#111111',
          strokeWidth: 1.3,
        })
        for (const ox of [-8, 0, 8]) {
          pushBox({
            cx: bar.x + ox,
            cy: crownBase + 7,
            cz: 0,
            w: 5,
            h: ox === 0 ? 7 : 5,
            d: 6,
            top: '#fff2ba',
            front: '#ffc94a',
            side: '#d49a1e',
            stroke: '#111111',
            strokeWidth: 1.1,
          })
        }
      }

      // If current user IS already on the Top-3 podium, cap their column with a distinct coral marker slab
      if (bar.kind === 'podium' && bar.isMe) {
        pushBox({
          cx: bar.x,
          cy: h,
          cz: 0,
          w: bar.width - 10,
          h: 6,
          d: bar.depth - 10,
          top: '#ff9088',
          front: '#ff675f',
          side: '#cc443d',
          stroke: '#111111',
          strokeWidth: 1.2,
        })
      }

      const [fx, fy] = project(bar.x, Math.max(20, h * 0.52), bar.depth * 0.5 + 1)
      const hasGhostVolume =
        bar.isMe &&
        bar.kind === 'comparison' &&
        comparisonTargetBar !== null &&
        comparisonTargetBar.xp > bar.xp
      const ghostTop = hasGhostVolume
        ? Math.max(h, heightsRef.current[comparisonTargetBar.id] ?? h)
        : h
      const labelElevation =
        bar.kind === 'podium' && bar.rank === 1
          ? h + 34
          : hasGhostVolume
            ? ghostTop + 22
            : h + 20
      const [tx, ty] = project(bar.x, labelElevation, 0)
      barMeta.push({ bar, h, frontCenter: [fx, fy], topAnchor: [tx, ty] })

      if (bar.kind === 'podium' && (bar.rank === 1 || bar.rank === 2 || bar.rank === 3)) {
        const [bx, by] = project(bar.x, 0, 0)
        const [topX, topY] = project(bar.x, h + 20, 0)
        nextHitZones.push({
          rank: bar.rank,
          x: Math.min(bx, topX) - 42 * scale,
          y: topY - 18 * scale,
          w: 84 * scale,
          h: Math.abs(by - topY) + 32 * scale,
        })
      }
    }

    hitZonesRef.current = nextHitZones

    // Paint depth-sorted faces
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

    // Track all 2D screen-space pill rectangles to guarantee zero overlaps on every viewport
    const placedPills: Array<{ x0: number; x1: number; y0: number; y1: number }> = []

    // 3. 3D Gap Wireframe Volume + Sightline Bridge (makes "how far behind Top 3" visually unmistakable)
    if (meBar && comparisonTargetBar && comparisonTargetBar.id !== meBar.id) {
      const targetH = Math.max(12, heightsRef.current[comparisonTargetBar.id] ?? 16)
      const myH = Math.max(12, heightsRef.current[meBar.id] ?? 16)
      const xpGap = comparisonTargetBar.xp - meBar.xp

      if (xpGap > 0 && targetH > myH + 3) {
        // Draw translucent 3D wireframe "climb volume" directly above Your bar up to target's height
        const x0 = meBar.x - meBar.width * 0.5
        const x1 = meBar.x + meBar.width * 0.5
        const z0 = -meBar.depth * 0.5
        const z1 = meBar.depth * 0.5

        const b00 = project(x0, myH, z0)
        const b10 = project(x1, myH, z0)
        const b11 = project(x1, myH, z1)
        const b01 = project(x0, myH, z1)
        const t00 = project(x0, targetH, z0)
        const t10 = project(x1, targetH, z0)
        const t11 = project(x1, targetH, z1)
        const t01 = project(x0, targetH, z1)

        // Subtle translucent coral ghost fill on front & top of the gap volume
        ctx.save()
        ctx.fillStyle = 'rgba(255, 103, 95, 0.14)'
        ctx.beginPath()
        ctx.moveTo(b01[0], b01[1])
        ctx.lineTo(b11[0], b11[1])
        ctx.lineTo(t11[0], t11[1])
        ctx.lineTo(t01[0], t01[1])
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = 'rgba(255, 103, 95, 0.22)'
        ctx.beginPath()
        ctx.moveTo(t00[0], t00[1])
        ctx.lineTo(t10[0], t10[1])
        ctx.lineTo(t11[0], t11[1])
        ctx.lineTo(t01[0], t01[1])
        ctx.closePath()
        ctx.fill()

        // Crisp dashed edges of the climb volume
        ctx.setLineDash([4, 3])
        ctx.strokeStyle = '#b53830'
        ctx.lineWidth = 1.4
        const edges: Array<[[number, number, number], [number, number, number]]> = [
          [t00, t10],
          [t10, t11],
          [t11, t01],
          [t01, t00],
          [b01, t01],
          [b11, t11],
          [b10, t10],
          [b00, t00],
        ]
        ctx.beginPath()
        for (const [a, b] of edges) {
          ctx.moveTo(a[0], a[1])
          ctx.lineTo(b[0], b[1])
        }
        ctx.stroke()

        // Horizontal sightline bridge from target's top edge directly to the climb volume top
        const bridgeStart = project(
          comparisonTargetBar.x + comparisonTargetBar.width * 0.5,
          targetH,
          0,
        )
        const bridgeEnd = project(meBar.x - meBar.width * 0.5, targetH, 0)
        ctx.beginPath()
        ctx.setLineDash([5, 4])
        ctx.strokeStyle = '#111111'
        ctx.lineWidth = 1.5
        ctx.moveTo(bridgeStart[0], bridgeStart[1])
        ctx.lineTo(bridgeEnd[0], bridgeEnd[1])
        ctx.stroke()
        ctx.setLineDash([])

        // Gap callout badge anchored cleanly inside the climb volume
        const midY = targetH - myH >= 28 ? (myH + targetH) * 0.5 : targetH - 6
        const [gx, gy] = project(meBar.x, midY, z1 + 10)
        const gapText = isCompactStage
          ? `${formatXpDelta(xpGap).replace(' XP', '')} to #${comparisonTargetBar.rank}`
          : `${formatXpDelta(xpGap)} to #${comparisonTargetBar.rank}`
        ctx.font = `700 ${isCompactStage ? 10 : 11}px "JetBrains Mono", ui-monospace, monospace`
        const tw = ctx.measureText(gapText).width + 14
        const th = 22
        const clampedX = Math.min(Math.max(gx, tw * 0.5 + 8), width - tw * 0.5 - 8)
        const clampedY = Math.min(Math.max(gy, 44), height - 24)

        placedPills.push({
          x0: clampedX - tw * 0.5,
          x1: clampedX + tw * 0.5,
          y0: clampedY - th * 0.5,
          y1: clampedY + th * 0.5,
        })

        ctx.fillStyle = '#111111'
        ctx.strokeStyle = '#ff675f'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.roundRect(clampedX - tw * 0.5, clampedY - th * 0.5, tw, th, 8)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = '#fffaf4'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(gapText, clampedX, clampedY + 0.5)
        ctx.restore()
      }
    }

    // 4. Engraved Rank Labels + Non-Overlapping Floating Name/XP Pills
    for (const item of barMeta) {
      const { bar, frontCenter, topAnchor } = item
      const [fx, fy] = frontCenter
      const isSelected = bar.kind === 'podium' && bar.rank === selectedRank

      // Rank numeral engraved cleanly on front prism face
      ctx.save()
      ctx.font = `700 ${Math.max(13, Math.round((bar.rank === 1 ? 20 : 16) * scale))}px "Space Grotesk", Inter, sans-serif`
      ctx.fillStyle = '#111111'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`#${bar.rank}`, fx, fy)
      ctx.restore()

      // Floating pill above column with deterministic overlap avoidance
      const xpLabel = isCompactStage ? `${bar.xp.toLocaleString()}` : `${bar.xp.toLocaleString()} XP`
      const labelText = bar.isMe
        ? `You · ${xpLabel}`
        : `${bar.shortName} · ${xpLabel}`
      ctx.save()
      ctx.font = `600 ${isCompactStage ? 10 : 11}px "JetBrains Mono", ui-monospace, monospace`
      const tw = ctx.measureText(labelText).width + (isCompactStage ? 12 : 16)
      const th = isCompactStage ? 22 : 24
      const tx = Math.min(Math.max(topAnchor[0], tw * 0.5 + 8), width - tw * 0.5 - 8)
      let ty = Math.max(16, topAnchor[1] - 4)

      for (let attempt = 0; attempt < 4; attempt++) {
        const collides = placedPills.some(
          (p) =>
            tx - tw * 0.5 - 4 < p.x1 &&
            tx + tw * 0.5 + 4 > p.x0 &&
            ty - th * 0.5 - 3 < p.y1 &&
            ty + th * 0.5 + 3 > p.y0,
        )
        if (!collides) break
        ty = Math.max(16, ty - (th + 5))
      }
      placedPills.push({ x0: tx - tw * 0.5, x1: tx + tw * 0.5, y0: ty - th * 0.5, y1: ty + th * 0.5 })

      const activeBg = bar.isMe ? '#ff675f' : isSelected ? '#111111' : '#fffaf4'
      const activeText = bar.isMe ? '#111111' : isSelected ? '#ffc96d' : '#111111'

      ctx.fillStyle = activeBg
      ctx.strokeStyle = '#111111'
      ctx.lineWidth = isSelected || bar.isMe ? 1.8 : 1.4
      ctx.beginPath()
      ctx.roundRect(tx - tw * 0.5, ty - th * 0.5, tw, th, 8)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = activeText
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(labelText, tx, ty + 0.5)
      ctx.restore()
    }

    // 5. Subtle floor captions for the two stage zones
    ctx.save()
    ctx.font = '600 11px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#5c473a'
    ctx.textAlign = 'center'
    const [podiumLblX, podiumLblY] = project(-50, -14, 68)
    ctx.fillText('Top 3 podium', podiumLblX, Math.min(height - 10, podiumLblY + 8))

    if (bars.some((b) => b.kind === 'comparison')) {
      const [compLblX, compLblY] = project(186, -14, 68)
      ctx.fillStyle = board.me.in_top_three ? '#5c473a' : '#b53830'
      ctx.fillText(
        board.me.in_top_three ? 'Podium cutoff' : 'Your standing',
        compLblX,
        Math.min(height - 10, compLblY + 8),
      )
    }
    ctx.restore()

    ctx.restore()
    return stillAnimating
  }, [autoOrbit, bars, board.me.in_top_three, comparisonTargetBar, hoveredRank, meBar, reducedMotion, scaleTop, selectedRank])

  const scheduleDraw = useCallback(() => {
    if (rafRef.current) return
    const tick = () => {
      rafRef.current = 0
      const keepGoing = drawFrame()
      if (keepGoing) {
        rafRef.current = window.requestAnimationFrame(tick)
      }
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }, [drawFrame])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const updateSize = () => {
      const rect = stage.getBoundingClientRect()
      stageSizeRef.current = {
        width: Math.max(300, Math.floor(rect.width)),
        height: Math.max(280, Math.floor(rect.height)),
      }
      scheduleDraw()
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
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
  }, [scheduleDraw, bars, selectedRank, hoveredRank, autoOrbit, cameraMode])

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
      targetYawRef.current = Math.max(-0.68, Math.min(0.68, targetYawRef.current + dx * 0.006))
      targetPitchRef.current = Math.max(0.12, Math.min(0.58, targetPitchRef.current + dy * 0.004))
      scheduleDraw()
      return
    }

    const rect = canvas.getBoundingClientRect()
    const cx = e.clientX - rect.left
    const cy = e.clientY - rect.top
    const hit = hitZonesRef.current.find(
      (z) => cx >= z.x && cx <= z.x + z.w && cy >= z.y && cy <= z.y + z.h,
    )
    setHoveredRank(hit ? hit.rank : null)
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
        onSelectRank(hit.rank)
      }
    }
  }

  const switchCameraMode = (mode: 'iso' | 'front') => {
    setCameraMode(mode)
    setAutoOrbit(false)
    if (mode === 'front') {
      targetYawRef.current = FRONT_YAW
      targetPitchRef.current = FRONT_PITCH
    } else {
      targetYawRef.current = ISO_YAW
      targetPitchRef.current = ISO_PITCH
    }
    scheduleDraw()
  }

  const resetCamera = () => {
    setCameraMode('iso')
    setAutoOrbit(false)
    targetYawRef.current = ISO_YAW
    targetPitchRef.current = ISO_PITCH
    scheduleDraw()
  }

  // Classic podium order on desktop: #2, #1, #3
  const topThree = board.top_three.slice(0, 3)
  const orderedTopThree = [topThree[1], topThree[0], topThree[2]].filter(
    (item): item is LeaderboardEntry => Boolean(item),
  )
  const leaderXp = Math.max(1, topThree[0]?.xp ?? 1)

  return (
    <div className="dash-card lb-stage-panel">
      <div className="lb-stage-head">
        <div className="lb-stage-title-group">
          <div className="lb-stage-meta-row">
            <h2 className="lb-panel-title">3D performance podium</h2>
            <span className="dash-badge dash-badge-amber">
              {board.label} · {board.date_range}
            </span>
            {isOfflinePreview && <span className="dash-badge">Preview</span>}
          </div>
          <p className="lb-panel-sub">
            Column heights match {board.period === 'weekly' ? 'weekly' : 'overall'} XP. Drag to rotate or select a podium rank to measure your gap.
          </p>
        </div>

        <div className="lb-stage-controls" role="group" aria-label="3D view controls">
          <button
            type="button"
            className="lb-ctrl-btn"
            aria-pressed={cameraMode === 'iso'}
            data-active={cameraMode === 'iso'}
            onClick={() => switchCameraMode('iso')}
          >
            <Eye size={14} strokeWidth={1.75} />
            <span>Isometric</span>
          </button>
          <button
            type="button"
            className="lb-ctrl-btn"
            aria-pressed={cameraMode === 'front'}
            data-active={cameraMode === 'front'}
            onClick={() => switchCameraMode('front')}
          >
            <span>Front compare</span>
          </button>
          {!reducedMotion && (
            <button
              type="button"
              className="lb-ctrl-btn"
              aria-pressed={autoOrbit}
              data-active={autoOrbit}
              onClick={() => setAutoOrbit((prev) => !prev)}
            >
              <Orbit size={14} strokeWidth={1.75} />
              <span>Orbit</span>
            </button>
          )}
          <button
            type="button"
            className="lb-ctrl-btn"
            onClick={resetCamera}
            aria-label="Reset 3D camera angle"
          >
            <RotateCcw size={14} strokeWidth={1.75} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Interactive 3D Elevation Canvas */}
      <div className="lb-canvas-frame" ref={stageRef}>
        <canvas
          ref={canvasRef}
          className="lb-canvas"
          style={{ cursor: hoveredRank ? 'pointer' : undefined }}
          role="img"
          aria-label={`3D XP podium chart for ${board.label}. 1st ${topThree[0]?.full_name ?? 'N/A'} with ${topThree[0]?.xp ?? 0} XP, 2nd ${topThree[1]?.full_name ?? 'N/A'} with ${topThree[1]?.xp ?? 0} XP, 3rd ${topThree[2]?.full_name ?? 'N/A'} with ${topThree[2]?.xp ?? 0} XP. Your rank is #${board.me.rank} with ${board.me.xp} XP.`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoveredRank(null)}
        />
      </div>

      {/* Top 3 Performers Cards (Synced with 3D Podium) */}
      <div className="lb-top3-grid" role="group" aria-label="Top 3 performers">
        {orderedTopThree.map((entry) => {
          const rank = entry.rank as 1 | 2 | 3
          const isFirst = rank === 1
          const isSelected = selectedRank === rank
          const isMe = entry.user_id === board.me.user_id
          const ratio = Math.max(0.08, Math.min(1, entry.xp / leaderXp))
          return (
            <button
              key={entry.user_id}
              type="button"
              className={`lb-champ-card ${isFirst ? 'is-first' : ''}`}
              data-rank={rank}
              data-selected={isSelected}
              aria-pressed={isSelected}
              onClick={() => {
                setAutoOrbit(false)
                onSelectRank(rank)
              }}
            >
              <div className="lb-champ-head">
                <span className="lb-rank-tag" data-rank={rank}>
                  {rank === 1 ? (
                    <Crown size={14} strokeWidth={1.8} />
                  ) : rank === 2 ? (
                    <Medal size={14} strokeWidth={1.8} />
                  ) : (
                    <Trophy size={14} strokeWidth={1.8} />
                  )}
                  <span>#{rank}</span>
                </span>
                <span className="dash-mono lb-champ-level">Lv {entry.level}</span>
              </div>

              <div className="lb-champ-identity">
                <span className="lb-champ-avatar" data-rank={rank} aria-hidden="true">
                  {entry.avatar_initials}
                </span>
                <div className="lb-champ-names">
                  <span className="lb-champ-name">
                    {entry.full_name}
                    {isMe ? ' (You)' : ''}
                  </span>
                  <span className="dash-mono lb-champ-handle">@{entry.username}</span>
                </div>
              </div>

              <div className="lb-bar-track" aria-hidden="true">
                <DashFillingLine
                  ratio={ratio}
                  tone={rank === 1 ? 'amber' : rank === 2 ? 'silver' : 'bronze'}
                  delay={rank === 1 ? 0.08 : rank === 2 ? 0.14 : 0.2}
                />
              </div>

              <div className="lb-champ-foot">
                <span className="lb-champ-solved">{entry.problems_solved} solved</span>
                <span className="dash-mono lb-champ-xp">{entry.xp.toLocaleString()} XP</span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
