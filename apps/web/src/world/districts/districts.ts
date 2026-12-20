import type { District, DistrictId, Point3 } from '../config/types'

type DistrictPlacement = Omit<District, 'entrance' | 'interaction' | 'courtyard'>
  & { threshold: number; approach: number }

function defineDistrict({ threshold, approach, ...district }: DistrictPlacement): District {
  const [x, y, z] = district.position
  const depth = district.dimensions[2]
  const facingX = Math.sin(district.rotationY)
  const facingZ = Math.cos(district.rotationY)
  const forward = (distance: number, height: number): Point3 => [
    Number((x + facingX * distance).toFixed(3)),
    Number((y + height).toFixed(3)),
    Number((z + facingZ * distance).toFixed(3)),
  ]
  return {
    ...district,
    entrance: forward(depth / 2, threshold),
    interaction: { center: forward(depth / 2 + approach, 0), radius: 2.35 },
    courtyard: { position: forward(depth / 2 + approach - 0.8, 0), width: 6.4, depth: 4.8 },
  }
}

// Balanced architectural campus layout with generous walkways & fence clearance around every building:
// - Temple Classroom (Stage 01, West): (-21.2, 0, -2) facing East toward Knowledge Plaza
// - Reverse Classroom (Stage 02, North): (0, 0, -19.8) facing South toward Knowledge Plaza
// - Coding Labs (Stage 03, East): (21.2, 0, -1) facing West toward Knowledge Plaza
// - Coding Battle Arena (Stage 04, South-East): (13.2, 0, 14.8) facing NW toward Knowledge Plaza
export const districts: readonly District[] = [
  defineDistrict({
    id: 'learn',
    name: 'Temple Classroom',
    position: [-21.2, 0, -2],
    rotationY: Math.PI / 2,
    dimensions: [10.6, 6.8, 12.2],
    threshold: 0.14,
    approach: 2.0,
    assetId: 'knowledge_temple',
    route: '/learn',
    accent: '#E8636F',
  }),
  defineDistrict({
    id: 'teach',
    name: 'Reverse Classroom',
    position: [0, 0, -19.8],
    rotationY: 0,
    dimensions: [12.4, 6.2, 10.6],
    threshold: 0.14,
    approach: 2.0,
    assetId: 'mentor_dojo',
    route: '/teach',
    accent: '#B9A4F0',
  }),
  defineDistrict({
    id: 'practice',
    name: 'Coding Labs',
    position: [21.2, 0, -1],
    rotationY: -Math.PI / 2,
    dimensions: [11.4, 5.1, 12.6],
    threshold: 0.14,
    approach: 2.0,
    assetId: 'innovation_workshop',
    route: '/practice',
    accent: '#F6AE3C',
  }),
  defineDistrict({
    id: 'compete',
    name: 'Coding Battle',
    position: [13.2, 0, 14.8],
    rotationY: -Math.PI * 0.75,
    dimensions: [12.4, 4.2, 12.4],
    threshold: 0.1,
    approach: 1.8,
    assetId: 'battle_arena',
    route: '/compete',
    accent: '#C8303F',
  }),
]

export function getDistrict(id: DistrictId): District {
  const district = districts.find((entry) => entry.id === id)
  if (!district) throw new Error(`District configuration missing for ${id}`)
  return district
}
