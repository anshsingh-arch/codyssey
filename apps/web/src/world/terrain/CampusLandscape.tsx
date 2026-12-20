import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending } from 'three'
import type { Group } from 'three'
import { getCampusTextures } from '../config/campusTextures'
import { FLOWER_SPOTS, LAMP_SPOTS, TREE_SPOTS } from '../config/storybookPalette'
import { CampusTreeGrove, type CampusTreeInstanceSpec } from './CampusTree'

const FLOWER_PETAL_COLORS = ['#eb7382', '#f7c954', '#fbf7f0', '#d482b4'] as const

// Indices of trees with subtle cherry-blossom / warm flowering crowns (near Pond, Temple, Observatory)
const BLOSSOM_TREES = new Set([2, 4, 8])

// Architectural low pathway garden bollards lining avenues & campus approaches (cleanly offset from sandstone curbs)
const GARDEN_BOLLARDS: readonly (readonly [number, number])[] = [
  [-11.4, 9.6],
  [-8.2, 12.6],
  [-11.6, 0.8],
  [-11.6, -3.6],
  [-2.35, -11.4],
  [2.35, -11.4],
  [11.6, 1.6],
  [11.6, -2.8],
  [5.2, 10.4],
  [9.4, 6.8],
]

// 20 warm golden firefly anchor spots near trees, pond & perimeter gardens
const FIREFLY_ANCHORS: readonly (readonly [number, number, number])[] = [
  [-5.2, 1.4, 20.5], [3.6, 1.6, 21.8], [-0.8, 1.9, 25.4], [-3.4, 1.3, 24.8],
  [4.8, 1.5, 24.2], [-18.5, 2.1, 7.2], [-25.5, 2.3, -11.0], [-14.0, 1.8, -14.5],
  [9.5, 2.0, -24.0], [23.5, 2.1, -13.5], [26.0, 1.9, 9.0], [18.5, 2.2, 21.5],
  [-9.5, 1.7, 22.0], [8.5, 1.6, 19.5], [-21.0, 2.0, 12.5], [14.0, 1.8, -9.0],
  [-12.5, 1.9, -7.5], [12.5, 1.7, 5.5], [-6.5, 1.5, 13.0], [2.5, 2.0, 16.5],
]

/** Radiant Nightlife Architectural Cast-Iron Campus Lamppost with silky radial golden bloom. */
export function CampusLamppost({ position }: { position: readonly [number, number] }) {
  const textures = useMemo(() => getCampusTextures(), [])
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.22, 0.52, 8]} />
        <meshStandardMaterial color="#23262b" roughness={0.38} metalness={0.66} />
      </mesh>
      <mesh position={[0, 1.56, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.085, 2.15, 10]} />
        <meshStandardMaterial color="#23262b" roughness={0.36} metalness={0.68} />
      </mesh>
      <mesh position={[0, 2.52, 0]}>
        <cylinderGeometry args={[0.11, 0.08, 0.1, 10]} />
        <meshStandardMaterial color="#e0b25c" roughness={0.28} metalness={0.75} />
      </mesh>
      <mesh position={[0, 2.46, 0]} castShadow>
        <boxGeometry args={[0.44, 0.045, 0.045]} />
        <meshStandardMaterial color="#23262b" roughness={0.38} metalness={0.65} />
      </mesh>
      {/* Glowing warm amber frosted lantern core */}
      <mesh position={[0, 2.8, 0]}>
        <cylinderGeometry args={[0.2, 0.15, 0.44, 6]} />
        <meshStandardMaterial
          color="#fff9e6"
          roughness={0.14}
          metalness={0.05}
          emissive="#ffce6b"
          emissiveIntensity={2.8}
        />
      </mesh>
      {/* Silky soft radial golden light bloom sprite */}
      <sprite position={[0, 2.8, 0]} scale={[2.6, 2.6, 1]}>
        <spriteMaterial
          map={textures.glowHalo}
          color="#ffd478"
          transparent
          opacity={0.78}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
      {/* Warm circular golden light pool hovering cleanly above grass & walkways (zero surface clipping) */}
      <mesh position={[0, 0.115, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[5.8, 5.8]} />
        <meshBasicMaterial
          map={textures.glowHalo}
          color="#ffcf72"
          transparent
          opacity={0.32}
          blending={AdditiveBlending}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      <mesh position={[0, 3.1, 0]} castShadow>
        <coneGeometry args={[0.28, 0.2, 6]} />
        <meshStandardMaterial color="#23262b" roughness={0.38} metalness={0.68} />
      </mesh>
      <mesh position={[0, 3.25, 0]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#e5b84b" roughness={0.26} metalness={0.78} />
      </mesh>
    </group>
  )
}

/** Low architectural bronze pathway bollard lamp adding crisp warm rhythm along walkways at night. */
export function GardenBollard({ position }: { position: readonly [number, number] }) {
  const textures = useMemo(() => getCampusTextures(), [])
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.1, 0.68, 8]} />
        <meshStandardMaterial color="#27282c" roughness={0.4} metalness={0.62} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.15, 8]} />
        <meshStandardMaterial
          color="#fff6db"
          emissive="#ffca64"
          emissiveIntensity={2.4}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.115, 0.115, 0.055, 8]} />
        <meshStandardMaterial color="#cfa154" roughness={0.3} metalness={0.72} />
      </mesh>
      <sprite position={[0, 0.62, 0]} scale={[1.05, 1.05, 1]}>
        <spriteMaterial
          map={textures.glowHalo}
          color="#ffd27a"
          transparent
          opacity={0.5}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  )
}

/** Gently drifting warm golden night fireflies around the pond, trees & gardens. */
function NightFireflies({ reduced = false }: { reduced?: boolean }) {
  const groupRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (reduced || !groupRef.current) return
    const t = clock.elapsedTime
    groupRef.current.children.forEach((child, idx) => {
      const anchor = FIREFLY_ANCHORS[idx]
      if (!anchor) return
      const phase = idx * 1.37
      child.position.set(
        anchor[0] + Math.sin(t * 0.75 + phase) * 0.85,
        anchor[1] + Math.sin(t * 1.4 + phase * 1.3) * 0.32,
        anchor[2] + Math.cos(t * 0.68 + phase) * 0.85,
      )
      const pulse = 0.6 + Math.sin(t * 2.8 + phase) * 0.4
      child.scale.setScalar(pulse)
    })
  })

  return (
    <group ref={groupRef} name="Night campus fireflies">
      {FIREFLY_ANCHORS.map((pos, idx) => (
        <mesh key={idx} position={[...pos]}>
          <sphereGeometry args={[0.065, 6, 6]} />
          <meshBasicMaterial
            color={idx % 3 === 0 ? '#a8f0ff' : '#ffe585'}
            transparent
            opacity={0.9}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}

export function WildflowerCluster({ position, color, seed }: { position: readonly [number, number]; color: string; seed: number }) {
  return (
    <group position={[position[0], 0, position[1]]} rotation-y={seed * 1.1}>
      <mesh position={[0, 0.07, 0]} receiveShadow>
        <dodecahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#487c3c" roughness={0.86} />
      </mesh>
      {[
        { x: -0.1, z: 0.08, h: 0.28 },
        { x: 0.12, z: -0.05, h: 0.34 },
        { x: 0.02, z: 0.14, h: 0.24 },
      ].map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <cylinderGeometry args={[0.015, 0.02, b.h, 5]} />
            <meshStandardMaterial color="#426e37" roughness={0.88} />
          </mesh>
          <mesh position={[0, b.h, 0]}>
            <cylinderGeometry args={[0.1, 0.04, 0.055, 6]} />
            <meshStandardMaterial color={color} roughness={0.58} />
          </mesh>
          <mesh position={[0, b.h + 0.032, 0]}>
            <sphereGeometry args={[0.042, 8, 6]} />
            <meshStandardMaterial color="#f5c94c" roughness={0.48} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function CampusLandscape({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const campusTrees = useMemo<readonly CampusTreeInstanceSpec[]>(
    () =>
      TREE_SPOTS.map(([x, z, scale], idx) => ({
        x,
        z,
        scale,
        isBlossom: BLOSSOM_TREES.has(idx),
        seed: idx,
      })),
    [],
  )

  return (
    <group name="Realistic trees, glowing nightlife streetlamps, bollards, fireflies and 3D wildflowers">
      <CampusTreeGrove trees={campusTrees} />

      {/* 5 ornate architectural dark-iron streetlamps glowing warmly at night */}
      {LAMP_SPOTS.map((spot, idx) => (
        <CampusLamppost key={`lamp-${idx}`} position={spot} />
      ))}

      {/* 10 warm bronze garden pathway bollards lining campus avenues */}
      {GARDEN_BOLLARDS.map((spot, idx) => (
        <GardenBollard key={`bollard-${idx}`} position={spot} />
      ))}

      {/* 20 drifting golden campus night fireflies */}
      <NightFireflies reduced={reducedMotion} />

      {/* 10 realistic 3D meadow wildflower clusters */}
      {FLOWER_SPOTS.map((spot, idx) => (
        <WildflowerCluster
          key={`flower-${idx}`}
          position={spot}
          color={FLOWER_PETAL_COLORS[idx % FLOWER_PETAL_COLORS.length]!}
          seed={idx}
        />
      ))}
    </group>
  )
}
