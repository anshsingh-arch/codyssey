import { campus } from '../config/campus'
import { campusBenches } from '../config/landscape'
import { ASTRA_CENTER, ASTRA_TOWER_RADIUS } from '../config/storybookPalette'
import type { District, DistrictId, Point3 } from '../config/types'

const BUILDING_PROXIMITY_MARGIN = 3.8
const ASTRA_MENTOR_PROXIMITY = 5.2
const ASTRA_TOWER_PROXIMITY_MARGIN = 3.8

/** Shortest horizontal distance from (x, z) to the outer wall/radius of a campus building. */
function distanceToDistrictPerimeter(x: number, z: number, district: District): number {
  const dx = x - district.position[0]
  const dz = z - district.position[2]
  if (district.id === 'compete') {
    const stadiumRadius = district.dimensions[0] / 2 + 0.55
    return Math.max(0, Math.hypot(dx, dz) - stadiumRadius)
  }
  const sin = Math.sin(district.rotationY)
  const cos = Math.cos(district.rotationY)
  const localX = dx * cos - dz * sin
  const localZ = dx * sin + dz * cos
  const halfW = district.dimensions[0] / 2
  const halfD = district.dimensions[2] / 2
  const ox = Math.max(0, Math.abs(localX) - halfW)
  const oz = Math.max(0, Math.abs(localZ) - halfD)
  return Math.hypot(ox, oz)
}

export type SceneId = 'campus' | DistrictId
export type StationId = 'guide' | 'mentor' | 'teacher' | 'lab' | 'student' | 'host'

const rooms = {
  learn: { name: 'Temple Classroom', npc: 'Sensei', station: 'teacher', role: 'Teacher', accent: '#dfb761' },
  practice: { name: 'Coding Labs', npc: 'Kaito', station: 'lab', role: 'Lab assistant', accent: '#59c7ca' },
  teach: { name: 'Reverse Classroom', npc: 'Sora', station: 'student', role: 'Student', accent: '#b398d8' },
  compete: { name: 'Coding & Debugging Arena', npc: 'Ren', station: 'host', role: 'Arena host', accent: '#eba65c' },
} as const

export const roomSpawn: Point3 = [0, 0.08, 8.2]
export const roomExit: Point3 = [0, 0.08, 10.6]
export const roomStation: Point3 = [0, 0.08, -4.7]
export const roomNpc: Point3 = [1.6, 0.08, -6]
export { rooms }

export type Action =
  | { id: 'entry'; district: DistrictId; label: string }
  | { id: 'exit'; label: string }
  | { id: 'talk'; station: StationId; label: string }
  | { id: 'sit'; seat: Point3; yaw?: number; benchId?: string; label: string }

const DESK_ROWS = [-3, 0, 3, 6] as const
const DESK_SIDES = [-5.2, 5.2] as const
const CHAIR_OFFSETS = [-1.05, 0, 1.05] as const
const OCCUPIED_LEARN_SEATS = new Set(['-6.25,-2.58', '5.2,0.42', '-4.15,3.42'])
const OCCUPIED_TEACH_SEATS = new Set(['4.15,-2.58', '-6.25,-2.58', '-4.15,0.42', '6.25,3.42'])

const roomSeats: readonly Point3[] = DESK_SIDES.flatMap((side) =>
  DESK_ROWS.flatMap((row) =>
    CHAIR_OFFSETS.map((offset): Point3 => [Number((side + offset).toFixed(2)), 0.08, Number((row + 0.42).toFixed(2))]),
  ),
)

export function actionPoint(action: Action): Point3 {
  if (action.id === 'entry') {
    const district = campus.districts.find(({ id }) => id === action.district)!
    const [x, y, z] = district.entrance
    return [x + Math.sin(district.rotationY) * 0.55, y + 1.35, z + Math.cos(district.rotationY) * 0.55]
  }
  if (action.id === 'sit') {
    return [action.seat[0], action.seat[1] + 0.72, action.seat[2]]
  }
  const [x, y, z] = action.id === 'exit' ? roomExit : action.station === 'guide' ? campus.spawn.guide : action.station === 'mentor' ? campus.spawn.mentor : roomNpc
  return [x, y + 1.42, z]
}

export function nearbyAction(scene: SceneId, [x, , z]: Point3): Action | undefined {
  const distance = ([px, , pz]: Point3) => Math.hypot(x - px, z - pz)
  if (scene === 'campus') {
    // Omni-directional proximity around EVERY building perimeter AND around Astra AI / Observatory
    const nearbyBuildings = campus.districts
      .map((district) => {
        const wallDist = distanceToDistrictPerimeter(x, z, district)
        const approachDist = distance(district.interaction.center)
        const within = wallDist <= BUILDING_PROXIMITY_MARGIN || approachDist <= district.interaction.radius + 1.2
        return { district, score: Math.min(wallDist, approachDist), within }
      })
      .filter((entry) => entry.within)
      .sort((a, b) => a.score - b.score)

    const mentorDist = distance(campus.spawn.mentor)
    const towerEdgeDist = Math.max(0, Math.hypot(x - ASTRA_CENTER[0], z - ASTRA_CENTER[2]) - ASTRA_TOWER_RADIUS)
    const nearAstra = mentorDist <= ASTRA_MENTOR_PROXIMITY || towerEdgeDist <= ASTRA_TOWER_PROXIMITY_MARGIN
    const astraScore = Math.min(mentorDist * 0.72, towerEdgeDist)

    const closestBuilding = nearbyBuildings[0]
    if (nearAstra && (!closestBuilding || astraScore <= closestBuilding.score)) {
      return { id: 'talk', station: 'mentor', label: 'Talk to Mentor' }
    }
    if (closestBuilding) {
      return {
        id: 'entry',
        district: closestBuilding.district.id,
        label: `Enter ${closestBuilding.district.name}`,
      }
    }
    if (distance(campus.spawn.guide) <= 3.6) return { id: 'talk', station: 'guide', label: 'Talk to Hikari' }
    let bestBench: (typeof campusBenches)[number] | undefined
    let bestBenchDist = 2.4
    for (const bench of campusBenches) {
      const d = distance(bench.at)
      if (d <= bestBenchDist) {
        bestBenchDist = d
        bestBench = bench
      }
    }
    if (bestBench) {
      return { id: 'sit', seat: bestBench.seat, yaw: bestBench.sitYaw, benchId: bestBench.id, label: 'Sit on bench' }
    }
  } else {
    if (distance(roomExit) <= 2.4) return { id: 'exit', label: 'Return to campus' }
    if (Math.min(distance(roomStation), distance(roomNpc)) <= 3.2) {
      return { id: 'talk', station: rooms[scene].station, label: `Talk to ${rooms[scene].npc}` }
    }
    let bestSeat: Point3 | undefined
    let bestDist = 2.2
    for (const seat of roomSeats) {
      if (scene === 'learn' && OCCUPIED_LEARN_SEATS.has(`${seat[0]},${seat[2]}`)) continue
      if (scene === 'teach' && OCCUPIED_TEACH_SEATS.has(`${seat[0]},${seat[2]}`)) continue
      const d = distance(seat)
      if (d <= bestDist) {
        bestDist = d
        bestSeat = seat
      }
    }
    if (bestSeat) return { id: 'sit', seat: bestSeat, label: 'Sit at desk' }
  }
}

export function roomHeight(x: number, z: number): number | undefined {
  if (Math.abs(x) > 8.4 || Math.abs(z) > 10.95) return
  if (Math.abs(x) > 3.15 && Math.abs(x) < 7.6 && [-3, 0, 3, 6].some((row) => Math.abs(z - row) < 0.87)) return
  if (z < -10.15 || Math.hypot(x - roomNpc[0], z - roomNpc[2]) < 0.68) return
  // Corner planters and rear bookshelves
  if (Math.abs(x) > 7.65 && Math.abs(z) > 9.45) return
  if (Math.abs(x) > 5.2 && z > 10.2) return
  // Stage instructor desk & podium
  if (x > -4.05 && x < -1.75 && z > -9.75 && z < -8.1) return
  if (x > 2.3 && x < 3.5 && z > -8.9 && z < -7.85) return
  if (Math.abs(x) < 5.4 && z < -7.35) {
    if (z <= -7.7) return 0.28
    if (Math.abs(x) < 1.8) return 0.18
  }
  return 0.08
}

export function roomCeiling(x: number, z: number) {
  return Math.abs(x) < 8.5 && z < -9.9 ? 2.25 : 3.85
}

export const objectives = [
  { id: 'guide', label: 'Meet Hikari', target: 'campus' },
  { id: 'plaza', label: 'Visit Knowledge Campus Center', target: 'campus' },
  { id: 'learn', label: 'Enter Temple Classroom', target: 'learn' },
  { id: 'teacher', label: 'Talk to Sensei', target: 'learn' },
  { id: 'practice', label: 'Visit Coding Labs', target: 'practice' },
  { id: 'student', label: 'Enter Reverse Classroom', target: 'teach' },
  { id: 'compete', label: 'Visit Coding & Debugging Arena', target: 'compete' },
] as const
export type ObjectiveId = typeof objectives[number]['id']
