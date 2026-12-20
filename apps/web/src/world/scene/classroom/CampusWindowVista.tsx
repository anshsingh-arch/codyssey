import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, DoubleSide } from 'three'
import type { Group } from 'three'
import { getCampusTextures, getTiledCampusTexture } from '../../config/campusTextures'
import { CampusLamppost, GardenBollard, WildflowerCluster } from '../../terrain/CampusLandscape'
import { CampusTreeGrove, type CampusTreeInstanceSpec } from '../../terrain/CampusTree'

const WINDOW_STARS: readonly (readonly [number, number, number])[] = [
  [-17, 9.2, 0.14], [-14.5, 7.6, 0.11], [-12, 10.4, 0.16], [-9.2, 8.2, 0.12],
  [-6.8, 9.8, 0.15], [-4.1, 7.2, 0.11], [-1.5, 9.1, 0.14], [1.2, 7.9, 0.12],
  [3.9, 9.6, 0.16], [6.8, 7.4, 0.11], [9.6, 8.9, 0.15], [12.4, 7.1, 0.12],
  [15.2, 9.4, 0.14], [17.8, 8.0, 0.12], [-10.6, 5.8, 0.1], [-3.2, 6.2, 0.12],
  [4.8, 6.0, 0.1], [11.2, 6.3, 0.13], [-7.8, 10.8, 0.12], [7.5, 10.6, 0.14],
]

const VISTA_TREES: readonly CampusTreeInstanceSpec[] = [
  { x: -16.8, z: -8.6, scale: 1.05, isBlossom: false, seed: 1 },
  { x: -14.8, z: -1.8, scale: 0.98, isBlossom: true, seed: 2 },
  { x: -17.4, z: 5.4, scale: 1.08, isBlossom: false, seed: 5 },
  { x: -15.2, z: 11.2, scale: 0.95, isBlossom: false, seed: 7 },
  // Rear entrance view trees outside the double glass doors (z > 12)
  { x: -5.4, z: 16.4, scale: 0.92, isBlossom: true, seed: 4 },
  { x: 5.6, z: 17.2, scale: 0.96, isBlossom: false, seed: 6 },
]

const VISTA_FIREFLIES: readonly (readonly [number, number, number])[] = [
  [-12.4, 1.5, -5.2],
  [-13.8, 1.9, -0.6],
  [-12.1, 1.4, 3.8],
  [-14.2, 2.0, 7.6],
  [-11.8, 1.6, -8.4],
  [-13.2, 1.7, 1.8],
]

/** Teak & charcoal campus park bench visible right outside the building's West windows. */
function VistaCampusBench({ position, rotationY }: { position: readonly [number, number, number]; rotationY: number }) {
  const textures = useMemo(() => getCampusTextures(), [])
  return (
    <group position={[...position]} rotation-y={rotationY}>
      {[-0.78, 0.78].map((lx) => (
        <group key={`vleg-${lx}`} position={[lx, 0, 0]}>
          <mesh position={[0, 0.22, -0.18]}>
            <boxGeometry args={[0.07, 0.44, 0.07]} />
            <meshStandardMaterial color="#26292e" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.22, 0.18]}>
            <boxGeometry args={[0.07, 0.44, 0.07]} />
            <meshStandardMaterial color="#26292e" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.62, -0.22]} rotation={[-0.14, 0, 0]}>
            <boxGeometry args={[0.06, 0.52, 0.06]} />
            <meshStandardMaterial color="#26292e" roughness={0.4} metalness={0.6} />
          </mesh>
        </group>
      ))}
      {[-0.14, 0.0, 0.14].map((sz) => (
        <mesh key={`vseat-${sz}`} position={[0, 0.45, sz]}>
          <boxGeometry args={[1.82, 0.055, 0.12]} />
          <meshStandardMaterial map={textures.teak} color="#c2874b" roughness={0.56} />
        </mesh>
      ))}
      {[0.64, 0.8].map((by) => (
        <mesh key={`vback-${by}`} position={[0, by, -0.22]} rotation={[-0.14, 0, 0]}>
          <boxGeometry args={[1.82, 0.11, 0.045]} />
          <meshStandardMaterial map={textures.teak} color="#c2874b" roughness={0.56} />
        </mesh>
      ))}
    </group>
  )
}

/** Exact replica of the 3D Night Campus visible through West glass curtain walls & Rear entrance doors. */
export function CampusWindowVista() {
  const textures = useMemo(() => getCampusTextures(), [])
  const westRoadPavers = useMemo(() => getTiledCampusTexture('pavers', 1.25, 14), [])
  const rearRoadPavers = useMemo(() => getTiledCampusTexture('pavers', 1.25, 5.8), [])
  const westMeadowGrass = useMemo(() => getTiledCampusTexture('grass', 4, 10), [])
  const rearMeadowGrass = useMemo(() => getTiledCampusTexture('grass', 4.5, 3.2), [])
  const fireflyRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (!fireflyRef.current) return
    const t = clock.elapsedTime
    fireflyRef.current.children.forEach((child, idx) => {
      const a = VISTA_FIREFLIES[idx]
      if (!a) return
      const ph = idx * 1.4
      child.position.set(
        a[0] + Math.sin(t * 0.7 + ph) * 0.45,
        a[1] + Math.sin(t * 1.3 + ph) * 0.25,
        a[2] + Math.cos(t * 0.65 + ph) * 0.45,
      )
    })
  })

  return (
    <group name="Exact night campus vista outside windows">
      {/* Crystal-clear midnight-indigo night sky backdrop along West & Rear horizon (no clouds) */}
      <mesh position={[-26.5, 5.2, 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[52, 22]} />
        <meshBasicMaterial color="#08142d" />
      </mesh>
      <mesh position={[0, 5.2, 26.5]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[54, 22]} />
        <meshBasicMaterial color="#08142d" />
      </mesh>

      {/* Luminous cratered Full Moon & twinkling stars matching outdoor campus night sky */}
      <group position={[-25.8, 8.2, -5.2]}>
        <mesh>
          <sphereGeometry args={[1.05, 20, 16]} />
          <meshBasicMaterial color="#fff8e3" />
        </mesh>
        <mesh position={[0.92, 0.24, -0.32]}>
          <sphereGeometry args={[0.24, 10, 8]} />
          <meshBasicMaterial color="#d8cfb6" transparent opacity={0.38} />
        </mesh>
        <sprite scale={[6.4, 6.4, 1]}>
          <spriteMaterial
            map={textures.starDot}
            color="#a9ceff"
            transparent
            opacity={0.46}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>
      {WINDOW_STARS.map(([sz, sy, sr], idx) => (
        <mesh key={`vstar-${idx}`} position={[-25.9, sy, sz]}>
          <sphereGeometry args={[sr, 6, 6]} />
          <meshBasicMaterial color={idx % 3 === 0 ? '#ffe6a8' : '#ffffff'} />
        </mesh>
      ))}

      {/* Moonlit campus meadow turf (cleanly non-overlapping West & Rear strips, zero coplanar z-fighting) */}
      <mesh position={[-17.5, -0.06, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[19, 48]} />
        <meshStandardMaterial map={westMeadowGrass} color="#4e7446" roughness={0.94} />
      </mesh>
      <mesh position={[3, -0.06, 19]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22, 16]} />
        <meshStandardMaterial map={rearMeadowGrass} color="#4e7446" roughness={0.94} />
      </mesh>

      {/* Exact same interlocking sandstone paver avenue + cut-limestone border curbs & brass inlay seams */}
      <group position={[-11.8, 0, 0]}>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[3.22, 0.06, 32]} />
          <meshStandardMaterial map={textures.stucco} color="#cec5b7" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.035, 0]} receiveShadow>
          <boxGeometry args={[2.8, 0.08, 32]} />
          <meshStandardMaterial map={westRoadPavers} color="#dcd4c8" roughness={0.82} />
        </mesh>
        {[-1.38, 1.38].map((ex) => (
          <mesh key={`vtrim-${ex}`} position={[ex, 0.08, 0]}>
            <boxGeometry args={[0.045, 0.01, 31]} />
            <meshStandardMaterial color="#cfa154" roughness={0.35} metalness={0.62} />
          </mesh>
        ))}
      </group>
      {/* Rear sandstone walkway leading away from double entrance doors */}
      <group position={[0, 0, 17.5]}>
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[3.22, 0.06, 13]} />
          <meshStandardMaterial map={textures.stucco} color="#cec5b7" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.035, 0]} receiveShadow>
          <boxGeometry args={[2.8, 0.08, 13]} />
          <meshStandardMaterial map={rearRoadPavers} color="#dcd4c8" roughness={0.82} />
        </mesh>
      </group>

      {/* Exact same multi-layered realistic campus trees (green + cherry blossom with limestone curbs!) */}
      <CampusTreeGrove trees={VISTA_TREES} castShadow={false} withCurb />

      {/* Exact same ornate dark-iron campus streetlamps with silky golden glow halos & light pools */}
      <CampusLamppost position={[-10.1, -5.2]} />
      <CampusLamppost position={[-10.1, 4.6]} />
      <CampusLamppost position={[-3.2, 14.5]} />

      {/* Exact same bronze garden pathway bollards lining the sandstone avenue */}
      <GardenBollard position={[-13.7, -8.2]} />
      <GardenBollard position={[-13.7, -0.4]} />
      <GardenBollard position={[-13.7, 7.6]} />
      <GardenBollard position={[2.2, 14.4]} />

      {/* Crafted teak park bench & wildflower clusters along the lawn */}
      <VistaCampusBench position={[-14.3, 0, 2.2]} rotationY={Math.PI / 2} />
      <WildflowerCluster position={[-14.6, -5.0]} color="#eb7382" seed={2} />
      <WildflowerCluster position={[-14.2, 5.4]} color="#f7c954" seed={5} />
      <WildflowerCluster position={[-15.8, -0.6]} color="#fbf7f0" seed={8} />

      {/* Exact same horizontal teak wood-slat & white-stucco perimeter boundary wall in background */}
      <group position={[-22.2, 0, 0]}>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.38, 0.48, 42]} />
          <meshStandardMaterial map={textures.stucco} color="#d8d1c5" roughness={0.86} />
        </mesh>
        {[0.68, 0.96, 1.24, 1.52, 1.8, 2.08].map((sy) => (
          <mesh key={`vfence-slat-${sy}`} position={[0, sy, 0]}>
            <boxGeometry args={[0.08, 0.19, 41.5]} />
            <meshStandardMaterial map={textures.teak} color="#b87634" roughness={0.62} />
          </mesh>
        ))}
        {[-14, -7, 0, 7, 14].map((pz) => (
          <group key={`vfence-pier-${pz}`} position={[0, 0, pz]}>
            <mesh position={[0, 1.22, 0]}>
              <boxGeometry args={[0.56, 2.44, 0.56]} />
              <meshStandardMaterial map={textures.stucco} color="#ece6dc" roughness={0.84} />
            </mesh>
            <mesh position={[0, 2.48, 0]}>
              <boxGeometry args={[0.64, 0.1, 0.64]} />
              <meshStandardMaterial color="#272b30" roughness={0.44} metalness={0.5} />
            </mesh>
            <mesh position={[0, 2.6, 0]}>
              <boxGeometry args={[0.22, 0.16, 0.22]} />
              <meshStandardMaterial color="#fff8e0" emissive="#ffd16b" emissiveIntensity={2.2} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Distant warmly illuminated Indian National Flag monument waving over the campus skyline */}
      <group position={[-20.4, 0, -4.8]} rotation-y={Math.PI * 0.35}>
        <mesh position={[0, 3.6, 0]}>
          <cylinderGeometry args={[0.055, 0.09, 7.2, 10]} />
          <meshStandardMaterial color="#d4dae0" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[1.45, 5.95, 0]}>
          <planeGeometry args={[2.8, 1.86]} />
          <meshStandardMaterial
            map={textures.indianFlag}
            emissiveMap={textures.indianFlag}
            emissive="#ffffff"
            emissiveIntensity={0.48}
            side={DoubleSide}
          />
        </mesh>
      </group>

      {/* Drifting golden night fireflies outside the glass windows */}
      <group ref={fireflyRef}>
        {VISTA_FIREFLIES.map((pos, idx) => (
          <mesh key={`vfly-${idx}`} position={[...pos]}>
            <sphereGeometry args={[0.06, 6, 6]} />
            <meshBasicMaterial
              color={idx % 2 === 0 ? '#ffe585' : '#a8f0ff'}
              transparent
              opacity={0.88}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}
