import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, Texture } from 'three'
import { PAL } from '../config/storybookPalette'
import type { Point3 } from '../config/types'

/** Realistic PBR architectural box mesh with optional procedural texture map. */
export function InkBox({
  args,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  color = '#ffffff',
  map,
  roughness = 0.78,
  metalness = 0.05,
  emissive,
  emissiveIntensity = 0,
  transparent = false,
  opacity = 1,
  castShadow = true,
  receiveShadow = true,
}: {
  args: readonly [number, number, number]
  position?: Point3
  rotation?: Point3
  color?: string
  map?: Texture | undefined
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
  castShadow?: boolean
  receiveShadow?: boolean
  lineWidth?: number
}) {
  return (
    <mesh position={[...position]} rotation={[...rotation]} castShadow={castShadow} receiveShadow={receiveShadow}>
      <boxGeometry args={[...args]} />
      <meshStandardMaterial
        color={color}
        map={map ?? null}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
        transparent={transparent}
        opacity={opacity}
      />
    </mesh>
  )
}

/** Realistic PBR cylinder mesh with optional procedural texture map. */
export function InkCylinder({
  args,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  color = '#ffffff',
  map,
  roughness = 0.76,
  metalness = 0.06,
  emissive,
  emissiveIntensity = 0,
  castShadow = true,
  receiveShadow = true,
}: {
  args: readonly [number, number, number, number]
  position?: Point3
  rotation?: Point3
  scale?: Point3
  color?: string
  map?: Texture | undefined
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
  castShadow?: boolean
  receiveShadow?: boolean
  threshold?: number
  lineWidth?: number
}) {
  return (
    <mesh
      position={[...position]}
      rotation={[...rotation]}
      scale={[...scale]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <cylinderGeometry args={[...args]} />
      <meshStandardMaterial
        color={color}
        map={map ?? null}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
      />
    </mesh>
  )
}

/**
 * Polished Metallic 3D Codyssey Overlapping-Orb Brand Emblem.
 * Polished obsidian primary orb + brushed gold secondary orb + ruby-coral glass overlap lens
 * + machined brushed-gold orbital ring.
 */
export function CodysseyEmblem3D({
  position = [0, 0, 0],
  scale = 1,
  bobSpeed = 1.6,
  bobAmp = 0.2,
  spinSpeed = 0.75,
  reducedMotion = false,
}: {
  position?: Point3
  scale?: number
  bobSpeed?: number
  bobAmp?: number
  spinSpeed?: number
  reducedMotion?: boolean
}) {
  const groupRef = useRef<Group>(null)
  const baseY = position[1]

  useFrame(({ clock }) => {
    if (reducedMotion || !groupRef.current) return
    const t = clock.elapsedTime
    groupRef.current.position.y = baseY + Math.sin(t * bobSpeed) * bobAmp
    groupRef.current.rotation.y = t * spinSpeed
  })

  return (
    <group ref={groupRef} position={[...position]} scale={scale}>
      {/* Main Polished Obsidian Orb (left) */}
      <mesh position={[-0.26, -0.02, 0]} castShadow>
        <sphereGeometry args={[0.64, 28, 22]} />
        <meshStandardMaterial color="#1f1a16" roughness={0.22} metalness={0.38} />
      </mesh>

      {/* Overlapping Brushed Gold Orb (upper right) */}
      <mesh position={[0.38, 0.14, 0]} castShadow>
        <sphereGeometry args={[0.46, 26, 20]} />
        <meshStandardMaterial
          color={PAL.gold}
          roughness={0.24}
          metalness={0.68}
          emissive={PAL.goldDark}
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* Ruby-Coral Glass Intersection Lens (visible in full 360°) */}
      <mesh position={[0.14, 0.08, 0]} scale={[0.56, 0.88, 1.06]}>
        <sphereGeometry args={[0.38, 22, 16]} />
        <meshStandardMaterial
          color={PAL.coral}
          roughness={0.16}
          metalness={0.24}
          emissive={PAL.crimson}
          emissiveIntensity={0.32}
        />
      </mesh>

      {/* Machined Brushed-Gold Orbital Ring */}
      <mesh rotation={[0.25, 0, -0.18]}>
        <torusGeometry args={[1.0, 0.032, 12, 42]} />
        <meshStandardMaterial
          color={PAL.goldBright}
          roughness={0.22}
          metalness={0.78}
          emissive={PAL.gold}
          emissiveIntensity={0.26}
        />
      </mesh>
    </group>
  )
}
