import { useEffect, useMemo } from 'react'
import { createRoomBoardTexture, createWoodTexture, type RoomBoardVariant } from './classroomTextures'
import { palette } from './ClassroomArchitecture'
import { SpeechCloud } from './SpeechCloud'
import { useCampusStore } from '../../../state/useCampusStore'

export const DESK_ROWS = [-3, 0, 3, 6] as const
export const DESK_SIDES = [-5.2, 5.2] as const
export const CHAIR_OFFSETS = [-1.05, 0, 1.05] as const

const SCREEN_GLOW_BY_VARIANT: Record<RoomBoardVariant, string> = {
  learn: '#23525b',
  teach: '#433163',
  practice: '#1c5a63',
  compete: '#731e24',
}

const ACCENT_BY_VARIANT: Record<RoomBoardVariant, string> = {
  learn: '#3b6e72',
  teach: '#6c5d87',
  practice: '#36757d',
  compete: '#ae3030',
}

export function Laptop({
  position,
  screenColor = '#213a47',
  variant = 'learn',
}: {
  position: [number, number, number]
  screenColor?: string
  variant?: RoomBoardVariant
}) {
  const isLab = variant === 'practice'
  const isArena = variant === 'compete'

  return (
    <group position={position}>
      {/* Brushed aluminum / obsidian base */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[isArena ? 0.4 : 0.36, 0.016, 0.24]} />
        <meshStandardMaterial color={isArena ? '#232830' : '#b4bcc4'} roughness={0.32} metalness={0.72} />
      </mesh>
      {/* Keyboard dark recess (backlit gold/cyan in Labs & Arena) */}
      <mesh position={[0, 0.019, 0.01]}>
        <boxGeometry args={[0.31, 0.004, 0.14]} />
        <meshStandardMaterial
          color={palette.charcoal}
          emissive={isArena ? '#e5b84b' : isLab ? '#4ad0dd' : '#000000'}
          emissiveIntensity={isArena ? 0.55 : isLab ? 0.35 : 0}
          roughness={0.6}
        />
      </mesh>
      {/* Angled lid & glowing syntax display */}
      <group position={[0, 0.018, -0.11]} rotation={[-0.28, 0, 0]}>
        <mesh position={[0, 0.115, 0]} castShadow>
          <boxGeometry args={[isArena ? 0.42 : 0.36, 0.24, 0.012]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.115, 0.007]}>
          <planeGeometry args={[isArena ? 0.38 : 0.32, 0.2]} />
          <meshStandardMaterial color={screenColor} emissive={screenColor} emissiveIntensity={0.85} roughness={0.18} />
        </mesh>
        {/* Crisp tiny syntax code stripes rendered right onto the glowing screen */}
        <mesh position={[-0.04, 0.15, 0.009]}>
          <planeGeometry args={[0.16, 0.016]} />
          <meshBasicMaterial color={isArena ? '#fbc75b' : '#7cf0f7'} />
        </mesh>
        <mesh position={[-0.01, 0.115, 0.009]}>
          <planeGeometry args={[0.21, 0.014]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.78} />
        </mesh>
        <mesh position={[-0.05, 0.08, 0.009]}>
          <planeGeometry args={[0.14, 0.014]} />
          <meshBasicMaterial color={isArena ? '#ff7078' : '#f6ae3c'} />
        </mesh>
      </group>

      {/* Labs secondary vertical code monitor & mouse on right side */}
      {isLab && (
        <group position={[0.27, 0, -0.06]} rotation-y={-0.25}>
          <mesh position={[0, 0.008, 0]}>
            <cylinderGeometry args={[0.045, 0.055, 0.016, 10]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.09, -0.02]}>
            <boxGeometry args={[0.02, 0.16, 0.02]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.18, 0.27, 0.014]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.18, 0.008]}>
            <planeGeometry args={[0.155, 0.24]} />
            <meshStandardMaterial color="#10363e" emissive="#2fb6c4" emissiveIntensity={0.68} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  )
}

/** Small desk vignette props tailored to each building's character. */
function DeskMicroDetails({ variant, rowIdx, side }: { variant: RoomBoardVariant; rowIdx: number; side: number }) {
  const outerX = side < 0 ? -1.42 : 1.42
  const alt = (rowIdx + (side > 0 ? 1 : 0)) % 2 === 0

  if (variant === 'learn') {
    return (
      <group>
        {/* Warm glowing miniature brass sanctuary desk reading lamp on outer desk edge */}
        <group position={[outerX, 0.77, -0.34]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.065, 0.075, 0.03, 12]} />
            <meshStandardMaterial color="#cfa154" roughness={0.28} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.25, 8]} />
            <meshStandardMaterial color="#cfa154" roughness={0.28} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.27, 0.02]} rotation={[0.25, 0, 0]}>
            <coneGeometry args={[0.085, 0.09, 12]} />
            <meshStandardMaterial color="#284d50" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.235, 0.02]}>
            <sphereGeometry args={[0.035, 8, 6]} />
            <meshStandardMaterial color="#fff8e0" emissive="#ffd16e" emissiveIntensity={2.2} />
          </mesh>
        </group>
        {/* Stacked CS textbooks & parchment scroll */}
        {alt && (
          <group position={[-0.55, 0.77, -0.06]} rotation-y={0.14}>
            <mesh position={[0, 0.015, 0]} castShadow>
              <boxGeometry args={[0.2, 0.028, 0.26]} />
              <meshStandardMaterial color="#3b6e72" roughness={0.72} />
            </mesh>
            <mesh position={[0.01, 0.042, 0]} rotation-y={-0.08} castShadow>
              <boxGeometry args={[0.18, 0.024, 0.24]} />
              <meshStandardMaterial color="#c95854" roughness={0.72} />
            </mesh>
            <mesh position={[0.16, 0.024, -0.04]} rotation={[0, 0.25, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.22, 10]} />
              <meshStandardMaterial color="#f5e7cb" roughness={0.75} />
            </mesh>
          </group>
        )}
        {/* Brass desk pen cup with colorful pencils on inner edge */}
        <group position={[-outerX * 0.96, 0.77, -0.32]}>
          <mesh position={[0, 0.045, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.032, 0.09, 10]} />
            <meshStandardMaterial color="#cfa154" roughness={0.32} metalness={0.7} />
          </mesh>
          <mesh position={[-0.01, 0.095, 0]} rotation={[0.15, 0, 0.12]}>
            <cylinderGeometry args={[0.007, 0.007, 0.12, 6]} />
            <meshStandardMaterial color="#E8636F" roughness={0.6} />
          </mesh>
          <mesh position={[0.012, 0.1, 0.008]} rotation={[-0.12, 0, -0.14]}>
            <cylinderGeometry args={[0.007, 0.007, 0.13, 6]} />
            <meshStandardMaterial color="#FBC75B" roughness={0.6} />
          </mesh>
        </group>
      </group>
    )
  }

  if (variant === 'teach') {
    return (
      <group>
        {/* Ceramic coffee mug & colorful sticky notes */}
        <group position={[outerX * 0.96, 0.77, -0.08]}>
          <mesh position={[0, 0.055, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.04, 0.11, 12]} />
            <meshStandardMaterial color={alt ? '#FBC75B' : '#E8636F'} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.095, 0]}>
            <cylinderGeometry args={[0.038, 0.038, 0.02, 10]} />
            <meshStandardMaterial color="#3b261b" roughness={0.35} />
          </mesh>
        </group>
        {/* Colorful sticky notes fanned beside notebook */}
        {([-0.54, -0.44] as const).map((nx, idx) => (
          <mesh key={`note-${nx}`} position={[nx, 0.772, 0.03]} rotation-y={idx === 0 ? 0.15 : -0.18}>
            <boxGeometry args={[0.09, 0.006, 0.09]} />
            <meshStandardMaterial color={idx === 0 ? '#ffe074' : '#f29aa6'} roughness={0.8} />
          </mesh>
        ))}
        {/* Studio headphones resting on alternate desks */}
        {alt && (
          <group position={[0.56, 0.79, -0.04]} rotation={[Math.PI / 2, 0, 0.4]}>
            <mesh>
              <torusGeometry args={[0.085, 0.015, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#2a2436" roughness={0.45} metalness={0.4} />
            </mesh>
            {[-0.085, 0.085].map((hx) => (
              <mesh key={`ear-${hx}`} position={[hx, 0, 0]}>
                <cylinderGeometry args={[0.038, 0.038, 0.045, 10]} />
                <meshStandardMaterial color="#b9a4f0" roughness={0.5} />
              </mesh>
            ))}
          </group>
        )}
        {/* Reusable studio water bottle on inner desk edge */}
        <mesh position={[-outerX * 0.94, 0.86, -0.3]} castShadow>
          <cylinderGeometry args={[0.032, 0.034, 0.18, 10]} />
          <meshStandardMaterial color="#8fd4e6" roughness={0.28} metalness={0.2} />
        </mesh>
        <mesh position={[-outerX * 0.94, 0.96, -0.3]}>
          <cylinderGeometry args={[0.022, 0.024, 0.035, 10]} />
          <meshStandardMaterial color="#2a2436" roughness={0.45} />
        </mesh>
      </group>
    )
  }

  if (variant === 'practice') {
    return (
      <group>
        {/* Sleek matte mousepad + ergonomic wireless mouse at center seat */}
        <mesh position={[0.28, 0.772, 0.02]}>
          <boxGeometry args={[0.18, 0.004, 0.22]} />
          <meshStandardMaterial color="#1f2830" roughness={0.85} />
        </mesh>
        <mesh position={[0.28, 0.786, 0.02]} castShadow>
          <boxGeometry args={[0.055, 0.024, 0.09]} />
          <meshStandardMaterial color="#d4dce2" roughness={0.35} metalness={0.35} />
        </mesh>
        {/* Architectural cyan-accent clip task lamp on outer edge */}
        <group position={[outerX, 0.77, -0.36]}>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.025, 0.32, 0.025]} />
            <meshStandardMaterial color="#262b30" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[side < 0 ? 0.1 : -0.1, 0.32, 0.08]}>
            <boxGeometry args={[0.24, 0.024, 0.05]} />
            <meshStandardMaterial color="#262b30" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[side < 0 ? 0.1 : -0.1, 0.305, 0.08]}>
            <boxGeometry args={[0.2, 0.01, 0.03]} />
            <meshStandardMaterial color="#b8f8ff" emissive="#59c7ca" emissiveIntensity={1.8} />
          </mesh>
        </group>
        {/* Insulated dev coffee thermos & brushed aluminum USB-C dock */}
        <mesh position={[-outerX * 0.95, 0.855, -0.32]} castShadow>
          <cylinderGeometry args={[0.036, 0.034, 0.17, 12]} />
          <meshStandardMaterial color={alt ? '#2b5b63' : '#e5b84b'} roughness={0.34} metalness={0.55} />
        </mesh>
        <mesh position={[-0.48, 0.78, -0.36]}>
          <boxGeometry args={[0.16, 0.018, 0.055]} />
          <meshStandardMaterial color="#b4bcc4" roughness={0.3} metalness={0.75} />
        </mesh>
      </group>
    )
  }

  // Coding Battle Arena: glowing crimson & gold RGB esports trim along desk front edge
  return (
    <group>
      <mesh position={[0, 0.74, -0.525]}>
        <boxGeometry args={[3.28, 0.032, 0.02]} />
        <meshStandardMaterial
          color={alt ? '#ffe082' : '#ff6b6b'}
          emissive={alt ? '#f6ae3c' : '#e03c3c'}
          emissiveIntensity={1.65}
        />
      </mesh>
      {/* Energy drink can & backlit gaming headset stand on battle stations */}
      {alt && (
        <mesh position={[outerX * 0.94, 0.825, -0.04]} castShadow>
          <cylinderGeometry args={[0.034, 0.034, 0.11, 10]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.78} />
        </mesh>
      )}
      <group position={[-outerX * 0.95, 0.77, -0.34]}>
        <mesh position={[0, 0.012, 0]}>
          <cylinderGeometry args={[0.055, 0.06, 0.024, 10]} />
          <meshStandardMaterial color="#1f242b" emissive="#c8303f" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.012, 0.014, 0.24, 8]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <torusGeometry args={[0.065, 0.016, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#c8303f" roughness={0.45} />
        </mesh>
      </group>
    </group>
  )
}

export function SeatedStudent({ position, shirtColor, hairColor = '#292c32' }: {
  position: [number, number, number]; shirtColor: string; hairColor?: string
}) {
  return (
    <group position={position}>
      {/* Torso */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.42, 0.52, 0.26]} />
        <meshStandardMaterial color={shirtColor} roughness={0.78} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[0.3, 0.32, 0.28]} />
        <meshStandardMaterial color="#ddb494" roughness={0.75} />
      </mesh>
      {/* Hair */}
      <mesh position={[0, 1.36, 0.03]} castShadow>
        <boxGeometry args={[0.33, 0.13, 0.32]} />
        <meshStandardMaterial color={hairColor} roughness={0.8} />
      </mesh>
      {/* Arms resting forward toward laptop */}
      {[-0.25, 0.25].map((ax) => (
        <mesh key={`arm-${ax}`} position={[ax, 0.75, -0.14]} rotation={[0.85, 0, 0]} castShadow>
          <boxGeometry args={[0.12, 0.4, 0.13]} />
          <meshStandardMaterial color={shirtColor} roughness={0.78} />
        </mesh>
      ))}
      {/* Thighs (seated forward) */}
      {[-0.11, 0.11].map((lx) => (
        <group key={`leg-${lx}`} position={[lx, 0, 0]}>
          <mesh position={[0, 0.49, -0.14]} castShadow>
            <boxGeometry args={[0.17, 0.15, 0.36]} />
            <meshStandardMaterial color="#2e343e" roughness={0.8} />
          </mesh>
          {/* Calves down to floor */}
          <mesh position={[0, 0.24, -0.28]} castShadow>
            <boxGeometry args={[0.15, 0.42, 0.15]} />
            <meshStandardMaterial color="#2e343e" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function ErgonomicChair({ position, seatColor = palette.mutedTeal, racing = false }: {
  position: [number, number, number]; seatColor?: string; racing?: boolean
}) {
  return (
    <group position={position}>
      {/* 5-star base / sled ring */}
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.27, 0.04, 12]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.55} />
      </mesh>
      {/* Pneumatic column */}
      <mesh position={[0, 0.23, 0]}>
        <cylinderGeometry args={[0.032, 0.038, 0.36, 10]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.65} />
      </mesh>
      {/* Contoured seat cushion */}
      <mesh position={[0, 0.43, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.065, 0.44]} />
        <meshStandardMaterial color={seatColor} roughness={0.82} />
      </mesh>
      {/* Seat under-shell */}
      <mesh position={[0, 0.39, -0.02]}>
        <boxGeometry args={[0.42, 0.03, 0.4]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.5} />
      </mesh>
      {/* Curved backrest spine */}
      <mesh position={[0, 0.62, 0.2]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.07, 0.38, 0.04]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.4} />
      </mesh>
      {/* Ergonomic / Esports Racing Backrest */}
      <mesh position={[0, racing ? 0.78 : 0.74, 0.17]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.44, racing ? 0.44 : 0.36, 0.055]} />
        <meshStandardMaterial color={seatColor} roughness={0.82} />
      </mesh>
      {racing && (
        <mesh position={[0, 1.02, 0.19]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.26, 0.09, 0.065]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.4} metalness={0.55} />
        </mesh>
      )}
      {/* Armrests */}
      {[-0.24, 0.24].map((ax) => (
        <group key={`arm-${ax}`} position={[ax, 0.54, 0]}>
          <mesh position={[0, -0.07, 0.04]}>
            <boxGeometry args={[0.03, 0.14, 0.04]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.01, -0.01]}>
            <boxGeometry args={[0.055, 0.03, 0.24]} />
            <meshStandardMaterial color={palette.slate} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function BookshelfUnit({
  position,
  rotationY = 0,
  showTrophy = false,
}: {
  position: [number, number, number]
  rotationY?: number
  showTrophy?: boolean
}) {
  const bookColors = [palette.mutedTeal, '#e5b84b', '#6c5d87', '#c95854', '#d8cfc0', palette.deepTeal]
  return (
    <group position={position} rotation-y={rotationY}>
      {/* Main walnut cabinet carcass */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 2.4, 0.48]} />
        <meshStandardMaterial color={palette.walnut} roughness={0.58} />
      </mesh>
      {/* Brushed brass crown trim */}
      <mesh position={[0, 2.42, 0.02]}>
        <boxGeometry args={[2.16, 0.05, 0.52]} />
        <meshStandardMaterial color="#cfa154" roughness={0.32} metalness={0.7} />
      </mesh>
      {/* Lower closed storage doors with brass knobs */}
      {[-0.5, 0.5].map((dx) => (
        <group key={`door-${dx}`} position={[dx, 0.42, 0.245]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.96, 0.72, 0.03]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.62} />
          </mesh>
          <mesh position={[dx > 0 ? -0.36 : 0.36, 0.05, 0.025]}>
            <sphereGeometry args={[0.022, 8, 6]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.75} />
          </mesh>
        </group>
      ))}
      {/* Open upper shelves with books & optional golden campus award */}
      {[0.96, 1.44, 1.92].map((sy, shelfIdx) => (
        <group key={`shelf-${sy}`}>
          <mesh position={[0, sy - 0.04, 0.03]}>
            <boxGeometry args={[1.94, 0.04, 0.44]} />
            <meshStandardMaterial color={palette.warmWood} roughness={0.52} />
          </mesh>
          {Array.from({ length: showTrophy && shelfIdx === 2 ? 5 : 8 }, (_, bIdx) => {
            const bx = -0.78 + bIdx * 0.21
            const bh = 0.26 + ((bIdx + shelfIdx) % 3) * 0.05
            return (
              <mesh key={`book-${bIdx}`} position={[bx, sy + bh / 2 - 0.02, 0.14]} castShadow>
                <boxGeometry args={[0.075, bh, 0.24]} />
                <meshStandardMaterial color={bookColors[(bIdx + shelfIdx) % bookColors.length]!} roughness={0.75} />
              </mesh>
            )
          })}
          {showTrophy && shelfIdx === 2 && (
            <group position={[0.58, sy + 0.02, 0.12]}>
              <mesh position={[0, 0.04, 0]}>
                <boxGeometry args={[0.14, 0.08, 0.14]} />
                <meshStandardMaterial color={palette.charcoal} roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.07, 0.03, 0.18, 12]} />
                <meshStandardMaterial color="#e5b84b" emissive="#9c6c18" emissiveIntensity={0.3} roughness={0.25} metalness={0.8} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  )
}

export function ClassroomFurniture({
  boardVariant = 'learn',
  seatColor = palette.mutedTeal,
  showStudents = true,
  showInstructorDesk = true,
}: {
  boardVariant?: RoomBoardVariant
  seatColor?: string
  showStudents?: boolean
  showInstructorDesk?: boolean
} = {}) {
  const soraSpeech = useCampusStore((s) => s.soraSpeech)
  const boardText = useCampusStore((s) => s.boardText[boardVariant])
  const setBoardEditorOpen = useCampusStore((s) => s.setBoardEditorOpen)
  const deskWood = useMemo(
    () => createWoodTexture(boardVariant === 'compete' ? '#3a2d28' : '#b08256', '#6e4729', '#5a3a21', 1, 1, 1),
    [boardVariant],
  )
  const smartboardTex = useMemo(() => createRoomBoardTexture(boardVariant, boardText), [boardVariant, boardText])
  const screenCol = SCREEN_GLOW_BY_VARIANT[boardVariant]
  const accentCol = ACCENT_BY_VARIANT[boardVariant]

  useEffect(() => () => {
    deskWood.dispose()
    smartboardTex.dispose()
  }, [deskWood, smartboardTex])

  return (
    <group name="classroom-furniture">
      {/* INTERACTIVE SMARTBOARD (Front Teaching Wall — click to edit live!) */}
      <group position={[0, 2.55, -10.98]}>
        {/* Outer brushed charcoal aluminum & gold trim bezel */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[6.72, 2.92, 0.12]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh position={[0, 1.48, 0.04]}>
          <boxGeometry args={[6.76, 0.05, 0.1]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.75} />
        </mesh>
        {/* Display screen (click to open Board Editor) */}
        <mesh
          position={[0, 0, 0.065]}
          onClick={(e) => {
            e.stopPropagation()
            setBoardEditorOpen(true)
          }}
        >
          <planeGeometry args={[6.44, 2.66]} />
          <meshStandardMaterial
            map={smartboardTex}
            emissive="#1a2e38"
            emissiveMap={smartboardTex}
            emissiveIntensity={0.72}
            roughness={0.22}
            metalness={0.08}
          />
        </mesh>
        {/* Stylus & marker tray */}
        <mesh position={[0, -1.49, 0.14]} castShadow>
          <boxGeometry args={[4.2, 0.05, 0.16]} />
          <meshStandardMaterial color={palette.slate} roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Overhead architectural linear light bar */}
        <mesh position={[0, 1.62, 0.28]}>
          <boxGeometry args={[6.2, 0.05, 0.1]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.59, 0.28]}>
          <boxGeometry args={[6.0, 0.02, 0.06]} />
          <meshStandardMaterial color={palette.warmGlow} emissive={palette.warmGlow} emissiveIntensity={1.45} />
        </mesh>
      </group>

      {/* STUDENT DESK ROWS (4 rows x 2 sides = 8 desk units, 24 ergonomic chairs) */}
      {DESK_SIDES.flatMap((x) =>
        DESK_ROWS.map((z, rowIdx) => (
          <group key={`desk-row-${x}-${z}`} position={[x, 0.08, z]}>
            {/* Matte oak / obsidian arena tabletop */}
            <mesh position={[0, 0.74, -0.18]} castShadow receiveShadow>
              <boxGeometry args={[3.35, 0.055, 0.68]} />
              <meshStandardMaterial map={deskWood} roughness={0.48} metalness={boardVariant === 'compete' ? 0.16 : 0.04} />
            </mesh>
            {/* Modesty panel */}
            <mesh position={[0, 0.51, -0.49]} castShadow receiveShadow>
              <boxGeometry args={[3.15, 0.4, 0.035]} />
              <meshStandardMaterial color={boardVariant === 'compete' ? '#1f242b' : palette.slate} roughness={0.7} />
            </mesh>
            {/* Charcoal steel legs & crossbar */}
            {[-1.56, 0, 1.56].map((lx) => (
              <group key={`leg-${lx}`} position={[lx, 0.36, -0.18]}>
                <mesh castShadow>
                  <boxGeometry args={[0.055, 0.72, 0.055]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.55} />
                </mesh>
                <mesh position={[0, -0.34, 0]}>
                  <boxGeometry args={[0.06, 0.04, 0.56]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.55} />
                </mesh>
              </group>
            ))}
            {/* Power grommets & room-matched developer laptops / battle rigs */}
            {[-1.05, 0, 1.05].map((gx) => (
              <group key={`seat-kit-${gx}`}>
                <mesh position={[gx, 0.77, -0.36]}>
                  <boxGeometry args={[0.12, 0.01, 0.07]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.35} metalness={0.5} />
                </mesh>
                <Laptop position={[gx, 0.77, -0.14]} screenColor={screenCol} variant={boardVariant} />
              </group>
            ))}
            {/* Bespoke room-specific micro-details on every desk */}
            <DeskMicroDetails variant={boardVariant} rowIdx={rowIdx} side={x} />

            {/* 3 Ergonomic / Racing Chairs per desk */}
            {CHAIR_OFFSETS.map((cx) => (
              <ErgonomicChair
                key={`chair-${cx}`}
                position={[cx, 0, 0.42]}
                seatColor={seatColor}
                racing={boardVariant === 'compete'}
              />
            ))}
          </group>
        )),
      )}

      {/* INSTRUCTOR DESK / LAB WORKBENCH (Stage Left: x = -2.9, y = 0.28, z = -8.9) */}
      {showInstructorDesk && (
        <group position={[-2.9, 0.28, -8.9]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.95, 0.06, 0.85]} />
            <meshStandardMaterial map={deskWood} roughness={0.46} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.38, 0.38]} castShadow receiveShadow>
            <boxGeometry args={[1.82, 0.68, 0.04]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.38, 0.405]}>
            <boxGeometry args={[1.5, 0.08, 0.02]} />
            <meshStandardMaterial color={accentCol} roughness={0.5} />
          </mesh>
          {[-0.82, 0.82].map((px) => (
            <mesh key={`inst-ped-${px}`} position={[px, 0.36, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.26, 0.72, 0.76]} />
              <meshStandardMaterial color={palette.walnut} roughness={0.55} />
            </mesh>
          ))}
          <Laptop position={[-0.38, 0.77, 0.04]} screenColor={screenCol} variant={boardVariant} />
          {/* Glowing brass & charcoal architectural desk lamp */}
          <group position={[0.66, 0.77, -0.22]}>
            <mesh position={[0, 0.015, 0]}>
              <cylinderGeometry args={[0.09, 0.1, 0.03, 14]} />
              <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.6} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.36, 8]} />
              <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.78} />
            </mesh>
            <mesh position={[0, 0.38, 0.05]} rotation={[0.3, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.11, 0.1, 14]} />
              <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.34, 0.06]}>
              <sphereGeometry args={[0.04, 8, 6]} />
              <meshStandardMaterial color="#fff8e0" emissive="#ffd16e" emissiveIntensity={2.0} />
            </mesh>
          </group>
          <group rotation-y={Math.PI}>
            <ErgonomicChair position={[0, 0, 0.65]} seatColor={seatColor} />
          </group>
        </group>
      )}

      {/* TEACHING PODIUM / PRESENTER LECTERN (Stage Right: x = 2.9, y = 0.28, z = -8.35) */}
      <group position={[2.9, 0.28, -8.35]}>
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.76, 0.06, 0.58]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 1.02, 0.44]} />
          <meshStandardMaterial color={boardVariant === 'compete' ? '#232830' : palette.walnut} roughness={0.52} />
        </mesh>
        {/* Exterior-matched accent inlay + brass border on podium front */}
        <mesh position={[0, 0.56, 0.225]}>
          <boxGeometry args={[0.16, 0.86, 0.02]} />
          <meshStandardMaterial color={accentCol} roughness={0.58} />
        </mesh>
        <mesh position={[0, 1.04, 0.225]}>
          <boxGeometry args={[0.6, 0.04, 0.03]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.75} />
        </mesh>
        <mesh position={[0, 1.09, 0.02]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.74, 0.05, 0.54]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 1.13, 0.02]} rotation={[-0.18, 0, 0]}>
          <boxGeometry args={[0.28, 0.015, 0.2]} />
          <meshStandardMaterial color={screenCol} emissive={screenCol} emissiveIntensity={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Seated Students attending class (Classroom) or Sora seated in Reverse Classroom */}
      {showStudents && (
        <>
          <SeatedStudent position={[-5.2 - 1.05, 0.08, -3 + 0.4]} shirtColor="#4a8286" hairColor="#23262c" />
          <SeatedStudent position={[5.2, 0.08, 0.4]} shirtColor="#7e6aa8" hairColor="#3b2b23" />
          <SeatedStudent position={[-5.2 + 1.05, 0.08, 3 + 0.4]} shirtColor="#c27a52" hairColor="#1e2024" />
        </>
      )}
      {boardVariant === 'teach' && (
        <>
          <SeatedStudent position={[-5.2 - 1.05, 0.08, -3 + 0.4]} shirtColor="#4a8286" hairColor="#23262c" />
          <SeatedStudent position={[-5.2 + 1.05, 0.08, 0.4]} shirtColor="#6f8769" hairColor="#3b2b23" />
          <SeatedStudent position={[5.2 + 1.05, 0.08, 3 + 0.4]} shirtColor="#8c6d56" hairColor="#1e2024" />
          <group position={[5.2 - 1.05, 0.08, -3 + 0.4]}>
            <SeatedStudent position={[0, 0, 0]} shirtColor="#b398d8" hairColor="#2b2433" />
            <SpeechCloud position={[0, 2.08, 0]} text={soraSpeech.text} speaking={soraSpeech.speaking} />
          </group>
        </>
      )}

      {/* BOOKSHELVES & STORAGE CABINETS (Labs swaps front & rear benches for 42U Server Racks + Espresso & 3D Printer!) */}
      {boardVariant !== 'practice' && (
        <>
          <BookshelfUnit position={[-6.7, 0.08, -10.45]} showTrophy={boardVariant === 'teach'} />
          <BookshelfUnit position={[6.7, 0.08, -10.45]} showTrophy={boardVariant === 'compete'} />
          <BookshelfUnit position={[-6.4, 0.08, 10.65]} rotationY={Math.PI} />
          <BookshelfUnit position={[6.4, 0.08, 10.65]} rotationY={Math.PI} />
        </>
      )}
    </group>
  )
}
