import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { Euler, PerspectiveCamera as ThreePerspectiveCamera, Vector3 } from 'three'
import type { Group } from 'three'
import { useCampusStore } from '../../state/useCampusStore'
import { campus } from '../config/campus'
import type { Point3 } from '../config/types'
import { actionPoint, nearbyAction, roomCeiling, type SceneId } from '../interactions/districtScenes'
import { Avatar } from './Avatar'
import { initialMotion, playerConfig, relativeDirection, stepMotion, type FloorQuery } from './gameplayPhysics'
import { turn, type LookSettings } from './lookInput'
import { SprintDustEffect, type PlayerMotionSnapshot } from './SprintDustEffect'
import { walkableHeight } from './traversal'
import { useFreeLook } from './useFreeLook'
import { bindWalkInput, getCameraZoom, readMovement, setMotionTelemetry, walkDirection } from './walkInput'

export interface GameplayView {
  settings: LookSettings
  onActivate: () => void
}

function outdoorCeiling() { return Infinity }

// Octagonal apothem strictly inside the 31.735 perimeter wood-slat fence wall
const MAX_CAMERA_FENCE_APOTHEM = 30.25

function octApothem(x: number, z: number): number {
  const ax = Math.abs(x)
  const az = Math.abs(z)
  return Math.max(ax, az, (ax + az) * Math.SQRT1_2)
}

function lerpAngle(from: number, to: number, alpha: number): number {
  const diff = ((((to - from + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
  return from + diff * alpha
}

/**
 * Distortion-free vertical FOV computation:
 * - In 3rd-person, zoom dollies the camera distance cleanly without stretching/fisheyeing perspective.
 * - In 1st-person, optical zoom stays strictly inside [34°, 66°] vertical FOV to prevent edge warp.
 */
export function computeStableFov(baseFov: number, zoom: number, thirdPerson: boolean): number {
  if (thirdPerson) {
    return Math.max(42, Math.min(64, baseFov))
  }
  return Math.max(34, Math.min(66, baseFov / Math.max(0.5, zoom)))
}

/** Continuous binary-refined camera pullback clearance (1/1024 precision, zero stepping pop). */
function solveCameraClearance(
  isClear: (fraction: number) => boolean,
  coarseSteps = 16,
  refineSteps = 6,
): number {
  let lastClear = 0
  let firstBlocked = -1
  for (let i = 1; i <= coarseSteps; i++) {
    const f = i / coarseSteps
    if (isClear(f)) {
      lastClear = f
    } else {
      firstBlocked = f
      break
    }
  }
  if (firstBlocked < 0) return 1
  let lo = lastClear
  let hi = firstBlocked
  for (let r = 0; r < refineSteps; r++) {
    const mid = (lo + hi) * 0.5
    if (isClear(mid)) lo = mid
    else hi = mid
  }
  return lo
}

export function validWalkStart(point: Point3): Point3 {
  const [x, , z] = point
  const y = walkableHeight(x, z)
  return y === undefined ? campus.spawn.position : [x, y, z]
}

export function WalkingPlayer({ start, reducedMotion, onPosition, paused, heightAt, arrival, scene, view, seated = null }: {
  start: Point3; reducedMotion: boolean; onPosition: (position: Point3, targeted?: boolean) => void
  paused: boolean; heightAt: FloorQuery | undefined; arrival: boolean; scene: SceneId; view: GameplayView
  seated?: { seat: Point3; yaw?: number; benchId?: string } | null
}) {
  const canvas = useThree((state) => state.gl.domElement)
  const invalidate = useThree((state) => state.invalidate)
  const avatarGender = useCampusStore((state) => state.avatarGender)
  const cameraRef = useRef<ThreePerspectiveCamera>(null)
  const player = useRef<Group>(null)
  const body = useRef(initialMotion(start))
  const prevBody = useRef({ x: start[0], y: start[1], z: start[2] })
  const smoothY = useRef(start[1])
  const initialTarget = nearbyAction(scene, start)
  const target = initialTarget ? actionPoint(initialTarget) : null
  const isPondView = scene === 'campus' && Math.hypot(start[0] + 1, start[2] - 16.5) < 2.2
  const initialYaw = isPondView
    ? Math.PI
    : target && Math.hypot(target[0] - start[0], target[2] - start[2]) > 0.2
      ? Math.atan2(start[0] - target[0], start[2] - target[2])
      : initialTarget?.id === 'exit'
        ? Math.PI
        : scene === 'campus' && Math.hypot(start[0], start[2]) > 0.5
          ? Math.atan2(start[0], start[2])
          : 0
  const defaultPitch = view.settings.third ? (scene === 'campus' ? 0.04 : -0.05) : 0
  const targetAngles = useRef({ yaw: initialYaw, pitch: defaultPitch })
  const angles = useRef({ yaw: initialYaw, pitch: defaultPitch })
  const avatarYaw = useRef(initialYaw + Math.PI)
  const preSitYaw = useRef(initialYaw)
  const arrivalStart = useRef(start)
  const entering = useRef(arrival && !reducedMotion)
  const accumulator = useRef(0)
  const pendingJump = useRef(false)
  const elapsed = useRef(1)
  const eyeHeight = useRef<number>(playerConfig.eye)
  const shoulder = useRef(1)
  const smoothZoom = useRef(getCameraZoom())
  const bobPhase = useRef(0)
  const bobWeight = useRef(0)
  const sitBlend = useRef(0)
  const moving = useRef(false)
  const lastReported = useRef<{ x: number; y: number; z: number; aligned: boolean } | null>(null)
  const lastTelemetry = useRef({ player: '', look: '', zoom: '', motion: '' })
  const motionSnapshot = useRef<PlayerMotionSnapshot>({
    x: start[0],
    y: start[1],
    z: start[2],
    vx: 0,
    vz: 0,
    speed: 0,
    sprint: false,
    grounded: true,
    crouching: false,
    state: 'idle',
  })
  const wasSeated = useRef(false)
  const vectors = useMemo(() => ({
    orientation: new Euler(0, 0, 0, 'YXZ'),
    eye: new Vector3(),
    offset: new Vector3(),
    focus: new Vector3(),
    sitFocus: new Vector3(),
    sight: new Vector3(),
  }), [])

  // Keep distortion-free FOV synced on mount and whenever user adjusts Settings slider
  useLayoutEffect(() => {
    const cam = cameraRef.current
    if (!cam) return
    const nextFov = computeStableFov(view.settings.fov, smoothZoom.current, view.settings.third)
    if (Math.abs(cam.fov - nextFov) > 0.01) {
      cam.fov = nextFov
      cam.updateProjectionMatrix()
      invalidate()
    }
  }, [view.settings.fov, view.settings.third, invalidate])

  useEffect(() => paused ? undefined : bindWalkInput(), [paused])
  useFreeLook(canvas, paused, (dx, dy, touch) => {
    entering.current = false
    const sensitivity = touch ? view.settings.touch * 0.0046 : view.settings.mouse * 0.003
    targetAngles.current = turn(
      targetAngles.current.yaw,
      targetAngles.current.pitch,
      dx,
      dy,
      sensitivity,
      view.settings.invert,
    )
  }, view.onActivate)

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05)
    const state = body.current
    const sample = heightAt ?? walkableHeight
    const ceiling = heightAt && scene !== 'compete' ? roomCeiling : outdoorCeiling

    // Smooth cinematic showcase camera framing when sitting down on a bench or desk
    const isCenterFlagBench = Boolean(seated?.benchId?.startsWith('plaza-bench-'))
    if (seated && !wasSeated.current) {
      wasSeated.current = true
      preSitYaw.current = targetAngles.current.yaw
      const benchYaw = seated.yaw ?? 0
      if (isCenterFlagBench) {
        targetAngles.current.yaw = benchYaw - 0.32
        targetAngles.current.pitch = 0.22
      } else {
        targetAngles.current.yaw = benchYaw + Math.PI * 0.72
        targetAngles.current.pitch = -0.16
      }
    } else if (!seated && wasSeated.current) {
      wasSeated.current = false
      targetAngles.current.yaw = preSitYaw.current
      targetAngles.current.pitch = defaultPitch
    }

    // Critically-damped look smoothing: crisp & responsive with zero mouse/trackpad stair-step jitter
    const lookRate = reducedMotion ? 1 : 1 - Math.exp(-(seated ? 11 : 32) * dt)
    angles.current.yaw = lerpAngle(angles.current.yaw, targetAngles.current.yaw, lookRate)
    angles.current.pitch += (targetAngles.current.pitch - angles.current.pitch) * lookRate
    const { yaw, pitch } = angles.current

    const beforeX = state.x, beforeZ = state.z
    if (seated) {
      state.x = seated.seat[0]
      state.y = seated.seat[1]
      state.z = seated.seat[2]
      prevBody.current.x = state.x
      prevBody.current.y = state.y
      prevBody.current.z = state.z
      state.vx = 0
      state.vz = 0
      state.grounded = true
      state.crouching = false
      state.state = 'idle'
      accumulator.current = 0
    } else if (!paused) {
      const [localX, localZ] = walkDirection()
      const input = readMovement()
      pendingJump.current ||= input.jump
      if (
        localX ||
        localZ ||
        input.jump ||
        Math.hypot(state.x - arrivalStart.current[0], state.z - arrivalStart.current[2]) >= 5.2
      ) {
        entering.current = false
      }
      const [x, z] = relativeDirection(localX, entering.current ? -0.94 : localZ, entering.current ? initialYaw : yaw)
      accumulator.current += Math.min(delta, playerConfig.maxFrame)
      while (accumulator.current >= playerConfig.step) {
        prevBody.current.x = state.x
        prevBody.current.y = state.y
        prevBody.current.z = state.z
        stepMotion(state, { ...input, x, z, jump: pendingJump.current }, sample, ceiling, playerConfig.step)
        pendingJump.current = false
        accumulator.current -= playerConfig.step
      }
    } else {
      entering.current = false
      pendingJump.current = false
      accumulator.current = 0
      prevBody.current.x = state.x
      prevBody.current.y = state.y
      prevBody.current.z = state.z
      state.vx = 0
      state.vz = 0
    }

    // Sub-frame physics interpolation eliminates fixed-timestep micro-stutter at every monitor refresh rate
    const alpha = seated || paused ? 1 : Math.min(1, Math.max(0, accumulator.current / playerConfig.step))
    const renderX = prevBody.current.x + (state.x - prevBody.current.x) * alpha
    const rawRenderY = prevBody.current.y + (state.y - prevBody.current.y) * alpha
    const renderZ = prevBody.current.z + (state.z - prevBody.current.z) * alpha

    // Smooth vertical height glide across small curb/stage steps (instant snap avoided)
    const yDamp = reducedMotion ? 1 : 1 - Math.exp(-(state.grounded ? 26 : 42) * dt)
    smoothY.current = Math.abs(rawRenderY - smoothY.current) > 1.2
      ? rawRenderY
      : smoothY.current + (rawRenderY - smoothY.current) * yDamp
    const renderY = smoothY.current

    const distance = Math.hypot(state.x - beforeX, state.z - beforeZ)
    const speed = Math.hypot(state.vx, state.vz)
    moving.current = state.grounded && distance > 0.001
    motionSnapshot.current.x = renderX
    motionSnapshot.current.y = renderY
    motionSnapshot.current.z = renderZ
    motionSnapshot.current.vx = state.vx
    motionSnapshot.current.vz = state.vz
    motionSnapshot.current.speed = speed
    motionSnapshot.current.sprint = state.state === 'sprint'
    motionSnapshot.current.grounded = state.grounded
    motionSnapshot.current.crouching = state.crouching
    motionSnapshot.current.state = state.state

    // Smoothly turn voxel character toward actual travel direction in 3rd-person
    const turnAlpha = reducedMotion ? 1 : 1 - Math.exp(-14 * dt)
    if (seated) {
      avatarYaw.current = lerpAngle(avatarYaw.current, (seated.yaw ?? 0) + Math.PI, reducedMotion ? 1 : 1 - Math.exp(-16 * dt))
    } else if (view.settings.third && speed > 0.22) {
      const travelYaw = Math.atan2(state.vx, state.vz)
      avatarYaw.current = lerpAngle(avatarYaw.current, travelYaw, turnAlpha)
    } else if (!view.settings.third) {
      avatarYaw.current = yaw + Math.PI
    }

    setMotionTelemetry(state.state)
    if (player.current) {
      player.current.position.set(renderX, renderY, renderZ)
      player.current.rotation.y = avatarYaw.current
      player.current.visible = view.settings.third
    }

    // Smooth mouse-wheel / trackpad pinch zoom with distortion-free FOV management
    const targetZoom = getCameraZoom()
    smoothZoom.current += (targetZoom - smoothZoom.current) * (reducedMotion ? 1 : 1 - Math.exp(-12 * dt))
    if (camera instanceof ThreePerspectiveCamera) {
      const desiredFov = computeStableFov(view.settings.fov, smoothZoom.current, view.settings.third)
      if (Math.abs(camera.fov - desiredFov) > 0.03) {
        camera.fov = desiredFov
        camera.updateProjectionMatrix()
      }
    }

    const setEye = seated ? 1.08 : state.crouching ? playerConfig.crouchEye : playerConfig.eye
    eyeHeight.current += (setEye - eyeHeight.current) * (reducedMotion ? 1 : 1 - Math.exp(-14 * dt))

    // Continuous C1 head-bob phase so toggling sprint or stopping never jumps vertically
    const bobActive = !reducedMotion && view.settings.bob && moving.current && !seated
    bobWeight.current += ((bobActive ? 1 : 0) - bobWeight.current) * (1 - Math.exp(-12 * dt))
    if (bobWeight.current > 0.002) {
      bobPhase.current += dt * (state.state === 'sprint' ? 14.5 : 10.5)
    }
    const bob = Math.sin(bobPhase.current) * 0.022 * bobWeight.current

    const { orientation, eye, offset, focus, sitFocus, sight } = vectors
    orientation.set(pitch, yaw, 0, 'YXZ')
    eye.set(renderX, renderY + eyeHeight.current + bob, renderZ)
    sight.set(0, 0, -1).applyEuler(orientation)
    camera.position.copy(eye)

    if (view.settings.third) {
      const baseDist = isCenterFlagBench ? 3.85 : seated ? 3.15 : scene === 'campus' ? 5.1 : 4.5
      const followDistance = Math.max(2.15, Math.min(8.4, baseDist / smoothZoom.current))
      offset.set(
        isCenterFlagBench ? 0.48 : 0.0,
        isCenterFlagBench ? 0.85 : seated ? 0.72 : scene === 'campus' ? 0.92 : 1.0,
        followDistance,
      ).applyAxisAngle(camera.up, yaw)

      const safeFraction = scene !== 'campus'
        ? solveCameraClearance((fraction) => {
            if (seated && fraction <= 0.34) return true
            const floor = sample(eye.x + offset.x * fraction, eye.z + offset.z * fraction)
            return floor !== undefined && floor <= eye.y + offset.y * fraction - 0.15
          })
        : solveCameraClearance((fraction) =>
            octApothem(eye.x + offset.x * fraction, eye.z + offset.z * fraction) <= MAX_CAMERA_FENCE_APOTHEM,
          )

      // Smooth inward & outward camera damping (eliminates abrupt wall/fence snapping)
      const pullRate = safeFraction < shoulder.current ? 26 : 10
      const damp = reducedMotion ? 1 : 1 - Math.exp(-pullRate * dt)
      shoulder.current += (safeFraction - shoulder.current) * damp
      camera.position.addScaledVector(offset, shoulder.current)

      // Hard invariant: clamp outdoor camera strictly inside fence apothem
      if (scene === 'campus') {
        const camApothem = octApothem(camera.position.x, camera.position.z)
        if (camApothem > MAX_CAMERA_FENCE_APOTHEM) {
          const shrink = MAX_CAMERA_FENCE_APOTHEM / camApothem
          camera.position.x *= shrink
          camera.position.z *= shrink
        }
        if (shoulder.current < 0.42) {
          camera.position.y += (0.42 - shoulder.current) * 1.05
        }
      }
    }

    // Smoothly blend camera aim when entering/exiting seated showcase framing
    const targetSitBlend = seated && view.settings.third ? 1 : 0
    sitBlend.current += (targetSitBlend - sitBlend.current) * (reducedMotion ? 1 : 1 - Math.exp(-10 * dt))
    focus.copy(eye).addScaledVector(sight, 9)
    if (sitBlend.current > 0.002) {
      if (isCenterFlagBench) {
        sitFocus.set(renderX * 0.25, 3.65, renderZ * 0.25)
      } else {
        sitFocus.set(renderX, renderY + 0.96, renderZ)
      }
      focus.lerp(sitFocus, sitBlend.current)
    }

    camera.lookAt(focus)
    camera.updateMatrixWorld()

    elapsed.current += delta
    if (elapsed.current > 0.08) {
      elapsed.current = 0
      const pAttr = `${state.x.toFixed(3)},${state.y.toFixed(3)},${state.z.toFixed(3)}`
      const lAttr = `${yaw.toFixed(3)},${pitch.toFixed(3)}`
      const zAttr = smoothZoom.current.toFixed(2)
      const mAttr = state.state
      const lt = lastTelemetry.current
      if (lt.player !== pAttr) { lt.player = pAttr; canvas.setAttribute('data-player', pAttr) }
      if (lt.look !== lAttr) { lt.look = lAttr; canvas.setAttribute('data-look', lAttr) }
      if (lt.zoom !== zAttr) { lt.zoom = zAttr; canvas.setAttribute('data-zoom', zAttr) }
      if (lt.motion !== mAttr) { lt.motion = mAttr; canvas.setAttribute('data-motion', mAttr) }

      const point: Point3 = [state.x, state.y, state.z]
      const candidate = nearbyAction(scene, point)
      const aligned = Boolean(candidate)
      const lr = lastReported.current
      const moved = !lr || Math.hypot(state.x - lr.x, state.y - lr.y, state.z - lr.z) > 0.015 || lr.aligned !== aligned
      if (moved) {
        lastReported.current = { x: state.x, y: state.y, z: state.z, aligned }
        onPosition(point, aligned)
      }
    }
  })

  return <>
    <PerspectiveCamera ref={cameraRef} makeDefault near={0.22} far={260} />
    <Avatar
      ref={player}
      at={start}
      yaw={campus.spawn.rotationY}
      gender={avatarGender}
      seated={Boolean(seated)}
      moving={moving}
      motionRef={motionSnapshot}
      reduced={reducedMotion}
    />
    <SprintDustEffect motionRef={motionSnapshot} reducedMotion={reducedMotion} />
  </>
}
