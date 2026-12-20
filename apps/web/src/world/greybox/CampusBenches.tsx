import { useMemo } from 'react'
import { getCampusTextures, getTiledCampusTexture } from '../config/campusTextures'
import { campusBenches, type CampusBench } from '../config/landscape'

const IRON_COLOR = '#242322'

function ParkBenchMesh({ bench }: { bench: CampusBench }) {
  const textures = useMemo(() => getCampusTextures(), [])
  const benchPavers = useMemo(() => getTiledCampusTexture('pavers', 1.1, 0.55), [])
  const isMeadowBench = bench.at[1] < 0.05

  return (
    <group name={bench.label} position={[...bench.at]} rotation-y={bench.rotationY}>
      {/* Textured limestone paver pad under meadow benches */}
      {isMeadowBench && (
        <mesh position={[0, 0.025, 0.05]} receiveShadow>
          <boxGeometry args={[2.38, 0.05, 1.16]} />
          <meshStandardMaterial map={benchPavers} color="#efe8de" roughness={0.84} />
        </mesh>
      )}

      {/* Left & Right Brushed Cast-Iron Side Frames, Legs & Armrests */}
      {[-0.86, 0.86].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.22, 0.23]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 0.44, 0.08]} />
            <meshStandardMaterial color={IRON_COLOR} roughness={0.4} metalness={0.58} />
          </mesh>
          <mesh position={[0, 0.22, -0.21]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 0.44, 0.08]} />
            <meshStandardMaterial color={IRON_COLOR} roughness={0.4} metalness={0.58} />
          </mesh>
          <mesh position={[0, 0.42, 0.01]} castShadow>
            <boxGeometry args={[0.09, 0.06, 0.54]} />
            <meshStandardMaterial color={IRON_COLOR} roughness={0.4} metalness={0.58} />
          </mesh>
          <mesh position={[0, 0.69, -0.26]} rotation-x={-0.18} castShadow>
            <boxGeometry args={[0.075, 0.56, 0.075]} />
            <meshStandardMaterial color={IRON_COLOR} roughness={0.4} metalness={0.58} />
          </mesh>
          <mesh position={[0, 0.54, 0.2]} castShadow>
            <boxGeometry args={[0.065, 0.22, 0.065]} />
            <meshStandardMaterial color={IRON_COLOR} roughness={0.4} metalness={0.58} />
          </mesh>
          <mesh position={[0, 0.65, -0.02]} castShadow>
            <boxGeometry args={[0.085, 0.055, 0.5]} />
            <meshStandardMaterial color={IRON_COLOR} roughness={0.4} metalness={0.58} />
          </mesh>
        </group>
      ))}

      {/* Central underside steel support strut */}
      <mesh position={[0, 0.39, 0.01]}>
        <boxGeometry args={[1.68, 0.055, 0.08]} />
        <meshStandardMaterial color={IRON_COLOR} roughness={0.4} metalness={0.58} />
      </mesh>

      {/* 3 Horizontal Wood-Grained Golden-Teak Seat Slats (local +Z faces outward) */}
      {[
        { z: -0.14, tint: '#ead6bc' },
        { z: 0.03, tint: '#f7e6cf' },
        { z: 0.2, tint: '#ead6bc' },
      ].map((slat) => (
        <mesh key={slat.z} position={[0, 0.47, slat.z]} castShadow receiveShadow>
          <boxGeometry args={[2.02, 0.055, 0.13]} />
          <meshStandardMaterial map={textures.teak} color={slat.tint} roughness={0.58} metalness={0.04} />
        </mesh>
      ))}

      {/* 2 Angled Horizontal Wood-Grained Teak Backrest Slats */}
      {[
        { y: 0.72, z: -0.25, tint: '#f7e6cf' },
        { y: 0.9, z: -0.285, tint: '#ead6bc' },
      ].map((slat) => (
        <mesh key={slat.y} position={[0, slat.y, slat.z]} rotation-x={-0.18} castShadow receiveShadow>
          <boxGeometry args={[2.02, 0.13, 0.055]} />
          <meshStandardMaterial map={textures.teak} color={slat.tint} roughness={0.58} metalness={0.04} />
        </mesh>
      ))}
    </group>
  )
}

export function CampusBenches() {
  return (
    <group name="Sittable Campus Park Benches">
      {campusBenches.map((bench) => (
        <ParkBenchMesh key={bench.id} bench={bench} />
      ))}
    </group>
  )
}
