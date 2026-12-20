import { campus } from '../config/campus'
import type { Point3 } from '../config/types'
import { getDistrict } from '../districts/districts'
import type { CameraTarget } from '../interactions/cameraTargets'
import { getCameraTarget } from '../interactions/cameraTargets'

export interface InspectionView {
  focus: Point3
  yaw: number
  pitch: number
  width: number
  height: number
}

export function inspectionView(target: CameraTarget): InspectionView {
  const focus = getCameraTarget(target)
  switch (target) {
    case 'overview': {
      const yaw = 0.0
      const pitch = 0.66
      const { width, depth } = campus.dimensions
      return {
        focus: [0, 0.5, -4.5],
        yaw,
        pitch,
        width: width * 1.18,
        height: depth * Math.sin(pitch) + 28,
      }
    }
    case 'spawn':
      return { focus: [-8, 1.5, 7], yaw: -0.35, pitch: 0.62, width: 54, height: 52 }
    case 'plaza':
      return { focus: [focus[0], 2.2, focus[2]], yaw: 0.18, pitch: 0.72, width: 28, height: 26 }
    case 'astra':
      return { focus: [focus[0], 3.8, focus[2]], yaw: -0.45, pitch: 0.58, width: 22, height: 22 }
    default: {
      const district = getDistrict(target)
      const [x, y, z] = district.entrance
      return {
        focus: [(x + focus[0]) / 2, y + district.dimensions[1] * 0.35, (z + focus[2]) / 2],
        yaw: district.rotationY + 0.25,
        pitch: 0.58,
        width: district.dimensions[0] + 10,
        height: district.dimensions[1] + 14,
      }
    }
  }
}

export function inspectionProjection(target: CameraTarget, aspect: number) {
  const view = inspectionView(target)
  const [x, y, z] = view.focus
  const distance = 120
  const horizontalDistance = distance * Math.cos(view.pitch)
  const position: Point3 = [
    x + horizontalDistance * Math.sin(view.yaw),
    y + distance * Math.sin(view.pitch),
    z + horizontalDistance * Math.cos(view.yaw),
  ]
  return {
    focus: view.focus,
    position,
    verticalSpan: Math.max(view.height, view.width / Math.max(0.01, aspect)),
  }
}
