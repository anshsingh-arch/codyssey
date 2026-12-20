import { forwardRef, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import type { AvatarGender } from '../../state/useCampusStore'
import { PAL } from '../config/storybookPalette'
import type { Point3 } from '../config/types'
import type { PlayerMotionSnapshot } from './SprintDustEffect'

/** Framerate-independent exponential lerp for silky animation transitions. */
function expLerp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt))
}

/** Exact forward-kinematics lowest sneaker sole height relative to bodyRef y=0. */
function lowestFootY(hipX: number, kneeX: number): number {
  const shinWorld = hipX + kneeX
  const soleCenterY = 0.62 - 0.26 * Math.cos(hipX) - 0.3525 * Math.cos(shinWorld)
  const soleHalfTilt = Math.abs(Math.sin(shinWorld)) * 0.155
  return soleCenterY - soleHalfTilt
}

export const Avatar = forwardRef<
  Group,
  {
    at: Point3
    yaw?: number
    gender?: AvatarGender
    color?: string
    packColor?: string
    showPin?: boolean
    seated?: boolean
    moving?: { current: boolean }
    motionRef?: { current: PlayerMotionSnapshot }
    reduced?: boolean
  }
>(function Avatar(
  {
    at,
    yaw = 0,
    gender = 'female',
    color,
    packColor,
    showPin = false,
    seated = false,
    moving,
    motionRef,
    reduced = false,
  },
  ref,
) {
  const bodyRef = useRef<Group>(null)
  const torsoRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const leftArmRef = useRef<Group>(null)
  const leftForearmRef = useRef<Group>(null)
  const rightArmRef = useRef<Group>(null)
  const rightForearmRef = useRef<Group>(null)
  const leftLegRef = useRef<Group>(null)
  const leftShinRef = useRef<Group>(null)
  const rightLegRef = useRef<Group>(null)
  const rightShinRef = useRef<Group>(null)
  const pinRef = useRef<Mesh>(null)
  const walkPhaseRef = useRef(0)

  const isFemale = gender === 'female'
  const hoodieCol = color ?? '#f3ede5'
  const hoodieShade = color ? '#2d231f' : '#e4dcd2'
  const hairMain = isFemale ? '#5a351f' : '#432717'
  const hairHighlight = isFemale ? '#6e4228' : '#57331e'
  const skinCol = '#f3cbb0'
  const pantsCol = isFemale ? '#242024' : '#513422'
  const backpackCol = packColor ?? (isFemale ? '#d85866' : '#354a6b')
  const backpackTrim = isFemale ? '#f5c25b' : '#cfa154'
  const headphoneAccent = isFemale ? '#eb6d80' : '#d63e47'

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime
    const m = motionRef?.current

    if (pinRef.current && !reduced) {
      pinRef.current.position.y = 2.08 + Math.sin(t * 3.5) * 0.08
      pinRef.current.rotation.y = t * 1.4
    }

    // Realistic seated posture on park benches & classroom desks (thighs flat, knees bent 90°, hands relaxed on lap)
    if (seated) {
      const rate = reduced ? 60 : 12
      if (bodyRef.current) {
        bodyRef.current.position.y = expLerp(bodyRef.current.position.y, -0.15, rate, dt)
        bodyRef.current.position.z = expLerp(bodyRef.current.position.z, 0.04, rate, dt)
        bodyRef.current.rotation.z = expLerp(bodyRef.current.rotation.z, 0, rate, dt)
      }
      if (torsoRef.current) {
        torsoRef.current.rotation.x = expLerp(torsoRef.current.rotation.x, -0.05, rate, dt)
        torsoRef.current.rotation.y = expLerp(torsoRef.current.rotation.y, 0, rate, dt)
      }
      if (headRef.current) {
        const targetHeadY = reduced ? 0 : Math.sin(t * 0.72) * 0.14
        headRef.current.rotation.y = expLerp(headRef.current.rotation.y, targetHeadY, 5, dt)
        headRef.current.rotation.x = expLerp(headRef.current.rotation.x, 0.04, rate, dt)
      }
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = expLerp(leftLegRef.current.rotation.x, -1.48, rate, dt)
        leftLegRef.current.position.set(-0.15, 0.62, 0.04)
      }
      if (leftShinRef.current) {
        leftShinRef.current.rotation.x = expLerp(leftShinRef.current.rotation.x, 1.46, rate, dt)
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = expLerp(rightLegRef.current.rotation.x, -1.48, rate, dt)
        rightLegRef.current.position.set(0.15, 0.62, 0.04)
      }
      if (rightShinRef.current) {
        rightShinRef.current.rotation.x = expLerp(rightShinRef.current.rotation.x, 1.46, rate, dt)
      }
      // Relaxed seated arms & hands resting comfortably on lap/knees
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = expLerp(leftArmRef.current.rotation.x, -0.56, rate, dt)
        leftArmRef.current.rotation.z = expLerp(leftArmRef.current.rotation.z, 0.12, rate, dt)
      }
      if (leftForearmRef.current) {
        leftForearmRef.current.rotation.x = expLerp(leftForearmRef.current.rotation.x, -0.52, rate, dt)
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = expLerp(rightArmRef.current.rotation.x, -0.56, rate, dt)
        rightArmRef.current.rotation.z = expLerp(rightArmRef.current.rotation.z, -0.12, rate, dt)
      }
      if (rightForearmRef.current) {
        rightForearmRef.current.rotation.x = expLerp(rightForearmRef.current.rotation.x, -0.52, rate, dt)
      }
      return
    }

    // Reset standing hip offset cleanly
    if (leftLegRef.current) leftLegRef.current.position.set(-0.145, 0.62, 0)
    if (rightLegRef.current) rightLegRef.current.position.set(0.145, 0.62, 0)
    if (bodyRef.current) bodyRef.current.position.z = expLerp(bodyRef.current.position.z, 0, 14, dt)

    if (reduced) return

    const speed = m ? m.speed : moving?.current ? 3.1 : 0
    const isMoving = m ? m.grounded && speed > 0.16 : Boolean(moving?.current)
    const isSprint = Boolean(m?.sprint && isMoving && speed > 3.5)
    const isAirborne = m ? !m.grounded : false
    const isCrouch = Boolean(m?.crouching)

    if (isAirborne) {
      const rate = 14
      if (bodyRef.current) {
        bodyRef.current.position.y = expLerp(bodyRef.current.position.y, 0.04, rate, dt)
        bodyRef.current.rotation.z = expLerp(bodyRef.current.rotation.z, 0, rate, dt)
      }
      if (torsoRef.current) {
        torsoRef.current.rotation.x = expLerp(torsoRef.current.rotation.x, 0.1, rate, dt)
        torsoRef.current.rotation.y = expLerp(torsoRef.current.rotation.y, 0, rate, dt)
      }
      if (leftLegRef.current) leftLegRef.current.rotation.x = expLerp(leftLegRef.current.rotation.x, -0.45, rate, dt)
      if (leftShinRef.current) leftShinRef.current.rotation.x = expLerp(leftShinRef.current.rotation.x, 0.72, rate, dt)
      if (rightLegRef.current) rightLegRef.current.rotation.x = expLerp(rightLegRef.current.rotation.x, 0.35, rate, dt)
      if (rightShinRef.current) rightShinRef.current.rotation.x = expLerp(rightShinRef.current.rotation.x, 0.42, rate, dt)
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = expLerp(leftArmRef.current.rotation.x, -0.78, rate, dt)
        leftArmRef.current.rotation.z = expLerp(leftArmRef.current.rotation.z, 0.34, rate, dt)
      }
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = expLerp(leftForearmRef.current.rotation.x, -0.58, rate, dt)
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = expLerp(rightArmRef.current.rotation.x, -0.52, rate, dt)
        rightArmRef.current.rotation.z = expLerp(rightArmRef.current.rotation.z, -0.34, rate, dt)
      }
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = expLerp(rightForearmRef.current.rotation.x, -0.48, rate, dt)
      return
    }

    if (isMoving) {
      // Silky-smooth speed-scaled Minecraft+ stride with articulated elbows, hands & knee bend
      const normSpeed = isSprint
        ? Math.min(1.15, speed / 5.5)
        : Math.min(1, speed / 2.8)
      const cadence = isSprint ? 15.6 : isCrouch ? 7.2 : 9.8
      walkPhaseRef.current += dt * cadence * Math.max(0.45, normSpeed)
      const phase = walkPhaseRef.current
      const swing = Math.sin(phase)
      const legAmp = (isSprint ? 1.05 : isCrouch ? 0.32 : 0.66) * normSpeed
      const armAmp = (isSprint ? 1.18 : isCrouch ? 0.38 : 0.78) * normSpeed
      const bounce = Math.abs(Math.sin(phase)) * (isSprint ? 0.088 : isCrouch ? 0.022 : 0.045) * normSpeed
      const targetLean = isCrouch ? 0.38 : isSprint ? 0.16 : 0.05
      const armFlare = isSprint ? 0.2 : isCrouch ? 0.15 : 0.13
      const rate = 18

      if (torsoRef.current) {
        torsoRef.current.rotation.x = expLerp(torsoRef.current.rotation.x, targetLean, rate, dt)
        // Subtle natural shoulder counter-twist opposite the legs
        torsoRef.current.rotation.y = expLerp(torsoRef.current.rotation.y, -swing * (isSprint ? 0.14 : 0.07), rate, dt)
      }
      if (headRef.current) {
        headRef.current.rotation.x = expLerp(headRef.current.rotation.x, -targetLean * 0.52, rate, dt)
        headRef.current.rotation.y = expLerp(headRef.current.rotation.y, swing * 0.055, rate, dt)
      }

      // Articulated Thigh + Knee Swing (bent athletic crouch keeps sneaker soles cleanly above ground)
      const crouchHipBase = isCrouch ? -0.68 : 0
      const crouchKneeBase = isCrouch ? 0.76 : 0
      const leftHipTarget = crouchHipBase + swing * legAmp
      const rightHipTarget = crouchHipBase - swing * legAmp
      const leftKneeTarget = crouchKneeBase + Math.max(0, Math.cos(phase - 0.35)) * (isSprint ? 0.92 : isCrouch ? 0.36 : 0.48) * normSpeed
      const rightKneeTarget = crouchKneeBase + Math.max(0, -Math.cos(phase - 0.35)) * (isSprint ? 0.92 : isCrouch ? 0.36 : 0.48) * normSpeed

      if (leftLegRef.current) leftLegRef.current.rotation.x = expLerp(leftLegRef.current.rotation.x, leftHipTarget, 22, dt)
      if (leftShinRef.current) leftShinRef.current.rotation.x = expLerp(leftShinRef.current.rotation.x, leftKneeTarget, 22, dt)
      if (rightLegRef.current) rightLegRef.current.rotation.x = expLerp(rightLegRef.current.rotation.x, rightHipTarget, 22, dt)
      if (rightShinRef.current) rightShinRef.current.rotation.x = expLerp(rightShinRef.current.rotation.x, rightKneeTarget, 22, dt)

      if (bodyRef.current) {
        const lHip = leftLegRef.current?.rotation.x ?? leftHipTarget
        const lKnee = leftShinRef.current?.rotation.x ?? leftKneeTarget
        const rHip = rightLegRef.current?.rotation.x ?? rightHipTarget
        const rKnee = rightShinRef.current?.rotation.x ?? rightKneeTarget
        const minFoot = Math.min(lowestFootY(lHip, lKnee), lowestFootY(rHip, rKnee))
        const groundedCrouchY = isCrouch ? Math.min(0, -(minFoot - 0.008)) : 0
        const nextY = expLerp(bodyRef.current.position.y, bounce + groundedCrouchY, rate, dt)
        bodyRef.current.position.y = isCrouch ? Math.max(nextY, -(minFoot - 0.006)) : nextY
        bodyRef.current.rotation.z = expLerp(bodyRef.current.rotation.z, swing * (isSprint ? 0.045 : 0.022), rate, dt)
      }

      // Articulated Opposite Arm + Bent Elbow & Visible Hand Pumping
      const leftArmTarget = (isCrouch ? -0.22 : 0) - swing * armAmp
      const rightArmTarget = (isCrouch ? -0.22 : 0) + swing * armAmp
      const baseElbow = isSprint ? -0.78 : isCrouch ? -0.48 : -0.26
      const leftElbowTarget = baseElbow - Math.max(0, -leftArmTarget) * (isSprint ? 0.42 : 0.32)
      const rightElbowTarget = baseElbow - Math.max(0, -rightArmTarget) * (isSprint ? 0.42 : 0.32)

      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = expLerp(leftArmRef.current.rotation.x, leftArmTarget, 22, dt)
        leftArmRef.current.rotation.z = expLerp(leftArmRef.current.rotation.z, armFlare + Math.abs(swing) * 0.05, rate, dt)
      }
      if (leftForearmRef.current) {
        leftForearmRef.current.rotation.x = expLerp(leftForearmRef.current.rotation.x, leftElbowTarget, 22, dt)
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = expLerp(rightArmRef.current.rotation.x, rightArmTarget, 22, dt)
        rightArmRef.current.rotation.z = expLerp(rightArmRef.current.rotation.z, -(armFlare + Math.abs(swing) * 0.05), rate, dt)
      }
      if (rightForearmRef.current) {
        rightForearmRef.current.rotation.x = expLerp(rightForearmRef.current.rotation.x, rightElbowTarget, 22, dt)
      }
    } else {
      // Smooth idle breathing, gentle hand sway & grounded bent-knee crouch (feet flush at y >= 0)
      const breath = Math.sin(t * 2.1)
      const targetLean = isCrouch ? 0.36 : 0
      const targetHip = isCrouch ? -0.82 : 0
      const targetKnee = isCrouch ? 0.86 : 0
      const rate = 13

      if (torsoRef.current) {
        torsoRef.current.rotation.x = expLerp(torsoRef.current.rotation.x, targetLean, rate, dt)
        torsoRef.current.rotation.y = expLerp(torsoRef.current.rotation.y, 0, rate, dt)
      }
      if (headRef.current) {
        headRef.current.rotation.y = expLerp(headRef.current.rotation.y, Math.sin(t * 0.65) * 0.07, 6, dt)
        headRef.current.rotation.x = expLerp(headRef.current.rotation.x, -targetLean * 0.5, rate, dt)
      }
      if (leftLegRef.current) leftLegRef.current.rotation.x = expLerp(leftLegRef.current.rotation.x, targetHip, rate, dt)
      if (leftShinRef.current) leftShinRef.current.rotation.x = expLerp(leftShinRef.current.rotation.x, targetKnee, rate, dt)
      if (rightLegRef.current) rightLegRef.current.rotation.x = expLerp(rightLegRef.current.rotation.x, targetHip, rate, dt)
      if (rightShinRef.current) rightShinRef.current.rotation.x = expLerp(rightShinRef.current.rotation.x, targetKnee, rate, dt)

      if (bodyRef.current) {
        const lHip = leftLegRef.current?.rotation.x ?? targetHip
        const lKnee = leftShinRef.current?.rotation.x ?? targetKnee
        const rHip = rightLegRef.current?.rotation.x ?? targetHip
        const rKnee = rightShinRef.current?.rotation.x ?? targetKnee
        const minFoot = Math.min(lowestFootY(lHip, lKnee), lowestFootY(rHip, rKnee))
        const groundedCrouchY = isCrouch ? Math.min(0, -(minFoot - 0.008)) : 0
        const nextY = expLerp(bodyRef.current.position.y, breath * 0.012 + groundedCrouchY, rate, dt)
        bodyRef.current.position.y = isCrouch ? Math.max(nextY, -(minFoot - 0.006)) : nextY
        bodyRef.current.rotation.z = expLerp(bodyRef.current.rotation.z, 0, rate, dt)
      }

      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = expLerp(leftArmRef.current.rotation.x, (isCrouch ? -0.22 : 0) + breath * 0.04, rate, dt)
        leftArmRef.current.rotation.z = expLerp(leftArmRef.current.rotation.z, (isCrouch ? 0.14 : 0.09) + breath * 0.025, rate, dt)
      }
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = expLerp(leftForearmRef.current.rotation.x, isCrouch ? -0.48 : -0.14, rate, dt)
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = expLerp(rightArmRef.current.rotation.x, (isCrouch ? -0.22 : 0) - breath * 0.04, rate, dt)
        rightArmRef.current.rotation.z = expLerp(rightArmRef.current.rotation.z, -((isCrouch ? 0.14 : 0.09) + breath * 0.025), rate, dt)
      }
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = expLerp(rightForearmRef.current.rotation.x, isCrouch ? -0.48 : -0.14, rate, dt)
    }
  })

  return (
    <group ref={ref} position={[...at]} rotation-y={yaw}>
      {/* Soft ground contact shadow disc */}
      <mesh position={[0, 0.025, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.48, 18]} />
        <meshBasicMaterial color="#0b101d" transparent opacity={0.34} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </mesh>

      <group ref={bodyRef}>
        {/* ARTICULATED LEFT LEG: Hip pivot (y=0.62) -> Thigh -> Knee pivot (y=-0.26) -> Shin + Sneaker */}
        <group ref={leftLegRef} position={[-0.145, 0.62, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.28, 0.23]} />
            <meshStandardMaterial color={pantsCol} roughness={0.78} />
          </mesh>
          {!isFemale && (
            <mesh position={[-0.11, -0.15, 0.01]}>
              <boxGeometry args={[0.03, 0.14, 0.14]} />
              <meshStandardMaterial color="#3c2518" roughness={0.82} />
            </mesh>
          )}
          <group ref={leftShinRef} position={[0, -0.26, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.25, 0.22]} />
              <meshStandardMaterial color={pantsCol} roughness={0.78} />
            </mesh>
            {/* White & navy voxel sneaker */}
            <mesh position={[0, -0.28, 0.035]} castShadow>
              <boxGeometry args={[0.22, 0.14, 0.31]} />
              <meshStandardMaterial color="#f5f3ee" roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.33, 0.035]}>
              <boxGeometry args={[0.23, 0.045, 0.32]} />
              <meshStandardMaterial color="#273147" roughness={0.74} />
            </mesh>
            <mesh position={[0, -0.25, 0.15]}>
              <boxGeometry args={[0.17, 0.055, 0.09]} />
              <meshStandardMaterial color="#2f436b" roughness={0.65} />
            </mesh>
          </group>
        </group>

        {/* ARTICULATED RIGHT LEG: Hip pivot (y=0.62) -> Thigh -> Knee pivot (y=-0.26) -> Shin + Sneaker */}
        <group ref={rightLegRef} position={[0.145, 0.62, 0]}>
          <mesh position={[0, -0.13, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.28, 0.23]} />
            <meshStandardMaterial color={pantsCol} roughness={0.78} />
          </mesh>
          {!isFemale && (
            <mesh position={[0.11, -0.15, 0.01]}>
              <boxGeometry args={[0.03, 0.14, 0.14]} />
              <meshStandardMaterial color="#3c2518" roughness={0.82} />
            </mesh>
          )}
          <group ref={rightShinRef} position={[0, -0.26, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.25, 0.22]} />
              <meshStandardMaterial color={pantsCol} roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.28, 0.035]} castShadow>
              <boxGeometry args={[0.22, 0.14, 0.31]} />
              <meshStandardMaterial color="#f5f3ee" roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.33, 0.035]}>
              <boxGeometry args={[0.23, 0.045, 0.32]} />
              <meshStandardMaterial color="#273147" roughness={0.74} />
            </mesh>
            <mesh position={[0, -0.25, 0.15]}>
              <boxGeometry args={[0.17, 0.055, 0.09]} />
              <meshStandardMaterial color="#2f436b" roughness={0.65} />
            </mesh>
          </group>
        </group>

        {/* UPPER BODY / TORSO GROUP */}
        <group ref={torsoRef} position={[0, 0.62, 0]}>
          {/* Female Pleated Navy Voxel Skirt OR Male Utility Belt */}
          {isFemale ? (
            <group position={[0, 0.03, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.56, 0.2, 0.35]} />
                <meshStandardMaterial color="#263554" roughness={0.74} />
              </mesh>
              {[-0.2, -0.07, 0.07, 0.2].map((px) => (
                <mesh key={`pleat-${px}`} position={[px, -0.02, 0.178]}>
                  <boxGeometry args={[0.03, 0.17, 0.02]} />
                  <meshStandardMaterial color="#1a243b" roughness={0.8} />
                </mesh>
              ))}
              <mesh position={[0.16, 0.03, 0.182]}>
                <boxGeometry args={[0.05, 0.05, 0.02]} />
                <meshStandardMaterial color="#e5b84b" roughness={0.35} metalness={0.65} />
              </mesh>
            </group>
          ) : (
            <group position={[0, 0.05, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.52, 0.1, 0.31]} />
                <meshStandardMaterial color="#2c221d" roughness={0.7} />
              </mesh>
              <mesh position={[0, 0, 0.165]}>
                <boxGeometry args={[0.11, 0.08, 0.025]} />
                <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.7} />
              </mesh>
            </group>
          )}

          {/* Crisp Cream-White Code-Emblem Hoodie Torso */}
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.52, 0.3]} />
            <meshStandardMaterial color={hoodieCol} roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.22, 0.155]}>
            <boxGeometry args={[0.36, 0.16, 0.035]} />
            <meshStandardMaterial color={hoodieShade} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.56, 0.01]}>
            <boxGeometry args={[0.42, 0.08, 0.32]} />
            <meshStandardMaterial color={hoodieShade} roughness={0.78} />
          </mesh>

          {/* Lanyard & Campus ID Badge */}
          <mesh position={[-0.07, 0.45, 0.16]}>
            <boxGeometry args={[0.035, 0.22, 0.02]} />
            <meshStandardMaterial color="#c93645" roughness={0.6} />
          </mesh>
          <mesh position={[0.07, 0.45, 0.16]}>
            <boxGeometry args={[0.035, 0.22, 0.02]} />
            <meshStandardMaterial color="#2a3b5c" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.35, 0.166]}>
            <boxGeometry args={[0.11, 0.13, 0.025]} />
            <meshStandardMaterial color="#ffffff" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.36, 0.18]}>
            <boxGeometry args={[0.07, 0.04, 0.01]} />
            <meshStandardMaterial color="#e8636f" roughness={0.5} />
          </mesh>
          <mesh position={[0.15, 0.34, 0.158]}>
            <boxGeometry args={[0.07, 0.06, 0.018]} />
            <meshStandardMaterial color={isFemale ? '#e8636f' : '#f6ae3c'} roughness={0.48} />
          </mesh>

          {/* Studio Headphones around collar */}
          <group position={[0, 0.55, 0.02]}>
            <mesh position={[0, 0.01, -0.15]}>
              <boxGeometry args={[0.42, 0.07, 0.07]} />
              <meshStandardMaterial color="#242c3e" roughness={0.45} metalness={0.35} />
            </mesh>
            {[-0.21, 0.21].map((hx) => (
              <group key={`hp-${hx}`} position={[hx, -0.02, 0.11]}>
                <mesh castShadow>
                  <boxGeometry args={[0.09, 0.16, 0.14]} />
                  <meshStandardMaterial color="#242c3e" roughness={0.42} metalness={0.38} />
                </mesh>
                <mesh position={[hx > 0 ? 0.048 : -0.048, 0, 0]}>
                  <boxGeometry args={[0.02, 0.1, 0.08]} />
                  <meshStandardMaterial color={headphoneAccent} roughness={0.4} />
                </mesh>
              </group>
            ))}
          </group>

          {/* 3D Voxel Explorer / Builder Backpack on the back (-Z) */}
          <group position={[0, 0.34, -0.23]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.44, 0.18]} />
              <meshStandardMaterial color={backpackCol} roughness={0.72} />
            </mesh>
            <mesh position={[0, -0.08, -0.1]} castShadow>
              <boxGeometry args={[0.32, 0.2, 0.06]} />
              <meshStandardMaterial color={isFemale ? '#bf4654' : '#2a3c59'} roughness={0.76} />
            </mesh>
            <mesh position={[0, 0.02, -0.135]}>
              <boxGeometry args={[0.1, 0.06, 0.02]} />
              <meshStandardMaterial color={backpackTrim} roughness={0.32} metalness={0.68} />
            </mesh>
            <mesh position={[0, 0.18, -0.02]}>
              <boxGeometry args={[0.44, 0.09, 0.2]} />
              <meshStandardMaterial color={backpackTrim} roughness={0.55} />
            </mesh>
          </group>

          {/* ARTICULATED LEFT ARM: Shoulder pivot -> Upper sleeve -> Elbow pivot -> Forearm + Visible Hand */}
          <group ref={leftArmRef} position={[-0.36, 0.52, 0]}>
            <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.18, 0.24, 0.2]} />
              <meshStandardMaterial color={hoodieCol} roughness={0.76} />
            </mesh>
            <group ref={leftForearmRef} position={[0, -0.22, 0]}>
              <mesh position={[0, -0.09, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.175, 0.2, 0.195]} />
                <meshStandardMaterial color={hoodieCol} roughness={0.76} />
              </mesh>
              <mesh position={[0, -0.19, 0]}>
                <boxGeometry args={[0.185, 0.045, 0.205]} />
                <meshStandardMaterial color={hoodieShade} roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.275, 0.01]} castShadow>
                <boxGeometry args={[0.16, 0.145, 0.17]} />
                <meshStandardMaterial color={skinCol} roughness={0.7} />
              </mesh>
            </group>
          </group>

          {/* ARTICULATED RIGHT ARM: Shoulder pivot -> Upper sleeve -> Elbow pivot -> Forearm + Visible Hand */}
          <group ref={rightArmRef} position={[0.36, 0.52, 0]}>
            <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.18, 0.24, 0.2]} />
              <meshStandardMaterial color={hoodieCol} roughness={0.76} />
            </mesh>
            <group ref={rightForearmRef} position={[0, -0.22, 0]}>
              <mesh position={[0, -0.09, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.175, 0.2, 0.195]} />
                <meshStandardMaterial color={hoodieCol} roughness={0.76} />
              </mesh>
              <mesh position={[0, -0.19, 0]}>
                <boxGeometry args={[0.185, 0.045, 0.205]} />
                <meshStandardMaterial color={hoodieShade} roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.275, 0.01]} castShadow>
                <boxGeometry args={[0.16, 0.145, 0.17]} />
                <meshStandardMaterial color={skinCol} roughness={0.7} />
              </mesh>
            </group>
          </group>

          {/* ARTICULATED VOXEL HEAD */}
          <group ref={headRef} position={[0, 0.6, 0]}>
            <mesh position={[0, 0.29, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.56, 0.54, 0.52]} />
              <meshStandardMaterial color={skinCol} roughness={0.72} />
            </mesh>
            {[-0.295, 0.295].map((ex) => (
              <mesh key={`ear-${ex}`} position={[ex, 0.24, -0.02]}>
                <boxGeometry args={[0.05, 0.12, 0.1]} />
                <meshStandardMaterial color="#e8bc9f" roughness={0.76} />
              </mesh>
            ))}

            {[-0.125, 0.125].map((eyeX) => (
              <group key={`eye-${eyeX}`} position={[eyeX, 0.26, 0.265]}>
                <mesh>
                  <boxGeometry args={[0.11, 0.13, 0.02]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.35} />
                </mesh>
                <mesh position={[eyeX > 0 ? -0.01 : 0.01, -0.005, 0.012]}>
                  <boxGeometry args={[0.075, 0.105, 0.015]} />
                  <meshStandardMaterial color="#1b263d" roughness={0.25} />
                </mesh>
                <mesh position={[0.02, 0.032, 0.022]}>
                  <boxGeometry args={[0.028, 0.028, 0.01]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                <mesh position={[0, 0.095, 0.008]}>
                  <boxGeometry args={[0.1, 0.03, 0.015]} />
                  <meshStandardMaterial color={hairMain} roughness={0.8} />
                </mesh>
              </group>
            ))}

            <mesh position={[0, 0.135, 0.266]}>
              <boxGeometry args={[0.1, 0.035, 0.015]} />
              <meshStandardMaterial color="#c95b68" roughness={0.6} />
            </mesh>
            {isFemale && [-0.205, 0.205].map((cx) => (
              <mesh key={`cheek-${cx}`} position={[cx, 0.165, 0.264]}>
                <boxGeometry args={[0.085, 0.048, 0.012]} />
                <meshStandardMaterial color="#f29aa6" roughness={0.7} />
              </mesh>
            ))}

            <mesh position={[0, 0.56, -0.01]} castShadow>
              <boxGeometry args={[0.62, 0.14, 0.58]} />
              <meshStandardMaterial color={hairMain} roughness={0.82} />
            </mesh>
            <mesh position={[-0.1, 0.65, 0.02]} castShadow>
              <boxGeometry args={[0.24, 0.07, 0.26]} />
              <meshStandardMaterial color={hairHighlight} roughness={0.82} />
            </mesh>
            <mesh position={[0.13, 0.64, -0.04]} castShadow>
              <boxGeometry args={[0.2, 0.06, 0.24]} />
              <meshStandardMaterial color={hairMain} roughness={0.82} />
            </mesh>
            <mesh position={[0, isFemale ? 0.26 : 0.35, -0.27]} castShadow>
              <boxGeometry args={[0.61, isFemale ? 0.56 : 0.36, 0.1]} />
              <meshStandardMaterial color={hairMain} roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.48, 0.265]} castShadow>
              <boxGeometry args={[0.58, 0.12, 0.08]} />
              <meshStandardMaterial color={hairMain} roughness={0.82} />
            </mesh>
            <mesh position={[-0.14, 0.42, 0.272]}>
              <boxGeometry args={[0.14, 0.08, 0.06]} />
              <meshStandardMaterial color={hairHighlight} roughness={0.82} />
            </mesh>
            <mesh position={[0.16, 0.43, 0.272]}>
              <boxGeometry args={[0.13, 0.07, 0.06]} />
              <meshStandardMaterial color={hairHighlight} roughness={0.82} />
            </mesh>

            {[-0.295, 0.295].map((sx) => (
              <mesh
                key={`side-hair-${sx}`}
                position={[sx, isFemale ? 0.26 : 0.38, isFemale ? 0.06 : -0.04]}
                castShadow
              >
                <boxGeometry args={[0.075, isFemale ? 0.52 : 0.28, isFemale ? 0.36 : 0.42]} />
                <meshStandardMaterial color={hairMain} roughness={0.82} />
              </mesh>
            ))}
          </group>
        </group>

        {showPin && (
          <mesh ref={pinRef} position={[0, 2.08, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.13, 0.24, 4]} />
            <meshStandardMaterial
              color={PAL.goldBright}
              emissive={PAL.gold}
              emissiveIntensity={0.95}
              roughness={0.25}
              metalness={0.6}
            />
          </mesh>
        )}
      </group>
    </group>
  )
})
