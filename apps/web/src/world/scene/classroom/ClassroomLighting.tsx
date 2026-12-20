import { useLayoutEffect, useRef } from 'react'
import type { DirectionalLight } from 'three'
import type { GraphicsSettings } from '../../config/graphics'
import type { RoomBoardVariant } from './classroomTextures'

const LIGHTING_PRESETS: Record<
  RoomBoardVariant,
  {
    hemiSky: string
    hemiGround: string
    hemiIntensity: number
    ambientColor: string
    ambientIntensity: number
    keyColor: string
    keyIntensity: number
    keyPosition: readonly [number, number, number]
    frontLight: string
    midLight: string
    rearLight: string
    pointIntensity: number
  }
> = {
  learn: {
    hemiSky: '#ffe9cc',
    hemiGround: '#7a593d',
    hemiIntensity: 0.78,
    ambientColor: '#fff0dc',
    ambientIntensity: 0.42,
    keyColor: '#ffdfad',
    keyIntensity: 1.35,
    keyPosition: [-10, 11, 3],
    frontLight: '#ffd996',
    midLight: '#ffe1ad',
    rearLight: '#ffd699',
    pointIntensity: 8.5,
  },
  teach: {
    hemiSky: '#ebe3ff',
    hemiGround: '#82644e',
    hemiIntensity: 0.82,
    ambientColor: '#f7f1ff',
    ambientIntensity: 0.44,
    keyColor: '#fff1de',
    keyIntensity: 1.32,
    keyPosition: [6, 11, 4],
    frontLight: '#ffe6c2',
    midLight: '#e6d8ff',
    rearLight: '#ffdfb5',
    pointIntensity: 8.2,
  },
  practice: {
    hemiSky: '#d4f2ff',
    hemiGround: '#594b3e',
    hemiIntensity: 0.8,
    ambientColor: '#eaf7ff',
    ambientIntensity: 0.42,
    keyColor: '#e8f7ff',
    keyIntensity: 1.3,
    keyPosition: [-12, 12, 0],
    frontLight: '#b3f0ff',
    midLight: '#fff3df',
    rearLight: '#a6e8f5',
    pointIntensity: 8.0,
  },
  compete: {
    hemiSky: '#7da4e0',
    hemiGround: '#4a2926',
    hemiIntensity: 0.72,
    ambientColor: '#e2d8ee',
    ambientIntensity: 0.36,
    keyColor: '#ffe0a3',
    keyIntensity: 1.48,
    keyPosition: [10, 14, -4],
    frontLight: '#ffd478',
    midLight: '#ffe29e',
    rearLight: '#ff7066',
    pointIntensity: 10.5,
  },
}

export function ClassroomLighting({
  settings,
  variant = 'learn',
}: {
  settings: GraphicsSettings
  variant?: RoomBoardVariant
}) {
  const sunRef = useRef<DirectionalLight>(null)
  const preset = LIGHTING_PRESETS[variant]

  useLayoutEffect(() => {
    const shadow = sunRef.current?.shadow
    if (!shadow) return
    shadow.autoUpdate = false
    shadow.needsUpdate = true
    const rafId = window.requestAnimationFrame(() => {
      if (sunRef.current?.shadow) {
        sunRef.current.shadow.needsUpdate = true
      }
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [settings.shadowResolution, variant])

  return (
    <group name="classroom-lighting">
      <hemisphereLight color={preset.hemiSky} groundColor={preset.hemiGround} intensity={preset.hemiIntensity} />
      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity} />

      <directionalLight
        ref={sunRef}
        color={preset.keyColor}
        intensity={preset.keyIntensity}
        position={[...preset.keyPosition]}
        castShadow={settings.shadowResolution > 0}
        shadow-mapSize-width={settings.shadowResolution || 512}
        shadow-mapSize-height={settings.shadowResolution || 512}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-bias={-0.00025}
        shadow-normalBias={0.04}
      />

      {/* Architectural interior zone lighting matched to each building's character */}
      <pointLight color={preset.frontLight} intensity={preset.pointIntensity} distance={17} decay={1.8} position={[0, 4.4, -7.4]} />
      <pointLight color={preset.midLight} intensity={preset.pointIntensity * 0.88} distance={17} decay={1.8} position={[0, 4.4, 0.2]} />
      <pointLight color={preset.rearLight} intensity={preset.pointIntensity * 0.78} distance={16} decay={1.8} position={[0, 4.4, 7.2]} />
    </group>
  )
}
