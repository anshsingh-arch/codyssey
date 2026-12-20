import { Canvas, useThree } from '@react-three/fiber'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping } from 'three'
import { CampusCamera } from '../camera/CampusCamera'
import { setCampusTextureAnisotropy } from '../config/campusTextures'
import type { GraphicsSettings, TextureQuality } from '../config/graphics'
import { Environment } from '../effects/Environment'
import type { CameraTarget } from '../interactions/cameraTargets'
import { CampusGreybox } from './CampusGreybox'
import type { Point3 } from '../config/types'
import { validWalkStart, WalkingPlayer } from '../player/WalkingPlayer'
import type { GameplayView } from '../player/WalkingPlayer'
import { roomHeight, type ObjectiveId, type SceneId } from '../interactions/districtScenes'
import { Avatar } from '../player/Avatar'
import { MentorNpc } from '../player/MentorNpc'
import { campus } from '../config/campus'
import { useCampusStore } from '../../state/useCampusStore'

const DistrictRoom = lazy(() => import('./DistrictRoom'))
const CANVAS_RESIZE_CONFIG = { scroll: false, debounce: { scroll: 0, resize: 80 } } as const

interface LifecycleProps {
  onReady: () => void
  onContextLost: () => void
  textureQuality: TextureQuality
}

function RendererLifecycle({ onReady, onContextLost, textureQuality }: LifecycleProps) {
  const gl = useThree((state) => state.gl)

  useEffect(() => {
    setCampusTextureAnisotropy(gl.capabilities.getMaxAnisotropy(), textureQuality)
  }, [gl, textureQuality])

  useEffect(() => {
    const canvas = gl.domElement
    function handleContextLost(event: Event) {
      event.preventDefault()
      onContextLost()
    }

    canvas.addEventListener('webglcontextlost', handleContextLost)
    canvas.addEventListener('webglcontextrestored', onReady)
    onReady()

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost)
      canvas.removeEventListener('webglcontextrestored', onReady)
    }
  }, [gl, onReady, onContextLost])

  return null
}

interface WorldViewportProps {
  target: CameraTarget
  settings: GraphicsSettings
  onReady: () => void
  onContextLost: () => void
  walk: { start: Point3; attempt: number; arrival: boolean } | null
  scene: SceneId
  paused: boolean
  reducedMotion: boolean
  onPosition: (position: Point3, targeted?: boolean) => void
  view: GameplayView
  seated?: { seat: Point3; yaw?: number; benchId?: string } | null
  progress?: readonly ObjectiveId[]
}

/** Computes a welcoming spot beside the central flag monument so Astra stands cleanly visible on the right beside the Tiranga facing the seated user. */
function astraPlazaStandPoint(seat: Point3): Point3 {
  const angle = Math.atan2(seat[2], seat[0]) - 0.52
  return [Number((Math.cos(angle) * 2.65).toFixed(3)), 0.18, Number((Math.sin(angle) * 2.65).toFixed(3))]
}

export default function WorldViewport({
  target,
  settings,
  onReady,
  onContextLost,
  walk,
  scene,
  paused,
  reducedMotion,
  onPosition,
  view,
  seated = null,
  progress = [],
}: WorldViewportProps) {
  const mentorSpeaking = useCampusStore((s) => s.mentorSpeaking)
  const playerPosRef = useRef<Point3>(walk?.start ?? campus.spawn.position)
  const handlePosition = useCallback((pos: Point3, targeted?: boolean) => {
    playerPosRef.current = pos
    onPosition(pos, targeted)
  }, [onPosition])

  const dpr = useMemo<[number, number]>(
    () => [settings.dpr[0], settings.dpr[1]],
    [settings.dpr],
  )
  const glConfig = useMemo(
    () => ({
      antialias: settings.antialias,
      toneMapping: ACESFilmicToneMapping,
      toneMappingExposure: 1.12,
      powerPreference: 'high-performance' as const,
      stencil: false,
      depth: true,
    }),
    [settings.antialias],
  )

  const isCenterBenchSeated = Boolean(scene === 'campus' && seated?.benchId?.startsWith('plaza-bench-'))
  const mentorTarget: Point3 = useMemo(
    () => (isCenterBenchSeated && seated ? astraPlazaStandPoint(seated.seat) : campus.spawn.mentor),
    [isCenterBenchSeated, seated],
  )

  return (
    <Canvas
      aria-hidden="true"
      dpr={dpr}
      resize={CANVAS_RESIZE_CONFIG}
      shadows={settings.shadowResolution > 0 ? 'soft' : false}
      gl={glConfig}
      frameloop={!paused || mentorSpeaking || isCenterBenchSeated ? 'always' : 'demand'}
      fallback={<p role="alert" className="viewport-message">This browser cannot display the 3D view.</p>}
    >
      {walk
        ? <WalkingPlayer key={walk.attempt} start={scene === 'campus' ? validWalkStart(walk.start) : walk.start}
          heightAt={scene === 'campus' ? undefined : roomHeight} arrival={walk.arrival} paused={paused}
          reducedMotion={reducedMotion} onPosition={handlePosition} scene={scene} view={view} seated={seated} />
        : <CampusCamera target={target} />}
      <Environment settings={settings} outdoor={scene === 'campus' && !!walk} sceneKey={scene} reducedMotion={reducedMotion} />
      {scene === 'campus' ? <>
        <CampusGreybox
          progress={progress}
          reducedMotion={reducedMotion}
        />
        <Avatar at={campus.spawn.guide} yaw={-1.45} color="#1d1412" packColor="#F6AE3C" />
        <MentorNpc
          at={campus.spawn.mentor}
          targetAt={mentorTarget}
          speakingOverride={isCenterBenchSeated}
          defaultYaw={-0.72}
          playerPosRef={playerPosRef}
          reduced={reducedMotion}
        />
      </> : <Suspense fallback={<ambientLight intensity={1.1} />}><DistrictRoom id={scene} settings={settings} /></Suspense>}
      <RendererLifecycle
        onReady={onReady}
        onContextLost={onContextLost}
        textureQuality={settings.textureQuality}
      />
    </Canvas>
  )
}
