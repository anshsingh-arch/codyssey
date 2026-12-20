import { expect, it } from 'vitest'
import { campus, pathPoints } from '../../src/world/config/campus'
import { ASTRA_CENTER, POND_CENTER } from '../../src/world/config/storybookPalette'
import { walkableHeight, walkStep } from '../../src/world/player/traversal'

it('has clear route centerlines, open Campus Gate archway and all four district arrival points', () => {
  for (const route of campus.connections) {
    const points = pathPoints(route)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!
      const b = points[i]!
      for (let n = 0; n <= 40; n++) {
        const x = a[0] + ((b[0] - a[0]) * n) / 40
        const z = a[2] + ((b[2] - a[2]) * n) / 40
        if (Math.hypot(x, z) <= campus.plaza.coreRadius + 0.5) continue
        expect(walkableHeight(x, z), `${route.from} → ${route.to} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeDefined()
      }
    }
  }
})

it('blocks the Plaza star pedestal, Tranquil Pond, Astra tower, building walls and island rim', () => {
  expect(walkableHeight(0, 0)).toBeUndefined()
  expect(walkableHeight(POND_CENTER[0], POND_CENTER[1])).toBeUndefined()
  expect(walkableHeight(ASTRA_CENTER[0], ASTRA_CENTER[2])).toBeUndefined()
  expect(walkableHeight(34.5, 0)).toBeUndefined()
  for (const district of campus.districts) {
    expect(walkableHeight(district.position[0], district.position[2])).toBeUndefined()
  }
  // Center of Campus Gate archway and Knowledge Campus monument travel point are open and walkable
  expect(walkableHeight(campus.gate.position[0], campus.gate.position[2])).toBeDefined()
  expect(walkableHeight(0, 6.1)).toBeDefined()
  const [sx, , sz] = campus.spawn.position
  expect(walkStep([sx, 0, sz], 0.1, -0.1)[0]).toBeCloseTo(sx + 0.1)
})
