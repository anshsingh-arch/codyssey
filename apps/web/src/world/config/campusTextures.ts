import {
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import type { TextureQuality } from './graphics'

export interface CampusTextureSet {
  grass: CanvasTexture
  pavers: CanvasTexture
  stucco: CanvasTexture
  teak: CanvasTexture
  roofTile: CanvasTexture
  water: CanvasTexture
  gravel: CanvasTexture
  marble: CanvasTexture
  indianFlag: CanvasTexture
  glowHalo: CanvasTexture
  starDot: CanvasTexture
}

export type TileableCampusTextureKey =
  | 'grass'
  | 'pavers'
  | 'stucco'
  | 'teak'
  | 'roofTile'
  | 'water'
  | 'gravel'
  | 'marble'

let currentAnisotropy = 8

export function getCampusTextureAnisotropy(): number {
  return currentAnisotropy
}

function applyCrispSampling(
  tex: CanvasTexture,
  repeating: boolean,
  repeatX = 1,
  repeatY = 1,
): CanvasTexture {
  tex.wrapS = repeating ? RepeatWrapping : ClampToEdgeWrapping
  tex.wrapT = repeating ? RepeatWrapping : ClampToEdgeWrapping
  if (repeating) {
    tex.repeat.set(repeatX, repeatY)
  }
  tex.colorSpace = SRGBColorSpace
  tex.generateMipmaps = true
  tex.minFilter = LinearMipmapLinearFilter
  tex.magFilter = LinearFilter
  tex.anisotropy = currentAnisotropy
  tex.needsUpdate = true
  return tex
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number): CanvasTexture {
  const tex = new CanvasTexture(canvas)
  return applyCrispSampling(tex, true, repeatX, repeatY)
}

/** Deterministic PRNG so textures are crisp, repeatable, and artifact-free. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createGrassTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = '#6c9c56'
    ctx.fillRect(0, 0, 512, 512)
    const rand = mulberry32(104729)
    // Soft organic turf mottling
    for (let i = 0; i < 160; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const r = 18 + rand() * 44
      ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 178, 92, 0.16)' : 'rgba(68, 108, 52, 0.15)'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    // Crisp individual grass blades
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const h = 4 + rand() * 8
      const lean = (rand() - 0.5) * 4
      const v = rand()
      ctx.strokeStyle = v > 0.66 ? '#89ba68' : v > 0.33 ? '#5a8a46' : '#4a7538'
      ctx.lineWidth = 1.15
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + lean, y - h)
      ctx.stroke()
    }
  }
  return finalizeTexture(c, 12, 12)
}

/** 1:1 square high-res interlocking sandstone pavers so proportional tiling stays completely undistorted. */
function createPaverTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = '#cfc4b6'
    ctx.fillRect(0, 0, 512, 512)
    const rand = mulberry32(22307)
    const rows = 8
    const cols = 4
    const rh = 512 / rows
    const cw = 512 / cols
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5)
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + offset
        const y = r * rh
        const shade = Math.round((rand() - 0.5) * 14)
        ctx.fillStyle = `rgb(${232 + shade}, ${225 + shade}, ${214 + shade})`
        ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6)
        // Subtle mineral speckles
        ctx.fillStyle = 'rgba(110, 96, 82, 0.08)'
        for (let s = 0; s < 10; s++) {
          ctx.fillRect(x + 6 + rand() * (cw - 12), y + 6 + rand() * (rh - 12), 2.5, 2.5)
        }
      }
    }
  }
  return finalizeTexture(c, 1, 1)
}

function createStuccoTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = '#efe9df'
    ctx.fillRect(0, 0, 512, 512)
    const rand = mulberry32(88171)
    for (let i = 0; i < 9200; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const dark = rand() > 0.5
      ctx.fillStyle = dark ? 'rgba(130, 118, 102, 0.06)' : 'rgba(255, 255, 255, 0.11)'
      ctx.fillRect(x, y, 2.5 + rand() * 3, 2.5 + rand() * 3)
    }
  }
  return finalizeTexture(c, 3, 2)
}

function createTeakTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256)
  if (ctx) {
    ctx.fillStyle = '#ba732b'
    ctx.fillRect(0, 0, 512, 256)
    const rand = mulberry32(41117)
    for (let y = 0; y < 256; y += 3) {
      const tone = (rand() - 0.5) * 24
      ctx.fillStyle = `rgb(${Math.round(182 + tone)}, ${Math.round(112 + tone * 0.7)}, ${Math.round(44 + tone * 0.45)})`
      ctx.fillRect(0, y, 512, 3.2)
    }
    // Fine horizontal wood grain streaks
    for (let i = 0; i < 160; i++) {
      const y = rand() * 256
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(92, 48, 16, 0.17)' : 'rgba(232, 174, 102, 0.13)'
      ctx.lineWidth = 1.2 + rand() * 1.8
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(170, y + (rand() - 0.5) * 7, 340, y + (rand() - 0.5) * 7, 512, y)
      ctx.stroke()
    }
  }
  return finalizeTexture(c, 2, 1)
}

function createRoofTileTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = '#b95354'
    ctx.fillRect(0, 0, 512, 512)
    const rand = mulberry32(55213)
    const cols = 12
    const rows = 8
    const cw = 512 / cols
    const rh = 512 / rows
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw
        const y = r * rh
        const delta = Math.round((rand() - 0.5) * 14)
        const grad = ctx.createLinearGradient(x, y, x + cw, y)
        grad.addColorStop(0, `rgb(${154 + delta}, ${64 + delta}, ${66 + delta})`)
        grad.addColorStop(0.5, `rgb(${202 + delta}, ${96 + delta}, ${96 + delta})`)
        grad.addColorStop(1, `rgb(${144 + delta}, ${58 + delta}, ${60 + delta})`)
        ctx.fillStyle = grad
        ctx.fillRect(x, y, cw, rh - 3)
        ctx.fillStyle = 'rgba(42, 18, 18, 0.28)'
        ctx.fillRect(x, y + rh - 3, cw, 3)
      }
    }
  }
  return finalizeTexture(c, 3, 2)
}

function createWaterTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 36, 256, 256, 260)
    grad.addColorStop(0, '#5fb5d6')
    grad.addColorStop(0.65, '#4399bd')
    grad.addColorStop(1, '#317c9e')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)
    const rand = mulberry32(77351)
    for (let i = 0; i < 85; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const rx = 18 + rand() * 44
      const ry = 6 + rand() * 14
      ctx.strokeStyle = 'rgba(235, 249, 255, 0.15)'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  return finalizeTexture(c, 2, 2)
}

function createGravelTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = '#e7e2da'
    ctx.fillRect(0, 0, 512, 512)
    const rand = mulberry32(99133)
    for (let i = 0; i < 4200; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const r = 1.8 + rand() * 3.8
      const v = Math.round(195 + rand() * 55)
      ctx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 10})`
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return finalizeTexture(c, 10, 1)
}

function createMarbleTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512)
  if (ctx) {
    ctx.fillStyle = '#f2ede4'
    ctx.fillRect(0, 0, 512, 512)
    const rand = mulberry32(61231)
    // Subtle architectural stone veins
    for (let i = 0; i < 36; i++) {
      ctx.strokeStyle = 'rgba(176, 166, 152, 0.2)'
      ctx.lineWidth = 1.5 + rand() * 2.4
      ctx.beginPath()
      let x = rand() * 512
      let y = rand() * 512
      ctx.moveTo(x, y)
      for (let s = 0; s < 5; s++) {
        x += (rand() - 0.5) * 110
        y += (rand() - 0.5) * 110
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    // Subtle tile grid
    ctx.strokeStyle = 'rgba(160, 148, 134, 0.24)'
    ctx.lineWidth = 2
    for (let p = 0; p < 512; p += 128) {
      ctx.beginPath()
      ctx.moveTo(p, 0)
      ctx.lineTo(p, 512)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, p)
      ctx.lineTo(512, p)
      ctx.stroke()
    }
  }
  return finalizeTexture(c, 4, 4)
}

/** 2x HiDPI 3:2 Indian National Flag (Tiranga) with razor-sharp 24-spoke Ashoka Chakra. */
function createIndianFlagTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 682)
  if (ctx) {
    const w = 1024
    const h = 682
    const band = h / 3
    // Top: Deep Saffron (#FF9933)
    ctx.fillStyle = '#FF9933'
    ctx.fillRect(0, 0, w, band)
    // Middle: Pure White (#FFFFFF)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, band, w, band)
    // Bottom: India Green (#138808)
    ctx.fillStyle = '#138808'
    ctx.fillRect(0, band * 2, w, h - band * 2)

    // Subtle woven cloth texture overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.025)'
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1.5)
    }

    // Center 24-spoke Navy Blue Ashoka Chakra (#000080)
    const cx = w / 2
    const cy = h / 2
    const outerR = band * 0.41
    const innerR = outerR * 0.84
    const hubR = outerR * 0.16

    ctx.strokeStyle = '#000080'
    ctx.fillStyle = '#000080'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2)
    ctx.stroke()

    // Center hub
    ctx.beginPath()
    ctx.arc(cx, cy, hubR, 0, Math.PI * 2)
    ctx.fill()

    // 24 evenly spaced Ashoka Chakra spokes + rim beads
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const aMid = ((i + 0.5) / 24) * Math.PI * 2
      const sx = cx + Math.cos(a) * hubR
      const sy = cy + Math.sin(a) * hubR
      const ex = cx + Math.cos(a) * innerR
      const ey = cy + Math.sin(a) * innerR
      ctx.lineWidth = 4.6
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(ex, ey)
      ctx.stroke()

      // Inner rim semi-bead between spokes
      ctx.beginPath()
      ctx.arc(cx + Math.cos(aMid) * (outerR - 6.2), cy + Math.sin(aMid) * (outerR - 6.2), 4.4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const tex = new CanvasTexture(c)
  return applyCrispSampling(tex, false)
}

function createGlowHaloTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62)
    grad.addColorStop(0, 'rgba(255, 240, 195, 0.92)')
    grad.addColorStop(0.28, 'rgba(255, 206, 112, 0.42)')
    grad.addColorStop(0.62, 'rgba(255, 182, 82, 0.12)')
    grad.addColorStop(1, 'rgba(255, 180, 80, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
  }
  const tex = new CanvasTexture(c)
  return applyCrispSampling(tex, false)
}

function createStarDotTexture(): CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64)
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30)
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
    grad.addColorStop(0.32, 'rgba(235, 244, 255, 0.8)')
    grad.addColorStop(0.68, 'rgba(180, 212, 255, 0.18)')
    grad.addColorStop(1, 'rgba(180, 212, 255, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
  }
  const tex = new CanvasTexture(c)
  return applyCrispSampling(tex, false)
}

let cachedSet: CampusTextureSet | null = null
const tiledCache = new Map<string, CanvasTexture>()

export function getCampusTextures(): CampusTextureSet {
  if (cachedSet) return cachedSet
  cachedSet = {
    grass: createGrassTexture(),
    pavers: createPaverTexture(),
    stucco: createStuccoTexture(),
    teak: createTeakTexture(),
    roofTile: createRoofTileTexture(),
    water: createWaterTexture(),
    gravel: createGravelTexture(),
    marble: createMarbleTexture(),
    indianFlag: createIndianFlagTexture(),
    glowHalo: createGlowHaloTexture(),
    starDot: createStarDotTexture(),
  }
  return cachedSet
}

/**
 * Returns a cached clone of a tileable campus texture with exact proportional UV repeat
 * (shares the underlying canvas image, zero extra canvas generation, zero stretching).
 */
export function getTiledCampusTexture(
  key: TileableCampusTextureKey,
  repeatX: number,
  repeatY: number,
): CanvasTexture {
  const rx = Number(Math.max(0.25, repeatX).toFixed(2))
  const ry = Number(Math.max(0.25, repeatY).toFixed(2))
  const cacheKey = `${key}:${rx}x${ry}`
  const existing = tiledCache.get(cacheKey)
  if (existing) return existing

  const base = getCampusTextures()[key]
  const clone = base.clone()
  clone.wrapS = RepeatWrapping
  clone.wrapT = RepeatWrapping
  clone.repeat.set(rx, ry)
  clone.colorSpace = SRGBColorSpace
  clone.generateMipmaps = true
  clone.minFilter = LinearMipmapLinearFilter
  clone.magFilter = LinearFilter
  clone.anisotropy = currentAnisotropy
  clone.needsUpdate = true
  tiledCache.set(cacheKey, clone)
  return clone
}

/** Updates texture anisotropy across all cached campus textures using the live GPU capability cap. */
export function setCampusTextureAnisotropy(maxGpuAnisotropy: number, quality: TextureQuality) {
  const desired = quality === 'high' ? 16 : quality === 'standard' ? 8 : 4
  const next = Math.max(1, Math.min(maxGpuAnisotropy || 4, desired))
  if (next === currentAnisotropy) return
  currentAnisotropy = next
  if (cachedSet) {
    Object.values(cachedSet).forEach((tex: CanvasTexture) => {
      tex.anisotropy = next
      tex.needsUpdate = true
    })
  }
  tiledCache.forEach((tex) => {
    tex.anisotropy = next
    tex.needsUpdate = true
  })
}
