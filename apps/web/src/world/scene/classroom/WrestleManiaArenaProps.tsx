import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  CanvasTexture,
  ClampToEdgeWrapping,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  SRGBColorSpace,
} from 'three'
import type { Group } from 'three'
import { getCampusTextureAnisotropy } from '../../config/campusTextures'
import { palette } from './ClassroomArchitecture'

function finalizeArenaTexture(canvas: HTMLCanvasElement): CanvasTexture {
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

function createLeaderboardTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 680
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 680)
    bg.addColorStop(0, '#18141c')
    bg.addColorStop(1, '#11181e')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 680)

    ctx.strokeStyle = '#e5b84b'
    ctx.lineWidth = 6
    ctx.strokeRect(10, 10, 492, 660)

    ctx.fillStyle = '#8c2323'
    ctx.fillRect(16, 16, 480, 96)
    ctx.fillStyle = '#e5b84b'
    ctx.fillRect(16, 110, 480, 4)

    ctx.fillStyle = '#fff5d6'
    ctx.font = '800 24px Segoe UI, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('WRESTLEMANIA CODING', 256, 52)
    ctx.fillStyle = '#f5d278'
    ctx.font = '700 16px Segoe UI, system-ui, sans-serif'
    ctx.fillText("PREVIOUS WEEK'S CHAMPIONS", 256, 86)

    const champions = [
      { rank: '1', name: 'LENA V.', title: 'WEEKLY CHAMPION · GOLD BELT', score: '2,480 XP', gold: true },
      { rank: '2', name: 'ARJUN K.', title: 'SPEED DEBUGGER', score: '2,310 XP', gold: false },
      { rank: '3', name: 'MAYA R.', title: 'DSA TITAN', score: '2,190 XP', gold: false },
      { rank: '4', name: 'KAI T.', title: 'CLEAN ARCHITECTURE', score: '2,045 XP', gold: false },
      { rank: '5', name: 'ZARA M.', title: 'ZERO-BUG STREAK', score: '1,920 XP', gold: false },
    ]

    champions.forEach((entry, idx) => {
      const y = 142 + idx * 96
      ctx.fillStyle = entry.gold ? '#352916' : '#1b242c'
      ctx.strokeStyle = entry.gold ? '#e5b84b' : '#394854'
      ctx.lineWidth = entry.gold ? 2.5 : 1.5
      ctx.beginPath()
      ctx.roundRect(28, y, 456, 78, 10)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = entry.gold ? '#e5b84b' : '#35434f'
      ctx.beginPath()
      ctx.roundRect(44, y + 17, 44, 44, 8)
      ctx.fill()
      ctx.fillStyle = entry.gold ? '#1a140c' : '#e6e1d6'
      ctx.font = '800 20px Segoe UI, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`#${entry.rank}`, 66, y + 46)

      ctx.textAlign = 'left'
      ctx.fillStyle = entry.gold ? '#ffe494' : '#f2efe9'
      ctx.font = '700 20px Segoe UI, sans-serif'
      ctx.fillText(entry.name, 104, y + 36)
      ctx.fillStyle = entry.gold ? '#dfb761' : '#8ea2ad'
      ctx.font = '600 13px Segoe UI, sans-serif'
      ctx.fillText(entry.title, 104, y + 58)

      ctx.textAlign = 'right'
      ctx.fillStyle = entry.gold ? '#ffe494' : '#59c7ca'
      ctx.font = '700 18px Consolas, monospace'
      ctx.fillText(entry.score, 466, y + 46)
    })

    ctx.textAlign = 'center'
    ctx.fillStyle = '#9db0b8'
    ctx.font = '600 14px Segoe UI, sans-serif'
    ctx.fillText('NEXT TITLE MATCH STARTS TONIGHT · ENTER THE RING', 256, 646)
  }
  return finalizeArenaTexture(canvas)
}

function createWrestleBannerTexture(headline: string, subline: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 192
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 640, 192)
    grad.addColorStop(0, '#2b0d12')
    grad.addColorStop(0.5, '#6b1822')
    grad.addColorStop(1, '#2b0d12')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 640, 192)

    ctx.strokeStyle = '#e5b84b'
    ctx.lineWidth = 6
    ctx.strokeRect(6, 6, 628, 180)

    ctx.fillStyle = '#ffe28a'
    ctx.font = '900 38px Segoe UI, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(headline, 320, 88)

    ctx.fillStyle = '#f4ede0'
    ctx.font = '700 20px Segoe UI, system-ui, sans-serif'
    ctx.fillText(subline, 320, 138)
  }
  return finalizeArenaTexture(canvas)
}

/** Sculpted 3D Golden Championship Belt displayed on a crimson velvet showcase pedestal. */
function ChampionshipBeltPedestal() {
  const beltRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (!beltRef.current) return
    beltRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.9) * 0.28
  })

  return (
    <group name="Championship Belt Showcase" position={[-2.9, 0.28, -8.9]}>
      {/* Obsidian stepped trophy pedestal */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.24, 0.92]} />
        <meshStandardMaterial color="#1a1f26" roughness={0.42} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.78, 0.72]} />
        <meshStandardMaterial color="#232830" roughness={0.44} metalness={0.45} />
      </mesh>
      {/* Brushed-gold plinth trim & crimson velvet display cushion */}
      <mesh position={[0, 1.03, 0]}>
        <boxGeometry args={[1.34, 0.05, 0.78]} />
        <meshStandardMaterial color="#e5b84b" roughness={0.26} metalness={0.78} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[1.1, 0.09, 0.56]} />
        <meshStandardMaterial color="#8c1f24" roughness={0.86} />
      </mesh>

      {/* Sculpted Golden Championship Belt */}
      <group ref={beltRef} position={[0, 1.48, 0]}>
        {/* Curved dark leather belt strap */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.16, 20, 1, true, -Math.PI * 0.65, Math.PI * 1.3]} />
          <meshStandardMaterial color="#191618" roughness={0.55} side={DoubleSide} />
        </mesh>
        {/* Main octagonal gold championship centerpiece plate */}
        <mesh position={[0, 0, 0.39]} castShadow>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 8]} />
          <meshStandardMaterial color="#ffd966" emissive="#c48a1e" emissiveIntensity={0.55} roughness={0.2} metalness={0.85} />
        </mesh>
        {/* Crimson centerpiece jewel */}
        <mesh position={[0, 0, 0.415]}>
          <octahedronGeometry args={[0.06, 0]} />
          <meshStandardMaterial color="#ff4757" emissive="#c8303f" emissiveIntensity={0.95} roughness={0.18} />
        </mesh>
        {/* Twin gold side plates */}
        {[-0.28, 0.28].map((sx) => (
          <mesh key={`side-plate-${sx}`} position={[sx, 0, 0.28]} rotation-y={sx > 0 ? 0.68 : -0.68}>
            <boxGeometry args={[0.16, 0.13, 0.03]} />
            <meshStandardMaterial color="#e5b84b" emissive="#a87314" emissiveIntensity={0.35} roughness={0.24} metalness={0.82} />
          </mesh>
        ))}
      </group>

      {/* Glass display showcase corner gold posts */}
      {([-0.58, 0.58] as const).flatMap((gx) =>
        ([-0.3, 0.3] as const).map((gz) => (
          <mesh key={`case-post-${gx}-${gz}`} position={[gx, 1.48, gz]}>
            <cylinderGeometry args={[0.015, 0.015, 0.84, 8]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.76} />
          </mesh>
        )),
      )}
      {/* Dedicated warm spotlight highlighting the 3D Golden Championship Belt trophy */}
      <pointLight position={[0, 2.4, 0.55]} color="#ffe08a" intensity={6.5} distance={6} decay={2} />
      <mesh position={[0, 1.9, 0]}>
        <boxGeometry args={[1.22, 0.04, 0.66]} />
        <meshStandardMaterial color="#1c2128" roughness={0.4} metalness={0.55} />
      </mesh>
    </group>
  )
}

export function WrestleManiaArenaProps() {
  const leaderboardTex = useMemo(() => createLeaderboardTexture(), [])
  const jumbotronTex = useMemo(
    () => createWrestleBannerTexture('WRESTLEMANIA CODING', 'MAIN EVENT · CODE FOR THE CHAMPIONSHIP BELT'),
    [],
  )
  const promoTex = useMemo(
    () => createWrestleBannerTexture('ROAD TO WRESTLEMANIA', 'BEAT THE CLOCK · DEFEAT THE BUGS'),
    [],
  )

  useEffect(() => () => {
    leaderboardTex.dispose()
    jumbotronTex.dispose()
    promoTex.dispose()
  }, [leaderboardTex, jumbotronTex, promoTex])

  return (
    <group name="wrestlemania-arena-props">
      {/* Overhead 4-Sided WrestleMania Coding Jumbotron with Gold Steel Rigging */}
      <group position={[0, 4.18, 0.5]}>
        {/* Steel suspension cables up to open pergola beam */}
        {([-1.8, 1.8] as const).flatMap((cx) =>
          ([-0.8, 0.8] as const).map((cz) => (
            <mesh key={`cable-${cx}-${cz}`} position={[cx, 0.72, cz]}>
              <cylinderGeometry args={[0.028, 0.028, 0.75, 8]} />
              <meshStandardMaterial color="#e5b84b" roughness={0.3} metalness={0.75} />
            </mesh>
          )),
        )}
        <mesh castShadow>
          <boxGeometry args={[4.4, 1.38, 2.4]} />
          <meshStandardMaterial color="#181c24" roughness={0.38} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[4.52, 0.08, 2.52]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.26} metalness={0.78} />
        </mesh>
        <mesh position={[0, -0.72, 0]}>
          <boxGeometry args={[4.52, 0.08, 2.52]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.26} metalness={0.78} />
        </mesh>
        {/* All 4 Glowing Jumbotron Screens (Front, Back, Left, Right) */}
        <mesh position={[0, 0, 1.21]}>
          <planeGeometry args={[4.15, 1.15]} />
          <meshStandardMaterial map={jumbotronTex} emissive="#3d1418" emissiveMap={jumbotronTex} emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[0, 0, -1.21]} rotation-y={Math.PI}>
          <planeGeometry args={[4.15, 1.15]} />
          <meshStandardMaterial map={jumbotronTex} emissive="#3d1418" emissiveMap={jumbotronTex} emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[2.21, 0, 0]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[2.16, 1.15]} />
          <meshStandardMaterial map={promoTex} emissive="#3d1418" emissiveMap={promoTex} emissiveIntensity={0.82} />
        </mesh>
        <mesh position={[-2.21, 0, 0]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[2.16, 1.15]} />
          <meshStandardMaterial map={promoTex} emissive="#3d1418" emissiveMap={promoTex} emissiveIntensity={0.82} />
        </mesh>
      </group>

      {/* 4 Blazing Interior Corner Stadium Floodlight Banks aimed into the Championship Ring */}
      {([
        [-8.1, -9.8, 0.72],
        [8.1, -9.8, -0.72],
        [-8.1, 9.8, 2.42],
        [8.1, 9.8, -2.42],
      ] as const).map(([fx, fz, rotY], idx) => (
        <group key={`arena-flood-${idx}`} position={[fx, 4.78, fz]} rotation-y={rotY}>
          <mesh rotation={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[1.45, 0.44, 0.22]} />
            <meshStandardMaterial color={palette.charcoal} roughness={0.38} metalness={0.6} />
          </mesh>
          <mesh position={[0, -0.02, 0.12]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[1.24, 0.3, 0.05]} />
            <meshStandardMaterial color="#fffdf5" emissive="#ffefb5" emissiveIntensity={3.0} />
          </mesh>
        </group>
      ))}

      {/* Sculpted 3D Golden Championship Belt Display Showcase on Stage Left */}
      <ChampionshipBeltPedestal />

      {/* Twin Vertical Golden Stadium Light Columns flanking the Main Event Stage */}
      {([-4.65, 4.65] as const).map((lx) => (
        <group key={`stage-col-${lx}`} position={[lx, 0.28, -10.62]}>
          <mesh position={[0, 1.95, 0]} castShadow>
            <boxGeometry args={[0.24, 3.9, 0.24]} />
            <meshStandardMaterial color="#1b2028" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0, 1.95, 0.128]}>
            <boxGeometry args={[0.1, 3.6, 0.02]} />
            <meshStandardMaterial color="#fff2ba" emissive="#ffd166" emissiveIntensity={2.2} />
          </mesh>
          <mesh position={[0, 3.92, 0]}>
            <boxGeometry args={[0.3, 0.08, 0.3]} />
            <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Glowing Broadcast Commentator Twin Monitors atop the Stage-Right Arena Podium */}
      <group position={[2.9, 1.42, -8.35]}>
        {[-0.22, 0.22].map((mx) => (
          <mesh key={`comm-mon-${mx}`} position={[mx, 0.12, -0.14]} rotation={[0.12, mx > 0 ? -0.18 : 0.18, 0]}>
            <boxGeometry args={[0.32, 0.22, 0.022]} />
            <meshStandardMaterial color="#1f252e" emissive="#e5b84b" emissiveIntensity={0.42} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Center Coding Ring Corner Turnbuckles & Tensioned Ropes (open aisle along x = 0 so walking stays unobstructed) */}
      {[-2.95, 2.95].map((rx) => (
        <group key={`ring-side-${rx}`}>
          {[-2.0, 3.0].map((rz) => (
            <group key={`post-${rz}`} position={[rx, 0.08, rz]}>
              <mesh position={[0, 0.68, 0]} castShadow>
                <cylinderGeometry args={[0.095, 0.115, 1.36, 14]} />
                <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.76} />
              </mesh>
              <mesh position={[0, 1.4, 0]}>
                <sphereGeometry args={[0.13, 12, 12]} />
                <meshStandardMaterial color="#c8303f" emissive="#7d1520" emissiveIntensity={0.4} roughness={0.32} />
              </mesh>
            </group>
          ))}
          {[0.52, 0.86, 1.2].map((ry, idx) => (
            <mesh key={`rope-${ry}`} position={[rx, 0.08 + ry, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 5.0, 10]} />
              <meshStandardMaterial
                color={idx === 1 ? '#e5b84b' : '#c8303f'}
                emissive={idx === 1 ? '#8a6214' : '#66121a'}
                emissiveIntensity={0.62}
                roughness={0.36}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Weekly Champions Leaderboard Pedestal */}
      <group position={[3.35, 0.08, -4.2]} rotation-y={-0.38}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.15, 0.24, 0.56]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.45} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[2.08, 0.04, 0.5]} />
          <meshStandardMaterial color="#e5b84b" roughness={0.28} metalness={0.78} />
        </mesh>
        <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.98, 2.58, 0.16]} />
          <meshStandardMaterial color={palette.charcoal} roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.55, 0.086]}>
          <planeGeometry args={[1.84, 2.44]} />
          <meshStandardMaterial
            map={leaderboardTex}
            emissive="#1c1824"
            emissiveMap={leaderboardTex}
            emissiveIntensity={0.75}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* WrestleMania Promo Banner above Rear Entrance */}
      <mesh position={[0, 3.85, 11.08]} rotation-y={Math.PI}>
        <planeGeometry args={[5.4, 1.4]} />
        <meshStandardMaterial map={promoTex} emissive="#2b0d12" emissiveMap={promoTex} emissiveIntensity={0.6} />
      </mesh>

      {/* Dramatic Championship Gold & Crimson Arena Spotlights */}
      <pointLight color="#ffd370" intensity={10} distance={15} decay={1.8} position={[0, 4.3, 0.5]} />
      <pointLight color="#ff5e5e" intensity={5.5} distance={13} decay={1.8} position={[3.35, 3.2, -3.5]} />
    </group>
  )
}
