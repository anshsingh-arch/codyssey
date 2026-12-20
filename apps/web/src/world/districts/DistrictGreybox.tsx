import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { getCampusTextures, getTiledCampusTexture } from '../config/campusTextures'
import type { District, DistrictId, Point3 } from '../config/types'
import { WayfindingLabel } from '../greybox/Markers'

const STAGE_META: Record<DistrictId, { num: number; label: string; labelY: number }> = {
  learn: { num: 1, label: 'Temple Classroom', labelY: 8.6 },
  teach: { num: 2, label: 'Reverse Classroom', labelY: 8.0 },
  practice: { num: 3, label: 'Coding Labs', labelY: 7.4 },
  compete: { num: 4, label: 'Coding Battle', labelY: 7.8 },
}

const ARCH = {
  plaster: '#f0ece3',
  softPlaster: '#e2dcd0',
  limestone: '#d5cdc0',
  limestoneDark: '#bdb3a4',
  charcoal: '#262b30',
  slate: '#384049',
  walnut: '#785032',
  warmWood: '#a8764c',
  darkWood: '#523622',
  brass: '#cfa154',
  gold: '#e5b84b',
  goldBright: '#f6d475',
  warmLight: '#ffdfa8',
  glassBlue: '#ffe4ad',
  glassDark: '#7ce5ee',
  templeTeal: '#3b6e72',
  templeTealDark: '#284d50',
  reversePlum: '#574a6e',
  reversePlumLight: '#6c5d87',
  labsTeal: '#2b5b63',
  labsTealBright: '#36757d',
  arenaCrimson: '#8c2323',
  arenaCrimsonBright: '#ae3030',
  arenaObsidian: '#191c22',
} as const

/** Reusable realistic mullioned glass window assembly (faces +Z by default). */
function ArchitecturalWindow({
  width,
  height,
  position,
  rotationY = 0,
  spandrelColor,
  warmGlow = 0.92,
}: {
  width: number
  height: number
  position: Point3
  rotationY?: number
  spandrelColor?: string
  warmGlow?: number
}) {
  return (
    <group position={[...position]} rotation={[0, rotationY, 0]}>
      {/* Charcoal outer steel frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.18, height + 0.18, 0.16]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.42} metalness={0.48} />
      </mesh>
      {/* Warm lit architectural interior glazing radiating campus nightlife */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[width, height, 0.12]} />
        <meshStandardMaterial
          color={ARCH.glassBlue}
          roughness={0.18}
          metalness={0.14}
          emissive="#ffbd59"
          emissiveIntensity={warmGlow}
        />
      </mesh>
      {/* Center vertical & horizontal charcoal mullions */}
      <mesh position={[0, 0, 0.095]}>
        <boxGeometry args={[0.07, height + 0.04, 0.05]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, height * 0.18, 0.095]}>
        <boxGeometry args={[width + 0.04, 0.06, 0.05]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Limestone projecting window sill */}
      <mesh position={[0, -height / 2 - 0.11, 0.1]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.34, 0.12, 0.28]} />
        <meshStandardMaterial color={ARCH.limestone} roughness={0.82} />
      </mesh>
      {/* Optional interior-matched architectural spandrel panel below sill */}
      {spandrelColor && (
        <mesh position={[0, -height / 2 - 0.56, 0.03]} receiveShadow>
          <boxGeometry args={[width + 0.14, 0.78, 0.08]} />
          <meshStandardMaterial color={spandrelColor} roughness={0.74} metalness={0.08} />
        </mesh>
      )}
    </group>
  )
}

/** Realistic double oak university doors with vision glass panes & brushed steel pulls (faces +Z). */
function UniversityDoubleDoors({
  position,
  rotationY = 0,
  accentColor,
  width = 2.6,
  height = 2.95,
}: {
  position: Point3
  rotationY?: number
  accentColor: string
  width?: number
  height?: number
}) {
  const textures = useMemo(() => getCampusTextures(), [])
  const leafW = width / 2 - 0.08

  return (
    <group position={[...position]} rotation={[0, rotationY, 0]}>
      {/* Charcoal architectural door frame + transom header */}
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.28, height + 0.2, 0.24]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.42} metalness={0.48} />
      </mesh>
      {/* Recessed dark threshold reveal */}
      <mesh position={[0, height / 2 - 0.02, 0.05]}>
        <boxGeometry args={[width + 0.02, height - 0.02, 0.18]} />
        <meshStandardMaterial color={ARCH.darkWood} roughness={0.7} />
      </mesh>

      {/* Left & right oak door leaves with tall glass vision strips & brushed steel handles */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (leafW / 2 + 0.03), height / 2 - 0.04, 0.11]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[leafW, height - 0.12, 0.09]} />
            <meshStandardMaterial map={textures.teak} color="#c28e5a" roughness={0.56} metalness={0.04} />
          </mesh>
          {/* Vision glass pane glowing warmly from inside */}
          <mesh position={[0, 0.22, 0.04]}>
            <boxGeometry args={[leafW * 0.5, height * 0.56, 0.04]} />
            <meshStandardMaterial
              color={ARCH.glassBlue}
              roughness={0.16}
              metalness={0.15}
              emissive="#ffc266"
              emissiveIntensity={1.15}
            />
          </mesh>
          {/* Brushed stainless pull handle */}
          <mesh position={[-side * (leafW * 0.34), -0.05, 0.09]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.62, 10]} />
            <meshStandardMaterial color="#e4e8ec" roughness={0.25} metalness={0.85} />
          </mesh>
          {/* Brass kickplate at bottom of door */}
          <mesh position={[0, -(height - 0.12) / 2 + 0.14, 0.052]}>
            <boxGeometry args={[leafW - 0.06, 0.22, 0.015]} />
            <meshStandardMaterial color={ARCH.brass} roughness={0.32} metalness={0.68} />
          </mesh>
        </group>
      ))}

      {/* Illuminated glass transom window above double doors */}
      <mesh position={[0, height + 0.34, 0.04]}>
        <boxGeometry args={[width + 0.28, 0.52, 0.2]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.42} metalness={0.48} />
      </mesh>
      <mesh position={[0, height + 0.34, 0.09]}>
        <boxGeometry args={[width - 0.04, 0.36, 0.14]} />
        <meshStandardMaterial
          color={ARCH.glassBlue}
          roughness={0.16}
          metalness={0.14}
          emissive="#ffca6d"
          emissiveIntensity={1.45}
        />
      </mesh>

      {/* Interior-matched accent lintel band, warm entrance sconces & porch light pool */}
      <pointLight position={[0, height + 0.3, 1.45]} color="#ffcf78" intensity={10} distance={14} decay={1.65} />
      <mesh position={[0, height + 0.72, 0.1]} castShadow>
        <boxGeometry args={[width + 0.85, 0.24, 0.28]} />
        <meshStandardMaterial color={accentColor} roughness={0.6} metalness={0.12} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={`sconce-${side}`} position={[side * (width / 2 + 0.45), height * 0.72, 0.18]}>
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.36, 0.16]} />
            <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <boxGeometry args={[0.11, 0.24, 0.08]} />
            <meshStandardMaterial color="#fff7df" emissive="#ffcf6e" emissiveIntensity={2.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ============================================================================
 * STAGE 01: TEMPLE CLASSROOM (West: -22, 0, -2 — Closed University Sanctuary Hall)
 * Interior match: off-white plaster, walnut pilasters, warm wood slats,
 * muted teal (#3b6e72) panels, brass accents, double oak doors, closed terracotta roof.
 * ============================================================================ */
const TEMPLE_PORCH_COLS = [-3.9, -1.65, 1.65, 3.9] as const

function TempleExterior() {
  const textures = useMemo(() => getCampusTextures(), [])
  const stepPavers = useMemo(() => getTiledCampusTexture('pavers', 0.55, 2.0), [])

  return (
    <group>
      {/* Stepped limestone foundation plinth */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 0.32, 10.8]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.limestone} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.38, 0]} receiveShadow>
        <boxGeometry args={[11.8, 0.16, 10.2]} />
        <meshStandardMaterial map={textures.marble} color={ARCH.plaster} roughness={0.68} />
      </mesh>

      {/* East stone entrance staircase leading to portico (+X) */}
      <mesh position={[6.35, 0.1, 0]} receiveShadow>
        <boxGeometry args={[1.1, 0.2, 4.4]} />
        <meshStandardMaterial map={stepPavers} color={ARCH.limestone} roughness={0.84} />
      </mesh>
      <mesh position={[6.1, 0.26, 0]} receiveShadow>
        <boxGeometry args={[0.7, 0.2, 4.0]} />
        <meshStandardMaterial map={stepPavers} color={ARCH.plaster} roughness={0.8} />
      </mesh>

      {/* FULLY CLOSED MAIN BUILDING ENVELOPE (warm architectural plaster matching interior) */}
      <mesh position={[-0.55, 2.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[10.5, 4.45, 9.4]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.plaster} roughness={0.84} />
      </mesh>

      {/* Limestone lower wainscoting dado belt wrapping the closed hall */}
      <mesh position={[-0.55, 0.88, 0]} receiveShadow>
        <boxGeometry args={[10.68, 0.92, 9.58]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.softPlaster} roughness={0.86} />
      </mesh>
      <mesh position={[-0.55, 1.38, 0]} receiveShadow>
        <boxGeometry args={[10.78, 0.12, 9.68]} />
        <meshStandardMaterial color={ARCH.limestoneDark} roughness={0.78} />
      </mesh>

      {/* Interior-matched muted teal architectural cornice band under eaves */}
      <mesh position={[-0.55, 4.62, 0]} castShadow receiveShadow>
        <boxGeometry args={[10.74, 0.44, 9.64]} />
        <meshStandardMaterial color={ARCH.templeTeal} roughness={0.72} metalness={0.08} />
      </mesh>

      {/* Structural walnut pilasters along North, South, and West walls */}
      {[-5.6, -2.2, 1.2, 4.5].map((px) => (
        <group key={`pilaster-ns-${px}`}>
          <mesh position={[px, 2.65, -4.76]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 4.4, 0.22]} />
            <meshStandardMaterial map={textures.teak} color={ARCH.walnut} roughness={0.62} />
          </mesh>
          <mesh position={[px, 2.65, 4.76]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 4.4, 0.22]} />
            <meshStandardMaterial map={textures.teak} color={ARCH.walnut} roughness={0.62} />
          </mesh>
        </group>
      ))}
      {[-3.4, 0, 3.4].map((pz) => (
        <mesh key={`pilaster-w-${pz}`} position={[-5.84, 2.65, pz]} castShadow receiveShadow>
          <boxGeometry args={[0.22, 4.4, 0.36]} />
          <meshStandardMaterial map={textures.teak} color={ARCH.walnut} roughness={0.62} />
        </mesh>
      ))}

      {/* Vertical warm timber accent louvers flanking East entrance wall */}
      {[-3.95, -3.55, -3.15, 3.15, 3.55, 3.95].map((lz) => (
        <mesh key={`east-slat-${lz}`} position={[4.76, 2.65, lz]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 3.65, 0.16]} />
          <meshStandardMaterial map={textures.teak} color={ARCH.warmWood} roughness={0.58} />
        </mesh>
      ))}

      {/* North & South tall mullioned classroom windows with muted-teal spandrels */}
      {[-3.9, -0.5, 2.85].map((wx) => (
        <group key={`temple-win-ns-${wx}`}>
          <ArchitecturalWindow
            width={2.15}
            height={2.15}
            position={[wx, 2.85, 4.74]}
            rotationY={0}
            spandrelColor={ARCH.templeTeal}
          />
          <ArchitecturalWindow
            width={2.15}
            height={2.15}
            position={[wx, 2.85, -4.74]}
            rotationY={Math.PI}
            spandrelColor={ARCH.templeTeal}
          />
        </group>
      ))}
      {/* West rear facade windows */}
      {[-1.7, 1.7].map((wz) => (
        <ArchitecturalWindow
          key={`temple-win-w-${wz}`}
          width={2.2}
          height={2.15}
          position={[-5.82, 2.85, wz]}
          rotationY={-Math.PI / 2}
          spandrelColor={ARCH.templeTeal}
        />
      ))}

      {/* East Main Double Oak Doors (recessed behind grand colonnaded portico) */}
      <UniversityDoubleDoors
        position={[4.72, 0.44, 0]}
        rotationY={Math.PI / 2}
        accentColor={ARCH.templeTeal}
      />

      {/* Grand East Sanctuary Portico Columns (brushed brass shafts + stone plinths & capitals) */}
      {TEMPLE_PORCH_COLS.map((cz) => (
        <group key={`portico-col-${cz}`} position={[5.62, 0, cz]}>
          <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.36, 0.72]} />
            <meshStandardMaterial color={ARCH.limestone} roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.68, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.29, 3.85, 16]} />
            <meshStandardMaterial color={ARCH.brass} roughness={0.34} metalness={0.55} />
          </mesh>
          <mesh position={[0, 4.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.74, 0.28, 0.74]} />
            <meshStandardMaterial color={ARCH.plaster} roughness={0.76} />
          </mesh>
        </group>
      ))}

      {/* CLOSED TWO-TIER TERRACOTTA SHINGLE PAVILION ROOF */}
      {/* Dark charcoal overhanging eaves soffit & fascia */}
      <mesh position={[0.1, 4.96, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.2, 0.24, 11.2]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.5} metalness={0.35} />
      </mesh>
      {/* Lower hipped terracotta tile roof tier (aspect-scaled to match rectangular footprint cleanly) */}
      <mesh position={[0.1, 5.56, 0]} scale={[1.06, 1, 0.9]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[5.8, 8.65, 1.0, 4]} />
        <meshStandardMaterial map={textures.roofTile} color="#db726a" roughness={0.68} metalness={0.04} />
      </mesh>
      {/* Recessed clerestory lantern attic matching Temple muted-teal palette */}
      <mesh position={[0.1, 6.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.4, 0.62, 5.9]} />
        <meshStandardMaterial color={ARCH.templeTealDark} roughness={0.68} />
      </mesh>
      {/* Clerestory warm glass strip windows on all 4 sides */}
      <mesh position={[0.1, 6.34, 0]}>
        <boxGeometry args={[7.5, 0.24, 6.0]} />
        <meshStandardMaterial
          color={ARCH.glassBlue}
          roughness={0.14}
          metalness={0.15}
          emissive="#ffc96b"
          emissiveIntensity={1.65}
        />
      </mesh>
      {/* Upper terracotta eaves trim & pitched sanctuary roof */}
      <mesh position={[0.1, 6.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.6, 0.18, 6.9]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.48} metalness={0.35} />
      </mesh>
      <mesh position={[0.1, 7.28, 0]} scale={[1.1, 1, 0.88]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 5.4, 0.96, 4]} />
        <meshStandardMaterial map={textures.roofTile} color="#db726a" roughness={0.68} metalness={0.04} />
      </mesh>
      {/* Brushed brass ridge cap & sanctuary finial */}
      <mesh position={[0.1, 7.82, 0]} castShadow>
        <boxGeometry args={[1.38, 0.16, 1.12]} />
        <meshStandardMaterial color={ARCH.brass} roughness={0.28} metalness={0.72} />
      </mesh>
      <mesh position={[0.1, 8.15, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.16, 0.56, 12]} />
        <meshStandardMaterial color={ARCH.gold} roughness={0.26} metalness={0.76} />
      </mesh>
    </group>
  )
}

/* ============================================================================
 * STAGE 02: REVERSE CLASSROOM (North: 0, 0, -20 — Closed Modern Collegiate Studio)
 * Interior match: soft plaster, warm oak, deep plum/lavender-slate (#574a6e) panels,
 * vertical wood louvers, charcoal mullions, double oak studio doors & glass skylight.
 * ============================================================================ */
function ReverseExterior() {
  const textures = useMemo(() => getCampusTextures(), [])
  const stepPavers = useMemo(() => getTiledCampusTexture('pavers', 2.0, 0.5), [])

  return (
    <group>
      {/* Limestone foundation base & South entrance steps (+Z) */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.6, 0.32, 10.8]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.limestone} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.11, 5.78]} receiveShadow>
        <boxGeometry args={[4.4, 0.22, 0.95]} />
        <meshStandardMaterial map={stepPavers} color={ARCH.limestone} roughness={0.84} />
      </mesh>

      {/* Main closed studio mass (soft architectural plaster) */}
      <mesh position={[0, 2.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.2, 4.7, 10.2]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.softPlaster} roughness={0.84} />
      </mesh>

      {/* Interior-matched deep lavender-slate (#574a6e) recessed architectural cladding bays */}
      <mesh position={[0, 2.66, 5.14]} receiveShadow>
        <boxGeometry args={[4.6, 4.55, 0.14]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.reversePlum} roughness={0.78} />
      </mesh>
      <mesh position={[0, 2.66, -5.14]} receiveShadow>
        <boxGeometry args={[11.4, 4.45, 0.14]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.reversePlum} roughness={0.78} />
      </mesh>
      {[-6.14, 6.14].map((x) => (
        <mesh key={`rev-side-clad-${x}`} position={[x, 2.66, 0]} receiveShadow>
          <boxGeometry args={[0.14, 4.25, 7.6]} />
          <meshStandardMaterial map={textures.stucco} color={ARCH.reversePlumLight} roughness={0.78} />
        </mesh>
      ))}

      {/* Limestone corner piers & mid-height architectural belt molding */}
      {([
        [-6.05, -5.05],
        [6.05, -5.05],
        [-6.05, 5.05],
        [6.05, 5.05],
      ] as const).map(([px, pz], i) => (
        <mesh key={`rev-corner-${i}`} position={[px, 2.68, pz]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 4.76, 0.56]} />
          <meshStandardMaterial map={textures.stucco} color={ARCH.plaster} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, 0]} receiveShadow>
        <boxGeometry args={[12.42, 0.22, 10.42]} />
        <meshStandardMaterial color={ARCH.limestoneDark} roughness={0.8} />
      </mesh>

      {/* Vertical warm walnut/teak louver screens flanking South entrance */}
      {[-2.85, -2.52, 2.52, 2.85].map((lx) => (
        <mesh key={`rev-louver-${lx}`} position={[lx, 2.7, 5.22]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 4.2, 0.22]} />
          <meshStandardMaterial map={textures.teak} color={ARCH.warmWood} roughness={0.56} />
        </mesh>
      ))}

      {/* Tall charcoal-mullioned studio windows on South, East, West & North facades */}
      {[-4.35, 4.35].map((wx) => (
        <ArchitecturalWindow
          key={`rev-win-s-${wx}`}
          width={2.15}
          height={2.35}
          position={[wx, 2.8, 5.14]}
          rotationY={0}
          spandrelColor={ARCH.reversePlum}
        />
      ))}
      {[-2.35, 2.35].map((wz) => (
        <group key={`rev-win-ew-${wz}`}>
          <ArchitecturalWindow
            width={2.6}
            height={2.3}
            position={[-6.16, 2.8, wz]}
            rotationY={-Math.PI / 2}
            spandrelColor={ARCH.reversePlum}
          />
          <ArchitecturalWindow
            width={2.6}
            height={2.3}
            position={[6.16, 2.8, wz]}
            rotationY={Math.PI / 2}
            spandrelColor={ARCH.reversePlum}
          />
        </group>
      ))}
      {[-3.4, 0, 3.4].map((wx) => (
        <ArchitecturalWindow
          key={`rev-win-n-${wx}`}
          width={2.2}
          height={2.1}
          position={[wx, 2.85, -5.16]}
          rotationY={Math.PI}
        />
      ))}

      {/* South Main Double Oak Studio Doors + Cantilevered Modern Entrance Canopy (+Z) */}
      <UniversityDoubleDoors
        position={[0, 0.34, 5.12]}
        rotationY={0}
        accentColor={ARCH.reversePlumLight}
      />
      {/* Cantilevered dark-charcoal & warm-teak entrance awning with glowing LED soffit */}
      <mesh position={[0, 4.28, 5.88]} castShadow receiveShadow>
        <boxGeometry args={[4.45, 0.24, 1.55]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.42} metalness={0.48} />
      </mesh>
      <mesh position={[0, 4.14, 5.86]}>
        <boxGeometry args={[4.1, 0.05, 1.32]} />
        <meshStandardMaterial map={textures.teak} color={ARCH.warmWood} roughness={0.58} />
      </mesh>
      <mesh position={[0, 4.11, 5.9]}>
        <boxGeometry args={[3.4, 0.03, 0.14]} />
        <meshStandardMaterial color="#fff8e3" emissive="#ffd170" emissiveIntensity={2.4} />
      </mesh>

      {/* CLOSED PARAPET ROOF + REALISTIC GLASS-AND-STEEL CLERESTORY SKYLIGHT MONITOR */}
      <mesh position={[0, 5.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.85, 0.38, 10.85]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.48} metalness={0.42} />
      </mesh>
      <mesh position={[0, 5.4, 0]} receiveShadow>
        <boxGeometry args={[12.35, 0.12, 10.35]} />
        <meshStandardMaterial color={ARCH.slate} roughness={0.76} metalness={0.2} />
      </mesh>
      {/* Brushed gold architectural cornice reveal */}
      <mesh position={[0, 5.02, 0]}>
        <boxGeometry args={[12.92, 0.08, 10.92]} />
        <meshStandardMaterial color={ARCH.brass} roughness={0.3} metalness={0.68} />
      </mesh>

      {/* Raised Clerestory Glass Skylight Monitor letting natural daylight into the Reverse Classroom */}
      <mesh position={[0, 5.76, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[6.8, 0.62, 5.0]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.42} metalness={0.5} />
      </mesh>
      <mesh position={[0, 5.76, -0.2]}>
        <boxGeometry args={[6.9, 0.34, 5.1]} />
        <meshStandardMaterial
          color={ARCH.glassBlue}
          roughness={0.14}
          metalness={0.16}
          emissive="#ffc466"
          emissiveIntensity={1.5}
        />
      </mesh>
      {/* Crisp rectangular architectural glass skylight top with warm interior studio glow */}
      <mesh position={[0, 6.1, -0.2]}>
        <boxGeometry args={[6.48, 0.08, 4.68]} />
        <meshStandardMaterial color="#ffe2a8" emissive="#ffbf5c" emissiveIntensity={0.82} roughness={0.16} metalness={0.18} />
      </mesh>
      {[-2.1, 0, 2.1].map((mx) => (
        <mesh key={`rev-sky-x-${mx}`} position={[mx, 6.15, -0.2]}>
          <boxGeometry args={[0.12, 0.08, 4.92]} />
          <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.55} />
        </mesh>
      ))}
      {[-1.2, 0, 1.2].map((mz) => (
        <mesh key={`rev-sky-z-${mz}`} position={[0, 6.15, -0.2 + mz]}>
          <boxGeometry args={[6.72, 0.08, 0.12]} />
          <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.55} />
        </mesh>
      ))}
      <mesh position={[0, 6.22, -0.2]} castShadow>
        <boxGeometry args={[6.86, 0.06, 0.18]} />
        <meshStandardMaterial color={ARCH.brass} roughness={0.28} metalness={0.72} />
      </mesh>
    </group>
  )
}

/* ============================================================================
 * STAGE 03: CODING LABS (East: 22, 0, -1 — Modern Glass-and-Limestone Engineering Lab)
 * Interior match: clean plaster/limestone, deep cyan-teal (#2b5b63) tech cladding,
 * engineered wood/teak brise-soleil fins, ribbon glass walls, West glass lobby.
 * ============================================================================ */
function LabsExterior() {
  const textures = useMemo(() => getCampusTextures(), [])
  const stepPavers = useMemo(() => getTiledCampusTexture('pavers', 0.5, 2.2), [])

  return (
    <group>
      {/* Limestone & architectural concrete foundation slab + West entry steps (-X) */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.8, 0.32, 11.6]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.limestone} roughness={0.85} />
      </mesh>
      <mesh position={[-6.72, 0.11, 0]} receiveShadow>
        <boxGeometry args={[0.95, 0.22, 4.8]} />
        <meshStandardMaterial map={stepPavers} color={ARCH.limestone} roughness={0.84} />
      </mesh>

      {/* Main closed Engineering Lab volume (crisp architectural limestone stucco) */}
      <mesh position={[0, 2.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 4.45, 11.0]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.plaster} roughness={0.82} />
      </mesh>

      {/* Interior-matched deep anodized cyan-teal (#2b5b63) horizontal cladding bands */}
      <mesh position={[0, 0.85, 0]} receiveShadow>
        <boxGeometry args={[12.56, 1.05, 11.16]} />
        <meshStandardMaterial color={ARCH.labsTeal} roughness={0.58} metalness={0.22} />
      </mesh>
      <mesh position={[0, 4.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.58, 0.62, 11.18]} />
        <meshStandardMaterial color={ARCH.labsTeal} roughness={0.56} metalness={0.24} />
      </mesh>

      {/* Continuous Charcoal-Framed Ribbon Glass Windows on South, North & East facades */}
      {[5.54, -5.54].map((wz) => (
        <group key={`lab-ribbon-ns-${wz}`} position={[0, 2.65, wz]}>
          <mesh castShadow>
            <boxGeometry args={[10.8, 2.3, 0.16]} />
            <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.52} />
          </mesh>
          <mesh position={[0, 0, wz > 0 ? 0.04 : -0.04]}>
            <boxGeometry args={[10.52, 2.02, 0.12]} />
            <meshStandardMaterial
              color={ARCH.glassDark}
              roughness={0.14}
              metalness={0.22}
              emissive="#4ad0dd"
              emissiveIntensity={0.95}
            />
          </mesh>
          {/* Vertical mullions & teak sun-shading fins */}
          {[-4.2, -2.1, 0, 2.1, 4.2].map((mx) => (
            <mesh key={mx} position={[mx, 0, wz > 0 ? 0.14 : -0.14]} castShadow>
              <boxGeometry args={[0.12, 2.45, 0.24]} />
              <meshStandardMaterial map={textures.teak} color={ARCH.warmWood} roughness={0.56} />
            </mesh>
          ))}
        </group>
      ))}
      {/* East ribbon glass curtain wall */}
      <group position={[6.24, 2.65, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 2.3, 9.2]} />
          <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.52} />
        </mesh>
        <mesh position={[0.04, 0, 0]}>
          <boxGeometry args={[0.12, 2.02, 8.9]} />
          <meshStandardMaterial
            color={ARCH.glassDark}
            roughness={0.14}
            metalness={0.22}
            emissive="#4ad0dd"
            emissiveIntensity={0.95}
          />
        </mesh>
        {[-3.0, -1.0, 1.0, 3.0].map((mz) => (
          <mesh key={mz} position={[0.14, 0, mz]} castShadow>
            <boxGeometry args={[0.24, 2.45, 0.12]} />
            <meshStandardMaterial map={textures.teak} color={ARCH.warmWood} roughness={0.56} />
          </mesh>
        ))}
      </group>

      {/* West Glass Lobby Entrance (-X): sidelights + double oak doors + cantilevered canopy */}
      {[-3.55, 3.55].map((wz) => (
        <ArchitecturalWindow
          key={`lab-win-w-${wz}`}
          width={2.5}
          height={2.3}
          position={[-6.24, 2.65, wz]}
          rotationY={-Math.PI / 2}
          spandrelColor={ARCH.labsTealBright}
        />
      ))}
      <UniversityDoubleDoors
        position={[-6.22, 0.34, 0]}
        rotationY={-Math.PI / 2}
        accentColor={ARCH.labsTealBright}
      />
      {/* Cantilevered dark-steel & brushed-gold entrance canopy with LED soffit */}
      <mesh position={[-7.02, 4.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.68, 0.24, 4.9]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.52} />
      </mesh>
      <mesh position={[-7.04, 4.28, 0]}>
        <boxGeometry args={[1.72, 0.06, 4.96]} />
        <meshStandardMaterial color={ARCH.brass} roughness={0.28} metalness={0.7} />
      </mesh>
      <mesh position={[-6.98, 4.04, 0]}>
        <boxGeometry args={[0.16, 0.03, 3.8]} />
        <meshStandardMaterial color="#fff8e3" emissive="#ffd170" emissiveIntensity={2.4} />
      </mesh>

      {/* CLOSED FLAT PARAPET ROOF WITH SKYLIGHT GALLERY & ARCHITECTURAL LOUVER SCREEN */}
      <mesh position={[0, 4.86, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.0, 0.34, 11.6]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.46} metalness={0.45} />
      </mesh>
      <mesh position={[0, 4.72, 0]}>
        <boxGeometry args={[13.08, 0.08, 11.68]} />
        <meshStandardMaterial color={ARCH.brass} roughness={0.28} metalness={0.72} />
      </mesh>
      <mesh position={[0, 5.06, 0]} receiveShadow>
        <boxGeometry args={[12.4, 0.08, 11.0]} />
        <meshStandardMaterial color={ARCH.slate} roughness={0.78} metalness={0.18} />
      </mesh>
      {/* Long central rooftop skylight gallery with architectural steel muntin grid */}
      <mesh position={[0, 5.38, 0]} castShadow>
        <boxGeometry args={[7.4, 0.54, 3.2]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.42} metalness={0.5} />
      </mesh>
      <mesh position={[0, 5.66, 0]}>
        <boxGeometry args={[7.08, 0.08, 2.88]} />
        <meshStandardMaterial
          color="#92edf5"
          roughness={0.14}
          metalness={0.2}
          emissive="#56d4e0"
          emissiveIntensity={0.95}
        />
      </mesh>
      {[-2.3, 0, 2.3].map((mx) => (
        <mesh key={`lab-sky-x-${mx}`} position={[mx, 5.71, 0]}>
          <boxGeometry args={[0.12, 0.08, 3.12]} />
          <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.55} />
        </mesh>
      ))}
      <mesh position={[0, 5.72, 0]}>
        <boxGeometry args={[7.32, 0.08, 0.14]} />
        <meshStandardMaterial color={ARCH.brass} roughness={0.28} metalness={0.72} />
      </mesh>
      {/* Clean architectural brushed-metal HVAC louver enclosure on NE roof corner */}
      <mesh position={[3.8, 5.38, -3.4]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.62, 1.9]} />
        <meshStandardMaterial color="#58636d" roughness={0.52} metalness={0.42} />
      </mesh>

      {/* Refined Architectural Limestone, Teak & Teal Sculptural Planters outside SW corner */}
      {[
        { pos: [-4.0, 0.45, 6.45] as Point3, size: [1.35, 0.9, 1.35] as const, trim: ARCH.labsTealBright },
        { pos: [-2.45, 0.36, 6.75] as Point3, size: [1.25, 0.72, 1.25] as const, trim: ARCH.brass },
      ].map((planter, idx) => (
        <group key={`lab-planter-${idx}`} position={[...planter.pos]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[...planter.size]} />
            <meshStandardMaterial map={textures.stucco} color={ARCH.limestone} roughness={0.84} />
          </mesh>
          <mesh position={[0, planter.size[1] / 2 - 0.12, 0]}>
            <boxGeometry args={[planter.size[0] + 0.06, 0.1, planter.size[2] + 0.06]} />
            <meshStandardMaterial color={planter.trim} roughness={0.45} metalness={0.35} />
          </mesh>
          {/* Sculpted dark soil & lush ornamental shrub */}
          <mesh position={[0, planter.size[1] / 2 + 0.02, 0]}>
            <boxGeometry args={[planter.size[0] - 0.2, 0.06, planter.size[2] - 0.2]} />
            <meshStandardMaterial color="#4c3d30" roughness={0.95} />
          </mesh>
          <mesh position={[0, planter.size[1] / 2 + 0.34, 0]} castShadow>
            <dodecahedronGeometry args={[0.48, 1]} />
            <meshStandardMaterial color="#4e8240" roughness={0.84} />
          </mesh>
          <mesh position={[0.24, planter.size[1] / 2 + 0.24, 0.16]} castShadow>
            <dodecahedronGeometry args={[0.3, 1]} />
            <meshStandardMaterial color="#68a14f" roughness={0.84} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ============================================================================
 * STAGE 04: CODING BATTLE ARENA (South-East: 13, 0, 15)
 * Interior match: Open-Air WrestleMania Coding Championship Stadium!
 * Obsidian-charcoal (#262b30), championship crimson (#8c2323), metallic gold (#e5b84b),
 * ribbed stadium facade, NW Championship Gatehouse + marquee, overhead charcoal pergola
 * trusses, 4 stadium floodlight towers, octagonal charcoal/gold ring + ropes + jumbotron.
 * ============================================================================ */
const FLOODLIGHT_ANGLES = [0.22, 1.78, 3.35, 5.15] as const
const TURNBUCKLE_OFFSETS: readonly (readonly [number, number])[] = [
  [-2.05, -2.05],
  [2.05, -2.05],
  [-2.05, 2.05],
  [2.05, 2.05],
]

function BattleExterior({ reducedMotion }: { reducedMotion: boolean }) {
  const textures = useMemo(() => getCampusTextures(), [])
  const jumbotronRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (reducedMotion) return
    const t = clock.elapsedTime
    if (jumbotronRef.current) {
      jumbotronRef.current.position.y = 4.25 + Math.sin(t * 1.4) * 0.08
    }
  })

  return (
    <group>
      {/* Overhead Championship Stadium Ring Spotlight Illuminating Arena Floor at Night */}
      <pointLight position={[0, 5.6, 0]} color="#ffe09e" intensity={16} distance={20} decay={1.55} />
      {/* Textured circular concrete-and-limestone stadium plinth */}
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[6.65, 6.85, 0.24, 32]} />
        <meshStandardMaterial map={textures.stucco} color={ARCH.limestoneDark} roughness={0.86} />
      </mesh>
      {/* Interior engineered wood arena deck matching ClassroomArchitecture(compete) */}
      <mesh position={[0, 0.25, 0]} receiveShadow>
        <cylinderGeometry args={[5.85, 5.85, 0.06, 32]} />
        <meshStandardMaterial map={textures.teak} color="#8c6645" roughness={0.55} />
      </mesh>

      {/* Interior Octagonal Charcoal & Brass Championship Ring (exact match to ClassroomArchitecture) */}
      <mesh position={[0, 0.31, 0]} receiveShadow>
        <cylinderGeometry args={[3.35, 3.45, 0.1, 8]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.55} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.37, 0]} receiveShadow>
        <cylinderGeometry args={[1.35, 1.35, 0.04, 8]} />
        <meshStandardMaterial color={ARCH.gold} roughness={0.32} metalness={0.65} />
      </mesh>

      {/* Center Championship Ring Turnbuckles & Tensioned Crimson/Gold Ropes */}
      {TURNBUCKLE_OFFSETS.map(([tx, tz], idx) => (
        <group key={`tb-${idx}`} position={[tx, 0.36, tz]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 1.3, 12]} />
            <meshStandardMaterial color={ARCH.gold} roughness={0.26} metalness={0.78} />
          </mesh>
          <mesh position={[0, 1.32, 0]}>
            <sphereGeometry args={[0.13, 12, 10]} />
            <meshStandardMaterial color={ARCH.arenaCrimsonBright} roughness={0.38} metalness={0.25} />
          </mesh>
        </group>
      ))}
      {/* Ring ropes along all 4 sides (crimson top/bottom, metallic gold middle) */}
      {[0.68, 0.96, 1.24].map((ry, rIdx) => {
        const ropeCol = rIdx === 1 ? ARCH.gold : ARCH.arenaCrimsonBright
        return (
          <group key={`rope-tier-${ry}`}>
            <mesh position={[0, ry, -2.05]}>
              <boxGeometry args={[4.1, 0.045, 0.045]} />
              <meshStandardMaterial color={ropeCol} roughness={0.42} metalness={rIdx === 1 ? 0.65 : 0.15} />
            </mesh>
            <mesh position={[0, ry, 2.05]}>
              <boxGeometry args={[4.1, 0.045, 0.045]} />
              <meshStandardMaterial color={ropeCol} roughness={0.42} metalness={rIdx === 1 ? 0.65 : 0.15} />
            </mesh>
            <mesh position={[-2.05, ry, 0]}>
              <boxGeometry args={[0.045, 0.045, 4.1]} />
              <meshStandardMaterial color={ropeCol} roughness={0.42} metalness={rIdx === 1 ? 0.65 : 0.15} />
            </mesh>
            <mesh position={[2.05, ry, 0]}>
              <boxGeometry args={[0.045, 0.045, 4.1]} />
              <meshStandardMaterial color={ropeCol} roughness={0.42} metalness={rIdx === 1 ? 0.65 : 0.15} />
            </mesh>
          </group>
        )
      })}

      {/* Opposing Championship Dueling Desks inside the Ring */}
      {[-1.15, 1.15].map((dx, idx) => (
        <group key={`duel-${dx}`} position={[dx, 0.36, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.78, 0.88, 1.2]} />
            <meshStandardMaterial color={ARCH.charcoal} roughness={0.44} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.91, 0]}>
            <boxGeometry args={[0.82, 0.06, 1.24]} />
            <meshStandardMaterial color={idx === 0 ? ARCH.gold : ARCH.arenaCrimsonBright} roughness={0.32} metalness={0.6} />
          </mesh>
          <mesh position={[idx === 0 ? 0.16 : -0.16, 1.18, 0]} castShadow>
            <boxGeometry args={[0.08, 0.44, 0.72]} />
            <meshStandardMaterial
              color={ARCH.arenaObsidian}
              emissive={idx === 0 ? ARCH.gold : '#ff6161'}
              emissiveIntensity={0.62}
            />
          </mesh>
        </group>
      ))}

      {/* 16-FACETED CHAMPIONSHIP STADIUM EXTERIOR WALLS + TIERED BLEACHERS (open NW entrance 205°..255°) */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        const deg = ((a * 180) / Math.PI + 360) % 360
        if (deg > 205 && deg < 255) return null
        const arenaR = 6.2
        const cx = Math.cos(a) * arenaR
        const cz = Math.sin(a) * arenaR
        const rotY = -a + Math.PI / 2

        return (
          <group key={`stadium-seg-${i}`}>
            {/* Main championship crimson ribbed masonry wall */}
            <mesh position={[cx, 1.95, cz]} rotation={[0, rotY, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.52, 3.65, 0.78]} />
              <meshStandardMaterial map={textures.stucco} color={ARCH.arenaCrimson} roughness={0.72} metalness={0.08} />
            </mesh>
            {/* Dark charcoal structural exterior steel buttress */}
            <mesh
              position={[Math.cos(a) * (arenaR + 0.44), 2.02, Math.sin(a) * (arenaR + 0.44)]}
              rotation={[0, rotY, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.34, 3.85, 0.42]} />
              <meshStandardMaterial color={ARCH.charcoal} roughness={0.44} metalness={0.5} />
            </mesh>
            {/* Upper & mid brushed-gold metallic championship trim bands */}
            <mesh
              position={[Math.cos(a) * (arenaR + 0.36), 3.62, Math.sin(a) * (arenaR + 0.36)]}
              rotation={[0, rotY, 0]}
            >
              <boxGeometry args={[2.58, 0.22, 0.22]} />
              <meshStandardMaterial color={ARCH.gold} roughness={0.28} metalness={0.72} />
            </mesh>
            <mesh
              position={[Math.cos(a) * (arenaR + 0.34), 1.92, Math.sin(a) * (arenaR + 0.34)]}
              rotation={[0, rotY, 0]}
            >
              <boxGeometry args={[2.56, 0.12, 0.16]} />
              <meshStandardMaterial color={ARCH.gold} roughness={0.3} metalness={0.68} />
            </mesh>
            {/* Recessed glowing warm stadium light slit on outer facade */}
            <mesh
              position={[Math.cos(a) * (arenaR + 0.4), 2.75, Math.sin(a) * (arenaR + 0.4)]}
              rotation={[0, rotY, 0]}
            >
              <boxGeometry args={[1.2, 0.16, 0.08]} />
              <meshStandardMaterial color="#fff8e0" emissive="#ffd168" emissiveIntensity={2.3} />
            </mesh>
            {/* Interior stepped tiered spectator bleachers */}
            <mesh
              position={[Math.cos(a) * (arenaR - 0.85), 0.72, Math.sin(a) * (arenaR - 0.85)]}
              rotation={[0, rotY, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[2.25, 0.92, 0.95]} />
              <meshStandardMaterial color={ARCH.slate} roughness={0.68} />
            </mesh>
            <mesh
              position={[Math.cos(a) * (arenaR - 1.35), 0.42, Math.sin(a) * (arenaR - 1.35)]}
              rotation={[0, rotY, 0]}
              receiveShadow
            >
              <boxGeometry args={[1.95, 0.42, 0.52]} />
              <meshStandardMaterial color={ARCH.arenaCrimson} roughness={0.65} />
            </mesh>
          </group>
        )
      })}

      {/* GRAND NW CHAMPIONSHIP ENTRANCE GATEHOUSE & MARQUEE (facing Plaza at 225°) */}
      <group position={[-4.55, 0, -4.55]} rotation={[0, Math.PI / 4, 0]}>
        {/* Twin crimson & charcoal gatehouse towers */}
        {[-2.25, 2.25].map((gx) => (
          <group key={`gate-tower-${gx}`} position={[gx, 0, 0]}>
            <mesh position={[0, 2.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.92, 4.65, 1.05]} />
              <meshStandardMaterial color={ARCH.charcoal} roughness={0.44} metalness={0.48} />
            </mesh>
            <mesh position={[0, 2.35, 0.44]}>
              <boxGeometry args={[0.56, 3.85, 0.24]} />
              <meshStandardMaterial map={textures.stucco} color={ARCH.arenaCrimson} roughness={0.68} />
            </mesh>
            <mesh position={[0, 4.78, 0]} castShadow>
              <boxGeometry args={[1.1, 0.22, 1.2]} />
              <meshStandardMaterial color={ARCH.gold} roughness={0.28} metalness={0.74} />
            </mesh>
          </group>
        ))}
        {/* Clean Obsidian & Brushed-Gold Championship Entrance Lintel Beam */}
        <mesh position={[0, 4.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.5, 1.02, 1.15]} />
          <meshStandardMaterial color={ARCH.arenaObsidian} roughness={0.38} metalness={0.55} />
        </mesh>
        {[-0.6, 0.6].map((mz) => (
          <group key={`lintel-trim-${mz}`}>
            <mesh position={[0, 4.78, mz]}>
              <boxGeometry args={[5.62, 0.14, 0.16]} />
              <meshStandardMaterial color={ARCH.gold} roughness={0.26} metalness={0.78} />
            </mesh>
            <mesh position={[0, 3.74, mz]}>
              <boxGeometry args={[5.62, 0.14, 0.16]} />
              <meshStandardMaterial color={ARCH.gold} roughness={0.26} metalness={0.78} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Upper Charcoal & Gold Stadium Crown Ring */}
      <mesh position={[0, 3.86, 0]} rotation-x={Math.PI / 2} castShadow>
        <torusGeometry args={[6.2, 0.42, 10, 32]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.44} metalness={0.5} />
      </mesh>
      <mesh position={[0, 4.14, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[6.2, 0.11, 8, 32]} />
        <meshStandardMaterial color={ARCH.gold} roughness={0.26} metalness={0.76} />
      </mesh>

      {/* Open-Air Architectural Charcoal Pergola Truss Beams (matches ClassroomArchitecture open=true) */}
      <mesh position={[0, 4.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[12.2, 0.24, 0.34]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.44} metalness={0.52} />
      </mesh>
      <mesh position={[0, 4.3, 0]} rotation={[0, -Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[12.2, 0.24, 0.34]} />
        <meshStandardMaterial color={ARCH.charcoal} roughness={0.44} metalness={0.52} />
      </mesh>

      {/* Overhead 4-Sided WrestleMania Coding Jumbotron suspended above center ring */}
      <group ref={jumbotronRef} position={[0, 4.25, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.35, 1.05, 2.35]} />
          <meshStandardMaterial color={ARCH.arenaObsidian} roughness={0.36} metalness={0.58} />
        </mesh>
        {/* Glowing crimson/gold screens on all 4 sides */}
        <mesh position={[0, 0, 1.2]}>
          <boxGeometry args={[2.05, 0.72, 0.06]} />
          <meshStandardMaterial color={ARCH.arenaCrimson} emissive="#ffbf47" emissiveIntensity={1.65} />
        </mesh>
        <mesh position={[0, 0, -1.2]}>
          <boxGeometry args={[2.05, 0.72, 0.06]} />
          <meshStandardMaterial color={ARCH.arenaCrimson} emissive="#ffbf47" emissiveIntensity={1.65} />
        </mesh>
        <mesh position={[1.2, 0, 0]}>
          <boxGeometry args={[0.06, 0.72, 2.05]} />
          <meshStandardMaterial color={ARCH.arenaCrimson} emissive="#ffbf47" emissiveIntensity={1.65} />
        </mesh>
        <mesh position={[-1.2, 0, 0]}>
          <boxGeometry args={[0.06, 0.72, 2.05]} />
          <meshStandardMaterial color={ARCH.arenaCrimson} emissive="#ffbf47" emissiveIntensity={1.65} />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <boxGeometry args={[2.46, 0.1, 2.46]} />
          <meshStandardMaterial color={ARCH.gold} roughness={0.26} metalness={0.78} />
        </mesh>
      </group>

      {/* 4 Stadium Floodlight Towers angled toward the championship ring */}
      {FLOODLIGHT_ANGLES.map((fa, idx) => {
        const fx = Math.cos(fa) * 6.2
        const fz = Math.sin(fa) * 6.2
        const rotY = -fa + Math.PI / 2
        return (
          <group key={`flood-${idx}`} position={[fx, 3.9, fz]} rotation={[0, rotY, 0]}>
            <mesh position={[0, 1.35, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.14, 2.7, 10]} />
              <meshStandardMaterial color={ARCH.charcoal} roughness={0.42} metalness={0.58} />
            </mesh>
            <mesh position={[0, 2.72, -0.2]} rotation={[0.42, 0, 0]} castShadow>
              <boxGeometry args={[1.38, 0.48, 0.24]} />
              <meshStandardMaterial color={ARCH.charcoal} roughness={0.4} metalness={0.55} />
            </mesh>
            <mesh position={[0, 2.68, -0.34]} rotation={[0.42, 0, 0]}>
              <boxGeometry args={[1.18, 0.32, 0.06]} />
              <meshStandardMaterial color="#fffdf5" emissive="#fff0bf" emissiveIntensity={3.2} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export function DistrictGreybox({
  district,
  completed = false,
  reducedMotion = false,
}: {
  district: District
  completed?: boolean
  reducedMotion?: boolean
}) {
  const meta = STAGE_META[district.id]

  return (
    <group name={district.name}>
      <group position={[...district.position]}>
        {district.id === 'learn' && <TempleExterior />}
        {district.id === 'teach' && <ReverseExterior />}
        {district.id === 'practice' && <LabsExterior />}
        {district.id === 'compete' && <BattleExterior reducedMotion={reducedMotion} />}
      </group>

      {/* Clean floating wayfinding pill badge */}
      <WayfindingLabel
        at={[district.position[0], meta.labelY, district.position[2]]}
        name={meta.label}
        badge={meta.num}
        completed={completed}
        width={4.8}
      />
    </group>
  )
}
