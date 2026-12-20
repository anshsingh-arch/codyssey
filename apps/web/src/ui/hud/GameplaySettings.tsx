import { FOV_MAX, FOV_MIN, type LookSettings } from '../../world/player/lookInput'

export function GameplaySettings({ settings, update, reset }: {
  settings: LookSettings; update: (settings: LookSettings) => void; reset: () => void
}) {
  return <>
    <h2>Gameplay settings</h2>
    <label>Field of view <input type="range" min={FOV_MIN} max={FOV_MAX} value={settings.fov}
      onChange={(event) => update({ ...settings, fov: +event.target.value })} /> {settings.fov}°</label>
    <label>Mouse sensitivity <input type="range" min={0.25} max={3} step={0.25} value={settings.mouse}
      onChange={(event) => update({ ...settings, mouse: +event.target.value })} /></label>
    <label>Touch sensitivity <input type="range" min={0.25} max={3} step={0.25} value={settings.touch}
      onChange={(event) => update({ ...settings, touch: +event.target.value })} /></label>
    <label><input type="checkbox" checked={settings.invert}
      onChange={(event) => update({ ...settings, invert: event.target.checked })} /> Invert vertical look</label>
    <label><input type="checkbox" checked={settings.third}
      onChange={(event) => update({ ...settings, third: event.target.checked })} /> Third-person camera</label>
    <label><input type="checkbox" checked={settings.bob}
      onChange={(event) => update({ ...settings, bob: event.target.checked })} /> Walking camera motion</label>
    <p>Drag on the world with your mouse or trackpad (or swipe horizontally with two fingers) to look around, and use scroll wheel or two-finger scroll/pinch to zoom in and out. WASD or arrows move, Shift sprints, Space jumps, C or Ctrl crouches, E interacts, V switches camera view, and M toggles the campus map.</p>
    <button type="button" onClick={reset}>Reset gameplay settings</button>
  </>
}
