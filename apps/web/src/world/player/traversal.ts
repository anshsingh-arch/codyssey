import { campus } from '../config/campus'
import { arrivalLanterns, campusBenches } from '../config/landscape'
import {
  ASTRA_CENTER,
  ASTRA_TOWER_RADIUS,
  ISLAND_WALK_RADIUS,
  POND_CENTER,
  POND_COLLIDE_RADIUS,
  TREE_SPOTS,
} from '../config/storybookPalette'
import type { Point3 } from '../config/types'
import { playerConfig } from './gameplayPhysics'

const clearance = playerConfig.radius

// Campus Gate sits at (-14, 0, 16) rotated -PI/4 so its archway opens NE toward Knowledge Plaza.
// Local pillars at (±2.5, 0, 0) rotated by -PI/4 straddle the walkway at (-15.768, 14.232) and (-12.232, 17.768).
const GATE_SIN = Math.sin(Math.PI / 4)
const GATE_COS = Math.cos(Math.PI / 4)
const GATE_PILLARS: readonly (readonly [number, number])[] = [
  [campus.gate.position[0] - 2.5 * GATE_COS, campus.gate.position[2] - 2.5 * GATE_SIN],
  [campus.gate.position[0] + 2.5 * GATE_COS, campus.gate.position[2] + 2.5 * GATE_SIN],
]

const smallObstacles: readonly Point3[] = [
  ...arrivalLanterns,
  campus.spawn.guide,
  campus.spawn.mentor,
]

export function walkableHeight(x: number, z: number): number | undefined {
  // Stay cleanly inside the octagonal perimeter boundary fence (inner gravel curb apothem)
  if (
    Math.abs(x) > ISLAND_WALK_RADIUS ||
    Math.abs(z) > ISLAND_WALK_RADIUS ||
    (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2 > ISLAND_WALK_RADIUS
  ) {
    return
  }

  const { plaza } = campus
  const plazaDistance = Math.hypot(x, z)
  if (plazaDistance < plaza.coreRadius + clearance) return

  // Tranquil Pond (South)
  if (Math.hypot(x - POND_CENTER[0], z - POND_CENTER[1]) < POND_COLLIDE_RADIUS + clearance) return

  // Campus Gate twin pillars (center archway stays wide open to walk straight through)
  for (const [px, pz] of GATE_PILLARS) {
    if (Math.hypot(x - px, z - pz) < 0.85 + clearance) return
  }

  // Astra Observatory circular tower
  if (Math.hypot(x - ASTRA_CENTER[0], z - ASTRA_CENTER[2]) < ASTRA_TOWER_RADIUS + clearance) return

  // Perimeter storybook trees
  for (const [tx, tz, sc] of TREE_SPOTS) {
    if (Math.hypot(x - tx, z - tz) < 0.65 * sc + clearance) return
  }

  // Streetlamps, Hikari Guide, Astra AI Mentor
  for (const [px, , pz] of smallObstacles) {
    if (Math.hypot(x - px, z - pz) < 0.35 + clearance) return
  }

  // Crafted wooden park benches across Knowledge Plaza & campus grounds
  for (const { at: [px, , pz], rotationY } of campusBenches) {
    const dx = x - px
    const dz = z - pz
    if (
      Math.abs(dx * Math.cos(rotationY) - dz * Math.sin(rotationY)) < 1.02 + clearance &&
      Math.abs(dx * Math.sin(rotationY) + dz * Math.cos(rotationY)) < 0.36 + clearance
    ) {
      return
    }
  }

  // 4 District building footprints + smooth entry approaches
  for (const district of campus.districts) {
    const dx = x - district.position[0]
    const dz = z - district.position[2]
    if (district.id === 'compete') {
      if (Math.hypot(dx, dz) < district.dimensions[0] / 2 + clearance) return
      continue
    }
    const sin = Math.sin(district.rotationY)
    const cos = Math.cos(district.rotationY)
    const localX = dx * cos - dz * sin
    const localZ = dx * sin + dz * cos
    const [width, , depth] = district.dimensions
    if (Math.abs(localX) < width / 2 + clearance && Math.abs(localZ) < depth / 2 + clearance) return
    const run = Math.hypot(
      district.interaction.center[0] - district.entrance[0],
      district.interaction.center[2] - district.entrance[2],
    )
    if (Math.abs(localX) < 1.8 && localZ >= depth / 2 && localZ < depth / 2 + run) {
      return district.entrance[1] * (1 - (localZ - depth / 2) / run) + 0.08
    }
  }

  return plazaDistance < plaza.radius ? plaza.rise : 0.06
}

export function walkStep(position: Point3, dx: number, dz: number, heightAt = walkableHeight): Point3 {
  const [x, y, z] = position
  const candidateX = heightAt(x + dx, z) === undefined ? x : x + dx
  const candidateZ = heightAt(candidateX, z + dz) === undefined ? z : z + dz
  return [candidateX, heightAt(candidateX, candidateZ) ?? y, candidateZ]
}
