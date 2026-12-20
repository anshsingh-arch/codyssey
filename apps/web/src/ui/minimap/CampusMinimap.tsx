import { Maximize2 } from 'lucide-react'
import { cameraOptions } from '../../world/interactions/cameraTargets'
import { useCampusStore } from '../../state/useCampusStore'
import { roomExit, roomNpc, rooms } from '../../world/interactions/districtScenes'
import type { Point3 } from '../../world/config/types'
import { nearestPlaceToPoint, nearestZoneLabel } from './campusMapData'

const MINI_SIZE = 120

function toMiniIso(x1040: number, y780: number): [number, number] {
  return [x1040 * 0.112 + 1.8, y780 * 0.112 + 16]
}

function projectRoomToMini(point: Point3): [number, number] {
  const x = Math.max(22, Math.min(98, 60 + point[0] * 3.8))
  const y = Math.max(20, Math.min(102, 60 + point[2] * 3.8))
  return [x, y]
}

export function CampusMinimap({ onOpenMap }: { onOpenMap?: () => void }) {
  const target = useCampusStore((state) => state.cameraTarget)
  const setTarget = useCampusStore((state) => state.setCameraTarget)
  const player = useCampusStore((state) => state.mapPlayer)
  const scene = player?.scene ?? 'campus'

  const nearestPlace = player && scene === 'campus' ? nearestPlaceToPoint(player.position) : null
  const playerMiniPos: [number, number] | null = player
    ? scene === 'campus'
      ? (() => {
          const door = nearestPlace?.door ?? { x: 50, y: 55.9 }
          return toMiniIso((door.x / 100) * 1040, (door.y / 100) * 780)
        })()
      : projectRoomToMini(player.position)
    : null

  const planGraphic = (
    <div className="minimap-plan" aria-hidden="true">
      <svg
        className="minimap-svg"
        viewBox={`0 0 ${MINI_SIZE} ${MINI_SIZE}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {scene === 'campus' ? (
          <>
            <defs>
              <linearGradient id="miniIsoSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#071229" />
                <stop offset="58%" stopColor="#12284F" />
                <stop offset="100%" stopColor="#1D3A69" />
              </linearGradient>
            </defs>

            {/* Starlit moonlit night sky backdrop */}
            <rect x="0" y="0" width={MINI_SIZE} height={MINI_SIZE} fill="url(#miniIsoSky)" />
            <circle cx="96" cy="17" r="6" fill="#FFF7DE" />
            <circle cx="96" cy="17" r="9.5" fill="#9AC2FF" opacity="0.22" />
            <circle cx="24" cy="15" r="1.2" fill="#FFFFFF" opacity="0.9" />
            <circle cx="44" cy="21" r="1" fill="#FFE6A3" opacity="0.85" />
            <circle cx="72" cy="12" r="1.1" fill="#FFFFFF" opacity="0.85" />
            <circle cx="109" cy="31" r="1" fill="#CFE2FF" opacity="0.8" />
            <circle cx="14" cy="34" r="1" fill="#FFE6A3" opacity="0.8" />

            {/* Soft ground shadow & 3D beveled stone floating island */}
            <ellipse cx="60" cy="103" rx="46" ry="4.5" fill="#1d1412" opacity="0.14" />
            <polygon points="4.5,64.8 60,96.8 60,101.5 4.5,69.5" fill="#C4B09F" stroke="#1d1412" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="60,96.8 115.5,64.8 115.5,69.5 60,101.5" fill="#AD9686" stroke="#1d1412" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="60,32.8 115.5,64.8 60,96.8 4.5,64.8" fill="#C8DFB3" stroke="#1d1412" strokeWidth="1.5" strokeLinejoin="round" />
            {/* Teak wood-slat perimeter boundary */}
            <polygon points="60,34.4 112.8,64.8 60,95.2 7.2,64.8" fill="none" stroke="#B87027" strokeWidth="1.5" strokeLinejoin="round" />

            {/* Pond */}
            <ellipse cx="61" cy="88.1" rx="7.2" ry="4.1" fill="#73C0DC" stroke="#1d1412" strokeWidth="1.2" />

            {/* Cream stone-paver radial paths */}
            <g stroke="#F5F0E7" strokeWidth="3.2" strokeLinecap="round">
              <path d="M38.6,80.7 L60,64.8" />
              <path d="M34.5,67.5 L60,64.8" />
              <path d="M64.5,51.2 L60,64.8" />
              <path d="M84.0,67.2 L60,64.8" />
              <path d="M69.5,75.0 L60,64.8" />
            </g>

            {/* Central Knowledge Plaza */}
            <ellipse cx="60" cy="64.8" rx="12.5" ry="7.2" fill="#F7F3EC" stroke="#1d1412" strokeWidth="1.4" />
            <circle cx="60" cy="62.2" r="2.7" fill="#E5B84B" stroke="#1d1412" strokeWidth="1.1" />

            {/* Miniature Isometric Buildings */}
            {/* Reverse Classroom (North - Charcoal Parapet & Glass Skylight) */}
            <polygon points="60,38.5 72,45.4 60,52.3 48,45.4" fill="#464E58" stroke="#1d1412" strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points="55,44 60,47 65,44 60,41" fill="#73A8C6" stroke="#CFA154" strokeWidth="1" strokeLinejoin="round" />

            {/* Astra Observatory (NE - Copper Dome & Codyssey Orb) */}
            <circle cx="77.7" cy="45.5" r="4.4" fill="#B44852" stroke="#1d1412" strokeWidth="1.3" />
            <circle cx="77.7" cy="42.2" r="2.3" fill="#E5B84B" stroke="#1d1412" strokeWidth="1" />

            {/* Temple Classroom (West - Closed Terracotta Pavilion & Teal Lantern) */}
            <polygon points="29.8,54.5 42.5,61.8 29.8,69.1 17.1,61.8" fill="#C9605E" stroke="#1d1412" strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points="29.8,56.5 37.8,61.1 29.8,65.7 21.8,61.1" fill="#3B6E72" stroke="#1d1412" strokeWidth="1.1" strokeLinejoin="round" />

            {/* Coding Labs (East - Charcoal Parapet, Teal Trim & Skylight) */}
            <polygon points="87.2,54.8 102.5,63.6 92.2,69.6 76.9,60.8" fill="#46505A" stroke="#CFA154" strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points="88.5,58.5 96.5,63.1 91.5,66.0 83.5,61.4" fill="#6AA1B8" stroke="#1d1412" strokeWidth="0.9" strokeLinejoin="round" />

            {/* Coding Battle Arena (South-East - WrestleMania Crimson, Charcoal & Gold Ring) */}
            <ellipse cx="72.9" cy="76.5" rx="9" ry="5.2" fill="#8C2323" stroke="#E5B84B" strokeWidth="1.3" />
            <ellipse cx="72.9" cy="76.2" rx="5.2" ry="3" fill="#262B30" stroke="#E5B84B" strokeWidth="1" />

            {/* Campus Gate (South-West - Timber & Gold Arch) */}
            <polygon points="34,79.5 43,74.5 45.5,76.5 36.5,81.5" fill="#C58A4C" stroke="#1d1412" strokeWidth="1.2" strokeLinejoin="round" />
          </>
        ) : (
          /* Clean architectural indoor room mini-plan */
          <>
            <rect x="0" y="0" width={MINI_SIZE} height={MINI_SIZE} fill="#F8E5DA" />
            <rect x="14" y="10" width="92" height="100" rx="6" fill="#FFFAF7" stroke="#1d1412" strokeWidth="2" />
            <rect x="28" y="16" width="64" height="12" rx="3" fill="#FBC75B" stroke="#1d1412" strokeWidth="1.2" />
            {[42, 58, 74].map((y) => (
              <g key={`row-${y}`}>
                <rect x="24" y={y} width="24" height="8" rx="2" fill="#EAD6C8" />
                <rect x="72" y={y} width="24" height="8" rx="2" fill="#EAD6C8" />
              </g>
            ))}
            {(() => {
              const [nx, ny] = projectRoomToMini(roomNpc)
              const [ex, ey] = projectRoomToMini(roomExit)
              return (
                <>
                  <circle cx={nx} cy={ny} r="4" fill="#F6AE3C" stroke="#1d1412" strokeWidth="1.2" />
                  <rect x={ex - 5} y={ey - 2.5} width="10" height="5" rx="1.5" fill="#E8636F" stroke="#1d1412" strokeWidth="1" />
                </>
              )
            })()}
          </>
        )}

        {/* Live pulsing location beacon */}
        {playerMiniPos && (
          <g transform={`translate(${playerMiniPos[0]}, ${playerMiniPos[1]})`}>
            <circle r="7.5" fill="#C8303F" opacity="0.28" className="minimap-pulse" />
            <circle r="4.4" fill="#ffffff" stroke="#1d1412" strokeWidth="1.6" />
            <circle r="2.1" fill="#C8303F" />
          </g>
        )}
      </svg>
      <span className="minimap-north">N</span>
    </div>
  )

  const zoneTitle = player
    ? scene === 'campus'
      ? nearestZoneLabel(player.position)
      : rooms[scene].name
    : 'Aerial View'

  if (onOpenMap && player) {
    return (
      <aside className="campus-minimap" aria-label="Campus map">
        <button
          type="button"
          className="minimap-trigger"
          onClick={onOpenMap}
          aria-label="Open campus map"
          title="Open Campus Map (M)"
        >
          {planGraphic}
          <span className="minimap-trigger-copy">
            <span className="minimap-zone-tag">{zoneTitle}</span>
            <strong>Campus Map</strong>
            <span className="minimap-trigger-hint">
              <Maximize2 size={11} strokeWidth={2.4} />
              <span>Open</span>
              <kbd>M</kbd>
            </span>
          </span>
        </button>
      </aside>
    )
  }

  return (
    <aside className="campus-minimap" aria-label="Campus map">
      {onOpenMap ? (
        <button
          type="button"
          className="minimap-trigger"
          onClick={onOpenMap}
          aria-label="Open campus map"
          title="Open Campus Map (M)"
        >
          {planGraphic}
        </button>
      ) : planGraphic}
      {!player && (
        <label className="field camera-field">
          <span>Camera target</span>
          <select value={target} onChange={(event) => {
            const option = cameraOptions.find(({ id }) => id === event.currentTarget.value)
            if (option) setTarget(option.id)
          }}>
            {cameraOptions.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      )}
    </aside>
  )
}
