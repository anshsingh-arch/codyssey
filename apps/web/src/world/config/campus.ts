import { districts, getDistrict } from '../districts/districts'
import { river } from './river'
import { ASTRA_CENTER, GRASS_PATCHES } from './storybookPalette'
import type { CampusConfig, PathConnection, Point3 } from './types'

// Spawn stands cleanly inside the SW boundary with generous third-person room in front of Campus Gate.
const spawn: Point3 = [-17.4, 0, 19.4]
const gate: Point3 = [-14, 0, 16]
const plaza: Point3 = [0, 0, 0]

export const campus: CampusConfig = {
  dimensions: { width: 72, depth: 72 },
  groundY: 0,
  spawn: {
    position: spawn,
    rotationY: -Math.PI / 4,
    assetId: 'humanoid_rig',
    guide: [-10.2, 0, 16.4],
    mentor: [12.4, 0, -14.0],
  },
  gate: {
    position: gate,
    opening: 4.2,
    height: 5.5,
    assetId: 'spawn_gate',
    courtyard: { id: 'arrival-court', position: gate, width: 7.2, depth: 5.4 },
  },
  plaza: {
    position: plaza,
    radius: 7.45,
    coreRadius: 1.75,
    rise: 0.18,
    coreAssetId: 'knowledge_core',
  },
  river,
  bridges: {},
  gardens: GRASS_PATCHES.map(([x, z, r], i) => ({
    id: `meadow-patch-${i}`,
    position: [x, 0, z],
    width: r * 2,
    depth: r * 2,
  })),
  expansion: [],
  ridge: [],
  districts,
  pathNodes: {
    spawn,
    gate,
    plaza,
    learn: getDistrict('learn').interaction.center,
    teach: getDistrict('teach').interaction.center,
    practice: getDistrict('practice').interaction.center,
    compete: getDistrict('compete').interaction.center,
    astra: [ASTRA_CENTER[0] - 4.4, 0, ASTRA_CENTER[2] + 4.8],
  },
  connections: [
    { from: 'spawn', to: 'gate', width: 2.7 },
    { from: 'gate', to: 'plaza', width: 2.7 },
    { from: 'plaza', to: 'learn', width: 2.7 },
    { from: 'plaza', to: 'teach', width: 2.7 },
    { from: 'plaza', to: 'practice', width: 2.7 },
    { from: 'plaza', to: 'compete', width: 2.7 },
    { from: 'plaza', to: 'astra', width: 2.5, via: [[4, 0, -5]] },
  ],
}

export function pathPoints(path: PathConnection): readonly Point3[] {
  return [campus.pathNodes[path.from], ...(path.via ?? []), campus.pathNodes[path.to]]
}
