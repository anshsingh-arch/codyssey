import { expect, it } from 'vitest'
import { AVATAR_PROFILES, useCampusStore } from '../../src/state/useCampusStore'
import { campus } from '../../src/world/config/campus'
import { initialMotion, playerConfig, relativeDirection, stepMotion } from '../../src/world/player/gameplayPhysics'
import { defaultLook, FOV_MAX, FOV_MIN, turn } from '../../src/world/player/lookInput'
import { computeStableFov } from '../../src/world/player/WalkingPlayer'
import {
  CAMERA_ZOOM_DEFAULT,
  CAMERA_ZOOM_MAX,
  CAMERA_ZOOM_MIN,
  adjustCameraZoom,
  clearWalkInput,
  getCameraZoom,
  getSprintLocked,
  readControlTelemetry,
  readMovement,
  resetCameraZoom,
  setSprintLocked,
} from '../../src/world/player/walkInput'
import { walkableHeight } from '../../src/world/player/traversal'
import { roomHeight, nearbyAction } from '../../src/world/interactions/districtScenes'

const openSky = () => Infinity
const zero = { x: 0, z: 0, sprint: false, crouch: false, jump: false }
const dt = playerConfig.step
type Motion = ReturnType<typeof initialMotion>

function run(body: Motion, input = zero, floor: typeof walkableHeight = () => 0, ceiling = openSky, frames = 120) {
  for (let i = 0; i < frames; i++) stepMotion(body, input, floor, ceiling, dt)
}

it('rotates walking with yaw, normalizes diagonals and clamps pitch without roll', () => {
  const [x, z] = relativeDirection(0, -1, Math.PI / 2)
  expect(x).toBeCloseTo(-1)
  expect(z).toBeCloseTo(0)
  expect(Math.hypot(...relativeDirection(1, -1, 1))).toBeCloseTo(1)
  let view = { yaw: 0, pitch: 0 }
  for (let i = 0; i < 240; i++) view = turn(view.yaw, view.pitch, 40, -100, 0.006, false)
  expect(Math.abs(view.yaw)).toBeLessThanOrEqual(Math.PI)
  expect(view.pitch).toBeCloseTo(playerConfig.pitchLimit)
  expect(turn(0, 0, 0, -1000, 0.005, true).pitch).toBeCloseTo(-playerConfig.pitchLimit)
})

it('jumps once, lands under gravity, and caps travel at the ceiling', () => {
  const body = initialMotion([0, 0, 0])
  stepMotion(body, { ...zero, jump: true }, () => 0, openSky, dt)
  expect(body.grounded).toBe(false)
  let height = 0
  for (let i = 0; i < 140; i++) {
    stepMotion(body, zero, () => 0, () => 2.15, dt)
    height = Math.max(height, body.y)
  }
  expect(height).toBeCloseTo(0.35)
  expect(body.grounded).toBe(true)
  expect(body.y).toBe(0)
})

it('crouches under clearance, slides across walls, and recovers invalid falls', () => {
  const body = initialMotion([0, 0, 0])
  const floor = (x: number) => x > 0.5 ? undefined : 0
  run(body, { ...zero, x: 0.7, z: -0.7 }, floor)
  expect(body.x).toBeLessThanOrEqual(0.5)
  expect(body.z).toBeLessThan(-1)
  run(body, { ...zero, crouch: true }, floor)
  run(body, zero, floor, () => 1.35)
  expect(body.crouching).toBe(true)
  body.y = -7
  body.grounded = false
  run(body, zero, floor, () => 1.35, 1)
  expect(body.y).toBe(0)
})

it('climbs ordinary interior steps without jumping and walks smoothly through Campus Gate', () => {
  const walker = initialMotion([0, 0.08, -6.2])
  run(walker, { ...zero, z: -1 }, roomHeight, openSky, 120)
  expect(walker.y).toBeCloseTo(0.28)
  expect(walker.z).toBeLessThan(-7.7)

  const [sx, , sz] = campus.spawn.position
  const body = initialMotion([sx, walkableHeight(sx, sz)!, sz])
  run(body, { ...zero, x: 0.707, z: -0.707, sprint: true }, walkableHeight, openSky, 260)
  expect(body.x).toBeGreaterThan(campus.gate.position[0])
  expect(body.z).toBeLessThan(campus.gate.position[2])
  expect(body.grounded).toBe(true)

  // Tranquil Pond water is blocked
  expect(walkableHeight(-1, 23)).toBeUndefined()
})

it('offers Sit at desk near an unoccupied desk seat in rooms', () => {
  expect(nearbyAction('learn', [-3.0, 0.08, 0.42])).toEqual({
    id: 'sit',
    seat: [-4.15, 0.08, 0.42],
    label: 'Sit at desk',
  })
  // Central spawn aisle is not near a desk
  expect(nearbyAction('learn', [0, 0.08, 8.2])).toBeUndefined()
  // Occupied student seat [-6.25, 0.08, -2.58] is skipped in favor of adjacent open seat
  expect(nearbyAction('learn', [-6.25, 0.08, -1.7])).toEqual({
    id: 'sit',
    seat: [-5.2, 0.08, -2.58],
    label: 'Sit at desk',
  })
})

it('offers Sit on bench near outdoor campus park benches and tags center flag benches for Astra narration', () => {
  const pondBenchAction = nearbyAction('campus', [-6.1, 0.06, 18.4])
  expect(pondBenchAction?.id).toBe('sit')
  expect(pondBenchAction?.label).toBe('Sit on bench')
  if (pondBenchAction?.id === 'sit') {
    expect(pondBenchAction.yaw).toBeDefined()
    expect(pondBenchAction.benchId).toBe('pond-nw')
  }
  const centerBenchAction = nearbyAction('campus', [0, 0.18, 4.9])
  expect(centerBenchAction?.id).toBe('sit')
  if (centerBenchAction?.id === 'sit') {
    expect(centerBenchAction.benchId).toBe('plaza-bench-2')
  }
  // Open spawn area far from benches does not offer sitting
  expect(nearbyAction('campus', campus.spawn.position)).toBeUndefined()
})

it('zooms camera in and out smoothly with scroll or pinch and clamps bounds', () => {
  clearWalkInput()
  resetCameraZoom()
  expect(getCameraZoom()).toBe(CAMERA_ZOOM_DEFAULT)

  // Scroll up / pinch out -> zoom in
  const zoomedIn = adjustCameraZoom(-120, 0, false)
  expect(zoomedIn).toBeGreaterThan(CAMERA_ZOOM_DEFAULT)
  expect(readControlTelemetry().zoom).toBeCloseTo(zoomedIn)

  // Extreme zoom in clamps at max
  for (let i = 0; i < 20; i++) adjustCameraZoom(-180, 0, false)
  expect(getCameraZoom()).toBe(CAMERA_ZOOM_MAX)

  // Extreme zoom out clamps at min
  for (let i = 0; i < 30; i++) adjustCameraZoom(180, 0, false)
  expect(getCameraZoom()).toBe(CAMERA_ZOOM_MIN)

  // Reset restores default
  expect(resetCameraZoom()).toBe(CAMERA_ZOOM_DEFAULT)
})

it('toggles sprint lock cleanly for movement and telemetry', () => {
  clearWalkInput()
  setSprintLocked(false)
  expect(getSprintLocked()).toBe(false)
  expect(readMovement().sprint).toBe(false)
  expect(readControlTelemetry().keys.sprint).toBe(false)

  setSprintLocked(true)
  expect(getSprintLocked()).toBe(true)
  expect(readMovement().sprint).toBe(true)
  expect(readControlTelemetry().keys.sprint).toBe(true)

  setSprintLocked(false)
  expect(getSprintLocked()).toBe(false)
  expect(readMovement().sprint).toBe(false)
})

it('supports switching between Male and Female voxel avatars in campus store', () => {
  expect(AVATAR_PROFILES.female.genderLabel).toBe('Female')
  expect(AVATAR_PROFILES.male.genderLabel).toBe('Male')

  useCampusStore.getState().confirmAvatarChoice('male')
  expect(useCampusStore.getState().avatarGender).toBe('male')
  expect(useCampusStore.getState().avatarChosen).toBe(true)

  useCampusStore.getState().setAvatarGender('female')
  expect(useCampusStore.getState().avatarGender).toBe('female')
})

it('strictly blocks walking onto or beyond the octagonal perimeter fence', () => {
  expect(walkableHeight(29.2, 8)).toBeDefined()
  expect(walkableHeight(30.4, 8)).toBeUndefined()
  expect(walkableHeight(0, -30.5)).toBeUndefined()
  expect(walkableHeight(22, 22)).toBeUndefined()
  expect(walkableHeight(-22, 22)).toBeUndefined()
})

it('shows Talk to Mentor anywhere near Astra AI or Observatory and Enter building from any side', () => {
  // Anywhere around Astra AI Mentor & Astra Observatory (front SW, North side, East side)
  expect(nearbyAction('campus', [12.0, 0, -13.6])).toEqual({ id: 'talk', station: 'mentor', label: 'Talk to Mentor' })
  expect(nearbyAction('campus', [16.0, 0, -24.5])).toEqual({ id: 'talk', station: 'mentor', label: 'Talk to Mentor' })
  expect(nearbyAction('campus', [22.5, 0, -18.0])).toEqual({ id: 'talk', station: 'mentor', label: 'Talk to Mentor' })

  // Side & rear walls of all 4 campus buildings trigger Enter <Building>
  expect(nearbyAction('campus', [-21.2, 0, 5.2])).toEqual({
    id: 'entry',
    district: 'learn',
    label: 'Enter Temple Classroom',
  })
  expect(nearbyAction('campus', [8.0, 0, -19.8])).toEqual({
    id: 'entry',
    district: 'teach',
    label: 'Enter Reverse Classroom',
  })
  expect(nearbyAction('campus', [21.2, 0, 6.4])).toEqual({
    id: 'entry',
    district: 'practice',
    label: 'Enter Coding Labs',
  })
  expect(nearbyAction('campus', [21.0, 0, 15.0])).toEqual({
    id: 'entry',
    district: 'compete',
    label: 'Enter Coding Battle',
  })
})

it('keeps 3D camera FOV distortion-free across zoom levels in third-person and first-person', () => {
  expect(defaultLook.fov).toBe(54)
  expect(defaultLook.fov).toBeGreaterThanOrEqual(FOV_MIN)
  expect(defaultLook.fov).toBeLessThanOrEqual(FOV_MAX)

  // Third-person zoom dollies distance without warping vertical FOV (zero fisheye distortion)
  expect(computeStableFov(54, CAMERA_ZOOM_MIN, true)).toBe(54)
  expect(computeStableFov(54, CAMERA_ZOOM_MAX, true)).toBe(54)
  expect(computeStableFov(90, CAMERA_ZOOM_MIN, true)).toBe(64)

  // First-person optical zoom stays strictly inside [34°, 66°]
  expect(computeStableFov(54, CAMERA_ZOOM_MIN, false)).toBeLessThanOrEqual(66)
  expect(computeStableFov(54, CAMERA_ZOOM_MAX, false)).toBeGreaterThanOrEqual(34)
})
