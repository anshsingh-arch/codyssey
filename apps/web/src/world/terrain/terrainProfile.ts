import { ISLAND_RADIUS } from '../config/storybookPalette'

/** Sunlit floating octagon meadow top (elevation 0 on the island, drop-off outside the rim). */
export function terrainHeightAt(x: number, z: number): number {
  return Math.hypot(x, z) > ISLAND_RADIUS ? -3.5 : 0
}
