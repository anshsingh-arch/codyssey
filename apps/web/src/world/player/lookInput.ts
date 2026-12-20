import { playerConfig } from './gameplayPhysics'

export interface LookSettings { mouse: number; touch: number; fov: number; invert: boolean; third: boolean; bob: boolean }
export const FOV_MIN = 42
export const FOV_MAX = 72
export const defaultLook: LookSettings = { mouse: 1, touch: 1, fov: 54, invert: false, third: true, bob: false }
const key = 'codyssey.look.v3'
const legacyKey = 'codyssey.look.v2'

export function readLook(): LookSettings {
  try {
    const rawV3 = localStorage.getItem(key)
    const raw = rawV3 ?? localStorage.getItem(legacyKey)
    const data = JSON.parse(raw ?? '{}') as Partial<LookSettings>
    const slider = (value: unknown, fallback: number, min: number, max: number) =>
      typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
    return {
      mouse: slider(data.mouse, 1, 0.25, 3),
      touch: slider(data.touch, 1, 0.25, 3),
      // Upgrade legacy wide-angle 70°+ defaults to distortion-free 54° vertical FOV
      fov: rawV3 ? slider(data.fov, defaultLook.fov, FOV_MIN, FOV_MAX) : defaultLook.fov,
      invert: data.invert === true,
      third: typeof data.third === 'boolean' ? data.third : true,
      bob: data.bob === true,
    }
  } catch { return { ...defaultLook } }
}

export function saveLook(settings: LookSettings) {
  try { localStorage.setItem(key, JSON.stringify(settings)) } catch { /* Browser storage is optional. */ }
}

export function turn(yaw: number, pitch: number, dx: number, dy: number, sensitivity: number, invert: boolean) {
  const angle = yaw - dx * sensitivity
  const vertical = pitch + dy * sensitivity * (invert ? 1 : -1)
  return {
    yaw: Math.atan2(Math.sin(angle), Math.cos(angle)),
    pitch: Math.max(-playerConfig.pitchLimit, Math.min(playerConfig.pitchLimit, vertical)),
  }
}

export function unlockView() {
  if (document.pointerLockElement) document.exitPointerLock?.()
}

export function requestViewLock(canvas: HTMLCanvasElement) {
  try { void Promise.resolve(canvas.requestPointerLock?.()).catch(() => undefined) }
  catch { /* Drag look remains available. */ }
}
