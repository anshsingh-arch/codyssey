import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color } from 'three'
import type { DirectionalLight, Points } from 'three'
import { getCampusTextures } from '../config/campusTextures'
import type { GraphicsSettings } from '../config/graphics'

function deterministicRand(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Crisp 640-star crystal-clear night sky field with warm/cool tints & gentle rotation. */
function NightStarfield({ reduced }: { reduced: boolean }) {
  const textures = useMemo(() => getCampusTextures(), [])
  const pointsRef = useRef<Points>(null)

  const geometry = useMemo(() => {
    const count = 640
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const rand = deterministicRand(907411)
    const palette = [new Color('#ffffff'), new Color('#d6e8ff'), new Color('#ffe9bc'), new Color('#b7d5ff')]

    for (let i = 0; i < count; i++) {
      const u = rand()
      const v = rand()
      const theta = u * Math.PI * 2
      const phi = Math.acos(0.05 + v * 0.95)
      const r = 148 + rand() * 24
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi)
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)

      const c = palette[Math.floor(rand() * palette.length)]!
      const bright = 0.65 + rand() * 0.35
      colors[i * 3] = c.r * bright
      colors[i * 3 + 1] = c.g * bright
      colors[i * 3 + 2] = c.b * bright
    }

    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(positions, 3))
    geo.setAttribute('color', new BufferAttribute(colors, 3))
    return geo
  }, [])

  useEffect(() => () => geometry.dispose(), [geometry])

  useFrame(({ clock }) => {
    if (reduced || !pointsRef.current) return
    pointsRef.current.rotation.y = clock.elapsedTime * 0.0025
  })

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={textures.starDot}
        size={2.8}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.96}
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </points>
  )
}

/** Radiant Full Moon with subtle cratered relief and silky soft radial glow halo. */
function FullMoon() {
  const textures = useMemo(() => getCampusTextures(), [])
  return (
    <group position={[36, 56, -86]}>
      <mesh>
        <sphereGeometry args={[6.4, 28, 22]} />
        <meshStandardMaterial
          color="#fff9e8"
          emissive="#fff2cf"
          emissiveIntensity={1.55}
          roughness={0.85}
        />
      </mesh>
      <mesh position={[-2.1, 1.4, 5.5]}>
        <sphereGeometry args={[1.45, 14, 10]} />
        <meshBasicMaterial color="#d8cfb6" transparent opacity={0.35} />
      </mesh>
      <mesh position={[1.9, -1.6, 5.4]}>
        <sphereGeometry args={[1.85, 14, 10]} />
        <meshBasicMaterial color="#cfc6ae" transparent opacity={0.3} />
      </mesh>
      <mesh position={[0.4, 2.5, 5.6]}>
        <sphereGeometry args={[1.1, 12, 10]} />
        <meshBasicMaterial color="#d4cbb2" transparent opacity={0.28} />
      </mesh>
      <sprite scale={[38, 38, 1]}>
        <spriteMaterial
          map={textures.starDot}
          color="#b8d6ff"
          transparent
          opacity={0.42}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  )
}

export function Environment({ settings, outdoor = true, sceneKey, reducedMotion = false }: {
  settings: GraphicsSettings; outdoor?: boolean; sceneKey: string; reducedMotion?: boolean
}) {
  const light = useRef<DirectionalLight>(null)

  useLayoutEffect(() => {
    const shadow = light.current?.shadow
    if (!shadow) return
    shadow.autoUpdate = false
    shadow.needsUpdate = true
    // Re-bake shadow map after instanced groves/fences finish their mount transforms
    const rafId = window.requestAnimationFrame(() => {
      if (light.current?.shadow) {
        light.current.shadow.needsUpdate = true
      }
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [sceneKey, settings.shadowResolution])

  const showNightSky = sceneKey === 'campus' || sceneKey === 'compete'

  return (
    <>
      <color attach="background" args={[showNightSky ? '#081329' : '#0b162e']} />

      {/* Crystal-Clear Starlit Midnight-Indigo Sky Dome (no clouds) */}
      {showNightSky && (
        <mesh frustumCulled={false} renderOrder={-100}>
          <sphereGeometry args={[195, 32, 22]} />
          <shaderMaterial
            side={BackSide}
            depthWrite={false}
            vertexShader={`
              varying vec3 direction;
              void main() {
                direction = normalize(position);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
              }`}
            fragmentShader={`
              varying vec3 direction;
              void main() {
                float h = clamp(direction.y, 0.0, 1.0);
                vec3 horizon = vec3(0.095, 0.185, 0.345);
                vec3 midSky  = vec3(0.038, 0.085, 0.205);
                vec3 zenith  = vec3(0.014, 0.032, 0.095);
                vec3 sky = mix(horizon, midSky, smoothstep(0.0, 0.30, h));
                sky = mix(sky, zenith, smoothstep(0.26, 0.85, h));

                // Soft silver-blue atmospheric glow around the full moon direction
                vec3 moonDir = normalize(vec3(36.0, 56.0, -86.0));
                float moonDot = max(dot(direction, moonDir), 0.0);
                float moonHalo = pow(moonDot, 8.0) * 0.28 + pow(moonDot, 42.0) * 0.35;
                sky += vec3(0.75, 0.86, 1.0) * moonHalo;

                // Subtle warm urban nightlife horizon bounce from the lit campus
                float warmRim = exp(-abs(direction.y) * 9.0) * 0.06;
                sky += vec3(0.95, 0.65, 0.35) * warmRim;

                // Deep indigo void below floating island horizon
                vec3 below = vec3(0.035, 0.070, 0.145);
                sky = mix(below, sky, smoothstep(-0.16, 0.04, direction.y));

                // Subtle 1-LSB screen-space dithering eliminates 8-bit dark-sky gradient banding
                float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
                sky += (n - 0.5) / 255.0;
                gl_FragColor = vec4(sky, 1.0);
              }`}
          />
        </mesh>
      )}

      {settings.environmentalEffects && sceneKey === 'campus' && (
        <fog attach="fog" args={['#0d1c38', 95, 195]} />
      )}

      {showNightSky && (
        <>
          <FullMoon />
          <NightStarfield reduced={reducedMotion} />
        </>
      )}

      {sceneKey === 'campus' && (
        <>
          <hemisphereLight args={['#7ba8e8', '#2c3d38', outdoor ? 0.88 : 0.96]} />
          <directionalLight
            ref={light}
            color="#d8e9ff"
            intensity={1.18}
            position={[24, 52, -46]}
            castShadow={settings.shadowResolution > 0}
            shadow-mapSize-width={settings.shadowResolution || 1024}
            shadow-mapSize-height={settings.shadowResolution || 1024}
            shadow-camera-near={5}
            shadow-camera-far={150}
            shadow-camera-left={-44}
            shadow-camera-right={44}
            shadow-camera-top={44}
            shadow-camera-bottom={-44}
            shadow-bias={-0.00035}
            shadow-normalBias={0.05}
          />
          <directionalLight color="#ffcf96" intensity={0.44} position={[-26, 26, 38]} />
        </>
      )}
    </>
  )
}
