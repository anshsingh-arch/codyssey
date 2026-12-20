import { useEffect, useMemo } from 'react'
import {
  createClockTexture,
  createContactShadowTexture,
  createPosterTexture,
  createSignageTexture,
  type RoomBoardVariant,
} from './classroomTextures'
import { palette } from './ClassroomArchitecture'

const SIGN_BY_VARIANT: Record<
  RoomBoardVariant,
  {
    code: string
    front: string
    door: string
    potColor: string
    posters: readonly [
      { title: string; subtitle: string; accent: string; kind: 'complexity' | 'architecture' | 'campus' },
      { title: string; subtitle: string; accent: string; kind: 'complexity' | 'architecture' | 'campus' },
      { title: string; subtitle: string; accent: string; kind: 'complexity' | 'architecture' | 'campus' },
    ]
  }
> = {
  learn: {
    code: 'TEMPLE 101',
    front: 'TEMPLE CLASSROOM · CORE CS SANCTUARY',
    door: 'ALGORITHMS & DATA STRUCTURES',
    potColor: '#284d50',
    posters: [
      { title: 'TIME COMPLEXITY', subtitle: 'Asymptotic Growth Curves', accent: '#3b6e72', kind: 'complexity' },
      { title: 'MASTERY PIPELINE', subtitle: 'Concept -> Trace -> Proof', accent: '#e5b84b', kind: 'architecture' },
      { title: 'KNOWLEDGE CORE', subtitle: 'Codyssey Sanctuary Monograph', accent: '#d57370', kind: 'campus' },
    ],
  },
  practice: {
    code: 'LAB 201',
    front: 'CODING LABS · SYSTEMS & DEBUGGING',
    door: 'RUNTIME TRACE & SANDBOX LAB',
    potColor: '#2b5b63',
    posters: [
      { title: 'BENCHMARK CURVES', subtitle: 'Latency & Throughput Profiles', accent: '#59c7ca', kind: 'complexity' },
      { title: 'TEST PIPELINE', subtitle: 'AST · Runner · Verification', accent: '#e5b84b', kind: 'architecture' },
      { title: 'SYSTEMS LAB', subtitle: 'Isolated Engineering Sandbox', accent: '#36757d', kind: 'campus' },
    ],
  },
  teach: {
    code: 'STUDIO 301',
    front: 'REVERSE CLASSROOM · PEER STUDIO',
    door: 'TEACH SORA · FEYNMAN RUBRIC',
    potColor: '#574a6e',
    posters: [
      { title: 'RETENTION CURVE', subtitle: 'Learning by Teaching Impact', accent: '#b9a4f0', kind: 'complexity' },
      { title: 'FEYNMAN RUBRIC', subtitle: 'Diagnose · Explain · Verify', accent: '#e5b84b', kind: 'architecture' },
      { title: 'TEACHING STUDIO', subtitle: 'Reverse Classroom Protocol', accent: '#6c5d87', kind: 'campus' },
    ],
  },
  compete: {
    code: 'ARENA 401',
    front: 'CODING BATTLE · WRESTLEMANIA ARENA',
    door: 'TIMED CHAMPIONSHIP STADIUM',
    potColor: '#8c2323',
    posters: [
      { title: 'SPEEDRUN CURVES', subtitle: 'Big-O Championship Benchmarks', accent: '#e5b84b', kind: 'complexity' },
      { title: 'MATCH PROTOCOL', subtitle: 'Zero Hints · Server Scored', accent: '#ae3030', kind: 'architecture' },
      { title: 'TITLE BELT', subtitle: 'Weekly Coding Championship', accent: '#e5b84b', kind: 'campus' },
    ],
  },
}

function IndoorPlant({ position, potColor }: { position: [number, number, number]; potColor: string }) {
  const leafAngles = [0, 1.1, 2.2, 3.3, 4.4, 5.5]
  return (
    <group position={position}>
      {/* Variant-matched architectural planter pot */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.22, 0.48, 16]} />
        <meshStandardMaterial color={potColor} roughness={0.74} />
      </mesh>
      {/* Brushed brass rim accent */}
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.035, 16]} />
        <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.72} />
      </mesh>
      {/* Soil disc */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.02, 14]} />
        <meshStandardMaterial color="#3c2f26" roughness={0.95} />
      </mesh>
      {/* Central stem */}
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.55, 8]} />
        <meshStandardMaterial color="#4a5d3e" roughness={0.85} />
      </mesh>
      {/* Layered architectural foliage leaves */}
      {leafAngles.map((angle, i) => {
        const y = 0.65 + (i % 3) * 0.16
        const tilt = 0.42 + (i % 2) * 0.2
        return (
          <group key={`leaf-${i}`} position={[0, y, 0]} rotation={[0, angle, 0]}>
            <mesh position={[0.18, 0.08, 0]} rotation={[0, 0, -tilt]} castShadow>
              <boxGeometry args={[0.32, 0.025, 0.14]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#4e7750' : '#5e885d'} roughness={0.72} />
            </mesh>
          </group>
        )
      })}
      {/* Crown leaf */}
      <mesh position={[0, 1.08, 0]} castShadow>
        <dodecahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial color="#578257" roughness={0.72} />
      </mesh>
    </group>
  )
}

function FramedPoster({
  position,
  rotationY = 0,
  texture,
  width = 1.05,
  height = 1.4,
}: {
  position: [number, number, number]
  rotationY?: number
  texture: ReturnType<typeof createPosterTexture>
  width?: number
  height?: number
}) {
  return (
    <group position={position} rotation-y={rotationY}>
      {/* Charcoal & subtle brass gallery frame */}
      <mesh castShadow>
        <boxGeometry args={[width + 0.08, height + 0.08, 0.04]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.38} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.35} />
      </mesh>
    </group>
  )
}

export function ClassroomDetails({ variant = 'learn' }: { variant?: RoomBoardVariant }) {
  const sign = SIGN_BY_VARIANT[variant]
  const clockTex = useMemo(() => createClockTexture(), [])
  const posterA = useMemo(
    () => createPosterTexture(sign.posters[0].title, sign.posters[0].subtitle, sign.posters[0].accent, sign.posters[0].kind),
    [sign],
  )
  const posterB = useMemo(
    () => createPosterTexture(sign.posters[1].title, sign.posters[1].subtitle, sign.posters[1].accent, sign.posters[1].kind),
    [sign],
  )
  const posterC = useMemo(
    () => createPosterTexture(sign.posters[2].title, sign.posters[2].subtitle, sign.posters[2].accent, sign.posters[2].kind),
    [sign],
  )
  const frontSignTex = useMemo(() => createSignageTexture(sign.code, sign.front), [sign.code, sign.front])
  const doorSignTex = useMemo(() => createSignageTexture(sign.code, sign.door), [sign.code, sign.door])
  const contactShadowTex = useMemo(() => createContactShadowTexture(), [])

  useEffect(() => () => {
    clockTex.dispose()
    posterA.dispose()
    posterB.dispose()
    posterC.dispose()
    frontSignTex.dispose()
    doorSignTex.dispose()
    contactShadowTex.dispose()
  }, [clockTex, posterA, posterB, posterC, frontSignTex, doorSignTex, contactShadowTex])

  return (
    <group name="classroom-details">
      {/* Wall-mounted minimalist brass-rimmed university clock (front-right) */}
      <group position={[4.55, 3.65, -11.16]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.35, 0.06, 28]} />
          <meshStandardMaterial color="#cfa154" roughness={0.3} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <circleGeometry args={[0.31, 28]} />
          <meshStandardMaterial map={clockTex} roughness={0.35} />
        </mesh>
      </group>

      {/* University branding & room identification signage (Reverse Classroom displays its illuminated LIVE STUDIO sign here) */}
      {variant !== 'teach' && (
        <group position={[0, 4.58, -11.04]}>
          <mesh castShadow>
            <boxGeometry args={[2.6, 0.52, 0.05]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.028]}>
            <planeGeometry args={[2.5, 0.46]} />
            <meshStandardMaterial map={frontSignTex} roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* Exit door identification plaque (visible when approaching doors) */}
      <group position={[-2.35, 1.95, 11.16]} rotation-y={Math.PI}>
        <mesh>
          <boxGeometry args={[1.4, 0.42, 0.04]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <planeGeometry args={[1.32, 0.38]} />
          <meshStandardMaterial map={doorSignTex} roughness={0.4} />
        </mesh>
      </group>

      {/* Room-tailored framed posters on East wall & Front-left (Coding Labs places its Kanban Board in the z = -2.5 bay) */}
      <FramedPoster position={[8.73, 2.75, variant === 'practice' ? -7.5 : -2.5]} rotationY={-Math.PI / 2} texture={posterA} />
      <FramedPoster position={[8.73, 2.75, 2.5]} rotationY={-Math.PI / 2} texture={posterB} />
      <FramedPoster position={[-4.55, 2.65, -11.15]} texture={posterC} width={0.96} height={1.28} />

      {/* Indoor plants in building-matched planters */}
      <IndoorPlant position={[-8.1, 0.08, -10.1]} potColor={sign.potColor} />
      <IndoorPlant position={[8.1, 0.08, -10.1]} potColor={sign.potColor} />
      <IndoorPlant position={[-8.1, 0.08, 9.9]} potColor={sign.potColor} />
      <IndoorPlant position={[8.1, 0.08, 9.9]} potColor={sign.potColor} />

      {/* Ambient-occlusion contact shadows under desk clusters */}
      {[-5.2, 5.2].flatMap((x) =>
        [-3, 0, 3, 6].map((z) => (
          <mesh key={`ao-desk-${x}-${z}`} position={[x, 0.085, z + 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.9, 1.85]} />
            <meshBasicMaterial map={contactShadowTex} transparent opacity={0.42} depthWrite={false} polygonOffset polygonOffsetFactor={-1.5} />
          </mesh>
        )),
      )}
      <mesh position={[-2.9, 0.286, -8.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 1.5]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.38} depthWrite={false} polygonOffset polygonOffsetFactor={-1.5} />
      </mesh>
      <mesh position={[2.9, 0.286, -8.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.25, 1.1]} />
        <meshBasicMaterial map={contactShadowTex} transparent opacity={0.38} depthWrite={false} polygonOffset polygonOffsetFactor={-1.5} />
      </mesh>
    </group>
  )
}
