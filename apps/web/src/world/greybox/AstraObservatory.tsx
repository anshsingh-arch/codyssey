import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { campus } from '../config/campus'
import { getCampusTextures } from '../config/campusTextures'
import { ASTRA_CENTER } from '../config/storybookPalette'
import { WayfindingLabel } from './Markers'

const OBS = {
  limestone: '#dad2c6',
  plaster: '#ede7dd',
  slatePlum: '#63567d',
  charcoal: '#262b30',
  brass: '#cfa154',
  gold: '#e5b84b',
  copperDome: '#b44852',
  glass: '#ffe3ab',
  warmLight: '#ffdfa8',
} as const

export function AstraObservatory() {
  const textures = useMemo(() => getCampusTextures(), [])

  return (
    <group name="Astra Observatory">
      <group position={[...ASTRA_CENTER]}>
        {/* Stepped textured limestone & veined-marble observatory podium */}
        <mesh position={[0, 0.14, 0]} receiveShadow>
          <cylinderGeometry args={[4.75, 4.95, 0.28, 32]} />
          <meshStandardMaterial map={textures.stucco} color={OBS.limestone} roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.3, 0]} receiveShadow>
          <cylinderGeometry args={[4.45, 4.5, 0.12, 32]} />
          <meshStandardMaterial map={textures.marble} color={OBS.plaster} roughness={0.62} />
        </mesh>
        {/* Inlaid brushed-brass celestial compass ring on terrace apron */}
        <mesh position={[0, 0.372, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[4.28, 4.42, 32]} />
          <meshStandardMaterial color={OBS.brass} roughness={0.3} metalness={0.72} polygonOffset polygonOffsetFactor={-1.5} side={DoubleSide} />
        </mesh>

        {/* Closed 12-Faceted Ribbed Observatory Drum (textured slate-lavender & charcoal pilasters) */}
        <mesh position={[0, 2.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.22, 4.28, 4.28, 24]} />
          <meshStandardMaterial map={textures.stucco} color={OBS.slatePlum} roughness={0.78} />
        </mesh>
        {/* Lower limestone architectural base ring */}
        <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.34, 4.38, 1.05, 24]} />
          <meshStandardMaterial map={textures.stucco} color={OBS.limestone} roughness={0.84} />
        </mesh>

        {/* 12 Exterior Charcoal Steel Pilasters + Recessed Arched Observatory Windows */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2
          const deg = ((a * 180) / Math.PI + 360) % 360
          const rotY = -a + Math.PI / 2
          const isDoorBay = deg > 115 && deg < 155

          return (
            <group key={`obs-bay-${i}`}>
              {/* Structural charcoal pilaster rib */}
              <mesh
                position={[Math.cos(a + Math.PI / 12) * 4.34, 2.46, Math.sin(a + Math.PI / 12) * 4.34]}
                rotation={[0, -(a + Math.PI / 12) + Math.PI / 2, 0]}
                castShadow
              >
                <boxGeometry args={[0.24, 4.3, 0.24]} />
                <meshStandardMaterial color={OBS.charcoal} roughness={0.44} metalness={0.5} />
              </mesh>

              {/* Arched observatory windows on non-door bays */}
              {!isDoorBay && i % 2 === 0 && (
                <group position={[Math.cos(a) * 4.28, 2.75, Math.sin(a) * 4.28]} rotation={[0, rotY, 0]}>
                  <mesh castShadow>
                    <boxGeometry args={[1.16, 1.86, 0.18]} />
                    <meshStandardMaterial color={OBS.charcoal} roughness={0.42} metalness={0.5} />
                  </mesh>
                  <mesh position={[0, 0, 0.05]}>
                    <boxGeometry args={[0.96, 1.64, 0.12]} />
                    <meshStandardMaterial
                      color={OBS.glass}
                      roughness={0.16}
                      metalness={0.14}
                      emissive="#ffc15e"
                      emissiveIntensity={1.25}
                    />
                  </mesh>
                  <mesh position={[0, -0.98, 0.1]}>
                    <boxGeometry args={[1.34, 0.12, 0.26]} />
                    <meshStandardMaterial color={OBS.limestone} roughness={0.8} />
                  </mesh>
                </group>
              )}
            </group>
          )
        })}

        {/* SW Observatory Double Glass-and-Oak Entrance Portal (135°, facing Astra Mentor) */}
        <group position={[-3.06, 0.36, 3.06]} rotation={[0, -Math.PI / 4, 0]}>
          {/* Stone porch surround & canopy */}
          <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.65, 3.3, 0.42]} />
            <meshStandardMaterial color={OBS.charcoal} roughness={0.42} metalness={0.5} />
          </mesh>
          <mesh position={[0, 1.48, 0.18]} castShadow>
            <boxGeometry args={[2.18, 2.78, 0.12]} />
            <meshStandardMaterial map={textures.teak} color="#b27e4c" roughness={0.56} />
          </mesh>
          {[-0.52, 0.52].map((dx) => (
            <mesh key={`obs-door-glass-${dx}`} position={[dx, 1.64, 0.24]}>
              <boxGeometry args={[0.62, 1.75, 0.06]} />
              <meshStandardMaterial
                color={OBS.glass}
                roughness={0.16}
                metalness={0.15}
                emissive="#ffc266"
                emissiveIntensity={1.35}
              />
            </mesh>
          ))}
          {/* Brass porch cornice, warm entrance light strip & porch night light */}
          <pointLight position={[0, 3.1, 1.6]} color="#ffd07c" intensity={10} distance={14} decay={1.65} />
          <mesh position={[0, 3.38, 0.36]} castShadow>
            <boxGeometry args={[3.0, 0.22, 0.85]} />
            <meshStandardMaterial color={OBS.brass} roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 3.24, 0.42]}>
            <boxGeometry args={[1.8, 0.04, 0.14]} />
            <meshStandardMaterial color="#fff8e4" emissive="#ffd170" emissiveIntensity={2.5} />
          </mesh>
        </group>

        {/* Brushed Charcoal & Brass Observatory Dome Rotating Track Cornice */}
        <mesh position={[0, 4.62, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.58, 4.58, 0.36, 32]} />
          <meshStandardMaterial color={OBS.charcoal} roughness={0.42} metalness={0.54} />
        </mesh>
        <mesh position={[0, 4.84, 0]}>
          <cylinderGeometry args={[4.64, 4.64, 0.1, 32]} />
          <meshStandardMaterial color={OBS.brass} roughness={0.28} metalness={0.74} />
        </mesh>

        {/* Metallic Copper-Crimson Planetarium Dome with Recessed Telescope Shutter Slit */}
        <group position={[0, 4.82, 0]}>
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[4.35, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={OBS.copperDome} roughness={0.36} metalness={0.28} />
          </mesh>

          {/* Architectural Telescope Observation Shutter Slit (angled SW toward Plaza) */}
          <group rotation={[0, -Math.PI / 4, 0]}>
            {/* Twin dark-steel shutter rails curving over the dome */}
            {[-0.58, 0.58].map((sx) => (
              <mesh key={`slit-rail-${sx}`} position={[sx, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
                <torusGeometry args={[4.38, 0.12, 8, 28, Math.PI]} />
                <meshStandardMaterial color={OBS.charcoal} roughness={0.38} metalness={0.62} />
              </mesh>
            ))}
            {/* Recessed dark metallic dome slit track */}
            <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[4.32, 0.46, 6, 28, Math.PI]} />
              <meshStandardMaterial color="#1d2229" roughness={0.5} metalness={0.55} />
            </mesh>
            {/* Brass refractor telescope barrel peeking subtly from the observatory shutter */}
            <mesh position={[0, 2.35, 3.55]} rotation={[0.88, 0, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.34, 2.15, 16]} />
              <meshStandardMaterial color={OBS.gold} roughness={0.26} metalness={0.78} />
            </mesh>
            <mesh position={[0, 3.05, 4.38]} rotation={[0.88, 0, 0]}>
              <cylinderGeometry args={[0.21, 0.21, 0.08, 16]} />
              <meshStandardMaterial
                color="#9ce8ff"
                roughness={0.08}
                metalness={0.25}
                emissive="#5fd0ff"
                emissiveIntensity={1.65}
              />
            </mesh>
          </group>
          {/* Sleek brushed-brass astronomical apex finial atop the copper observatory dome */}
          <mesh position={[0, 4.44, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.16, 0.56, 12]} />
            <meshStandardMaterial color={OBS.gold} roughness={0.26} metalness={0.78} />
          </mesh>
          <mesh position={[0, 4.76, 0]}>
            <sphereGeometry args={[0.13, 12, 10]} />
            <meshStandardMaterial color={OBS.gold} emissive="#c48a1e" emissiveIntensity={0.35} roughness={0.24} metalness={0.8} />
          </mesh>
        </group>
      </group>

      {/* Crisp floating wayfinding labels cleanly above dome & mentor */}
      <WayfindingLabel at={[ASTRA_CENTER[0], 10.65, ASTRA_CENTER[2]]} name="Astra Observatory" width={4.6} />
      <WayfindingLabel at={[campus.spawn.mentor[0], 2.25, campus.spawn.mentor[2]]} name="Astra · AI Mentor" width={2.8} />
    </group>
  )
}
