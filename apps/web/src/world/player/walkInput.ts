import type { Motion } from './gameplayPhysics'

const keys: Record<string, readonly [number, number]> = {
  w: [0, -1], ArrowUp: [0, -1], s: [0, 1], ArrowDown: [0, 1],
  a: [-1, 0], ArrowLeft: [-1, 0], d: [1, 0], ArrowRight: [1, 0],
}

export type InputSource = 'idle' | 'keyboard' | 'touch'

export const CAMERA_ZOOM_MIN = 0.6
export const CAMERA_ZOOM_MAX = 2.2
export const CAMERA_ZOOM_DEFAULT = 1

export interface ControlTelemetry {
  moveX: number
  moveZ: number
  lookX: number
  lookY: number
  zoom: number
  source: InputSource
  motionState: Motion['state']
  keys: {
    forward: boolean
    backward: boolean
    left: boolean
    right: boolean
    sprint: boolean
    crouch: boolean
    jump: boolean
  }
}

const held = new Set<string>()
let touch: readonly [number, number] = [0, 0]
let jumpQueued = false
let jumpFlashUntil = 0
let touchSprint = false
let touchCrouch = false
let sprintLocked = false

// Smooth camera zoom target controlled by mouse wheel or trackpad 2-finger scroll/pinch
let cameraZoom = CAMERA_ZOOM_DEFAULT

// Smooth look-direction telemetry for the bottom-right game controller HUD
let lookVelX = 0
let lookVelY = 0
let lookHoldUntil = 0

let latestMotionState: Motion['state'] = 'idle'

function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value))
}

function clampZoom(value: number): number {
  return Math.max(CAMERA_ZOOM_MIN, Math.min(CAMERA_ZOOM_MAX, value))
}

export function setTouchInput(x: number, z: number) { touch = [x, z] }

export function adjustCameraZoom(deltaY: number, deltaMode = 0, isPinch = false): number {
  const scale = deltaMode === 1 ? 16 : deltaMode === 2 ? 120 : 1
  const py = deltaY * scale
  if (Math.abs(py) < 0.25) return cameraZoom
  // Trackpad pinch gestures emit smaller ctrl+wheel deltas than discrete mouse wheel ticks.
  const sensitivity = isPinch ? 0.0085 : 0.0014
  const step = Math.max(-0.28, Math.min(0.28, -py * sensitivity))
  cameraZoom = clampZoom(cameraZoom * (1 + step))
  return cameraZoom
}

export function getCameraZoom(): number {
  return cameraZoom
}

export function resetCameraZoom(): number {
  cameraZoom = CAMERA_ZOOM_DEFAULT
  return cameraZoom
}

export function recordLookDelta(dx: number, dy: number) {
  if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) return
  const now = performance.now()
  const decay = now < lookHoldUntil ? 0.55 : 0
  lookVelX = clampUnit(lookVelX * decay + clampUnit(dx / 24) * 0.85)
  lookVelY = clampUnit(lookVelY * decay + clampUnit(dy / 24) * 0.85)
  lookHoldUntil = now + 180
}

export function setMotionTelemetry(state: Motion['state']) {
  latestMotionState = state
}

export function queueJump() {
  jumpQueued = true
  jumpFlashUntil = performance.now() + 260
}

export function setTouchStance(kind: 'sprint' | 'crouch', active: boolean) {
  if (kind === 'sprint') touchSprint = active
  else touchCrouch = active
}

export function setSprintLocked(active: boolean) {
  sprintLocked = active
}

export function getSprintLocked(): boolean {
  return sprintLocked
}

export function readMovement() {
  const jump = jumpQueued
  jumpQueued = false
  return {
    jump,
    sprint: held.has('Shift') || touchSprint || sprintLocked,
    crouch: held.has('Control') || held.has('c') || touchCrouch,
  }
}

export function clearWalkInput() {
  held.clear()
  setTouchInput(0, 0)
  jumpQueued = false
  jumpFlashUntil = 0
  touchSprint = false
  touchCrouch = false
  lookVelX = 0
  lookVelY = 0
  lookHoldUntil = 0
}

export function bindWalkInput() {
  const key = (event: KeyboardEvent) => event.key.length === 1 ? event.key.toLowerCase() : event.key
  function down(event: KeyboardEvent) {
    const target = event.target
    if (target instanceof HTMLElement && target.closest('input, select, textarea, button, [contenteditable], dialog')) return
    const input = key(event)
    if (event.metaKey || event.altKey || (!keys[input] && !['Shift', 'Control', 'c', ' '].includes(input))) return
    event.preventDefault()
    if (input === ' ' && !event.repeat) queueJump()
    else if (input !== ' ') held.add(input)
  }
  function up(event: KeyboardEvent) { held.delete(key(event)) }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', clearWalkInput)
  document.addEventListener('visibilitychange', clearWalkInput)
  return () => {
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', clearWalkInput)
    document.removeEventListener('visibilitychange', clearWalkInput)
    clearWalkInput()
  }
}

export function walkDirection(): readonly [number, number] {
  let [x, z] = touch
  for (const key of held) {
    const direction = keys[key]
    if (direction) { x += direction[0]; z += direction[1] }
  }
  const length = Math.max(1, Math.hypot(x, z))
  return [x / length, z / length]
}

export function readControlTelemetry(): ControlTelemetry {
  const now = performance.now()
  let kx = 0
  let kz = 0
  for (const key of held) {
    const direction = keys[key]
    if (direction) { kx += direction[0]; kz += direction[1] }
  }

  const rawX = touch[0] + kx
  const rawZ = touch[1] + kz
  const length = Math.max(1, Math.hypot(rawX, rawZ))
  const moveX = rawX / length
  const moveZ = rawZ / length

  let source: InputSource = 'idle'
  if (Math.hypot(kx, kz) > 0.05) source = 'keyboard'
  else if (Math.hypot(touch[0], touch[1]) > 0.05) source = 'touch'

  const lookFactor = lookHoldUntil > now ? Math.max(0, (lookHoldUntil - now) / 180) : 0
  const lookX = lookVelX * lookFactor
  const lookY = lookVelY * lookFactor

  return {
    moveX,
    moveZ,
    lookX,
    lookY,
    zoom: cameraZoom,
    source,
    motionState: latestMotionState,
    keys: {
      forward: held.has('w') || held.has('ArrowUp'),
      backward: held.has('s') || held.has('ArrowDown'),
      left: held.has('a') || held.has('ArrowLeft'),
      right: held.has('d') || held.has('ArrowRight'),
      sprint: held.has('Shift') || touchSprint || sprintLocked,
      crouch: held.has('Control') || held.has('c') || touchCrouch,
      jump: jumpQueued || now < jumpFlashUntil || latestMotionState === 'jump',
    },
  }
}
