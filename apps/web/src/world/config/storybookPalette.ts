import type { Point3 } from '../config/types'

/** Exact warm neo-brutalist storybook palette matching Map.dc.html and the 3D Campus reference. */
export const PAL = {
  ink: '#1d1412',
  cream: '#F8E5DA',
  creamLight: '#FFF9F5',
  whiteStone: '#FFFAF7',
  stoneLight: '#F3E3D8',
  stoneMid: '#E2CDBF',
  cliffLeft: '#CDB8AB',
  cliffRight: '#B8A094',
  grass: '#DDEBCF',
  grassPatch: '#CFE3BF',
  leafLight: '#BCD3A8',
  leafMid: '#A3BE8E',
  greenDone: '#6FA35C',
  trunk: '#9A6B4F',
  pond: '#CBE4EC',
  coral: '#E8636F',
  coralLight: '#F28A94',
  coralDark: '#C9485A',
  crimson: '#C8303F',
  arenaInner: '#9C3345',
  gold: '#F6AE3C',
  goldBright: '#FBC75B',
  goldDark: '#D98A1E',
  sand: '#F2C99A',
  lavender: '#B9A4F0',
  lavLight: '#D3C5F7',
  lavDark: '#9A83DA',
  screenDark: '#3a2a26',
  blush: '#FFEDE8',
} as const

export const ISLAND_RADIUS = 35
export const ISLAND_WALK_RADIUS = 29.8
export const POND_CENTER: readonly [x: number, z: number] = [-1, 23]
export const POND_COLLIDE_RADIUS = 4.7
export const ASTRA_CENTER: Point3 = [16, 0, -18]
export const ASTRA_TOWER_RADIUS = 4.55

export const TREE_SPOTS: readonly (readonly [x: number, z: number, scale: number])[] = [
  [-24.5, -13.5, 1.1],
  [-26.2, 7.6, 1.0],
  [-21.5, 13.8, 1.05],
  [-10.8, 24.8, 0.95],
  [9.2, 25.4, 1.0],
  [23.8, 14.2, 1.1],
  [26.5, 8.2, 0.95],
  [25.8, -11.8, 1.05],
  [-11.8, -24.2, 1.08],
  [9.4, -26.2, 0.95],
  [-17.2, -19.2, 0.98],
  [23.6, -15.6, 0.95],
]

export const LAMP_SPOTS: readonly (readonly [x: number, z: number])[] = [
  [-8.8, 5.2],
  [8.8, 5.2],
  [8.4, -6.4],
  [-8.4, -6.4],
  [0, 9.6],
]

export const FLOWER_SPOTS: readonly (readonly [x: number, z: number])[] = [
  [-17.2, -10.8],
  [-15.4, -8.6],
  [-18.6, 6.8],
  [-5.2, 14.2],
  [-3.2, 16.0],
  [18.2, 9.2],
  [13.8, -9.8],
  [-10.8, -13.2],
  [5.4, -12.4],
  [5.8, 18.8],
]

export const GRASS_PATCHES: readonly (readonly [x: number, z: number, r: number])[] = [
  [-12, -12, 5.2],
  [10, -10, 4.4],
  [-10, 9, 4.8],
  [16, 8, 3.8],
  [-19, 10, 4.0],
]

export const FLIGHT_SEGMENTS: readonly {
  stage: number
  pts: readonly (readonly [x: number, z: number])[]
}[] = [
  { stage: 0, pts: [[-14, 14], [-15, 9], [-15.6, 4], [-15.2, -1]] }, // Gate -> Temple
  { stage: 1, pts: [[-13.5, -5], [-9.8, -9], [-5, -12], [-1, -14]] }, // Temple -> Reverse
  { stage: 2, pts: [[3, -13], [8, -10], [11.8, -6], [14.5, -2]] }, // Reverse -> Labs
  { stage: 3, pts: [[15.5, 3], [13.8, 7], [11, 10]] }, // Labs -> Battle
  { stage: 4, pts: [[7, 9], [5, 6], [3, 3.5]] }, // Battle -> Plaza
]

export const PATH_LINKS: readonly { from: readonly [number, number]; to: readonly [number, number] }[] = [
  { from: [-14, 16], to: [0, 0] }, // Gate -> Plaza
  { from: [-15.1, -2], to: [0, 0] }, // Temple -> Plaza
  { from: [0, -14.2], to: [0, 0] }, // Reverse -> Plaza
  { from: [14.9, -1], to: [0, 0] }, // Labs -> Plaza
  { from: [8.8, 10.4], to: [0, 0] }, // Battle -> Plaza
  { from: [12.8, -13.8], to: [4, -5] }, // Astra -> Plaza/Reverse branch
]
