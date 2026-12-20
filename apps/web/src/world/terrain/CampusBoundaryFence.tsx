import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, Object3D } from 'three'
import type { InstancedMesh } from 'three'
import { getCampusTextures } from '../config/campusTextures'

// Matches the floating octagon island top (radius 35, rotated +PI/8).
// Vertices sit at alpha_k = k * (PI/4) + PI/8; fence runs just inside the outer rim.
const FENCE_VERTEX_RADIUS = 34.35
const SIDES = 8
const BAYS_PER_SIDE = 4
const SLATS_PER_BAY = 8
const PIER_WIDTH = 1.25
const PIER_HEIGHT = 2.75

interface SideSpec {
  midX: number
  midZ: number
  dirX: number
  dirZ: number
  inX: number
  inZ: number
  length: number
  rotY: number
  cornerX: number
  cornerZ: number
}

function buildOctagonSides(): readonly SideSpec[] {
  const verts: { x: number; z: number }[] = []
  for (let i = 0; i < SIDES; i++) {
    const a = i * (Math.PI / 4) + Math.PI / 8
    verts.push({
      x: Math.sin(a) * FENCE_VERTEX_RADIUS,
      z: Math.cos(a) * FENCE_VERTEX_RADIUS,
    })
  }

  return verts.map((v0, i) => {
    const v1 = verts[(i + 1) % SIDES]!
    const dx = v1.x - v0.x
    const dz = v1.z - v0.z
    const length = Math.hypot(dx, dz)
    const dirX = dx / length
    const dirZ = dz / length
    const midX = (v0.x + v1.x) / 2
    const midZ = (v0.z + v1.z) / 2
    const midDist = Math.hypot(midX, midZ)
    const inX = -midX / midDist
    const inZ = -midZ / midDist
    const rotY = Math.atan2(-dirZ, dirX)
    return { midX, midZ, dirX, dirZ, inX, inZ, length, rotY, cornerX: v0.x, cornerZ: v0.z }
  })
}

// Warm bright multiplier tints so wood grain map stays vibrant golden-teak
const SLAT_TINTS = ['#f4e4d0', '#fff4e6', '#e9d2ba', '#fcead4'] as const
const GRASS_TONES = ['#6d954b', '#81aa5b', '#5e8541', '#8eb667'] as const

/**
 * Realistic architectural perimeter boundary wall: textured white-stucco masonry piers,
 * wood-grained horizontal golden-teak slats with daylight gaps, dark brushed-steel posts,
 * concrete plinth, textured white-pebble gravel border strip, and ornamental grass tufts.
 */
export function CampusBoundaryFence() {
  const textures = useMemo(() => getCampusTextures(), [])
  const sides = useMemo(() => buildOctagonSides(), [])

  const slatRef = useRef<InstancedMesh>(null)
  const postRef = useRef<InstancedMesh>(null)
  const tuftRef = useRef<InstancedMesh>(null)

  const slatCount = SIDES * BAYS_PER_SIDE * SLATS_PER_BAY
  const postCount = SIDES * (BAYS_PER_SIDE + 1)
  const tuftCount = SIDES * BAYS_PER_SIDE * 3 * 3

  useLayoutEffect(() => {
    const dummy = new Object3D()
    const color = new Color()

    let slatIdx = 0
    let postIdx = 0
    let tuftIdx = 0

    for (let sIdx = 0; sIdx < sides.length; sIdx++) {
      const side = sides[sIdx]!
      const clearSpan = side.length - PIER_WIDTH
      const baySpan = clearSpan / BAYS_PER_SIDE
      const slatWidth = baySpan - 0.16

      for (let p = 0; p <= BAYS_PER_SIDE; p++) {
        const along = -clearSpan / 2 + p * baySpan
        dummy.position.set(
          side.midX + side.dirX * along,
          1.54,
          side.midZ + side.dirZ * along,
        )
        dummy.rotation.set(0, side.rotY, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        postRef.current?.setMatrixAt(postIdx++, dummy.matrix)
      }

      for (let b = 0; b < BAYS_PER_SIDE; b++) {
        const bayCenterAlong = -clearSpan / 2 + (b + 0.5) * baySpan
        const bx = side.midX + side.dirX * bayCenterAlong
        const bz = side.midZ + side.dirZ * bayCenterAlong

        for (let r = 0; r < SLATS_PER_BAY; r++) {
          const y = 0.6 + r * 0.265
          dummy.position.set(bx, y, bz)
          dummy.rotation.set(0, side.rotY, 0)
          dummy.scale.set(slatWidth, 1, 1)
          dummy.updateMatrix()
          slatRef.current?.setMatrixAt(slatIdx, dummy.matrix)
          color.set(SLAT_TINTS[(r + b + sIdx) % SLAT_TINTS.length]!)
          slatRef.current?.setColorAt(slatIdx, color)
          slatIdx++
        }

        for (let g = 0; g < 3; g++) {
          const clumpOffset = (g - 1) * (baySpan * 0.31) + ((b + g) % 2 === 0 ? 0.12 : -0.1)
          const gx = bx + side.dirX * clumpOffset + side.inX * 0.86
          const gz = bz + side.dirZ * clumpOffset + side.inZ * 0.86
          for (let blade = 0; blade < 3; blade++) {
            const lean = (blade - 1) * 0.32
            const yaw = side.rotY + blade * 1.05 + g * 0.45
            const hScale = 0.78 + ((g + blade + b) % 3) * 0.22
            dummy.position.set(gx, 0.28 * hScale, gz)
            dummy.rotation.set(lean, yaw, lean * 0.55)
            dummy.scale.set(1, hScale, 1)
            dummy.updateMatrix()
            tuftRef.current?.setMatrixAt(tuftIdx, dummy.matrix)
            color.set(GRASS_TONES[(g + blade + sIdx) % GRASS_TONES.length]!)
            tuftRef.current?.setColorAt(tuftIdx, color)
            tuftIdx++
          }
        }
      }
    }

    if (slatRef.current) {
      slatRef.current.instanceMatrix.needsUpdate = true
      if (slatRef.current.instanceColor) slatRef.current.instanceColor.needsUpdate = true
      slatRef.current.computeBoundingSphere()
    }
    if (postRef.current) {
      postRef.current.instanceMatrix.needsUpdate = true
      postRef.current.computeBoundingSphere()
    }
    if (tuftRef.current) {
      tuftRef.current.instanceMatrix.needsUpdate = true
      if (tuftRef.current.instanceColor) tuftRef.current.instanceColor.needsUpdate = true
      tuftRef.current.computeBoundingSphere()
    }
  }, [sides])

  return (
    <group name="Campus Modern Wood-Slat & Stucco Perimeter Boundary">
      {/* 8 Textured White Stucco Masonry Corner Piers with brushed charcoal coping caps & warm night sconces */}
      {sides.map((side, idx) => (
        <group key={`pier-${idx}`} position={[side.cornerX, 0, side.cornerZ]} rotation-y={side.rotY + Math.PI / 8}>
          <mesh position={[0, PIER_HEIGHT / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[PIER_WIDTH, PIER_HEIGHT, PIER_WIDTH]} />
            <meshStandardMaterial map={textures.stucco} color="#f7f3ed" roughness={0.86} />
          </mesh>
          <mesh position={[0, PIER_HEIGHT + 0.07, 0]} castShadow>
            <boxGeometry args={[PIER_WIDTH + 0.16, 0.14, PIER_WIDTH + 0.16]} />
            <meshStandardMaterial color="#272422" roughness={0.44} metalness={0.48} />
          </mesh>
          {/* Glowing warm architectural pier lantern atop each corner pillar */}
          <mesh position={[0, PIER_HEIGHT + 0.26, 0]}>
            <cylinderGeometry args={[0.24, 0.2, 0.26, 8]} />
            <meshStandardMaterial
              color="#fff6dd"
              emissive="#ffca68"
              emissiveIntensity={2.3}
              roughness={0.18}
            />
          </mesh>
          <mesh position={[0, PIER_HEIGHT + 0.43, 0]} castShadow>
            <coneGeometry args={[0.32, 0.14, 8]} />
            <meshStandardMaterial color="#272422" roughness={0.4} metalness={0.55} />
          </mesh>
        </group>
      ))}

      {/* Continuous concrete base plinth, steel bottom sill, textured pebble gravel bed & stone curb */}
      {sides.map((side, idx) => (
        <group key={`side-base-${idx}`} position={[side.midX, 0, side.midZ]} rotation-y={side.rotY}>
          <mesh position={[0, 0.21, 0]} castShadow receiveShadow>
            <boxGeometry args={[side.length, 0.42, 0.52]} />
            <meshStandardMaterial map={textures.stucco} color="#e7dfd6" roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[side.length - PIER_WIDTH, 0.07, 0.24]} />
            <meshStandardMaterial color="#252220" roughness={0.42} metalness={0.5} />
          </mesh>
          {/* Textured white-pebble gravel strip along the inner edge (-Z is inward) */}
          <mesh position={[0, 0.04, -0.9]} receiveShadow>
            <boxGeometry args={[side.length - 0.6, 0.08, 1.32]} />
            <meshStandardMaterial map={textures.gravel} color="#f5f2ec" roughness={0.94} />
          </mesh>
          {/* Natural cut-stone lawn-edging curb */}
          <mesh position={[0, 0.06, -1.62]} receiveShadow>
            <boxGeometry args={[side.length - 1.1, 0.12, 0.16]} />
            <meshStandardMaterial map={textures.stucco} color="#d4cbc0" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Instanced horizontal wood-grained teak timber slats */}
      <instancedMesh ref={slatRef} args={[undefined, undefined, slatCount]} castShadow receiveShadow>
        <boxGeometry args={[1, 0.195, 0.095]} />
        <meshStandardMaterial map={textures.teak} color="#ffffff" roughness={0.62} metalness={0.04} />
      </instancedMesh>

      {/* Instanced brushed-charcoal steel fence posts */}
      <instancedMesh ref={postRef} args={[undefined, undefined, postCount]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 2.26, 0.24]} />
        <meshStandardMaterial color="#252220" roughness={0.42} metalness={0.52} />
      </instancedMesh>

      {/* Instanced ornamental grass tufts along the white-pebble border */}
      <instancedMesh ref={tuftRef} args={[undefined, undefined, tuftCount]}>
        <coneGeometry args={[0.14, 0.62, 5]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} />
      </instancedMesh>
    </group>
  )
}
