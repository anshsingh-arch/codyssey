import type { Point3 } from './types'
import { LAMP_SPOTS, TREE_SPOTS } from './storybookPalette'

type TreePlacement = readonly [x: number, z: number, height: number, kind?: 'sakura']

export interface CampusBench {
  id: string
  at: Point3
  rotationY: number
  seat: Point3
  sitYaw: number
  label: string
}

function defineBench(
  id: string,
  at: Point3,
  lookAt: readonly [number, number],
  label: string,
): CampusBench {
  const dx = lookAt[0] - at[0]
  const dz = lookAt[1] - at[2]
  const rotationY = Math.atan2(dx, dz)
  const fx = Math.sin(rotationY)
  const fz = Math.cos(rotationY)
  return {
    id,
    at,
    rotationY,
    // Seat point sits slightly forward of the backrest on the wooden slats
    seat: [Number((at[0] + fx * 0.08).toFixed(3)), at[1] + 0.08, Number((at[2] + fz * 0.08).toFixed(3))],
    // WalkingPlayer sight = (-sin(yaw), -cos(yaw)); adding PI aligns camera with bench facing direction
    sitYaw: rotationY + Math.PI,
    label,
  }
}

/** 12 lush realistic park trees around the campus perimeter. */
export const trees: readonly TreePlacement[] = TREE_SPOTS.map(([x, z, sc]) => [x, z, sc * 3.6])

/** 5 warm glowing streetlamps along the campus radial pathways. */
export const arrivalLanterns: readonly Point3[] = LAMP_SPOTS.map(([x, z]) => [x, 0, z])

export const plazaSignposts: readonly { at: Point3; accent: string; rotationY: number }[] = []

/** 4 Knowledge Campus center benches facing inward toward the grand Indian National Flag monument. */
const PLAZA_BENCH_ANGLES = [Math.PI * 0.14, Math.PI * 0.5, Math.PI * 0.88, Math.PI * 1.25] as const

export const plazaBenches: readonly CampusBench[] = PLAZA_BENCH_ANGLES.map((a, idx) =>
  defineBench(
    `plaza-bench-${idx + 1}`,
    [Number((Math.cos(a) * 4.85).toFixed(3)), 0.18, Number((Math.sin(a) * 4.85).toFixed(3))],
    [0, 0],
    'Knowledge Campus bench',
  ),
)

/** 6 additional scenic benches overlooking the Tranquil Pond, gardens, and campus grounds. */
export const groundsBenches: readonly CampusBench[] = [
  defineBench('pond-nw', [-6.8, 0, 19.6], [-1, 23], 'Pond view bench'),
  defineBench('pond-ne', [4.8, 0, 19.8], [-1, 23], 'Pond view bench'),
  defineBench('temple-meadow', [-12.2, 0, -11.4], [0, 0], 'Temple meadow bench'),
  defineBench('astra-garden', [11.6, 0, -7.8], [0, 0], 'Observatory garden bench'),
  defineBench('east-promenade', [20.8, 0, 8.8], [0, 0], 'East promenade bench'),
  defineBench('west-meadow', [-17.2, 0, 8.6], [0, 0], 'West arrival bench'),
]

/** Every sittable bench across the 3D campus exterior. */
export const campusBenches: readonly CampusBench[] = [...plazaBenches, ...groundsBenches]
