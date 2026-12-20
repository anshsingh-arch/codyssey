import { campus } from '../config/campus'
import { ASTRA_CENTER } from '../config/storybookPalette'
import type { DistrictId, Point3 } from '../config/types'
import { getDistrict } from '../districts/districts'
import { getSpawnTransform } from '../player/spawn'

export type CameraTarget = 'overview' | 'spawn' | 'plaza' | 'astra' | DistrictId

export const cameraOptions: readonly { id: CameraTarget; label: string }[] = [
  { id: 'overview', label: 'Island Overview' },
  { id: 'spawn', label: 'Campus Gate' },
  { id: 'plaza', label: 'Knowledge Campus' },
  { id: 'astra', label: 'Astra Observatory' },
  ...campus.districts.map(({ id, name }) => ({ id, label: name })),
]

export function getCameraTarget(target: CameraTarget): Point3 {
  switch (target) {
    case 'overview':
    case 'plaza':
      return campus.plaza.position
    case 'spawn':
      return getSpawnTransform().position
    case 'astra':
      return ASTRA_CENTER
    default:
      return getDistrict(target).position
  }
}
