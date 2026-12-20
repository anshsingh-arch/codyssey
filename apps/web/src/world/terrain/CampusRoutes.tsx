import { useEffect, useMemo } from 'react'
import { getCampusTextures, getTiledCampusTexture } from '../config/campusTextures'
import { PATH_LINKS } from '../config/storybookPalette'
import type { Point3 } from '../config/types'
import { ribbonIndices, ribbonVertices } from './routeProfile'
import { makeSurface } from './surfaceGeometry'

export function RouteSurface({ points, width, color, lift }: {
  points: readonly Point3[]; width: number; color: string; lift: number
}) {
  const mesh = useMemo(() => makeSurface(ribbonVertices(points, width, lift), ribbonIndices(points.length)), [points, width, lift])
  useEffect(() => () => mesh.dispose(), [mesh])
  return (
    <mesh geometry={mesh} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  )
}

export function CampusRoutes() {
  const textures = useMemo(() => getCampusTextures(), [])

  const routeSpecs = useMemo(
    () =>
      PATH_LINKS.map(({ from, to }, idx) => {
        const dx = to[0] - from[0]
        const dz = to[1] - from[1]
        const len = Math.hypot(dx, dz)
        const angle = Math.atan2(dx, dz)
        const mx = (from[0] + to[0]) / 2
        const mz = (from[1] + to[1]) / 2
        // Subtle monotonic vertical stagger eliminates coplanar z-fighting where radial avenues intersect
        const yStep = idx * 0.0028
        return {
          idx,
          len,
          angle,
          mx,
          mz,
          yStep,
          paverMap: getTiledCampusTexture('pavers', 1.25, Math.max(1, len / 2.25)),
        }
      }),
    [],
  )

  return (
    <group name="Realistic stone-paver avenues with limestone curbs">
      {/* Radial interlocking sandstone-paver avenues with natural cut-limestone border curbs */}
      {routeSpecs.map(({ idx, len, angle, mx, mz, yStep, paverMap }) => (
        <group key={idx} position={[mx, yStep, mz]} rotation-y={angle}>
          {/* Natural cut-limestone border curbs flanking the stone walkway */}
          <mesh position={[0, 0.032, 0]} receiveShadow>
            <boxGeometry args={[3.22, 0.064, len]} />
            <meshStandardMaterial
              map={textures.stucco}
              color="#cec5b7"
              roughness={0.86}
              polygonOffset
              polygonOffsetFactor={-0.5 - idx * 0.2}
              polygonOffsetUnits={-1}
            />
          </mesh>
          {/* Interlocking warm sandstone paver avenue with proportional non-stretched UV repeat */}
          <mesh position={[0, 0.045, 0]} receiveShadow>
            <boxGeometry args={[2.8, 0.09, len]} />
            <meshStandardMaterial
              map={paverMap}
              color="#f5f0e7"
              roughness={0.82}
              polygonOffset
              polygonOffsetFactor={-1 - idx * 0.25}
              polygonOffsetUnits={-1}
            />
          </mesh>
          {/* Subtle brushed-brass inlay seam accent down walkway edges */}
          {[-1.38, 1.38].map((ex) => (
            <mesh key={`trim-${ex}`} position={[ex, 0.094, 0]}>
              <boxGeometry args={[0.045, 0.012, len - 0.5]} />
              <meshStandardMaterial color="#cfa154" roughness={0.35} metalness={0.62} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
