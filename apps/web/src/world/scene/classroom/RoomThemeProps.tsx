import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
} from 'three'
import type { Group, Mesh } from 'three'
import { getCampusTextureAnisotropy, getCampusTextures } from '../../config/campusTextures'
import { palette } from './ClassroomArchitecture'
import type { RoomBoardVariant } from './classroomTextures'

function finalizeRoomSignTexture(canvas: HTMLCanvasElement): CanvasTexture {
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = ClampToEdgeWrapping
  tex.wrapT = ClampToEdgeWrapping
  tex.generateMipmaps = true
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.anisotropy = getCampusTextureAnisotropy()
  tex.needsUpdate = true
  return tex
}

function createOnAirTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#1b1420'
    ctx.fillRect(0, 0, 512, 96)
    ctx.strokeStyle = '#e5b84b'
    ctx.lineWidth = 5
    ctx.strokeRect(4, 4, 504, 88)

    ctx.fillStyle = '#ff5765'
    ctx.beginPath()
    ctx.arc(68, 48, 16, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fff5e6'
    ctx.font = '800 32px Segoe UI, system-ui, sans-serif'
    ctx.fillText('LIVE STUDIO · TEACH SORA', 106, 59)
  }
  return finalizeRoomSignTexture(canvas)
}

function createKanbanTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 420
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#102026'
    ctx.fillRect(0, 0, 640, 420)
    ctx.strokeStyle = '#4ad0dd'
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 628, 408)

    ctx.fillStyle = '#1b353e'
    ctx.fillRect(8, 8, 624, 54)
    ctx.fillStyle = '#f2efe9'
    ctx.font = '700 22px Segoe UI, sans-serif'
    ctx.fillText('LAB 201 · ENGINEERING SPRINT BOARD', 26, 42)

    const cols = [
      { title: 'QUEUE', x: 24, cards: ['#FBC75B', '#E8636F', '#B9A4F0'] },
      { title: 'IN PROGRESS', x: 224, cards: ['#59C7CA', '#FBC75B'] },
      { title: 'VERIFIED', x: 424, cards: ['#6FA35C', '#6FA35C', '#59C7CA'] },
    ] as const

    cols.forEach((col) => {
      ctx.fillStyle = '#162b33'
      ctx.beginPath()
      ctx.roundRect(col.x, 78, 186, 316, 10)
      ctx.fill()

      ctx.fillStyle = '#8adbe0'
      ctx.font = '700 15px Consolas, monospace'
      ctx.fillText(col.title, col.x + 14, 106)

      col.cards.forEach((c, idx) => {
        const cy = 122 + idx * 82
        ctx.fillStyle = '#1f3b44'
        ctx.beginPath()
        ctx.roundRect(col.x + 12, cy, 162, 68, 8)
        ctx.fill()
        ctx.fillStyle = c
        ctx.fillRect(col.x + 12, cy, 8, 68)
        ctx.fillStyle = '#d7e8ec'
        ctx.fillRect(col.x + 30, cy + 16, 118, 9)
        ctx.fillStyle = '#7ba6b0'
        ctx.fillRect(col.x + 30, cy + 36, 86, 7)
      })
    })
  }
  return finalizeRoomSignTexture(canvas)
}

/** Temple Classroom: Floating animated golden algorithm hologram + hanging brass sanctuary lanterns & wall sconces. */
function TempleSanctuaryProps() {
  const textures = useMemo(() => getCampusTextures(), [])
  const coreRef = useRef<Group>(null)
  const ringARef = useRef<Mesh>(null)
  const ringBRef = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (coreRef.current) {
      coreRef.current.position.y = 1.48 + Math.sin(t * 2.1) * 0.08
      coreRef.current.rotation.y = t * 0.72
    }
    if (ringARef.current) {
      ringARef.current.rotation.x = t * 0.85
      ringARef.current.rotation.z = t * 0.45
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.y = -t * 0.75
      ringBRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.6) * 0.2
    }
  })

  return (
    <group name="temple-sanctuary-props">
      {/* Sculpted Walnut & Brass Concept Hologram Pedestal at front-center of stage */}
      <group position={[0.15, 0.28, -9.85]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.56, 0.64, 0.24, 16]} />
          <meshStandardMaterial color={palette.walnut} roughness={0.54} />
        </mesh>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.46, 0.68, 16]} />
          <meshStandardMaterial color={palette.deepTeal} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <cylinderGeometry args={[0.44, 0.44, 0.07, 16]} />
          <meshStandardMaterial color="#e5b84b" emissive="#c28b22" emissiveIntensity={0.45} roughness={0.28} metalness={0.76} />
        </mesh>
        <group ref={coreRef} position={[0, 1.48, 0]}>
          <mesh castShadow>
            <octahedronGeometry args={[0.25, 0]} />
            <meshStandardMaterial
              color="#ffe599"
              emissive="#f6ae3c"
              emissiveIntensity={1.35}
              roughness={0.2}
              metalness={0.65}
            />
          </mesh>
          <mesh ref={ringARef}>
            <torusGeometry args={[0.38, 0.018, 8, 28]} />
            <meshStandardMaterial color="#e5b84b" emissive="#d99a26" emissiveIntensity={0.75} roughness={0.25} metalness={0.8} />
          </mesh>
          <mesh ref={ringBRef}>
            <torusGeometry args={[0.46, 0.014, 8, 28]} />
            <meshStandardMaterial color="#75d4d9" emissive="#4cb8bf" emissiveIntensity={0.8} roughness={0.25} metalness={0.7} />
          </mesh>
        </group>
        <sprite position={[0, 1.48, 0]} scale={[1.45, 1.45, 1]}>
          <spriteMaterial
            map={textures.glowHalo}
            color="#ffd478"
            transparent
            opacity={0.45}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>

      {/* 4 Hanging Brass & Frosted-Glass Sanctuary Pendant Lanterns down the central nave */}
      {[-5.2, -1.2, 2.8, 6.8].map((pz) => (
        <group key={`pendant-${pz}`} position={[0, 4.92, pz]}>
          <mesh position={[0, -0.36, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.72, 8]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, -0.74, 0]}>
            <coneGeometry args={[0.32, 0.14, 12]} />
            <meshStandardMaterial color="#cfa154" roughness={0.3} metalness={0.74} />
          </mesh>
          <mesh position={[0, -0.92, 0]}>
            <cylinderGeometry args={[0.2, 0.16, 0.28, 10]} />
            <meshStandardMaterial
              color="#fff8e3"
              emissive="#ffcf70"
              emissiveIntensity={2.1}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, -1.08, 0]}>
            <cylinderGeometry args={[0.18, 0.06, 0.06, 10]} />
            <meshStandardMaterial color="#cfa154" roughness={0.3} metalness={0.74} />
          </mesh>
          <sprite position={[0, -0.92, 0]} scale={[1.35, 1.35, 1]}>
            <spriteMaterial
              map={textures.glowHalo}
              color="#ffcf75"
              transparent
              opacity={0.42}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      ))}

      {/* Warm Brass Pilaster Sconces along the East Architectural Wall */}
      {[-5, 0, 5].map((sz) => (
        <group key={`temple-sconce-${sz}`} position={[8.62, 2.75, sz]}>
          <mesh>
            <boxGeometry args={[0.08, 0.42, 0.14]} />
            <meshStandardMaterial color="#cfa154" roughness={0.3} metalness={0.72} />
          </mesh>
          <mesh position={[-0.07, 0.04, 0]}>
            <cylinderGeometry args={[0.075, 0.06, 0.24, 10]} />
            <meshStandardMaterial color="#fff8e0" emissive="#ffd170" emissiveIntensity={2.2} />
          </mesh>
        </group>
      ))}

      {/* Colored Chalk Sticks, Brass Bell, Open Lecture Book & Brass Hourglass on Stage */}
      {(['#fff8eb', '#FBC75B', '#E8636F', '#78d4d9'] as const).map((col, idx) => (
        <mesh key={`chalk-${idx}`} position={[-1.4 + idx * 0.24, 1.11, -10.82]} rotation={[0, 0.2, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.12, 8]} />
          <meshStandardMaterial color={col} roughness={0.85} />
        </mesh>
      ))}
      {/* Open Hardcover CS Tome & Brass Hourglass on Sensei's Desk */}
      <group position={[-2.38, 1.05, -8.82]} rotation-y={-0.16}>
        <mesh position={[-0.1, 0.016, 0]} rotation={[0, 0, 0.08]} castShadow>
          <boxGeometry args={[0.2, 0.024, 0.26]} />
          <meshStandardMaterial color="#fff8ea" roughness={0.8} />
        </mesh>
        <mesh position={[0.1, 0.016, 0]} rotation={[0, 0, -0.08]} castShadow>
          <boxGeometry args={[0.2, 0.024, 0.26]} />
          <meshStandardMaterial color="#fff8ea" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <boxGeometry args={[0.43, 0.012, 0.28]} />
          <meshStandardMaterial color="#8c2d2d" roughness={0.68} />
        </mesh>
        {/* Brass Hourglass Timer */}
        <group position={[0.36, 0, -0.14]}>
          <mesh position={[0, 0.01, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.02, 12]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.02, 12]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.055, 0]}>
            <coneGeometry args={[0.042, 0.075, 10]} />
            <meshStandardMaterial color="#ffdf9e" transparent opacity={0.75} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.125, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.042, 0.075, 10]} />
            <meshStandardMaterial color="#ffdf9e" transparent opacity={0.75} roughness={0.15} />
          </mesh>
        </group>
      </group>
      {/* Decorative Brass Sanctuary Urn & Coat Rail beside East Front Bay */}
      <group position={[8.35, 0.08, -7.5]}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.18, 0.68, 14]} />
          <meshStandardMaterial color="#284d50" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.26, 0.25, 0.06, 14]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.76} />
        </mesh>
      </group>
    </group>
  )
}

/** Reverse Classroom: ON AIR Teaching Studio banner, dual key-light softbox tripods, studio microphone & sconces. */
function ReverseStudioProps() {
  const onAirTex = useMemo(() => createOnAirTexture(), [])
  const textures = useMemo(() => getCampusTextures(), [])

  useEffect(() => () => {
    onAirTex.dispose()
  }, [onAirTex])

  return (
    <group name="reverse-studio-props">
      {/* Illuminated LIVE STUDIO · TEACH SORA Indicator Sign cleanly centered above Smartboard */}
      <group position={[0, 4.46, -10.95]}>
        <mesh castShadow>
          <boxGeometry args={[2.75, 0.52, 0.1]} />
          <meshStandardMaterial color="#1d1824" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[2.62, 0.44]} />
          <meshStandardMaterial
            map={onAirTex}
            emissive="#3b1d30"
            emissiveMap={onAirTex}
            emissiveIntensity={0.85}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Twin Studio Softbox Key-Lights on Charcoal Tripods flanking the Teaching Stage */}
      {([-4.85, 4.85] as const).map((sx) => (
        <group key={`softbox-${sx}`} position={[sx, 0.28, -9.85]} rotation-y={sx < 0 ? 0.48 : -0.48}>
          {/* 3-leg studio tripod */}
          {[0, 2.09, 4.18].map((a) => (
            <mesh key={`leg-${a}`} position={[Math.cos(a) * 0.24, 0.34, Math.sin(a) * 0.24]} rotation={[Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]}>
              <cylinderGeometry args={[0.018, 0.022, 0.78, 6]} />
              <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.62} />
            </mesh>
          ))}
          <mesh position={[0, 1.35, 0]} castShadow>
            <cylinderGeometry args={[0.024, 0.03, 1.85, 10]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.65} />
          </mesh>
          {/* Diffused glowing softbox housing */}
          <group position={[0, 2.34, 0]} rotation={[0.18, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.74, 0.56, 0.26]} />
              <meshStandardMaterial color="#23252b" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0, 0.135]}>
              <planeGeometry args={[0.66, 0.48]} />
              <meshStandardMaterial color="#fff9ee" emissive="#ffe8be" emissiveIntensity={1.9} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Studio Presenter Gooseneck Microphone on Stage Right Podium */}
      <group position={[2.68, 1.4, -8.32]}>
        <mesh position={[0, 0.14, 0.03]} rotation={[-0.25, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.014, 0.3, 8]} />
          <meshStandardMaterial color="#1f2228" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.28, 0.08]}>
          <sphereGeometry args={[0.042, 10, 8]} />
          <meshStandardMaterial color="#2f3540" roughness={0.55} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.28, 0.08]}>
          <torusGeometry args={[0.044, 0.008, 6, 14]} />
          <meshStandardMaterial color="#b9a4f0" emissive="#9b7de8" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* 3D Broadcast Studio Camera on Tripod aimed at the Reverse Classroom Presenter Stage */}
      <group position={[-2.65, 0.08, -5.6]} rotation-y={0.42}>
        {[0, 2.09, 4.18].map((a) => (
          <mesh key={`cam-leg-${a}`} position={[Math.cos(a) * 0.22, 0.44, Math.sin(a) * 0.22]} rotation={[Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28]}>
            <cylinderGeometry args={[0.016, 0.02, 0.96, 6]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.42} metalness={0.62} />
          </mesh>
        ))}
        <mesh position={[0, 1.08, 0]} castShadow>
          <cylinderGeometry args={[0.024, 0.028, 0.48, 8]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.65} />
        </mesh>
        {/* Cinema camera body, lens barrel & glowing red ON-AIR tally LED */}
        <mesh position={[0, 1.38, 0]} castShadow>
          <boxGeometry args={[0.24, 0.2, 0.36]} />
          <meshStandardMaterial color="#1f232b" roughness={0.42} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.38, -0.25]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.065, 0.18, 14]} />
          <meshStandardMaterial color="#2a3038" roughness={0.35} metalness={0.68} />
        </mesh>
        <mesh position={[0, 1.5, -0.14]}>
          <sphereGeometry args={[0.026, 8, 6]} />
          <meshBasicMaterial color="#ff4757" />
        </mesh>
      </group>

      {/* Colorful Brainstorming Sticky-Note Cluster pinned to East Acoustic Panel */}
      <group position={[8.72, 2.55, -7.5]} rotation-y={-Math.PI / 2}>
        {([
          [-0.65, 0.35, '#FBC75B'], [-0.28, 0.42, '#FF8C94'], [0.12, 0.32, '#B9A4F0'], [0.54, 0.38, '#7BE4D8'],
          [-0.58, -0.05, '#7BE4D8'], [-0.18, -0.12, '#FBC75B'], [0.24, -0.04, '#FF8C94'], [0.62, -0.1, '#FBC75B'],
        ] as const).map(([nx, ny, col], idx) => (
          <mesh key={`wall-note-${idx}`} position={[nx, ny, 0.02]} rotation-z={(idx % 2 === 0 ? 1 : -1) * 0.06}>
            <boxGeometry args={[0.28, 0.28, 0.012]} />
            <meshStandardMaterial color={col} roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* Warm Studio Pendant Rings & Wall Accent Sconces */}
      {[-4.2, 1.2, 6.2].map((pz) => (
        <group key={`studio-ring-${pz}`} position={[0, 4.66, pz]}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.58, 0.032, 8, 28]} />
            <meshStandardMaterial color="#cfa154" roughness={0.28} metalness={0.72} />
          </mesh>
          <mesh position={[0, -0.025, 0]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.56, 0.022, 8, 28]} />
            <meshStandardMaterial color="#fff7e6" emissive="#ffdf9e" emissiveIntensity={1.8} />
          </mesh>
          <sprite position={[0, -0.05, 0]} scale={[1.6, 1.6, 1]}>
            <spriteMaterial
              map={textures.glowHalo}
              color="#e6d6ff"
              transparent
              opacity={0.32}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </sprite>
        </group>
      ))}
    </group>
  )
}

/** Coding Labs: Animated 42U server racks with blinking status LEDs, Kanban sprint glass board, espresso bar & oscilloscope. */
function CodingLabsProps() {
  const kanbanTex = useMemo(() => createKanbanTexture(), [])
  const ledGroupRef = useRef<Group>(null)

  useEffect(() => () => {
    kanbanTex.dispose()
  }, [kanbanTex])

  useFrame(({ clock }) => {
    if (!ledGroupRef.current) return
    const t = clock.elapsedTime
    ledGroupRef.current.children.forEach((child, idx) => {
      const pulse = 0.45 + 0.55 * Math.sin(t * (2.6 + (idx % 4) * 1.1) + idx * 1.4)
      child.scale.setScalar(0.85 + pulse * 0.35)
    })
  })

  return (
    <group name="coding-labs-props">
      {/* Dual 42U Glass-Front Server Rack Cabinets flanking the front corners */}
      {([-6.7, 6.7] as const).map((rx, rIdx) => (
        <group key={`server-rack-${rx}`} position={[rx, 0.08, -10.45]}>
          {/* Matte obsidian steel rack enclosure */}
          <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.65, 2.5, 0.62]} />
            <meshStandardMaterial color="#1b2228" roughness={0.42} metalness={0.58} />
          </mesh>
          {/* Cyan-teal top chassis bezel */}
          <mesh position={[0, 2.53, 0]}>
            <boxGeometry args={[1.7, 0.06, 0.66]} />
            <meshStandardMaterial color="#36757d" roughness={0.35} metalness={0.5} />
          </mesh>
          {/* 7 Rack Blade Units with brushed vents */}
          {[0.35, 0.68, 1.01, 1.34, 1.67, 2.0, 2.28].map((by, bIdx) => (
            <group key={`blade-${bIdx}`} position={[0, by, 0.315]}>
              <mesh>
                <boxGeometry args={[1.42, 0.24, 0.025]} />
                <meshStandardMaterial color="#27323b" roughness={0.45} metalness={0.5} />
              </mesh>
              {/* Luminous horizontal telemetry bar */}
              <mesh position={[-0.25, 0, 0.018]}>
                <boxGeometry args={[0.72, 0.045, 0.01]} />
                <meshStandardMaterial
                  color={bIdx % 3 === 0 ? '#59c7ca' : bIdx % 3 === 1 ? '#6fa35c' : '#fbc75b'}
                  emissive={bIdx % 3 === 0 ? '#59c7ca' : bIdx % 3 === 1 ? '#6fa35c' : '#fbc75b'}
                  emissiveIntensity={1.45}
                />
              </mesh>
            </group>
          ))}
          {/* Subtle tinted glass rack door sheen */}
          <mesh position={[0, 1.25, 0.34]}>
            <boxGeometry args={[1.52, 2.34, 0.02]} />
            <meshStandardMaterial color="#59c7ca" transparent opacity={0.1} roughness={0.1} metalness={0.3} />
          </mesh>
          {/* Vertical steel cable conduit running to ceiling */}
          <mesh position={[rIdx === 0 ? -0.6 : 0.6, 3.65, -0.1]}>
            <cylinderGeometry args={[0.055, 0.055, 2.4, 8]} />
            <meshStandardMaterial color="#2c3640" roughness={0.45} metalness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Animated blinking server status LEDs across both racks */}
      <group ref={ledGroupRef}>
        {[-6.7, 6.7].flatMap((rx) =>
          [0.35, 0.68, 1.01, 1.34, 1.67, 2.0, 2.28].map((by, idx) => (
            <mesh key={`led-${rx}-${by}`} position={[rx + 0.48, 0.08 + by, -10.1]}>
              <sphereGeometry args={[0.032, 6, 6]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#5cf0ff' : '#7dff9e'} />
            </mesh>
          )),
        )}
      </group>

      {/* Glowing Kanban Sprint & Engineering Glass Board cleanly framed inside the East z = -2.5 architectural bay */}
      <group position={[8.71, 2.72, -2.5]} rotation-y={-Math.PI / 2}>
        <mesh castShadow>
          <boxGeometry args={[3.2, 2.08, 0.08]} />
          <meshStandardMaterial color="#212830" roughness={0.38} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[3.04, 1.92]} />
          <meshStandardMaterial
            map={kanbanTex}
            emissive="#122c33"
            emissiveMap={kanbanTex}
            emissiveIntensity={0.78}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Hardware Oscilloscope & Prototyping Module on Instructor Workbench */}
      <group position={[-2.25, 1.06, -9.02]} rotation-y={-0.18}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[0.42, 0.28, 0.24]} />
          <meshStandardMaterial color="#262f38" roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[-0.06, 0.15, 0.125]}>
          <planeGeometry args={[0.24, 0.16]} />
          <meshStandardMaterial color="#42f5b3" emissive="#22c78a" emissiveIntensity={1.2} />
        </mesh>
        {/* Rotary encoder dials */}
        {[0.12, 0.18].map((dy) => (
          <mesh key={`dial-${dy}`} position={[0.13, dy, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.025, 10]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.7} />
          </mesh>
        ))}
      </group>

      {/* Rear Lab Espresso & Fuel Coffee Bar Counter (x = -6.4, z = 10.65) */}
      <group position={[-6.4, 0.08, 10.65]} rotation-y={Math.PI}>
        {/* Counter credenza */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.96, 0.58]} />
          <meshStandardMaterial color="#26313a" roughness={0.52} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow>
          <boxGeometry args={[2.28, 0.06, 0.64]} />
          <meshStandardMaterial color={palette.warmWood} roughness={0.48} />
        </mesh>
        {/* Sleek stainless espresso machine */}
        <mesh position={[-0.48, 1.24, 0]} castShadow>
          <boxGeometry args={[0.52, 0.46, 0.36]} />
          <meshStandardMaterial color="#c9d0d6" roughness={0.28} metalness={0.78} />
        </mesh>
        <mesh position={[-0.48, 1.38, 0.185]}>
          <boxGeometry args={[0.36, 0.08, 0.02]} />
          <meshStandardMaterial color="#1f252c" roughness={0.4} />
        </mesh>
        <mesh position={[-0.36, 1.38, 0.2]}>
          <sphereGeometry args={[0.02, 8, 6]} />
          <meshBasicMaterial color="#6ff7a8" />
        </mesh>
        {/* Stacked colorful Codyssey ceramic mugs */}
        {([
          [0.12, 1.08, '#FBC75B'],
          [0.32, 1.08, '#E8636F'],
          [0.52, 1.08, '#59C7CA'],
        ] as const).map(([mx, my, col]) => (
          <mesh key={`mug-${mx}`} position={[mx, my, 0.06]} castShadow>
            <cylinderGeometry args={[0.055, 0.05, 0.13, 12]} />
            <meshStandardMaterial color={col} roughness={0.42} />
          </mesh>
        ))}
      </group>

      {/* Overhead Industrial Steel Cable Trays & Glowing Cyan Fiber-Optic Conduit Lines */}
      {[-6.7, 6.7].map((cx) => (
        <group key={`tray-${cx}`} position={[cx, 4.78, -5.2]}>
          <mesh>
            <boxGeometry args={[0.36, 0.05, 10.6]} />
            <meshStandardMaterial color="#27323c" roughness={0.45} metalness={0.62} />
          </mesh>
          <mesh position={[0, -0.03, 0]}>
            <boxGeometry args={[0.06, 0.02, 10.4]} />
            <meshStandardMaterial color="#6cf2ff" emissive="#48d1dc" emissiveIntensity={1.5} />
          </mesh>
        </group>
      ))}

      {/* Desktop 3D Printer & Hardware Prototyping Rig atop Rear-Right Lab Bench */}
      <group position={[6.4, 0.08, 10.65]} rotation-y={Math.PI}>
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.96, 0.58]} />
          <meshStandardMaterial color="#232f38" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow>
          <boxGeometry args={[2.28, 0.06, 0.64]} />
          <meshStandardMaterial color={palette.warmWood} roughness={0.48} />
        </mesh>
        {/* Enclosed Desktop 3D Printer Frame with Glowing Cyan Print Bed */}
        <group position={[-0.45, 1.01, 0]}>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[0.56, 0.08, 0.48]} />
            <meshStandardMaterial color="#1d242c" roughness={0.42} metalness={0.55} />
          </mesh>
          {[-0.24, 0.24].map((px) => (
            <mesh key={`pr-post-${px}`} position={[px, 0.34, 0]}>
              <boxGeometry args={[0.045, 0.56, 0.045]} />
              <meshStandardMaterial color="#36757d" roughness={0.38} metalness={0.58} />
            </mesh>
          ))}
          <mesh position={[0, 0.62, 0]}>
            <boxGeometry args={[0.54, 0.045, 0.06]} />
            <meshStandardMaterial color="#1d242c" roughness={0.4} metalness={0.58} />
          </mesh>
          {/* Glowing Heated Print Bed & Printed Prototype Cube */}
          <mesh position={[0, 0.09, 0]}>
            <boxGeometry args={[0.36, 0.02, 0.32]} />
            <meshStandardMaterial color="#6cf2ff" emissive="#48d1dc" emissiveIntensity={1.45} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial color="#FBC75B" roughness={0.35} />
          </mesh>
        </group>
        {/* Filament Spool & Component Organizer Bins */}
        <mesh position={[0.42, 1.15, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} />
          <meshStandardMaterial color="#E8636F" roughness={0.5} />
        </mesh>
        <mesh position={[0.72, 1.09, 0.04]} castShadow>
          <boxGeometry args={[0.32, 0.16, 0.26]} />
          <meshStandardMaterial color="#36757d" roughness={0.55} />
        </mesh>
      </group>
    </group>
  )
}

export function RoomThemeProps({ variant }: { variant: RoomBoardVariant }) {
  if (variant === 'learn') return <TempleSanctuaryProps />
  if (variant === 'teach') return <ReverseStudioProps />
  if (variant === 'practice') return <CodingLabsProps />
  return null
}
