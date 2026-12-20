import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { DoubleSide } from 'three'
import type { Mesh, PlaneGeometry } from 'three'
import { campus } from '../config/campus'
import { getCampusTextures } from '../config/campusTextures'

const FLAG_WIDTH = 4.05
const FLAG_HEIGHT = 2.7

function deformGrandFlagGeometry(geo: PlaneGeometry, basePositions: Float32Array, time: number) {
  const posAttr = geo.attributes.position
  if (!posAttr) return
  for (let i = 0; i < posAttr.count; i++) {
    const ix = i * 3
    const bx = basePositions[ix]!
    const by = basePositions[ix + 1]!
    const factor = Math.pow(Math.max(0, bx) / FLAG_WIDTH, 1.12)
    const wave1 = Math.sin(bx * 2.15 - time * 3.8) * 0.22
    const wave2 = Math.sin(bx * 4.2 - time * 5.6 + by * 1.15) * 0.068
    const flutter = Math.cos(by * 3.2 - time * 4.9) * 0.024
    posAttr.setZ(i, (wave1 + wave2 + flutter) * factor)
  }
  posAttr.needsUpdate = true
  geo.computeVertexNormals()
}

/** Grand monumental cloth-rippling Indian National Flag (Tiranga) at the center of Knowledge Campus. */
function GrandCenterIndianFlag({ reducedMotion }: { reducedMotion: boolean }) {
  const textures = useMemo(() => getCampusTextures(), [])
  const flagMeshRef = useRef<Mesh>(null)
  const basePositionsRef = useRef<Float32Array | null>(null)

  useLayoutEffect(() => {
    const geo = flagMeshRef.current?.geometry as PlaneGeometry | undefined
    if (!geo) return
    if (!basePositionsRef.current) {
      geo.translate(FLAG_WIDTH / 2, 0, 0)
      const posAttr = geo.attributes.position
      if (posAttr) {
        const copy = new Float32Array(posAttr.array.length)
        copy.set(posAttr.array)
        basePositionsRef.current = copy
      }
    }
  }, [])

  useFrame(({ clock }) => {
    const geo = flagMeshRef.current?.geometry as PlaneGeometry | undefined
    const basePositions = basePositionsRef.current
    if (!geo || !basePositions) return
    deformGrandFlagGeometry(geo, basePositions, reducedMotion ? 0.5 : clock.elapsedTime)
  })

  return (
    <group position={[0, 1.36, 0]} rotation-y={-Math.PI * 0.18}>
      {/* Brushed-brass ceremonial flagpole base collar */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.26, 0.48, 16]} />
        <meshStandardMaterial color="#e5b84b" emissive="#b57d18" emissiveIntensity={0.35} roughness={0.26} metalness={0.78} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[0.14, 0.18, 0.1, 16]} />
        <meshStandardMaterial color="#2a2f36" roughness={0.38} metalness={0.62} />
      </mesh>

      {/* Tall tapered brushed-steel monumental ceremonial flagpole */}
      <mesh position={[0, 3.68, 0]} castShadow>
        <cylinderGeometry args={[0.072, 0.135, 6.72, 18]} />
        <meshStandardMaterial color="#dde2e8" roughness={0.24} metalness={0.86} />
      </mesh>

      {/* Decorative brushed-gold halyard rings & top finial */}
      <mesh position={[0, 6.88, 0]}>
        <cylinderGeometry args={[0.12, 0.08, 0.16, 16]} />
        <meshStandardMaterial color="#e5b84b" roughness={0.24} metalness={0.82} />
      </mesh>
      <mesh position={[0, 7.11, 0]}>
        <sphereGeometry args={[0.18, 16, 14]} />
        <meshStandardMaterial color="#f5ca52" emissive="#c98e1e" emissiveIntensity={0.45} roughness={0.2} metalness={0.85} />
      </mesh>
      <mesh position={[0, 7.34, 0]}>
        <coneGeometry args={[0.07, 0.22, 12]} />
        <meshStandardMaterial color="#f5ca52" emissive="#c98e1e" emissiveIntensity={0.4} roughness={0.2} metalness={0.85} />
      </mesh>

      {/* Twin subtle halyard rope cord beside mast */}
      <mesh position={[0.095, 3.62, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 6.3, 6]} />
        <meshStandardMaterial color="#d8cfc0" roughness={0.8} />
      </mesh>

      {/* Grand Waving Indian National Flag (Tiranga — 3:2 proportion: 4.05 x 2.70) */}
      <mesh ref={flagMeshRef} position={[0.08, 5.52, 0]} castShadow>
        <planeGeometry args={[FLAG_WIDTH, FLAG_HEIGHT, 24, 12]} />
        <meshStandardMaterial
          map={textures.indianFlag}
          emissiveMap={textures.indianFlag}
          emissive="#ffffff"
          emissiveIntensity={0.44}
          roughness={0.54}
          metalness={0.04}
          side={DoubleSide}
        />
      </mesh>

      {/* Warm ceremonial upward monument illumination lighting the Tiranga proudly at night */}
      <pointLight position={[1.4, 5.2, 1.4]} color="#fff1cf" intensity={18} distance={22} decay={1.55} />
    </group>
  )
}

export function KnowledgePlaza({
  reducedMotion = false,
}: {
  completedStages?: number
  reducedMotion?: boolean
}) {
  const textures = useMemo(() => getCampusTextures(), [])
  const { position } = campus.plaza

  return (
    <group name="Knowledge Campus Center" position={[...position]}>
      {/* Stepped beveled cut-limestone outer courtyard curb ring */}
      <mesh position={[0, 0.075, 0]} receiveShadow>
        <cylinderGeometry args={[7.72, 7.95, 0.15, 42]} />
        <meshStandardMaterial map={textures.stucco} color="#cfc5b8" roughness={0.84} />
      </mesh>
      {/* Veined architectural marble circular courtyard floor */}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[7.42, 7.52, 0.18, 42]} />
        <meshStandardMaterial map={textures.marble} color="#f7f3ec" roughness={0.54} metalness={0.04} />
      </mesh>

      {/* Inlaid brushed-brass decorative compass rings with polygon offset for zero distant flicker */}
      <mesh position={[0, 0.196, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[4.15, 4.3, 42]} />
        <meshStandardMaterial
          color="#e5b84b"
          emissive="#c99028"
          emissiveIntensity={0.42}
          roughness={0.26}
          metalness={0.72}
          polygonOffset
          polygonOffsetFactor={-1.5}
          polygonOffsetUnits={-1}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.195, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[6.92, 7.06, 42]} />
        <meshStandardMaterial
          color="#c9bfb0"
          emissive="#5e4d3a"
          emissiveIntensity={0.18}
          roughness={0.68}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
          side={DoubleSide}
        />
      </mesh>

      {/* Sculpted Layered Marble & Brushed-Brass National Flag Pedestal with 4 ceremonial uplights */}
      <pointLight position={[0, 3.6, 0]} color="#ffd588" intensity={14} distance={20} decay={1.55} />
      <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.92, 2.08, 0.28, 28]} />
        <meshStandardMaterial map={textures.stucco} color="#cfc6b8" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.48, 1.72, 0.74, 28]} />
        <meshStandardMaterial map={textures.marble} color="#f1ebe1" roughness={0.56} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <cylinderGeometry args={[1.56, 1.56, 0.09, 28]} />
        <meshStandardMaterial color="#e5b84b" emissive="#d19830" emissiveIntensity={0.6} roughness={0.28} metalness={0.72} />
      </mesh>
      <mesh position={[0, 1.29, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.62, 1.56, 0.14, 28]} />
        <meshStandardMaterial map={textures.marble} color="#f7f3ec" roughness={0.5} />
      </mesh>

      {/* 4 Brass Ceremonial Ground Uplight Fixtures ringing the Flag Pedestal */}
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a, idx) => (
        <group key={`flag-uplight-${idx}`} position={[Math.cos(a) * 1.28, 1.38, Math.sin(a) * 1.28]}>
          <mesh>
            <cylinderGeometry args={[0.1, 0.13, 0.12, 10]} />
            <meshStandardMaterial color="#252930" roughness={0.38} metalness={0.65} />
          </mesh>
          <mesh position={[0, 0.065, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.02, 10]} />
            <meshStandardMaterial color="#fff8e0" emissive="#ffd16b" emissiveIntensity={2.6} />
          </mesh>
        </group>
      ))}

      {/* Grand Waving Indian National Flag (Tiranga) — replaces Codyssey logo & center sign */}
      <GrandCenterIndianFlag reducedMotion={reducedMotion} />
    </group>
  )
}
