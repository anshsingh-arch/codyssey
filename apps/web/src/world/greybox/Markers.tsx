import { Billboard } from '@react-three/drei'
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
import type { Mesh } from 'three'
import { getCampusTextureAnisotropy } from '../config/campusTextures'
import { PAL } from '../config/storybookPalette'
import type { Point3 } from '../config/types'

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawMiniCodysseyLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save()
  ctx.translate(cx - 32 * scale, cy - 36 * scale)
  ctx.scale(scale, scale)

  // Left main espresso orb
  ctx.beginPath()
  ctx.arc(26, 36, 22, 0, Math.PI * 2)
  ctx.fillStyle = PAL.ink
  ctx.fill()

  // Right golden amber orb
  ctx.beginPath()
  ctx.arc(46, 32, 15, 0, Math.PI * 2)
  ctx.fillStyle = PAL.gold
  ctx.fill()

  // Clipped coral overlap intersection
  ctx.save()
  ctx.beginPath()
  ctx.arc(26, 36, 22, 0, Math.PI * 2)
  ctx.clip()
  ctx.beginPath()
  ctx.arc(46, 32, 15, 0, Math.PI * 2)
  ctx.fillStyle = PAL.coral
  ctx.fill()
  ctx.restore()

  ctx.restore()
}

export function WayfindingLabel({
  at,
  name,
  badge,
  completed = false,
  width = 4.6,
}: {
  at: Point3
  name: string
  accent?: string
  badge?: string | number | 'codyssey'
  completed?: boolean
  width?: number
}) {
  const texture = useMemo(() => {
    const image = document.createElement('canvas')
    // 2x HiDPI resolution eliminates jagged edges & blurry text when viewing labels up close
    image.width = 880
    image.height = 192
    const ctx = image.getContext('2d')
    if (ctx) {
      ctx.scale(2, 2)
      ctx.clearRect(0, 0, 440, 96)

      // Neo-brutalist pill drop shadow + white pill body with crisp #1d1412 ink outline
      drawRoundedRect(ctx, 10, 14, 420, 72, 36)
      ctx.fillStyle = PAL.ink
      ctx.fill()

      drawRoundedRect(ctx, 10, 8, 420, 72, 36)
      ctx.fillStyle = '#FFFFFF'
      ctx.fill()
      ctx.strokeStyle = PAL.ink
      ctx.lineWidth = 6
      ctx.stroke()

      let textCenterX = 220
      if (badge === 'codyssey') {
        drawMiniCodysseyLogo(ctx, 54, 44, 0.72)
        textCenterX = 248
      } else if (badge !== undefined && badge !== '') {
        const cx = 50
        const cy = 44
        ctx.beginPath()
        ctx.arc(cx, cy, 22, 0, Math.PI * 2)
        ctx.fillStyle = completed ? PAL.greenDone : PAL.ink
        ctx.fill()

        ctx.fillStyle = completed ? '#FFFFFF' : PAL.goldBright
        ctx.font = '700 26px "Bricolage Grotesque", "Space Grotesk", "Segoe UI", sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(completed && typeof badge === 'number' ? '✓' : String(badge), cx, cy + 1)
        textCenterX = 244
      }

      ctx.fillStyle = PAL.ink
      ctx.font = '700 32px "Bricolage Grotesque", "Space Grotesk", "Segoe UI", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(name, textCenterX, 45, badge !== undefined ? 320 : 380)
    }

    const tex = new CanvasTexture(image)
    tex.colorSpace = SRGBColorSpace
    tex.wrapS = ClampToEdgeWrapping
    tex.wrapT = ClampToEdgeWrapping
    tex.generateMipmaps = true
    tex.minFilter = LinearMipmapLinearFilter
    tex.magFilter = LinearFilter
    tex.anisotropy = getCampusTextureAnisotropy()
    tex.needsUpdate = true
    return tex
  }, [name, badge, completed])

  useEffect(() => () => {
    texture.dispose()
  }, [texture])

  return (
    <Billboard position={[...at]}>
      <mesh renderOrder={2}>
        <planeGeometry args={[width, (width * 96) / 440]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </Billboard>
  )
}

export function PulseRing({
  at,
  color = PAL.gold,
  reduced = false,
}: {
  at: Point3
  color?: string
  reduced?: boolean
}) {
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (reduced || !ref.current) return
    const s = 0.94 + Math.sin(clock.elapsedTime * 3.2) * 0.08
    ref.current.scale.set(s, s, 1)
  })
  return (
    <mesh ref={ref} position={[...at]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.95, 1.32, 28]} />
      <meshBasicMaterial color={color} side={DoubleSide} transparent opacity={0.85} />
    </mesh>
  )
}
