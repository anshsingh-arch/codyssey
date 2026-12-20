import { OrthographicCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { inspectionProjection } from '../../src/world/camera/inspectionViews'
import { campus, pathPoints } from '../../src/world/config/campus'
import { ISLAND_WALK_RADIUS } from '../../src/world/config/storybookPalette'
import type { Point3 } from '../../src/world/config/types'
import { terrainHeightAt } from '../../src/world/terrain/terrainProfile'

describe('storybook floating island route geometry', () => {
  it('keeps all primary pathway centerlines safely on the floating island meadow', () => {
    for (const connection of campus.connections) {
      const points = pathPoints(connection)
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1]!
        const b = points[i]!
        for (let step = 0; step <= 20; step++) {
          const x = a[0] + ((b[0] - a[0]) * step) / 20
          const z = a[2] + ((b[2] - a[2]) * step) / 20
          expect(Math.hypot(x, z), `${connection.from} → ${connection.to}`).toBeLessThan(ISLAND_WALK_RADIUS)
          expect(terrainHeightAt(x, z)).toBe(0)
        }
      }
    }
    expect(campus.plaza.radius - campus.plaza.coreRadius).toBeGreaterThan(5)
  })

  it('keeps district arrival approaches under 8% slope and aligned with building entrances', () => {
    for (const district of campus.districts) {
      const [x, y, z] = district.entrance
      const [a, ground, b] = district.interaction.center
      const run = Math.hypot(a - x, b - z)
      expect((y - ground) / run).toBeLessThan(0.08)
      expect((a - x) / run).toBeCloseTo(Math.sin(district.rotationY))
      expect((b - z) / run).toBeCloseTo(Math.cos(district.rotationY))
      expect(terrainHeightAt(a, b)).toBeCloseTo(ground, 2)
    }
  })

  it('frames the Gate, Knowledge Campus Center, and Temple Classroom from overview desktop and portrait cameras', () => {
    const temple = campus.districts.find(({ id }) => id === 'learn')!
    const highlights: Point3[] = [
      campus.spawn.position,
      [campus.gate.position[0], campus.gate.height, campus.gate.position[2]],
      [campus.plaza.position[0], 3.5, campus.plaza.position[2]],
      [temple.position[0], 6.5, temple.position[2]],
    ]
    for (const aspect of [1374 / 650, 365 / 580]) {
      const view = inspectionProjection('overview', aspect)
      const halfHeight = view.verticalSpan / 2
      const halfWidth = halfHeight * aspect
      const camera = new OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 0.1, 500)
      camera.position.set(...view.position)
      camera.lookAt(...view.focus)
      camera.updateMatrixWorld()
      for (const point of highlights) {
        const clip = new Vector3(...point).project(camera)
        expect(Math.abs(clip.x)).toBeLessThan(0.95)
        expect(Math.abs(clip.y)).toBeLessThan(0.95)
      }
    }
  })
})
