import { campus } from '../../world/config/campus'
import type { DistrictId, Point3 } from '../../world/config/types'
import type { ObjectiveId } from '../../world/interactions/districtScenes'

export type IsoPlaceId = 'gate' | 'temple' | 'reverse' | 'labs' | 'battle' | 'plaza' | 'astra'
export type StagePlaceId = 'temple' | 'reverse' | 'labs' | 'battle'
export type StageStatus = 'done' | 'current' | 'locked' | 'open'

export interface IsoPlace {
  id: IsoPlaceId
  name: string
  tag: string
  title: string
  desc: string
  doText?: string
  earn?: string
  stageNum?: 1 | 2 | 3 | 4
  /** Pill anchor (% of 1040x780 isometric canvas) */
  px: number
  py: number
  /** Invisible clickable building hit-box (% of 1040x780 isometric canvas) */
  l: number
  t: number
  w: number
  h: number
  /** Avatar standing door coordinate (% of 1040x780 isometric canvas) */
  door?: { x: number; y: number }
  /** Real 3D campus destination */
  worldPosition: Point3
  travelPoint: Point3
  districtId?: DistrictId
}

export const STAGE_ORDER: readonly StagePlaceId[] = ['temple', 'reverse', 'labs', 'battle']

function districtById(id: DistrictId) {
  return campus.districts.find((d) => d.id === id)!
}

const learnDistrict = districtById('learn')
const teachDistrict = districtById('teach')
const practiceDistrict = districtById('practice')
const competeDistrict = districtById('compete')

export const ISO_PLACES: readonly IsoPlace[] = [
  {
    id: 'gate',
    name: 'Campus Gate',
    tag: 'START',
    title: 'Campus Gate',
    desc: 'Every journey begins here. Follow the glowing trail through four stages across Knowledge Campus.',
    doText: 'Step through and head to the Temple.',
    earn: 'A clear path, one stage at a time.',
    px: 31.594,
    py: 62.013,
    l: 27.48,
    t: 61.41,
    w: 8.228,
    h: 15.821,
    door: { x: 31.594, y: 74.064 },
    worldPosition: campus.gate.position,
    travelPoint: campus.spawn.position,
  },
  {
    id: 'temple',
    name: 'Temple Classroom',
    tag: 'STAGE 01',
    title: 'Temple Classroom',
    desc: 'Learn one concept at a time, with Astra guiding you step by step.',
    doText: 'Explore a concept in the Temple with Astra.',
    earn: 'A mental model, not a memorized answer.',
    stageNum: 1,
    px: 22.092,
    py: 42.756,
    l: 12.106,
    t: 37.949,
    w: 23.819,
    h: 26.282,
    door: { x: 30.403, y: 59.981 },
    worldPosition: learnDistrict.position,
    travelPoint: learnDistrict.interaction.center,
    districtId: 'learn',
  },
  {
    id: 'reverse',
    name: 'Reverse Classroom',
    tag: 'STAGE 02',
    title: 'Reverse Classroom',
    desc: 'An AI student brings you a real bug. Find the root cause and explain the fix in your own words.',
    doText: 'Run, trace and diagnose the bug, then teach the fix back to Astra.',
    earn: 'Proof you understand why it breaks.',
    stageNum: 2,
    px: 45.673,
    py: 19.436,
    l: 38.74,
    t: 15.641,
    w: 22.52,
    h: 27.59,
    door: { x: 56.713, y: 39.731 },
    worldPosition: teachDistrict.position,
    travelPoint: teachDistrict.interaction.center,
    districtId: 'teach',
  },
  {
    id: 'labs',
    name: 'Coding Labs',
    tag: 'STAGE 03',
    title: 'Coding Labs',
    desc: 'Build and run real Python, MERN & DSA in an isolated sandbox.',
    doText: 'Build it, run it and debug it with real test runs.',
    earn: 'Working code you wrote and can defend.',
    stageNum: 3,
    px: 75.768,
    py: 45.756,
    l: 58.878,
    t: 40.872,
    w: 29.233,
    h: 26.859,
    door: { x: 69.488, y: 59.564 },
    worldPosition: practiceDistrict.position,
    travelPoint: practiceDistrict.interaction.center,
    districtId: 'practice',
  },
  {
    id: 'battle',
    name: 'Coding Battle',
    tag: 'STAGE 04',
    title: 'Coding Battle',
    desc: 'Go head to head on unseen problems, verified on the server.',
    doText: 'Solve unseen variants against other learners.',
    earn: 'Server-verified mastery across Knowledge Campus.',
    stageNum: 4,
    px: 70.178,
    py: 60.705,
    l: 53.351,
    t: 60.449,
    w: 15.385,
    h: 13.59,
    door: { x: 55.63, y: 66.897 },
    worldPosition: competeDistrict.position,
    travelPoint: competeDistrict.interaction.center,
    districtId: 'compete',
  },
  {
    id: 'plaza',
    name: 'Knowledge Campus',
    tag: 'CENTER',
    title: 'Knowledge Campus',
    desc: 'The heart of Codyssey — home to the grand Indian National Flag monument. Sit on any center bench to hear Astra share inspiring stories of the Tiranga and India.',
    doText: 'Sit on a center bench by the Indian Flag to hear Astra.',
    earn: 'Inspiration, pride, and a clear record of what you can build.',
    px: 47.596,
    py: 69.487,
    l: 39.423,
    t: 41.538,
    w: 21.154,
    h: 22.308,
    door: { x: 50.0, y: 55.897 },
    worldPosition: campus.plaza.position,
    travelPoint: [0, 0.18, 6.1],
  },
  {
    id: 'astra',
    name: 'Astra Observatory',
    tag: 'MENTOR',
    title: 'Astra Observatory',
    desc: 'Astra watches over every space. Ask for a hint and she nudges your thinking, but never hands over the answer.',
    px: 71.888,
    py: 15.128,
    l: 61.696,
    t: 15.0,
    w: 6.923,
    h: 23.205,
    door: { x: 64.5, y: 34.0 },
    worldPosition: [16, 0, -18],
    travelPoint: campus.pathNodes.astra,
  },
]

export const ASTRA_HINTS: readonly string[] = [
  'Stuck on the Reverse Classroom bug? Ask Astra.',
  'Nudge: Where exactly does your loop stop?',
  'Question: Which index does range(len(items) - 1) never reach?',
  'Concept: range stops one before its end value, so the last index is skipped.',
  'That is as far as I go. The fix is yours to find.',
]

export const ASTRA_HINT_LABELS: readonly string[] = [
  'Nudge',
  'Question',
  'Concept',
  'Never the answer',
]

export function getIsoPlace(id: IsoPlaceId): IsoPlace {
  return ISO_PLACES.find((p) => p.id === id) ?? ISO_PLACES[0]!
}

/** Computes how many of the 4 campus stages (0..4) have been completed from real campus progress. */
export function computeRealStageCount(progress: readonly ObjectiveId[]): number {
  const hasTemple = progress.includes('learn') || progress.includes('teacher')
  const hasReverse = progress.includes('student')
  const hasLabs = progress.includes('practice')
  const hasBattle = progress.includes('compete')
  if (hasBattle) return 4
  if (hasLabs) return 3
  if (hasReverse) return 2
  if (hasTemple) return 1
  return 0
}

export function statusOfPlace(id: IsoPlaceId, completedStages: number): StageStatus {
  const place = getIsoPlace(id)
  if (place.stageNum) {
    if (completedStages >= place.stageNum) return 'done'
    return completedStages === place.stageNum - 1 ? 'current' : 'locked'
  }
  if (id === 'plaza') return completedStages >= 4 ? 'done' : 'locked'
  return 'open'
}

export function distanceMeters(a: Point3, b: Point3): number {
  return Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]))
}

export function nearestPlaceToPoint(point: Point3): IsoPlace {
  let closest = ISO_PLACES[0]!
  let minDist = Infinity
  for (const place of ISO_PLACES) {
    if (place.id === 'astra') continue
    const d = Math.hypot(point[0] - place.worldPosition[0], point[2] - place.worldPosition[2])
    if (d < minDist) {
      minDist = d
      closest = place
    }
  }
  return closest
}

export function nearestZoneLabel(point: Point3): string {
  const closest = nearestPlaceToPoint(point)
  const dist = Math.hypot(point[0] - closest.worldPosition[0], point[2] - closest.worldPosition[2])
  if (dist > 28) return 'Campus Grounds'
  return closest.name
}
