import { useMemo } from 'react'
import { AdditiveBlending } from 'three'
import { campus } from '../config/campus'
import { getCampusTextures, getTiledCampusTexture } from '../config/campusTextures'
import { WayfindingLabel } from './Markers'

export function ArrivalCourt({ reducedMotion: _reducedMotion = false }: { reducedMotion?: boolean }) {
  const { gate, spawn } = campus
  const textures = useMemo(() => getCampusTextures(), [])
  const courtPavers = useMemo(() => getTiledCampusTexture('pavers', 3.2, 2.4), [])
  void _reducedMotion

  return (
    <group name="Campus Gate">
      <group position={[...gate.position]} rotation-y={-Math.PI / 4}>
        {/* Warm gateway nightlife illumination lighting the arrival court & piers */}
        <pointLight position={[0, 4.1, 0.6]} color="#ffd588" intensity={13} distance={18} decay={1.55} />

        {/* Textured interlocking sandstone arrival court pad with proportional 1:1 brick tiling */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <boxGeometry args={[7.4, 0.16, 5.5]} />
          <meshStandardMaterial map={courtPavers} color="#f0e9df" roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[7.7, 0.1, 5.8]} />
          <meshStandardMaterial map={textures.stucco} color="#cfc5b7" roughness={0.86} />
        </mesh>

        {/* Twin sculpted limestone gatehouse piers with glowing bronze lantern cages */}
        {[-2.5, 2.5].map((px) => (
          <group key={px} position={[px, 0, 0]}>
            <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.66, 0.56, 1.66]} />
              <meshStandardMaterial map={textures.stucco} color="#cfc6b9" roughness={0.86} />
            </mesh>
            <mesh position={[0, 2.38, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.34, 3.65, 1.34]} />
              <meshStandardMaterial map={textures.stucco} color="#f0eae0" roughness={0.84} />
            </mesh>
            <mesh position={[0, 4.34, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.64, 0.34, 1.64]} />
              <meshStandardMaterial map={textures.stucco} color="#d6cdc0" roughness={0.82} />
            </mesh>
            <mesh position={[0, 4.14, 0]}>
              <boxGeometry args={[1.44, 0.08, 1.44]} />
              <meshStandardMaterial color="#e5b84b" emissive="#c48a1e" emissiveIntensity={0.35} roughness={0.28} metalness={0.72} />
            </mesh>

            {/* Twin radiant bronze-and-glass gate wall lanterns with soft night halo */}
            {[0.82, -0.82].map((sz) => (
              <group key={sz} position={[0, 2.75, sz]}>
                <mesh position={[0, 0.24, sz > 0 ? -0.1 : 0.1]} castShadow>
                  <boxGeometry args={[0.1, 0.08, 0.26]} />
                  <meshStandardMaterial color="#272422" roughness={0.4} metalness={0.58} />
                </mesh>
                <mesh position={[0, 0.24, 0]} castShadow>
                  <coneGeometry args={[0.24, 0.18, 6]} />
                  <meshStandardMaterial color="#272422" roughness={0.4} metalness={0.58} />
                </mesh>
                <mesh position={[0, 0, 0]}>
                  <cylinderGeometry args={[0.17, 0.14, 0.34, 6]} />
                  <meshStandardMaterial
                    color="#fff9e3"
                    roughness={0.14}
                    metalness={0.05}
                    emissive="#ffcf6b"
                    emissiveIntensity={2.8}
                  />
                </mesh>
                <sprite position={[0, 0, 0]} scale={[1.85, 1.85, 1]}>
                  <spriteMaterial
                    map={textures.glowHalo}
                    color="#ffd478"
                    transparent
                    opacity={0.68}
                    blending={AdditiveBlending}
                    depthWrite={false}
                  />
                </sprite>
                <mesh position={[0, -0.2, 0]}>
                  <cylinderGeometry args={[0.14, 0.04, 0.1, 6]} />
                  <meshStandardMaterial color="#272422" roughness={0.42} metalness={0.56} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Architectural timber & brushed-brass gateway lintel beam with warm underside soffit light */}
        <mesh position={[0, 4.86, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.35, 0.72, 1.78]} />
          <meshStandardMaterial map={textures.teak} color="#c58a4c" roughness={0.56} metalness={0.05} />
        </mesh>
        <mesh position={[0, 4.435, 0]}>
          <boxGeometry args={[3.6, 0.03, 0.22]} />
          <meshStandardMaterial color="#fff7de" emissive="#ffd170" emissiveIntensity={2.2} />
        </mesh>
        <mesh position={[0, 4.5, 0]}>
          <boxGeometry args={[7.48, 0.1, 1.88]} />
          <meshStandardMaterial color="#e5b84b" emissive="#b88122" emissiveIntensity={0.3} roughness={0.28} metalness={0.72} />
        </mesh>
        <mesh position={[0, 5.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.85, 0.28, 2.18]} />
          <meshStandardMaterial color="#282c32" roughness={0.46} metalness={0.48} />
        </mesh>
        <mesh position={[0, 5.52, 0]}>
          <boxGeometry args={[7.5, 0.08, 1.86]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.72} />
        </mesh>

        {/* Decorative sculpted limestone planter urns with lush shrubs flanking the gate piers */}
        {[-3.68, 3.68].map((ux) => (
          <group key={`gate-urn-${ux}`} position={[ux, 0.14, 1.35]}>
            <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.42, 0.32, 0.64, 12]} />
              <meshStandardMaterial map={textures.stucco} color="#ded6ca" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.66, 0]}>
              <cylinderGeometry args={[0.46, 0.44, 0.08, 12]} />
              <meshStandardMaterial color="#cfa154" roughness={0.32} metalness={0.68} />
            </mesh>
            <mesh position={[0, 0.94, 0]} castShadow>
              <dodecahedronGeometry args={[0.42, 1]} />
              <meshStandardMaterial color="#4a8040" roughness={0.84} />
            </mesh>
            <mesh position={[0.16, 1.05, 0.12]} castShadow>
              <dodecahedronGeometry args={[0.24, 1]} />
              <meshStandardMaterial color="#6ca356" roughness={0.84} />
            </mesh>
          </group>
        ))}
      </group>

      <WayfindingLabel at={[gate.position[0], 6.45, gate.position[2]]} name="Campus Gate" width={4.2} />
      <WayfindingLabel at={[spawn.guide[0], 2.55, spawn.guide[2]]} name="Hikari · Guide" width={2.6} />
    </group>
  )
}
