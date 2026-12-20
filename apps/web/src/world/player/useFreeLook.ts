import { useEffect, useEffectEvent } from 'react'
import { adjustCameraZoom, clearWalkInput, recordLookDelta } from './walkInput'
import { unlockView } from './lookInput'

export function useFreeLook(
  canvas: HTMLCanvasElement,
  paused: boolean,
  onLook: (dx: number, dy: number, touch: boolean) => void,
  onActivate: () => void,
) {
  const look = useEffectEvent(onLook)
  const activate = useEffectEvent(onActivate)

  useEffect(() => {
    unlockView()
    if (paused) {
      clearWalkInput()
      return
    }

    let pointer: { id: number; x: number; y: number; distance: number; type: string } | undefined

    function start(event: PointerEvent) {
      if (pointer || event.button !== 0) return
      if (event.pointerType === 'touch' && event.clientX < canvas.getBoundingClientRect().left + canvas.clientWidth * 0.42) return
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0, type: event.pointerType }
      canvas.setPointerCapture?.(event.pointerId)
    }

    function clampDelta(value: number, limit = 120): number {
      return Math.max(-limit, Math.min(limit, value))
    }

    function drag(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return
      const dx = clampDelta(event.clientX - pointer.x)
      const dy = clampDelta(event.clientY - pointer.y)
      pointer.distance += Math.abs(dx) + Math.abs(dy)
      if (pointer.distance > 2) {
        recordLookDelta(dx, dy)
        look(dx, dy, pointer.type === 'touch')
      }
      pointer.x = event.clientX
      pointer.y = event.clientY
    }

    function end(event: PointerEvent) {
      if (!pointer || pointer.id !== event.pointerId) return
      if (event.type === 'pointerup' && pointer.type === 'mouse' && pointer.distance < 4) {
        activate()
      }
      pointer = undefined
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault()
      if (!event.ctrlKey && Math.abs(event.deltaX) > Math.abs(event.deltaY) * 1.25 && Math.abs(event.deltaX) > 1) {
        const dx = clampDelta(-event.deltaX * 0.55, 80)
        recordLookDelta(dx, 0)
        look(dx, 0, false)
        return
      }
      adjustCameraZoom(event.deltaY, event.deltaMode, event.ctrlKey)
    }

    function wipe() {
      pointer = undefined
      clearWalkInput()
    }

    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointermove', drag)
    canvas.addEventListener('pointerup', end)
    canvas.addEventListener('pointercancel', end)
    canvas.addEventListener('lostpointercapture', end)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    document.addEventListener('visibilitychange', wipe)
    window.addEventListener('blur', wipe)

    return () => {
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', drag)
      canvas.removeEventListener('pointerup', end)
      canvas.removeEventListener('pointercancel', end)
      canvas.removeEventListener('lostpointercapture', end)
      canvas.removeEventListener('wheel', onWheel)
      document.removeEventListener('visibilitychange', wipe)
      window.removeEventListener('blur', wipe)
      pointer = undefined
      clearWalkInput()
    }
  }, [canvas, paused])
}
