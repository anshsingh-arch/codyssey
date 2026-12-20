import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, Object3D } from 'three'
import type { InstancedMesh } from 'three'

export interface CampusTreeInstanceSpec {
  x: number
  z: number
  scale: number
  isBlossom?: boolean
  seed?: number
}

interface FoliageOffset {
  x: number
  y: number
  z: number
  sx: number
  sy: number
  sz: number
  tier: 'shade' | 'mid' | 'sun'
}

// 22-cluster lush organic leafy crown with rich depth shading (used identically outdoors & outside building windows!)
const CROWN_CLUSTERS: readonly FoliageOffset[] = [
  // Deep underside canopy shade layer
  { x: -1.05, y: 2.38, z: 0.48, sx: 0.94, sy: 0.56, sz: 0.88, tier: 'shade' },
  { x: 1.02, y: 2.42, z: -0.45, sx: 0.96, sy: 0.58, sz: 0.9, tier: 'shade' },
  { x: 0.28, y: 2.32, z: 1.08, sx: 0.9, sy: 0.54, sz: 0.84, tier: 'shade' },
  { x: -0.35, y: 2.4, z: -1.02, sx: 0.92, sy: 0.56, sz: 0.86, tier: 'shade' },
  { x: 0.0, y: 2.52, z: 0.0, sx: 1.15, sy: 0.65, sz: 1.15, tier: 'shade' },
  // Lush mid-body leafy boughs
  { x: -1.24, y: 2.92, z: -0.24, sx: 0.98, sy: 0.72, sz: 0.92, tier: 'mid' },
  { x: 1.18, y: 2.96, z: 0.36, sx: 0.98, sy: 0.74, sz: 0.9, tier: 'mid' },
  { x: -0.46, y: 3.08, z: 1.06, sx: 0.92, sy: 0.7, sz: 0.88, tier: 'mid' },
  { x: 0.52, y: 3.02, z: -1.04, sx: 0.94, sy: 0.72, sz: 0.88, tier: 'mid' },
  { x: -0.82, y: 3.38, z: -0.68, sx: 0.88, sy: 0.68, sz: 0.84, tier: 'mid' },
  { x: 0.84, y: 3.34, z: 0.72, sx: 0.86, sy: 0.66, sz: 0.84, tier: 'mid' },
  { x: -0.96, y: 2.86, z: 0.88, sx: 0.78, sy: 0.6, sz: 0.76, tier: 'mid' },
  { x: 0.94, y: 2.88, z: -0.82, sx: 0.8, sy: 0.62, sz: 0.76, tier: 'mid' },
  { x: 0.0, y: 3.16, z: 0.0, sx: 1.16, sy: 0.82, sz: 1.14, tier: 'mid' },
  // Moonlit upper leafy crown tufts
  { x: 0.06, y: 3.82, z: 0.08, sx: 0.96, sy: 0.72, sz: 0.94, tier: 'sun' },
  { x: -0.68, y: 3.68, z: 0.42, sx: 0.82, sy: 0.6, sz: 0.78, tier: 'sun' },
  { x: 0.64, y: 3.72, z: -0.38, sx: 0.84, sy: 0.62, sz: 0.8, tier: 'sun' },
  { x: 0.16, y: 3.55, z: 0.84, sx: 0.76, sy: 0.54, sz: 0.72, tier: 'sun' },
  { x: -0.22, y: 3.58, z: -0.82, sx: 0.74, sy: 0.54, sz: 0.72, tier: 'sun' },
  { x: -0.24, y: 4.18, z: -0.14, sx: 0.72, sy: 0.52, sz: 0.68, tier: 'sun' },
  { x: 0.34, y: 4.1, z: 0.24, sx: 0.66, sy: 0.48, sz: 0.64, tier: 'sun' },
  { x: 0.0, y: 4.42, z: 0.0, sx: 0.54, sy: 0.42, sz: 0.52, tier: 'sun' },
]

const BRANCH_SPECS: readonly { yaw: number; tilt: number; y: number; len: number; r: number }[] = [
  { yaw: 0.32, tilt: 0.62, y: 1.92, len: 1.48, r: 0.135 },
  { yaw: 1.58, tilt: 0.56, y: 2.08, len: 1.38, r: 0.125 },
  { yaw: 2.86, tilt: 0.64, y: 1.88, len: 1.42, r: 0.13 },
  { yaw: 4.12, tilt: 0.58, y: 2.04, len: 1.34, r: 0.12 },
  { yaw: 5.38, tilt: 0.52, y: 2.18, len: 1.24, r: 0.115 },
]

const GREEN_PALETTE = {
  shade: ['#284d2c', '#2e5531', '#224326'],
  mid: ['#3e703c', '#497d44', '#366435'],
  sun: ['#639b53', '#74ad5f', '#578d4a'],
} as const

const BLOSSOM_PALETTE = {
  shade: ['#a95e6d', '#9b5261', '#b56776'],
  mid: ['#df8b9b', '#e89ba9', '#d47f90'],
  sun: ['#fbc4cf', '#ffd6df', '#f4b4c1'],
} as const

/** Shared, organic smooth-canopy multi-layered campus tree grove (identical outdoors & inside building window vistas). */
export function CampusTreeGrove({
  trees,
  castShadow = true,
  withCurb = true,
}: {
  trees: readonly CampusTreeInstanceSpec[]
  castShadow?: boolean
  withCurb?: boolean
}) {
  const trunkRef = useRef<InstancedMesh>(null)
  const rootRef = useRef<InstancedMesh>(null)
  const branchRef = useRef<InstancedMesh>(null)
  const foliageRef = useRef<InstancedMesh>(null)

  const treeCount = trees.length
  const rootCount = treeCount * 5
  const branchCount = treeCount * BRANCH_SPECS.length
  const foliageCount = treeCount * CROWN_CLUSTERS.length

  const treeSeeds = useMemo(
    () =>
      trees.map((spec, idx) => {
        const s = spec.seed ?? idx
        return {
          tx: spec.x,
          tz: spec.z,
          sc: spec.scale * (0.96 + ((s * 37) % 15) * 0.014),
          yaw: (s * 1.97 + spec.x * 0.13 + spec.z * 0.09) % (Math.PI * 2),
          leanX: (((s * 17) % 7) - 3) * 0.016,
          leanZ: (((s * 23) % 7) - 3) * 0.016,
          isBlossom: Boolean(spec.isBlossom),
        }
      }),
    [trees],
  )

  useLayoutEffect(() => {
    const dummy = new Object3D()
    const color = new Color()
    let rootIdx = 0
    let branchIdx = 0
    let foliageIdx = 0

    treeSeeds.forEach((tree, tIdx) => {
      const cosY = Math.cos(tree.yaw)
      const sinY = Math.sin(tree.yaw)
      const sc = tree.sc

      dummy.position.set(tree.tx, 1.18 * sc, tree.tz)
      dummy.rotation.set(tree.leanX, tree.yaw, tree.leanZ)
      dummy.scale.set(sc, sc, sc)
      dummy.updateMatrix()
      trunkRef.current?.setMatrixAt(tIdx, dummy.matrix)
      color.set(tIdx % 2 === 0 ? '#5f3f29' : '#6c4830')
      trunkRef.current?.setColorAt(tIdx, color)

      for (let r = 0; r < 5; r++) {
        const ra = tree.yaw + (r / 5) * Math.PI * 2 + 0.35
        const rx = tree.tx + Math.sin(ra) * 0.31 * sc
        const rz = tree.tz + Math.cos(ra) * 0.31 * sc
        dummy.position.set(rx, 0.21 * sc, rz)
        dummy.rotation.set(Math.cos(ra) * 0.56, ra, -Math.sin(ra) * 0.56)
        dummy.scale.set(sc, sc, sc)
        dummy.updateMatrix()
        rootRef.current?.setMatrixAt(rootIdx++, dummy.matrix)
      }

      BRANCH_SPECS.forEach((b) => {
        const ba = tree.yaw + b.yaw
        const halfLen = b.len * 0.5 * sc
        const bx = tree.tx + Math.sin(ba) * Math.sin(b.tilt) * halfLen
        const bz = tree.tz + Math.cos(ba) * Math.sin(b.tilt) * halfLen
        const by = b.y * sc + Math.cos(b.tilt) * halfLen * 0.72
        dummy.position.set(bx, by, bz)
        dummy.rotation.set(Math.cos(ba) * b.tilt, ba, -Math.sin(ba) * b.tilt)
        dummy.scale.set(b.r * sc, b.len * sc, b.r * sc)
        dummy.updateMatrix()
        branchRef.current?.setMatrixAt(branchIdx++, dummy.matrix)
      })

      const palette = tree.isBlossom ? BLOSSOM_PALETTE : GREEN_PALETTE
      CROWN_CLUSTERS.forEach((c, cIdx) => {
        const rx = (c.x * cosY + c.z * sinY) * sc
        const rz = (-c.x * sinY + c.z * cosY) * sc
        dummy.position.set(tree.tx + rx, c.y * sc, tree.tz + rz)
        dummy.rotation.set(
          (cIdx * 0.7 + tIdx) % Math.PI,
          tree.yaw + cIdx * 0.9,
          (cIdx * 0.5) % Math.PI,
        )
        dummy.scale.set(c.sx * sc, c.sy * sc, c.sz * sc)
        dummy.updateMatrix()
        foliageRef.current?.setMatrixAt(foliageIdx, dummy.matrix)
        const shades = palette[c.tier]
        color.set(shades[(tIdx + cIdx) % shades.length]!)
        foliageRef.current?.setColorAt(foliageIdx, color)
        foliageIdx++
      })
    })

    for (const mesh of [trunkRef.current, rootRef.current, branchRef.current, foliageRef.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [treeSeeds])

  return (
    <group name="Realistic multi-layered campus trees">
      {withCurb &&
        treeSeeds.map((t, idx) => (
          <group key={`soil-${idx}`} position={[t.tx, 0, t.tz]}>
            <mesh position={[0, 0.03, 0]} receiveShadow>
              <cylinderGeometry args={[0.78 * t.sc, 0.94 * t.sc, 0.06, 18]} />
              <meshStandardMaterial color="#513f30" roughness={0.96} />
            </mesh>
            <mesh position={[0, 0.07, 0]} rotation-x={Math.PI / 2} receiveShadow>
              <torusGeometry args={[0.88 * t.sc, 0.072 * t.sc, 8, 20]} />
              <meshStandardMaterial color="#cec4b6" roughness={0.84} />
            </mesh>
            {t.isBlossom && (
              <mesh position={[0.45 * t.sc, 0.09, 0.35 * t.sc]}>
                <cylinderGeometry args={[0.09, 0.11, 0.1, 8]} />
                <meshStandardMaterial color="#ffd99a" emissive="#ffbe66" emissiveIntensity={1.9} />
              </mesh>
            )}
          </group>
        ))}

      <instancedMesh ref={trunkRef} args={[undefined, undefined, treeCount]} castShadow={castShadow} receiveShadow>
        <cylinderGeometry args={[0.18, 0.35, 2.4, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.92} />
      </instancedMesh>

      <instancedMesh ref={rootRef} args={[undefined, undefined, rootCount]} castShadow={castShadow}>
        <cylinderGeometry args={[0.085, 0.19, 0.72, 8]} />
        <meshStandardMaterial color="#593b27" roughness={0.93} />
      </instancedMesh>

      <instancedMesh ref={branchRef} args={[undefined, undefined, branchCount]} castShadow={castShadow}>
        <cylinderGeometry args={[0.5, 1.0, 1.0, 7]} />
        <meshStandardMaterial color="#62412b" roughness={0.92} />
      </instancedMesh>

      {/* Smooth organic leafy canopy clusters (icosahedron detail=2 for rich rounded foliage silhouettes) */}
      <instancedMesh ref={foliageRef} args={[undefined, undefined, foliageCount]} castShadow={castShadow} receiveShadow>
        <icosahedronGeometry args={[0.86, 2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.86} />
      </instancedMesh>
    </group>
  )
}
