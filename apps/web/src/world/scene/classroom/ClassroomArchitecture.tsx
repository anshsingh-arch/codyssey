import { useEffect, useMemo } from 'react'
import { CampusWindowVista } from './CampusWindowVista'
import { createWoodTexture, type RoomBoardVariant } from './classroomTextures'

export const palette = {
  warmWood: '#a8764c',
  walnut: '#785032',
  darkWood: '#523622',
  offWhite: '#f0ece3',
  softPlaster: '#e2dcd0',
  charcoal: '#262b30',
  slate: '#353c44',
  mutedTeal: '#3b6e72',
  deepTeal: '#284d50',
  brass: '#cfa154',
  warmGlow: '#ffdfa8',
} as const

interface RoomThemeSpec {
  floor: string
  wallMain: string
  wallFeature: string
  panel: string
  threshold: string
  pilaster: string
  slat: string
  coveGlow: string
  runner: string
  runnerTrim: string
  skylightTint: string
}

const ROOM_THEMES: Record<RoomBoardVariant, RoomThemeSpec> = {
  learn: {
    floor: '#9c6e47',
    wallMain: '#f2ece2',
    wallFeature: '#e7e0d4',
    panel: '#3b6e72',
    threshold: '#284d50',
    pilaster: '#785032',
    slat: '#a8764c',
    coveGlow: '#ffdfa8',
    runner: '#a84745',
    runnerTrim: '#e5b84b',
    skylightTint: '#ffdfa8',
  },
  teach: {
    floor: '#ab7d52',
    wallMain: '#eee8df',
    wallFeature: '#e5dfd6',
    panel: '#574a6e',
    threshold: '#443957',
    pilaster: '#6c5d87',
    slat: '#a6764c',
    coveGlow: '#f2e0ff',
    runner: '#574a6e',
    runnerTrim: '#e5b84b',
    skylightTint: '#ffe8bf',
  },
  practice: {
    floor: '#7e634c',
    wallMain: '#f0ece3',
    wallFeature: '#e4e0d8',
    panel: '#2b5b63',
    threshold: '#244b52',
    pilaster: '#262b30',
    slat: '#36757d',
    coveGlow: '#8df0f7',
    runner: '#1e353d',
    runnerTrim: '#59c7ca',
    skylightTint: '#8ef0f7',
  },
  compete: {
    floor: '#6b4d38',
    wallMain: '#6e1d20',
    wallFeature: '#7d2022',
    panel: '#8c2323',
    threshold: '#591618',
    pilaster: '#22262c',
    slat: '#e5b84b',
    coveGlow: '#ffd46e',
    runner: '#8c2323',
    runnerTrim: '#e5b84b',
    skylightTint: '#ffdfa8',
  },
}

export function ClassroomArchitecture({ variant = 'learn' }: { variant?: RoomBoardVariant }) {
  const theme = ROOM_THEMES[variant]
  const open = variant === 'compete'
  const floorWood = useMemo(() => createWoodTexture(theme.floor, '#633f24', '#4d301b', 6, 8, 8), [theme.floor])
  const wallWood = useMemo(() => createWoodTexture('#a6754b', '#805533', '#664124', 2, 1, 6), [])

  useEffect(() => () => {
    floorWood.dispose()
    wallWood.dispose()
  }, [floorWood, wallWood])

  return (
    <group name="classroom-architecture">
      {/* Main engineered oak floor (top surface at y = 0.08) */}
      <mesh position={[0, -0.02, 0]} receiveShadow>
        <boxGeometry args={[18.2, 0.2, 23]} />
        <meshStandardMaterial map={floorWood} roughness={0.46} metalness={0.04} />
      </mesh>

      {/* Central Aisle Runner / Architectural Floor Accent (strictly flush, zero walk obstruction) */}
      {!open && variant !== 'practice' && (
        <group position={[0, 0.086, 1.4]}>
          <mesh receiveShadow>
            <boxGeometry args={[2.55, 0.01, 16.6]} />
            <meshStandardMaterial color={theme.runner} roughness={0.92} polygonOffset polygonOffsetFactor={-1} />
          </mesh>
          {[-1.18, 1.18].map((rx) => (
            <mesh key={`runner-trim-${rx}`} position={[rx, 0.005, 0]}>
              <boxGeometry args={[0.075, 0.01, 16.55]} />
              <meshStandardMaterial color={theme.runnerTrim} roughness={0.38} metalness={0.55} polygonOffset polygonOffsetFactor={-1.5} />
            </mesh>
          ))}
        </group>
      )}
      {variant === 'practice' && (
        <group position={[0, 0.086, 1.4]}>
          {/* Dark slate lab aisle runway with subtle glowing cyan-teal architectural LED floor strips */}
          <mesh receiveShadow>
            <boxGeometry args={[2.65, 0.01, 16.6]} />
            <meshStandardMaterial color="#1f2830" roughness={0.62} metalness={0.18} polygonOffset polygonOffsetFactor={-1} />
          </mesh>
          {[-1.28, 1.28].map((rx) => (
            <mesh key={`lab-led-${rx}`} position={[rx, 0.006, 0]}>
              <boxGeometry args={[0.05, 0.01, 16.5]} />
              <meshStandardMaterial color="#7cf0f7" emissive="#48d1dc" emissiveIntensity={1.5} polygonOffset polygonOffsetFactor={-1.5} />
            </mesh>
          ))}
        </group>
      )}

      {/* Subtle baseboard trim along East & Front */}
      <mesh position={[8.77, 0.15, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.14, 22.4]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.15, -11.17]} receiveShadow>
        <boxGeometry args={[17.6, 0.14, 0.06]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.6} />
      </mesh>

      {/* Front raised teaching / championship stage (top at y = 0.28, matches roomHeight) */}
      <mesh position={[0, 0.18, -9.4]} castShadow receiveShadow>
        <boxGeometry args={[10.8, 0.2, 3.4]} />
        <meshStandardMaterial
          map={open ? null : wallWood}
          color={open ? '#232830' : '#ffffff'}
          roughness={open ? 0.45 : 0.5}
          metalness={open ? 0.22 : 0.05}
        />
      </mesh>
      {/* Stage brass trim & warm LED step strip */}
      <mesh position={[0, 0.275, -7.71]}>
        <boxGeometry args={[10.82, 0.025, 0.06]} />
        <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.72} />
      </mesh>
      <mesh position={[0, 0.17, -7.69]}>
        <boxGeometry args={[10.82, 0.04, 0.03]} />
        <meshStandardMaterial color={theme.coveGlow} emissive={theme.coveGlow} emissiveIntensity={1.1} />
      </mesh>
      {/* Central stage step (top at y = 0.18, matches roomHeight) */}
      <mesh position={[0, 0.13, -7.52]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.1, 0.36]} />
        <meshStandardMaterial color={open ? '#8c2323' : palette.walnut} roughness={0.52} />
      </mesh>

      {/* High Architectural Ceiling (enclosed rooms with exterior-matched skylights) OR Open-Air Starry Arena */}
      {!open ? <>
        <mesh position={[0, 5.05, 0]}>
          <boxGeometry args={[18.4, 0.2, 23.2]} />
          <meshStandardMaterial color={theme.wallMain} roughness={0.85} />
        </mesh>

        {/* Central glowing rooftop skylight bay matching exterior clerestory/skylight monitors */}
        {(variant === 'teach' || variant === 'practice') && (
          <group position={[0, 4.92, -0.4]}>
            <mesh>
              <boxGeometry args={[5.2, 0.1, 10.4]} />
              <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.04, 0]}>
              <boxGeometry args={[4.85, 0.03, 10.0]} />
              <meshStandardMaterial
                color={theme.skylightTint}
                emissive={theme.skylightTint}
                emissiveIntensity={0.62}
                roughness={0.18}
              />
            </mesh>
            {[-3.2, 0, 3.2].map((mz) => (
              <mesh key={`sky-mullion-${mz}`} position={[0, -0.03, mz]}>
                <boxGeometry args={[5.05, 0.08, 0.14]} />
                <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.55} />
              </mesh>
            ))}
          </group>
        )}

        {/* Coffered acoustic ceiling panels */}
        {[-7.2, -2.4, 2.4, 7.2].map((z) => (
          <group key={`ceiling-bay-${z}`} position={[0, 4.88, z]}>
            <mesh position={[0, 0.04, 2.25]}>
              <boxGeometry args={[17.6, 0.22, 0.28]} />
              <meshStandardMaterial color={theme.wallMain} roughness={0.8} />
            </mesh>
            {[-5.2, 5.2].map((x) => (
              <mesh key={`panel-${x}`} position={[x, 0.05, 0]}>
                <boxGeometry args={[5.0, 0.08, 3.4]} />
                <meshStandardMaterial color={theme.panel} roughness={0.9} />
              </mesh>
            ))}
            {variant === 'learn' && [-1.2, -0.6, 0, 0.6, 1.2].map((sx) => (
              <mesh key={`slat-${sx}`} position={[sx, 0.03, 0]}>
                <boxGeometry args={[0.14, 0.12, 3.6]} />
                <meshStandardMaterial color={palette.warmWood} roughness={0.55} />
              </mesh>
            ))}
            {[-5.6, -2.1, 2.1, 5.6].map((lx) => (
              <group key={`downlight-${lx}`} position={[lx, -0.02, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
                  <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.5} />
                </mesh>
                <mesh position={[0, -0.015, 0]}>
                  <cylinderGeometry args={[0.11, 0.11, 0.02, 16]} />
                  <meshStandardMaterial color={theme.coveGlow} emissive={theme.coveGlow} emissiveIntensity={1.65} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Linear luminous cove light strips along West & East ceiling edges */}
        {[-8.4, 8.4].map((x) => (
          <mesh key={`cove-${x}`} position={[x, 4.84, 0]}>
            <boxGeometry args={[0.08, 0.04, 20.5]} />
            <meshStandardMaterial color={theme.coveGlow} emissive={theme.coveGlow} emissiveIntensity={1.15} />
          </mesh>
        ))}
      </> : <>
        {/* OPEN-AIR WRESTLEMANIA CHAMPIONSHIP STADIUM: Octagonal Ring Apron, Gold Trim & Pergola Trusses */}
        <mesh position={[0, 0.086, 0.5]} receiveShadow>
          <cylinderGeometry args={[7.45, 7.55, 0.02, 8]} />
          <meshStandardMaterial color="#1f242b" roughness={0.58} metalness={0.22} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <mesh position={[0, 0.1, 0.5]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[7.18, 7.42, 8]} />
          <meshStandardMaterial color="#e5b84b" emissive="#c48a1e" emissiveIntensity={0.65} roughness={0.28} metalness={0.75} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        <mesh position={[0, 0.102, 0.5]} receiveShadow>
          <cylinderGeometry args={[2.35, 2.35, 0.018, 8]} />
          <meshStandardMaterial color="#e5b84b" emissive="#8f6315" emissiveIntensity={0.35} roughness={0.32} metalness={0.68} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
        {/* Crimson championship walkway carpet leading from rear doors into the ring */}
        <mesh position={[0, 0.085, 8.4]} receiveShadow>
          <boxGeometry args={[2.6, 0.01, 4.4]} />
          <meshStandardMaterial color="#8c2323" roughness={0.88} polygonOffset polygonOffsetFactor={-0.8} />
        </mesh>
        {/* Open-air charcoal steel pergola rafters framing the starry midnight sky overhead */}
        {[-8, -4, 0, 4, 8].map((z) => (
          <group key={`pergola-${z}`} position={[0, 4.92, z]}>
            <mesh castShadow>
              <boxGeometry args={[17.8, 0.24, 0.28]} />
              <meshStandardMaterial color={palette.charcoal} roughness={0.44} metalness={0.55} />
            </mesh>
            <mesh position={[0, -0.14, 0]}>
              <boxGeometry args={[17.6, 0.04, 0.1]} />
              <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.74} />
            </mesh>
          </group>
        ))}
        {/* Longitudinal steel stadium crown beams along East & West top edges */}
        {[-8.7, 8.7].map((bx) => (
          <mesh key={`crown-beam-${bx}`} position={[bx, 4.92, 0]} castShadow>
            <boxGeometry args={[0.36, 0.34, 22.8]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.55} />
          </mesh>
        ))}
      </>}

      {/* FRONT TEACHING / MAIN EVENT WALL (z = -11.3) */}
      <mesh position={[0, 2.5, -11.35]} receiveShadow>
        <boxGeometry args={[18.2, 5.0, 0.3]} />
        <meshStandardMaterial color={theme.wallMain} roughness={0.8} />
      </mesh>
      {/* Front central charcoal media backing with brushed-brass border frame */}
      <mesh position={[0, 2.45, -11.14]} receiveShadow>
        <boxGeometry args={[7.8, 4.2, 0.14]} />
        <meshStandardMaterial color={palette.charcoal} roughness={0.58} metalness={0.22} />
      </mesh>
      <mesh position={[0, 4.58, -11.1]}>
        <boxGeometry args={[7.92, 0.08, 0.18]} />
        <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.72} />
      </mesh>
      {/* Vertical exterior-matched accent slats flanking the front media wall */}
      {[-7.8, -7.2, -6.6, -6.0, -5.4, 5.4, 6.0, 6.6, 7.2, 7.8].map((x) => (
        <mesh key={`front-slat-${x}`} position={[x, 2.5, -11.13]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 4.6, 0.12]} />
          <meshStandardMaterial
            color={theme.slat}
            roughness={open ? 0.3 : 0.55}
            metalness={open ? 0.68 : 0.12}
          />
        </mesh>
      ))}

      {/* EAST ARCHITECTURAL FEATURE WALL (x = +8.9) */}
      <mesh position={[8.95, 2.5, 0]} receiveShadow>
        <boxGeometry args={[0.3, 5.0, 22.8]} />
        <meshStandardMaterial color={theme.wallFeature} roughness={0.82} />
      </mesh>
      {/* Structural pilasters along East wall with brass capital bands */}
      {[-10, -5, 0, 5, 10].map((z) => (
        <group key={`east-pilaster-${z}`} position={[8.75, 0, z]}>
          <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 5.0, 0.34]} />
            <meshStandardMaterial color={theme.pilaster} roughness={0.5} metalness={open || variant === 'practice' ? 0.45 : 0.08} />
          </mesh>
          <mesh position={[-0.04, 4.62, 0]}>
            <boxGeometry args={[0.3, 0.12, 0.42]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.72} />
          </mesh>
        </group>
      ))}
      {/* Exterior-matched East wall architectural bays & championship gold bands */}
      {[-7.5, -2.5, 2.5, 7.5].map((z, idx) => (
        <group key={`east-bay-${z}`} position={[8.78, 0, z]}>
          <mesh position={[0, 0.65, 0]} receiveShadow>
            <boxGeometry args={[0.06, 1.15, 4.4]} />
            <meshStandardMaterial
              map={open ? null : wallWood}
              color={open ? '#232830' : '#ffffff'}
              roughness={0.55}
            />
          </mesh>
          {/* Thin brushed-brass chair-rail molding */}
          <mesh position={[-0.02, 1.24, 0]}>
            <boxGeometry args={[0.06, 0.055, 4.44]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.72} />
          </mesh>
          {open ? (
            <>
              {/* Crimson ribbed stadium bay with glowing warm horizontal stadium light slit */}
              <mesh position={[0, 2.95, 0]} receiveShadow>
                <boxGeometry args={[0.06, 2.8, 4.2]} />
                <meshStandardMaterial color="#8c2323" roughness={0.68} />
              </mesh>
              <mesh position={[-0.04, 3.72, 0]}>
                <boxGeometry args={[0.05, 0.12, 3.4]} />
                <meshStandardMaterial color="#fff8e0" emissive="#ffd168" emissiveIntensity={2.0} />
              </mesh>
              <mesh position={[-0.04, 4.42, 0]}>
                <boxGeometry args={[0.08, 0.12, 4.45]} />
                <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.75} />
              </mesh>
            </>
          ) : (
            idx % 2 === 1 && (
              <group position={[0, 2.75, 0]}>
                <mesh receiveShadow>
                  <boxGeometry args={[0.06, 2.4, 3.8]} />
                  <meshStandardMaterial color={theme.panel} roughness={0.86} />
                </mesh>
                {/* Thin brass picture-frame molding around acoustic feature bay */}
                <mesh position={[-0.02, 1.22, 0]}>
                  <boxGeometry args={[0.05, 0.045, 3.86]} />
                  <meshStandardMaterial color="#cfa154" roughness={0.32} metalness={0.68} />
                </mesh>
                <mesh position={[-0.02, -1.22, 0]}>
                  <boxGeometry args={[0.05, 0.045, 3.86]} />
                  <meshStandardMaterial color="#cfa154" roughness={0.32} metalness={0.68} />
                </mesh>
              </group>
            )
          )}
        </group>
      ))}

      {/* WEST GLASS CURTAIN WALL (x = -8.9) OPENING ONTO STARLIT CAMPUS NIGHTLIFE */}
      <mesh position={[-8.9, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.56, 22.6]} />
        <meshStandardMaterial color={open ? '#232830' : theme.wallFeature} roughness={0.76} />
      </mesh>
      <mesh position={[-8.85, 0.66, 0]} receiveShadow>
        <boxGeometry args={[0.42, 0.06, 22.6]} />
        <meshStandardMaterial color={open ? '#e5b84b' : palette.walnut} roughness={open ? 0.32 : 0.48} metalness={open ? 0.68 : 0.06} />
      </mesh>
      <mesh position={[-8.9, 4.65, 0]} castShadow>
        <boxGeometry args={[0.36, 0.7, 22.6]} />
        <meshStandardMaterial color={open ? '#8c2323' : theme.wallMain} roughness={0.78} />
      </mesh>
      {[-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5].map((z) => (
        <mesh key={`west-mullion-${z}`} position={[-8.88, 2.65, z]} castShadow>
          <boxGeometry args={[0.24, 4.0, 0.16]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.45} />
        </mesh>
      ))}
      <mesh position={[-8.88, 3.35, 0]}>
        <boxGeometry args={[0.14, 0.08, 21.2]} />
        <meshStandardMaterial color={open ? '#e5b84b' : palette.charcoal} roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Crisp night architectural glass panes */}
      <mesh position={[-8.88, 2.5, 0]}>
        <boxGeometry args={[0.04, 3.65, 21.0]} />
        <meshStandardMaterial
          color="#8ab8d8"
          transparent
          opacity={0.16}
          roughness={0.08}
          metalness={0.22}
          depthWrite={false}
        />
      </mesh>

      {/* EXACT 1:1 STARLIT 3D NIGHT CAMPUS VISTA VISIBLE THROUGH WEST WINDOWS & REAR DOORS */}
      <CampusWindowVista />

      {/* REAR WALL WITH GLASS PARTITION & DOUBLE UNIVERSITY DOORS (z = +11.3) */}
      {[-6.6, 6.6].map((x) => (
        <mesh key={`rear-wall-${x}`} position={[x, 2.5, 11.35]} receiveShadow>
          <boxGeometry args={[5.0, 5.0, 0.3]} />
          <meshStandardMaterial color={theme.wallFeature} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, 4.35, 11.35]}>
        <boxGeometry args={[8.4, 1.3, 0.3]} />
        <meshStandardMaterial color={theme.wallMain} roughness={0.8} />
      </mesh>
      {[-2.8, 2.8].map((x) => (
        <group key={`rear-glass-${x}`} position={[x, 1.9, 11.25]}>
          <mesh>
            <boxGeometry args={[2.5, 3.5, 0.04]} />
            <meshStandardMaterial color="#8ab8d8" transparent opacity={0.18} roughness={0.08} metalness={0.22} depthWrite={false} />
          </mesh>
          <mesh position={[0, 1.75, 0]}>
            <boxGeometry args={[2.6, 0.1, 0.14]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Double Doors (centered at x = 0, z = 11.2, right behind roomExit) */}
      <group position={[0, 0.08, 11.22]}>
        <mesh position={[-1.45, 1.65, 0]}>
          <boxGeometry args={[0.14, 3.3, 0.22]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[1.45, 1.65, 0]}>
          <boxGeometry args={[0.14, 3.3, 0.22]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[0, 3.32, 0]}>
          <boxGeometry args={[3.04, 0.14, 0.22]} />
          <meshStandardMaterial color={open ? '#e5b84b' : palette.charcoal} roughness={0.4} metalness={0.55} />
        </mesh>
        {[-0.68, 0.68].map((dx) => (
          <group key={`door-${dx}`} position={[dx, 1.62, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.32, 3.18, 0.08]} />
              <meshStandardMaterial
                map={open ? null : wallWood}
                color={open ? '#302226' : '#ffffff'}
                roughness={0.48}
              />
            </mesh>
            <mesh position={[dx > 0 ? -0.32 : 0.32, 0.25, 0]}>
              <boxGeometry args={[0.26, 1.6, 0.09]} />
              <meshStandardMaterial color="#a4d4e6" transparent opacity={0.28} roughness={0.1} metalness={0.2} />
            </mesh>
            <mesh position={[dx > 0 ? -0.48 : 0.48, -0.05, -0.08]}>
              <cylinderGeometry args={[0.022, 0.022, 0.72, 12]} />
              <meshStandardMaterial color="#e5b84b" roughness={0.25} metalness={0.82} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Entrance threshold mat at roomExit (0, 0.08, 10.6) */}
      <mesh position={[0, 0.092, 10.55]} receiveShadow>
        <boxGeometry args={[3.1, 0.015, 1.15]} />
        <meshStandardMaterial color={theme.threshold} roughness={0.95} polygonOffset polygonOffsetFactor={-1.5} />
      </mesh>
      <mesh position={[0, 0.096, 10.02]}>
        <boxGeometry args={[3.1, 0.018, 0.05]} />
        <meshStandardMaterial color="#e5b84b" roughness={0.32} metalness={0.7} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}
