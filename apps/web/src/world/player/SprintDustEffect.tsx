import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Object3D } from 'three'
import type { InstancedMesh } from 'three'
import type { initialMotion } from './gameplayPhysics'

export interface PlayerMotionSnapshot {
  x: number
  y: number
  z: number
  vx: number
  vz: number
  speed: number
  sprint: boolean
  grounded: boolean
  crouching: boolean
  state: ReturnType<typeof initialMotion>['state']
}

interface DustPuff {
  active: boolean
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  age: number
  maxAge: number
  baseSize: number
}

const POOL_SIZE = 60

function createDustPool(): DustPuff[] {
  return Array.from({ length: POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: -100,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    maxAge: 0.55,
    baseSize: 0.12,
  }))
}

/**
 * Dual-tier back-foot dust cloud particle effect:
 * - Normal walking: subtle, low-lying light dust wisps (2 tiny puffs per stride)
 * - Sprinting: full energetic back-foot dust cloud bursts (6 plump puffs per stride)
 */
export function SprintDustEffect({
  motionRef,
  reducedMotion = false,
}: {
  motionRef: { current: PlayerMotionSnapshot }
  reducedMotion?: boolean
}) {
  const meshRef = useRef<InstancedMesh>(null)
  const dummyRef = useRef(new Object3D())
  const puffsRef = useRef<DustPuff[] | null>(null)
  const stepTimer = useRef(0)
  const footSign = useRef(1)
  const cursor = useRef(0)
  const rngSeed = useRef(1337)

  useFrame((_, delta) => {
    const inst = meshRef.current
    if (!inst) return
    if (!puffsRef.current) puffsRef.current = createDustPool()
    const puffs = puffsRef.current
    const dummy = dummyRef.current
    const dt = Math.min(delta, 0.05)
    const m = motionRef.current

    const nextRand = () => {
      rngSeed.current = (rngSeed.current * 1664525 + 1013904223) >>> 0
      return rngSeed.current / 4294967296
    }

    const isSprinting = !reducedMotion && m.grounded && m.sprint && m.speed > 3.6
    const isWalking = !reducedMotion && m.grounded && !isSprinting && !m.crouching && m.speed > 0.7

    if (isSprinting || isWalking) {
      const interval = isSprinting ? 0.12 : 0.27
      stepTimer.current += dt
      if (stepTimer.current >= interval) {
        stepTimer.current = 0
        footSign.current = -footSign.current
        const invSpd = 1 / Math.max(m.speed, 0.001)
        const dirX = m.vx * invSpd
        const dirZ = m.vz * invSpd
        const rightX = -dirZ
        const rightZ = dirX
        const footOffset = footSign.current * 0.155

        const backDist = isSprinting ? 0.36 : 0.24
        const originX = m.x - dirX * backDist + rightX * footOffset
        const originZ = m.z - dirZ * backDist + rightZ * footOffset
        const originY = m.y + (isSprinting ? 0.09 : 0.055)

        const burstCount = isSprinting ? 6 : 2
        for (let k = 0; k < burstCount; k++) {
          const p = puffs[cursor.current]!
          cursor.current = (cursor.current + 1) % POOL_SIZE
          const spreadAngle = (k / burstCount) * Math.PI * 2 + nextRand() * 0.65
          const spreadR = isSprinting ? 0.05 + nextRand() * 0.14 : 0.02 + nextRand() * 0.06
          p.active = true
          p.age = 0
          p.maxAge = isSprinting ? 0.52 + nextRand() * 0.26 : 0.3 + nextRand() * 0.14
          p.baseSize = isSprinting ? 0.105 + nextRand() * 0.075 : 0.044 + nextRand() * 0.028
          p.x = originX + Math.cos(spreadAngle) * spreadR
          p.y = originY + nextRand() * (isSprinting ? 0.07 : 0.025)
          p.z = originZ + Math.sin(spreadAngle) * spreadR
          const kickBack = isSprinting ? 0.5 + nextRand() * 0.55 : 0.18 + nextRand() * 0.2
          const radialPush = isSprinting ? 0.34 : 0.12
          p.vx = -dirX * kickBack + Math.cos(spreadAngle) * radialPush
          p.vy = isSprinting ? 0.42 + nextRand() * 0.5 : 0.12 + nextRand() * 0.14
          p.vz = -dirZ * kickBack + Math.sin(spreadAngle) * radialPush
        }
      }
    } else {
      stepTimer.current = 0.1
    }

    for (let i = 0; i < POOL_SIZE; i++) {
      const p = puffs[i]!
      if (!p.active) {
        dummy.position.set(0, -100, 0)
        dummy.scale.setScalar(0.0001)
        dummy.updateMatrix()
        inst.setMatrixAt(i, dummy.matrix)
        continue
      }

      p.age += dt
      if (p.age >= p.maxAge) {
        p.active = false
        dummy.position.set(0, -100, 0)
        dummy.scale.setScalar(0.0001)
        dummy.updateMatrix()
        inst.setMatrixAt(i, dummy.matrix)
        continue
      }

      const life = p.age / p.maxAge
      const drag = Math.max(0, 1 - dt * 3.4)
      p.vx *= drag
      p.vz *= drag
      p.vy *= Math.max(0, 1 - dt * 2.4)

      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt

      const scaleCurve = life < 0.24 ? 0.55 + (life / 0.24) * 0.95 : 1.5 * Math.pow(1 - (life - 0.24) / 0.76, 0.78)
      const sc = Math.max(0.001, p.baseSize * scaleCurve)

      dummy.position.set(p.x, p.y, p.z)
      dummy.scale.set(sc * 1.12, sc * 0.9, sc * 1.12)
      dummy.updateMatrix()
      inst.setMatrixAt(i, dummy.matrix)
    }

    inst.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, POOL_SIZE]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshStandardMaterial
        color="#faf6f0"
        emissive="#dbd4ca"
        emissiveIntensity={0.4}
        roughness={0.96}
        metalness={0}
        transparent
        opacity={0.78}
        depthWrite={false}
      />
    </instancedMesh>
  )
}
