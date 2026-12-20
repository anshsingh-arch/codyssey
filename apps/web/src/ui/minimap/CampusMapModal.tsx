import { useEffect, useId, useRef, useState } from 'react'
import { Compass, Sparkles, X } from 'lucide-react'
import { useCampusStore } from '../../state/useCampusStore'
import { campus } from '../../world/config/campus'
import type { Point3 } from '../../world/config/types'
import { rooms, type ObjectiveId, type SceneId } from '../../world/interactions/districtScenes'
import {
  ASTRA_HINTS,
  ASTRA_HINT_LABELS,
  ISO_PLACES,
  STAGE_ORDER,
  computeRealStageCount,
  distanceMeters,
  getIsoPlace,
  statusOfPlace,
  type IsoPlace,
  type IsoPlaceId,
} from './campusMapData'
import { IsometricCampusSvg } from './IsometricCampusSvg'
import './CampusMapModal.css'

export interface CampusMapModalProps {
  open: boolean
  scene: SceneId
  playerPosition?: Point3
  progress: ObjectiveId[]
  onTravel: (point: Point3) => void
  onInspectAerial: () => void
  onClose: () => void
}

function sceneToIsoPlace(scene: SceneId): IsoPlaceId | null {
  if (scene === 'learn') return 'temple'
  if (scene === 'teach') return 'reverse'
  if (scene === 'practice') return 'labs'
  if (scene === 'compete') return 'battle'
  return null
}

function CodysseyOrbMark({ clipId, width, height }: { clipId: string; width: number; height: number }) {
  return (
    <svg width={width} height={height} viewBox="0 0 64 72" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle cx="26" cy="36" r="22" />
        </clipPath>
      </defs>
      <circle cx="26" cy="36" r="22" fill="#1d1412" />
      <circle cx="46" cy="32" r="15" fill="#F6AE3C" />
      <circle cx="46" cy="32" r="15" fill="#E8636F" clipPath={`url(#${clipId})`} />
    </svg>
  )
}

function StatusCheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#6FA35C" stroke="#1d1412" strokeWidth="2" />
      <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StatusPinIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 22C7 16 5 13 5 9.5a7 7 0 0 1 14 0C19 13 17 16 12 22z" fill="#C8303F" stroke="#1d1412" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="9.5" r="2.6" fill="#fff" />
    </svg>
  )
}

function StatusLockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" />
    </svg>
  )
}

function StatusStarIcon() {
  const clipId = useId()
  return <CodysseyOrbMark clipId={`iso-orb-plaza-${clipId}`} width={20} height={22} />
}

function ArrowRightIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

const FLIGHT_PATH_IDS: readonly IsoPlaceId[] = ['temple', 'reverse', 'labs', 'battle', 'plaza']

function CampusMapModalContent({
  scene,
  playerPosition: playerPositionProp,
  progress,
  onTravel,
  onInspectAerial,
  onClose,
}: Omit<CampusMapModalProps, 'open'>) {
  const storePlayerPos = useCampusStore((state) => state.mapPlayer?.position)
  const playerPosition = playerPositionProp ?? storePlayerPos ?? campus.spawn.position
  const realStages = computeRealStageCount(progress)
  const [demoStages, setDemoStages] = useState<number | null>(null)
  const completedStages = demoStages ?? realStages

  const initialPlace: IsoPlaceId =
    sceneToIsoPlace(scene) ?? (completedStages >= 4 ? 'plaza' : STAGE_ORDER[completedStages]!)

  const [selectedId, setSelectedId] = useState<IsoPlaceId>(initialPlace)
  const [hoveredId, setHoveredId] = useState<IsoPlaceId | null>(null)
  const [hintStep, setHintStep] = useState(0)
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  function showToast(message: string) {
    setToast(message)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('')
      toastTimerRef.current = null
    }, 3200)
  }

  function selectPlace(id: IsoPlaceId) {
    setSelectedId(id)
    setHintStep(0)
  }

  function previewStageTo(nextStageCount: number) {
    const clamped = Math.max(0, Math.min(4, nextStageCount))
    setDemoStages(clamped)
    const nextPlace: IsoPlaceId = clamped >= 4 ? 'plaza' : STAGE_ORDER[clamped]!
    setSelectedId(nextPlace)
    setHintStep(0)
    if (clamped === 0) {
      showToast('Demo reset. Start at the Temple.')
    } else if (clamped < 4) {
      showToast(`Stage ${clamped} complete. ${getIsoPlace(STAGE_ORDER[clamped]!).title} unlocked.`)
    } else {
      showToast('All four stages complete. Knowledge Campus mastery unlocked!')
    }
  }

  function resetDemo() {
    if (demoStages !== null) {
      setDemoStages(null)
      const target: IsoPlaceId = realStages >= 4 ? 'plaza' : STAGE_ORDER[realStages]!
      setSelectedId(target)
      setHintStep(0)
      showToast(realStages === 0 ? 'Demo reset. Start at the Temple.' : `Synced to your live progress (${realStages} of 4).`)
    } else {
      previewStageTo(0)
    }
  }

  function travelToPlace(place: IsoPlace) {
    onTravel(place.travelPoint)
    onClose()
  }

  // Keyboard shortcuts: 1-4 jump stages, G gate, P plaza, A astra, Up/Down cycle flight path, Enter travels
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('input, textarea, select')) return

      const key = event.key.toLowerCase()
      if (key === '1') { selectPlace('temple'); return }
      if (key === '2') { selectPlace('reverse'); return }
      if (key === '3') { selectPlace('labs'); return }
      if (key === '4') { selectPlace('battle'); return }
      if (key === 'g') { selectPlace('gate'); return }
      if (key === 'p') { selectPlace('plaza'); return }
      if (key === 'a') { selectPlace('astra'); return }

      if (key === 'arrowdown' || key === 'arrowup') {
        event.preventDefault()
        setSelectedId((prev) => {
          const idx = FLIGHT_PATH_IDS.indexOf(prev)
          const step = key === 'arrowdown' ? 1 : -1
          const nextIdx = idx === -1 ? 0 : (idx + step + FLIGHT_PATH_IDS.length) % FLIGHT_PATH_IDS.length
          return FLIGHT_PATH_IDS[nextIdx]!
        })
        setHintStep(0)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  const selectedPlace = getIsoPlace(selectedId)
  const selectedStatus = statusOfPlace(selectedId, completedStages)
  const avatarPlaceId: IsoPlaceId = completedStages >= 4 ? 'plaza' : STAGE_ORDER[completedStages]!
  const avatarDoor = getIsoPlace(avatarPlaceId).door ?? { x: 50, y: 55.9 }

  const isInsideSelected = scene !== 'campus' && sceneToIsoPlace(scene) === selectedId
  const distMeters = scene === 'campus' ? distanceMeters(playerPosition, selectedPlace.worldPosition) : null

  const statusText =
    selectedStatus === 'done'
      ? 'COMPLETED'
      : selectedStatus === 'current'
        ? 'YOU ARE HERE'
        : selectedStatus === 'locked'
          ? 'LOCKED'
          : selectedId === 'gate'
            ? 'OPEN'
            : 'ALWAYS ON'

  const statusBg =
    selectedStatus === 'done'
      ? '#CFE8C4'
      : selectedStatus === 'current'
        ? '#FFE3B0'
        : selectedStatus === 'locked'
          ? '#EADDD5'
          : '#DDEBCF'

  const hintBtnLabel =
    hintStep === 0 ? 'Ask Astra for a hint' : hintStep >= 4 ? 'Start over' : 'Ask for another hint'

  return (
    <div
      className="iso-map-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="iso-map-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="iso-map-shell">
        {/* Top Header */}
        <header className="iso-map-header">
          <div className="iso-map-brand">
            <CodysseyOrbMark clipId="iso-orb-header" width={42} height={48} />
            <div>
              <h2 id="iso-map-title" className="iso-map-title">Campus Map</h2>
              <p className="iso-map-subtitle">
                Tap a building to explore. Finish each stage to unlock the next.
                {scene !== 'campus' ? ` · Inside ${rooms[scene].name}` : ''}
              </p>
            </div>
          </div>

          <div className="iso-map-header-right">
            <div className="iso-map-bars" role="group" aria-label="Stage progress preview">
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < completedStages
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`iso-map-bar ${filled ? 'is-filled' : ''}`}
                    onClick={() => previewStageTo(completedStages === idx + 1 ? idx : idx + 1)}
                    aria-label={`Preview ${idx + 1} of 4 stages complete`}
                    title={`Preview Stage ${idx + 1}`}
                  />
                )
              })}
            </div>

            <span className="iso-map-progress-pill">
              {completedStages} of 4 stages complete
            </span>

            {demoStages !== null || completedStages >= 4 ? (
              <button type="button" className="iso-map-btn-ghost" onClick={resetDemo}>
                Reset demo
              </button>
            ) : (
              <button
                type="button"
                className="iso-map-btn-ghost"
                onClick={() => previewStageTo(completedStages + 1)}
                title="Preview the next stage unlocking on the map"
              >
                <Sparkles size={14} strokeWidth={2.3} aria-hidden="true" />
                <span>Preview stage</span>
              </button>
            )}

            <button
              type="button"
              className="iso-map-btn-ghost iso-map-btn-aerial"
              onClick={() => {
                onInspectAerial()
                onClose()
              }}
              title="Switch to overhead 3D camera"
            >
              <Compass size={15} strokeWidth={2.3} aria-hidden="true" />
              <span>3D Aerial</span>
            </button>

            <button
              type="button"
              className="iso-map-close"
              onClick={onClose}
              aria-label="Close campus map"
              title="Close (Esc or M)"
            >
              <X size={18} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Main 2-Column Body: Isometric Island Stage + Inspector / Flight Path Sidebar */}
        <div className="iso-map-body">
          {/* Left: Interactive Isometric Floating Island */}
          <section className="iso-map-stage" aria-label="Interactive isometric campus island">
            {/* Drifting Hand-Drawn Clouds */}
            <div className="iso-cloud iso-cl1" style={{ left: '36%', top: '3%' }} aria-hidden="true">
              <svg width="110" height="44" viewBox="0 0 120 48">
                <path d="M20 42a14 14 0 0 1 2-28 20 20 0 0 1 38-4 16 16 0 0 1 28 8 12 12 0 0 1 8 24z" fill="#fff" stroke="#1d1412" strokeWidth="2.2" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="iso-cloud iso-cl2" style={{ left: '66%', top: '14%' }} aria-hidden="true">
              <svg width="90" height="36" viewBox="0 0 120 48">
                <path d="M20 42a14 14 0 0 1 2-28 20 20 0 0 1 38-4 16 16 0 0 1 28 8 12 12 0 0 1 8 24z" fill="#fff" stroke="#1d1412" strokeWidth="2.2" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="iso-cloud iso-cl2" style={{ left: '3%', top: '70%' }} aria-hidden="true">
              <svg width="100" height="40" viewBox="0 0 120 48">
                <path d="M20 42a14 14 0 0 1 2-28 20 20 0 0 1 38-4 16 16 0 0 1 28 8 12 12 0 0 1 8 24z" fill="#fff" stroke="#1d1412" strokeWidth="2.2" strokeLinejoin="round" />
              </svg>
            </div>

            {/* Floating Isometric Scene Wrapper (exact 4:3 coordinate space for SVG + hotspots + pills + avatar) */}
            <div className="iso-scene">
              <IsometricCampusSvg
                selectedId={selectedId}
                hoveredId={hoveredId}
                completedStages={completedStages}
              />

              {/* Clickable Building Hitboxes */}
              {ISO_PLACES.map((place) => (
                <button
                  key={`spot-${place.id}`}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  className="iso-map-spot"
                  style={{
                    left: `${place.l}%`,
                    top: `${place.t}%`,
                    width: `${place.w}%`,
                    height: `${place.h}%`,
                  }}
                  onClick={() => selectPlace(place.id)}
                  onDoubleClick={() => travelToPlace(place)}
                  onMouseEnter={() => setHoveredId(place.id)}
                  onMouseLeave={() => setHoveredId(null)}
                />
              ))}

              {/* Interactive Building Label Pills */}
              {ISO_PLACES.map((place) => {
                const st = statusOfPlace(place.id, completedStages)
                const isSelected = selectedId === place.id
                const isActive = isSelected || hoveredId === place.id
                const isDone = (Boolean(place.stageNum) || place.id === 'plaza') && st === 'done' && place.id !== 'plaza'
                const isCurrent = st === 'current'
                const isLocked = st === 'locked'
                const isStar = place.id === 'plaza' && st === 'done'
                const ariaSuffix =
                  st === 'locked'
                    ? ' (locked)'
                    : st === 'done'
                      ? ' (completed)'
                      : st === 'current'
                        ? ' (current stage)'
                        : ''

                return (
                  <button
                    key={`pill-${place.id}`}
                    type="button"
                    className={`iso-map-pill iso-t-pill ${isSelected ? 'is-selected' : ''} ${place.stageNum ? 'has-num' : ''}`}
                    style={{
                      left: `${place.px}%`,
                      top: `${place.py}%`,
                      transform: `translate(-50%, -50%) scale(${isActive ? 1.06 : 1})`,
                    }}
                    aria-label={`${place.name}${ariaSuffix}`}
                    aria-pressed={isSelected}
                    title={`Click to inspect ${place.name} · Double-click to travel in 3D`}
                    onClick={() => selectPlace(place.id)}
                    onDoubleClick={() => travelToPlace(place)}
                    onMouseEnter={() => setHoveredId(place.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    {place.stageNum && (
                      <span className="iso-map-pill-num">{place.stageNum}</span>
                    )}
                    <span className="iso-map-pill-label">{place.name}</span>
                    {isDone && <StatusCheckIcon />}
                    {isCurrent && <StatusPinIcon />}
                    {isLocked && <StatusLockIcon />}
                    {isStar && <StatusStarIcon />}
                  </button>
                )
              })}

              {/* Hopping Codyssey Avatar Pin (glides smoothly along the flight path) */}
              <div
                className="iso-map-avatar iso-t-move"
                style={{ left: `${avatarDoor.x}%`, top: `${avatarDoor.y}%` }}
                aria-hidden="true"
              >
                <div className="iso-map-avatar-stack">
                  <div className="iso-hop iso-map-avatar-bob">
                    <div className="iso-map-avatar-badge">
                      <CodysseyOrbMark clipId="iso-orb-avatar" width={26} height={29} />
                    </div>
                    <div className="iso-map-avatar-pointer" />
                  </div>
                  <div className="iso-map-avatar-shadow" />
                </div>
              </div>
            </div>

            {/* Top-Left Legend Card */}
            <aside className="iso-map-legend" aria-label="Map legend">
              <div className="iso-map-legend-title">Legend</div>
              <div className="iso-map-legend-grid">
                <div className="iso-map-legend-item">
                  <StatusCheckIcon />
                  <span>Completed</span>
                </div>
                <div className="iso-map-legend-item">
                  <StatusPinIcon />
                  <span>Current stage</span>
                </div>
                <div className="iso-map-legend-item">
                  <StatusLockIcon />
                  <span>Locked</span>
                </div>
                <div className="iso-map-legend-item">
                  <svg width="30" height="12" viewBox="0 0 30 12" aria-hidden="true">
                    <circle cx="4" cy="6" r="3" fill="#F6AE3C" stroke="#1d1412" strokeWidth="1.5" />
                    <circle cx="15" cy="6" r="3" fill="#F6AE3C" stroke="#1d1412" strokeWidth="1.5" />
                    <circle cx="26" cy="6" r="3" fill="#F6AE3C" stroke="#1d1412" strokeWidth="1.5" />
                  </svg>
                  <span>Flight path</span>
                </div>
                <div className="iso-map-legend-item">
                  <svg width="30" height="12" viewBox="0 0 30 12" aria-hidden="true">
                    <path d="M2 6h26" stroke="#1d1412" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" opacity="0.7" />
                  </svg>
                  <span>Astra hints</span>
                </div>
                <div className="iso-map-legend-item">
                  <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true">
                    <ellipse cx="9" cy="7" rx="8" ry="5" fill="#FBC75B" stroke="#1d1412" strokeWidth="1.8" />
                    <ellipse cx="22" cy="7" rx="7" ry="4.5" fill="#F3E3D8" stroke="#1d1412" strokeWidth="1.8" />
                  </svg>
                  <span>Lit / unlit tile</span>
                </div>
              </div>
            </aside>

            {/* Bottom-Left Subtle Interaction Tip */}
            <div className="iso-map-tip" aria-hidden="true">
              Double-click any building to travel · Keys <kbd>1</kbd>–<kbd>4</kbd>
            </div>

            {/* Live Toast Pill */}
            <div role="status" aria-live="polite" className="iso-map-toast-wrap">
              {toast && <div className="iso-map-toast">{toast}</div>}
            </div>
          </section>

          {/* Right Sidebar: Selected Place Inspector + Your Flight Path */}
          <aside className="iso-map-sidebar" aria-label="Building details and flight path">
            {/* Card 1: Selected Place Details */}
            <div className="iso-map-card iso-map-inspector">
              <div className="iso-map-badge-row">
                <span
                  className="iso-map-badge"
                  style={{
                    background: selectedId === 'reverse' ? '#C8303F' : '#1d1412',
                    color: selectedId === 'reverse' ? '#ffffff' : '#FBC75B',
                  }}
                >
                  {selectedPlace.tag}
                </span>
                <span
                  className="iso-map-badge"
                  style={{ background: statusBg, color: '#1d1412' }}
                >
                  {statusText}
                </span>
                {isInsideSelected ? (
                  <span className="iso-map-badge iso-map-badge-dist">INSIDE NOW</span>
                ) : distMeters !== null ? (
                  <span className="iso-map-badge iso-map-badge-dist">
                    {distMeters < 8 ? 'NEARBY' : `${distMeters}M AWAY`}
                  </span>
                ) : null}
              </div>

              <h3 className="iso-map-inspector-title">{selectedPlace.title}</h3>
              <p className="iso-map-inspector-desc">{selectedPlace.desc}</p>

              {selectedId !== 'astra' ? (
                <>
                  {selectedPlace.doText && (
                    <div className="iso-map-detail-block">
                      <div className="iso-map-detail-label">YOU DO</div>
                      <div className="iso-map-detail-copy">{selectedPlace.doText}</div>
                    </div>
                  )}
                  {selectedPlace.earn && (
                    <div className="iso-map-detail-block iso-map-detail-block-tight">
                      <div className="iso-map-detail-label">YOU EARN</div>
                      <div className="iso-map-detail-copy">{selectedPlace.earn}</div>
                    </div>
                  )}

                  {/* Context-Aware Interactive CTA(s) */}
                  <div className="iso-map-cta-stack">
                    {selectedPlace.stageNum && selectedStatus === 'current' && (
                      <>
                        <button
                          type="button"
                          className="iso-map-cta"
                          onClick={() => travelToPlace(selectedPlace)}
                        >
                          <span>Enter {selectedPlace.title}</span>
                          <ArrowRightIcon />
                        </button>
                        <button
                          type="button"
                          className="iso-map-secondary-cta"
                          onClick={() => previewStageTo(selectedPlace.stageNum!)}
                        >
                          Preview stage {selectedPlace.stageNum} unlock
                        </button>
                      </>
                    )}

                    {selectedPlace.stageNum && selectedStatus === 'done' && (
                      <button
                        type="button"
                        className="iso-map-cta"
                        onClick={() => travelToPlace(selectedPlace)}
                      >
                        <span>Revisit {selectedPlace.title}</span>
                        <ArrowRightIcon />
                      </button>
                    )}

                    {selectedPlace.stageNum && selectedStatus === 'locked' && (
                      <>
                        <button
                          type="button"
                          className="iso-map-cta is-locked"
                          disabled
                        >
                          <span>Complete stage {selectedPlace.stageNum - 1} first</span>
                        </button>
                        <button
                          type="button"
                          className="iso-map-secondary-cta"
                          onClick={() => travelToPlace(selectedPlace)}
                        >
                          <span>Explore {selectedPlace.title} in 3D</span>
                          <ArrowRightIcon />
                        </button>
                      </>
                    )}

                    {selectedId === 'gate' && (
                      <>
                        <button
                          type="button"
                          className="iso-map-cta"
                          onClick={() => travelToPlace(selectedPlace)}
                        >
                          <span>Go to Campus Gate</span>
                          <ArrowRightIcon />
                        </button>
                        <button
                          type="button"
                          className="iso-map-secondary-cta"
                          onClick={() => selectPlace('temple')}
                        >
                          <span>Start at the Temple</span>
                          <ArrowRightIcon />
                        </button>
                      </>
                    )}

                    {selectedId === 'plaza' && (
                      completedStages >= 4 ? (
                        <button
                          type="button"
                          className="iso-map-cta"
                          onClick={() => travelToPlace(selectedPlace)}
                        >
                          <span>Visit Knowledge Campus</span>
                          <ArrowRightIcon />
                        </button>
                      ) : (
                        <>
                          <button type="button" className="iso-map-cta is-locked" disabled>
                            <span>Finish all four stages first</span>
                          </button>
                          <button
                            type="button"
                            className="iso-map-secondary-cta"
                            onClick={() => travelToPlace(selectedPlace)}
                          >
                            <span>Walk to Plaza in 3D</span>
                            <ArrowRightIcon />
                          </button>
                        </>
                      )
                    )}
                  </div>
                </>
              ) : (
                /* Astra Observatory Interactive Socratic Hint Ladder */
                <div className="iso-map-astra-box">
                  <div className="iso-map-hint-steps">
                    {ASTRA_HINT_LABELS.map((label, idx) => (
                      <div key={label} className="iso-map-hint-step">
                        <div className={`iso-map-hint-bar ${hintStep > idx ? 'is-lit' : ''}`} />
                        <div className="iso-map-hint-label">{label}</div>
                      </div>
                    ))}
                  </div>
                  <div role="status" aria-live="polite" className="iso-map-hint-bubble">
                    {ASTRA_HINTS[hintStep]}
                  </div>
                  <div className="iso-map-cta-stack">
                    <button
                      type="button"
                      className="iso-map-hint-btn"
                      onClick={() => setHintStep((prev) => (prev >= 4 ? 0 : prev + 1))}
                    >
                      {hintBtnLabel}
                    </button>
                    <button
                      type="button"
                      className="iso-map-cta"
                      onClick={() => travelToPlace(selectedPlace)}
                    >
                      <span>Visit Astra in 3D</span>
                      <ArrowRightIcon />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Card 2: Your Flight Path */}
            <div className="iso-map-card iso-map-flight-card">
              <div className="iso-map-flight-heading">Your flight path</div>
              <div className="iso-map-flight-list">
                {STAGE_ORDER.map((id) => {
                  const place = getIsoPlace(id)
                  const st = statusOfPlace(id, completedStages)
                  const isSelected = selectedId === id
                  const subText =
                    st === 'done'
                      ? 'Completed'
                      : st === 'current'
                        ? 'You are here'
                        : `Unlocks after stage ${(place.stageNum ?? 2) - 1}`

                  return (
                    <button
                      key={`row-${id}`}
                      type="button"
                      className={`iso-map-row ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => selectPlace(id)}
                      onDoubleClick={() => travelToPlace(place)}
                      onMouseEnter={() => setHoveredId(id)}
                      onMouseLeave={() => setHoveredId(null)}
                    >
                      <span className="iso-map-row-num">{place.stageNum}</span>
                      <span className="iso-map-row-copy">
                        <span className="iso-map-row-title">{place.title}</span>
                        <span className="iso-map-row-sub">{subText}</span>
                      </span>
                      {st === 'done' && <StatusCheckIcon />}
                      {st === 'current' && <StatusPinIcon />}
                      {st === 'locked' && <StatusLockIcon />}
                    </button>
                  )
                })}

                {/* Knowledge Campus Center Row */}
                {(() => {
                  const plazaPlace = getIsoPlace('plaza')
                  const plazaStatus = statusOfPlace('plaza', completedStages)
                  const isSelected = selectedId === 'plaza'
                  return (
                    <button
                      type="button"
                      className={`iso-map-row iso-map-row-plaza ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => selectPlace('plaza')}
                      onDoubleClick={() => travelToPlace(plazaPlace)}
                      onMouseEnter={() => setHoveredId('plaza')}
                      onMouseLeave={() => setHoveredId(null)}
                    >
                      <span className="iso-map-row-num">★</span>
                      <span className="iso-map-row-copy">
                        <span className="iso-map-row-title">{plazaPlace.title}</span>
                        <span className="iso-map-row-sub">
                          {plazaStatus === 'done'
                            ? 'All 4 stages complete · National Flag Center'
                            : 'National Flag Center · Sit on a bench for Astra'}
                        </span>
                      </span>
                      <StatusStarIcon />
                    </button>
                  )
                })()}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

export function CampusMapModal(props: CampusMapModalProps) {
  if (!props.open) return null
  return <CampusMapModalContent {...props} />
}
