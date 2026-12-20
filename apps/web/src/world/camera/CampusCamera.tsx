import { OrthographicCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { OrthographicCamera as ThreeCamera } from 'three'
import type { CameraTarget } from '../interactions/cameraTargets'
import { adjustCameraZoom, getCameraZoom } from '../player/walkInput'
import { inspectionProjection } from './inspectionViews'

export function CampusCamera({ target }: { target: CameraTarget }) {
  const camera = useRef<ThreeCamera>(null)
  const { width, height } = useThree((state) => state.size)
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const smoothZoom = useRef(getCameraZoom())
  const { focus: [x, y, z], position: [eyeX, eyeY, eyeZ], verticalSpan } =
    inspectionProjection(target, width / Math.max(height, 1))
  const baseZoom = Math.max(height, 1) / verticalSpan

  useEffect(() => {
    const canvas = gl.domElement
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      adjustCameraZoom(event.deltaY, event.deltaMode, event.ctrlKey)
      invalidate()
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [gl, invalidate])

  useLayoutEffect(() => {
    const viewCamera = camera.current
    if (!viewCamera) return
    viewCamera.position.set(eyeX, eyeY, eyeZ)
    viewCamera.lookAt(x, y, z)
    viewCamera.zoom = baseZoom * smoothZoom.current
    viewCamera.updateProjectionMatrix()
    viewCamera.updateMatrixWorld()
    gl.domElement.setAttribute('data-zoom', smoothZoom.current.toFixed(2))
    invalidate()
  }, [x, y, z, eyeX, eyeY, eyeZ, baseZoom, gl, invalidate])

  useFrame((_, delta) => {
    const viewCamera = camera.current
    if (!viewCamera) return
    const targetZoom = getCameraZoom()
    const diff = targetZoom - smoothZoom.current
    if (Math.abs(diff) < 0.0005) return
    const dt = Math.min(delta, 0.05)
    smoothZoom.current += diff * (1 - Math.exp(-14 * dt))
    if (Math.abs(targetZoom - smoothZoom.current) < 0.001) {
      smoothZoom.current = targetZoom
    }
    viewCamera.zoom = baseZoom * smoothZoom.current
    viewCamera.updateProjectionMatrix()
    gl.domElement.setAttribute('data-zoom', smoothZoom.current.toFixed(2))
    invalidate()
  })

  return (
    <OrthographicCamera makeDefault ref={camera} near={1} far={500} />
  )
}
