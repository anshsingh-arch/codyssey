import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, CatmullRomCurve3, DoubleSide, Object3D, TubeGeometry, Vector3 } from 'three'
import type { InstancedMesh, Mesh } from 'three'
import { getCampusTextures, getTiledCampusTexture } from '../config/campusTextures'
import { GRASS_PATCHES, ISLAND_RADIUS, POND_CENTER } from '../config/storybookPalette'
import { CampusBoundaryFence } from './CampusBoundaryFence'

// Positioned well outside the central r=1.68 sculpted fountain basin
const LILY_PADS: readonly { x: number; z: number; r: number; bloom?: string }[] = [
  { x: -3.25, z: 0.95, r: 0.62, bloom: '#f8c8d4' },
  { x: -2.45, z: 1.75, r: 0.44 },
  { x: 2.95, z: -1.05, r: 0.58, bloom: '#fff7ef' },
  { x: 3.45, z: 0.95, r: 0.52, bloom: '#f6b8c8' },
  { x: 0.95, z: 2.35, r: 0.42 },
]

const POND_ROCKS: readonly { x: number; z: number; sx: number; sy: number; sz: number; rot: number }[] = [
  { x: -5.4, z: -2.4, sx: 0.85, sy: 0.42, sz: 0.65, rot: 0.4 },
  { x: -4.8, z: -3.1, sx: 0.55, sy: 0.3, sz: 0.48, rot: 1.1 },
  { x: 5.2, z: -2.3, sx: 0.9, sy: 0.46, sz: 0.72, rot: 2.2 },
  { x: 5.7, z: 1.9, sx: 0.7, sy: 0.36, sz: 0.56, rot: 0.8 },
  { x: -5.5, z: 2.1, sx: 0.74, sy: 0.35, sz: 0.6, rot: 1.7 },
]

interface DropletSeed {
  angle: number
  tier: 'top' | 'mid' | 'low'
  phase: number
  speed: number
  radialSpeed: number
  upSpeed: number
  size: number
}

/** Realistic animated two-tier classical water fountain with parabolic arcs & falling water droplets. */
function PondFountain({ reducedMotion }: { reducedMotion: boolean }) {
  const textures = useMemo(() => getCampusTextures(), [])
  const dropletsRef = useRef<InstancedMesh>(null)
  const plumeRef = useRef<Mesh>(null)
  const crestRef = useRef<Mesh>(null)
  const dummy = useMemo(() => new Object3D(), [])

  // Precompute 8 parabolic upper-tier and 8 lower-tier graceful curving water jet tubes
  const { upperJets, lowerJets } = useMemo(() => {
    const upper: TubeGeometry[] = []
    const lower: TubeGeometry[] = []
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      // Upper jet arcing from central bronze finial out into the lower stone basin
      const curveUp = new CatmullRomCurve3([
        new Vector3(cos * 0.14, 2.08, sin * 0.14),
        new Vector3(cos * 0.58, 2.48, sin * 0.58),
        new Vector3(cos * 1.02, 1.95, sin * 1.02),
        new Vector3(cos * 1.24, 0.82, sin * 1.24),
      ])
      upper.push(new TubeGeometry(curveUp, 14, 0.032, 6, false))

      // Lower cascade spilling from the wide lower basin rim out into Tranquil Pond
      const a2 = a + Math.PI / 8
      const c2 = Math.cos(a2)
      const s2 = Math.sin(a2)
      const curveLow = new CatmullRomCurve3([
        new Vector3(c2 * 1.56, 0.86, s2 * 1.56),
        new Vector3(c2 * 1.92, 0.92, s2 * 1.92),
        new Vector3(c2 * 2.25, 0.56, s2 * 2.25),
        new Vector3(c2 * 2.42, 0.14, s2 * 2.42),
      ])
      lower.push(new TubeGeometry(curveLow, 12, 0.036, 6, false))
    }
    return { upperJets: upper, lowerJets: lower }
  }, [])

  useEffect(() => () => {
    upperJets.forEach((g) => g.dispose())
    lowerJets.forEach((g) => g.dispose())
  }, [upperJets, lowerJets])

  // 108 deterministic sparkling water droplets across central plume, upper jets & lower splash
  const droplets = useMemo<readonly DropletSeed[]>(() => {
    const list: DropletSeed[] = []
    for (let i = 0; i < 108; i++) {
      const tier: DropletSeed['tier'] = i < 36 ? 'top' : i < 72 ? 'mid' : 'low'
      const angle = ((i * 2.39996) % (Math.PI * 2))
      list.push({
        angle,
        tier,
        phase: (i * 0.173) % 1,
        speed: tier === 'top' ? 1.15 : tier === 'mid' ? 0.95 : 1.05,
        radialSpeed: tier === 'top' ? 0.45 + (i % 5) * 0.08 : tier === 'mid' ? 1.35 + (i % 4) * 0.08 : 1.1 + (i % 4) * 0.07,
        upSpeed: tier === 'top' ? 2.85 + (i % 3) * 0.25 : tier === 'mid' ? 1.55 : 0.72,
        size: tier === 'top' ? 0.055 : 0.048,
      })
    }
    return list
  }, [])

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0.45 : clock.elapsedTime

    if (plumeRef.current && !reducedMotion) {
      const pulse = 1 + Math.sin(t * 7.5) * 0.07
      plumeRef.current.scale.set(1 + Math.cos(t * 6.2) * 0.06, pulse, 1 + Math.sin(t * 5.8) * 0.06)
    }
    if (crestRef.current && !reducedMotion) {
      crestRef.current.position.y = 3.16 + Math.sin(t * 7.5) * 0.09
      crestRef.current.scale.setScalar(0.95 + Math.sin(t * 9.0) * 0.14)
    }

    if (dropletsRef.current) {
      const g = 4.6
      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i]!
        const u = (t * d.speed + d.phase) % 1
        let x: number
        let y: number
        let z: number
        let sc: number

        if (d.tier === 'top') {
          const tau = u * 1.12
          const r = 0.08 + d.radialSpeed * tau
          x = Math.cos(d.angle) * r
          z = Math.sin(d.angle) * r
          y = Math.max(0.84, 2.15 + d.upSpeed * tau - 0.5 * g * tau * tau)
          sc = d.size * (0.75 + Math.sin(u * Math.PI) * 0.65)
        } else if (d.tier === 'mid') {
          const tau = u * 0.92
          const r = 0.16 + d.radialSpeed * tau
          x = Math.cos(d.angle) * r
          z = Math.sin(d.angle) * r
          y = Math.max(0.82, 2.08 + d.upSpeed * tau - 0.5 * g * tau * tau)
          sc = d.size * (0.8 + Math.sin(u * Math.PI) * 0.55)
        } else {
          const tau = u * 0.72
          const r = 1.58 + d.radialSpeed * tau
          x = Math.cos(d.angle) * r
          z = Math.sin(d.angle) * r
          y = Math.max(0.15, 0.86 + d.upSpeed * tau - 0.5 * g * tau * tau)
          sc = d.size * (0.85 + Math.sin(u * Math.PI) * 0.5)
        }

        dummy.position.set(x, y, z)
        dummy.scale.set(sc, sc * 1.35, sc)
        dummy.updateMatrix()
        dropletsRef.current.setMatrixAt(i, dummy.matrix)
      }
      dropletsRef.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group name="Tranquil Pond Running Fountain">
      {/* Underwater luminous aquamarine fountain uplight illuminating jets & pond at night */}
      <pointLight position={[0, 1.55, 0]} color="#8de6ff" intensity={13} distance={16} decay={1.55} />
      <mesh position={[0, 0.136, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.65, 2.55, 32]} />
        <meshBasicMaterial
          color="#7be4ff"
          transparent
          opacity={0.28}
          blending={AdditiveBlending}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          side={DoubleSide}
        />
      </mesh>

      {/* Sculpted limestone octagonal pedestal base */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.95, 0.44, 16]} />
        <meshStandardMaterial map={textures.stucco} color="#dfd7cb" roughness={0.78} />
      </mesh>

      {/* Lower wide carved stone catch-basin bowl */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.68, 1.02, 0.36, 24]} />
        <meshStandardMaterial map={textures.marble} color="#ece5da" roughness={0.62} />
      </mesh>
      {/* Brushed bronze decorative rim on lower bowl */}
      <mesh position={[0, 0.88, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.64, 0.055, 8, 32]} />
        <meshStandardMaterial color="#cfa154" roughness={0.3} metalness={0.72} />
      </mesh>
      {/* Sparkling luminous water inside lower catch basin */}
      <mesh position={[0, 0.86, 0]}>
        <cylinderGeometry args={[1.56, 1.56, 0.05, 24]} />
        <meshStandardMaterial
          color="#8fe6ff"
          emissive="#4fc8ea"
          emissiveIntensity={0.68}
          roughness={0.1}
          metalness={0.25}
        />
      </mesh>

      {/* Central fluted stone baluster column & bronze collar */}
      <mesh position={[0, 1.32, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.38, 0.92, 16]} />
        <meshStandardMaterial map={textures.marble} color="#ece5da" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.34, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.1, 16]} />
        <meshStandardMaterial color="#cfa154" roughness={0.28} metalness={0.74} />
      </mesh>

      {/* Upper carved chalice bowl */}
      <mesh position={[0, 1.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 0.36, 0.28, 20]} />
        <meshStandardMaterial map={textures.marble} color="#f1ebe1" roughness={0.58} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <cylinderGeometry args={[0.78, 0.78, 0.04, 20]} />
        <meshStandardMaterial
          color="#a6f0ff"
          emissive="#64d6f5"
          emissiveIntensity={0.85}
          roughness={0.1}
        />
      </mesh>

      {/* Brushed-bronze fountain nozzle finial */}
      <mesh position={[0, 2.04, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.18, 0.3, 12]} />
        <meshStandardMaterial color="#d8a84e" roughness={0.26} metalness={0.78} />
      </mesh>

      {/* Central rising sparkling geyser plume & frothy spray crest */}
      <mesh ref={plumeRef} position={[0, 2.66, 0]}>
        <cylinderGeometry args={[0.16, 0.075, 1.05, 12, 1, true]} />
        <meshStandardMaterial
          color="#e8fbff"
          emissive="#8be8ff"
          emissiveIntensity={0.95}
          transparent
          opacity={0.72}
          roughness={0.1}
          side={DoubleSide}
        />
      </mesh>
      <mesh ref={crestRef} position={[0, 3.16, 0]}>
        <sphereGeometry args={[0.24, 12, 10]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#b5f2ff"
          emissiveIntensity={0.9}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* 8 upper & 8 lower parabolic curving sparkling water jets */}
      {upperJets.map((geo, i) => (
        <mesh key={`ujet-${i}`} geometry={geo}>
          <meshStandardMaterial
            color="#e2faff"
            emissive="#7be4ff"
            emissiveIntensity={0.85}
            transparent
            opacity={0.68}
            roughness={0.1}
          />
        </mesh>
      ))}
      {lowerJets.map((geo, i) => (
        <mesh key={`ljet-${i}`} geometry={geo}>
          <meshStandardMaterial
            color="#d8f7ff"
            emissive="#69daf8"
            emissiveIntensity={0.75}
            transparent
            opacity={0.62}
            roughness={0.12}
          />
        </mesh>
      ))}

      {/* 108 instanced animated falling sparkling water droplets */}
      <instancedMesh ref={dropletsRef} args={[undefined, undefined, droplets.length]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial
          color="#ebfcff"
          transparent
          opacity={0.86}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  )
}

function TranquilPond({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const textures = useMemo(() => getCampusTextures(), [])
  const rippleRef = useRef<Mesh>(null)
  const outerRippleRef = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    if (reducedMotion) return
    const t = clock.elapsedTime
    if (rippleRef.current) {
      const s = 0.94 + Math.sin(t * 2.2) * 0.08
      rippleRef.current.scale.set(1.25 * s, 0.82 * s, 1)
    }
    if (outerRippleRef.current) {
      const s2 = 0.96 + Math.cos(t * 1.65) * 0.06
      outerRippleRef.current.scale.set(1.25 * s2, 0.82 * s2, 1)
    }
  })

  return (
    <group name="Tranquil Pond" position={[POND_CENTER[0], 0.04, POND_CENTER[1]]}>
      {/* Hollow sculpted limestone pond coping curb framing the water surface cleanly (top at y = 0.161) */}
      <mesh position={[0, 0.04, 0]} scale={[1.25, 1, 0.82]} receiveShadow>
        <cylinderGeometry args={[5.92, 6.02, 0.08, 40]} />
        <meshStandardMaterial map={textures.stucco} color="#cfc7ba" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.08, 0]} scale={[1.25, 1, 0.82]} receiveShadow castShadow>
        <cylinderGeometry args={[5.82, 5.96, 0.16, 40, 1, true]} />
        <meshStandardMaterial map={textures.stucco} color="#d6cec2" roughness={0.84} />
      </mesh>
      <mesh position={[0, 0.08, 0]} scale={[1.25, 1, 0.82]} receiveShadow>
        <cylinderGeometry args={[5.18, 5.18, 0.16, 40, 1, true]} />
        <meshStandardMaterial map={textures.stucco} color="#bdb4a7" roughness={0.86} side={BackSide} />
      </mesh>
      <mesh position={[0, 0.161, 0]} rotation-x={-Math.PI / 2} scale={[1.25, 0.82, 1]} receiveShadow>
        <ringGeometry args={[5.18, 5.82, 40]} />
        <meshStandardMaterial
          map={textures.stucco}
          color="#ddd5c9"
          roughness={0.82}
          side={DoubleSide}
        />
      </mesh>
      {/* Moonlit reflective glowing pond water cleanly framed inside & below the hollow stone coping (top at y = 0.132) */}
      <mesh position={[0, 0.106, 0]} scale={[1.25, 1, 0.82]} receiveShadow>
        <cylinderGeometry args={[5.24, 5.24, 0.052, 40]} />
        <meshStandardMaterial
          map={textures.water}
          color="#6dc6e8"
          roughness={0.09}
          metalness={0.32}
          emissive="#257da1"
          emissiveIntensity={0.48}
        />
      </mesh>

      {/* Running two-tier illuminated water fountain */}
      <PondFountain reducedMotion={reducedMotion} />

      {/* Expanding fountain splash foam ripples cleanly separated above water surface */}
      <mesh ref={rippleRef} position={[0, 0.141, 0]} rotation-x={-Math.PI / 2} scale={[1.25, 0.82, 1]}>
        <ringGeometry args={[2.35, 2.52, 36]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} polygonOffset polygonOffsetFactor={-2} side={DoubleSide} />
      </mesh>
      <mesh ref={outerRippleRef} position={[0, 0.145, 0]} rotation-x={-Math.PI / 2} scale={[1.25, 0.82, 1]}>
        <ringGeometry args={[3.55, 3.68, 36]} />
        <meshBasicMaterial color="#d9f6ff" transparent opacity={0.38} depthWrite={false} polygonOffset polygonOffsetFactor={-2} side={DoubleSide} />
      </mesh>

      {/* Lily pads & delicate sculpted lotus blossoms resting cleanly on the water surface */}
      {LILY_PADS.map((pad, idx) => (
        <group key={`lily-${idx}`} position={[pad.x, 0.156, pad.z]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[pad.r, pad.r, 0.04, 16, 1, false, 0.2, Math.PI * 1.85]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#4f8645' : '#5e9651'} roughness={0.78} />
          </mesh>
          {pad.bloom && (() => {
            const bloomColor = pad.bloom
            return (
              <group position={[0, 0.07, 0]}>
                {[0, 1, 2, 3, 4].map((p) => {
                  const a = (p / 5) * Math.PI * 2
                  return (
                    <mesh key={p} position={[Math.cos(a) * 0.11, 0.04, Math.sin(a) * 0.11]} rotation={[0.45, -a, 0]}>
                      <coneGeometry args={[0.075, 0.18, 5]} />
                      <meshStandardMaterial color={bloomColor} roughness={0.55} />
                    </mesh>
                  )
                })}
                <mesh position={[0, 0.05, 0]}>
                  <sphereGeometry args={[0.065, 10, 8]} />
                  <meshStandardMaterial color="#f5ca4c" emissive="#d99a26" emissiveIntensity={0.35} roughness={0.45} />
                </mesh>
              </group>
            )
          })()}
        </group>
      ))}

      {/* Natural riverside boulders along coping */}
      {POND_ROCKS.map((r, idx) => (
        <mesh
          key={`pond-rock-${idx}`}
          position={[r.x, 0.18, r.z]}
          rotation={[0.2, r.rot, 0.1]}
          scale={[r.sx, r.sy, r.sz]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.7, 1]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#a99e90' : '#958b7e'} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  )
}

export function CampusTerrain({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const textures = useMemo(() => getCampusTextures(), [])
  const patchGrass = useMemo(() => getTiledCampusTexture('grass', 2.2, 2.2), [])

  return (
    <group name="Floating Campus Island">
      {/* Rich moonlit meadow turf octagonal island top */}
      <mesh position={[0, -0.6, 0]} rotation-y={Math.PI / 8} receiveShadow>
        <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS * 0.985, 1.2, 8]} />
        <meshStandardMaterial map={textures.grass} color="#bdd4a6" roughness={0.92} metalness={0.0} />
      </mesh>

      {/* Beveled architectural limestone & warm bedrock cliff slab underneath */}
      <mesh position={[0, -2.9, 0]} rotation-y={Math.PI / 8} receiveShadow>
        <cylinderGeometry args={[ISLAND_RADIUS * 0.985, ISLAND_RADIUS * 0.88, 3.4, 8]} />
        <meshStandardMaterial map={textures.stucco} color="#9e8b7d" roughness={0.92} />
      </mesh>

      {/* Natural turf meadow lawn variations staggered slightly in Y to eliminate coplanar flicker */}
      {GRASS_PATCHES.map(([px, pz, pr], idx) => (
        <mesh key={idx} position={[px, 0.015 + idx * 0.0022, pz]} receiveShadow>
          <cylinderGeometry args={[pr, pr * 1.04, 0.025, 22]} />
          <meshStandardMaterial
            map={patchGrass}
            color={idx % 2 === 0 ? '#cde0b6' : '#b2c997'}
            roughness={0.94}
            polygonOffset
            polygonOffsetFactor={-0.5 - idx * 0.2}
            polygonOffsetUnits={-1}
          />
        </mesh>
      ))}

      {/* Architectural Horizontal Wood-Slat & Stucco Perimeter Boundary Wall */}
      <CampusBoundaryFence />

      <TranquilPond reducedMotion={reducedMotion} />
    </group>
  )
}
