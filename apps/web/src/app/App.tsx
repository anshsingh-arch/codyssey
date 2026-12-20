import { lazy, Suspense, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useCampusStore } from '../state/useCampusStore'
import { CampusHud } from '../ui/hud/CampusHud'
import { CampusMinimap } from '../ui/minimap/CampusMinimap'
import { CampusMapModal } from '../ui/minimap/CampusMapModal'
import { WalkControls } from '../ui/hud/WalkControls'
import { MovementControllerHud } from '../ui/hud/MovementControllerHud'
import { ActivityDialog } from '../ui/hud/ActivityDialog'
import { AstraFlagStoryCard } from '../ui/hud/AstraFlagStoryCard'
import { AvatarSelectorModal } from '../ui/hud/AvatarSelectorModal'
import { CampusGuideModal } from '../ui/hud/CampusGuideModal'
import { LogoCutoutPreloader } from '../features/landing/LogoCutoutPreloader'
import { CodysseyLogo } from '../components/CodysseyLogo'
import { campus } from '../world/config/campus'
import { objectives, roomExit, roomStation, rooms } from '../world/interactions/districtScenes'
import { useCampusGame } from '../world/interactions/useCampusGame'
import { graphicsPresets, isMotionReduced } from '../world/config/graphics'
import { useReducedMotion } from '../world/config/useReducedMotion'
import { RenderBoundary } from './RenderBoundary'
import { GameplaySettings } from '../ui/hud/GameplaySettings'
import { defaultLook, readLook, saveLook, unlockView, type LookSettings } from '../world/player/lookInput'
import { getSprintLocked, setSprintLocked } from '../world/player/walkInput'
import { isDashboardRoute, isLandingRoute } from '../features/edu/campusRouter'
import { ReverseClassroomInWorldBar } from '../features/edu/components/ReverseClassroomInWorldBar'
import { BoardEditorModal } from '../world/scene/classroom/BoardEditorModal'

const WorldViewport = lazy(() => import('../world/scene/WorldViewport'))
const StudentDashboard = lazy(() => import('../features/edu/components/StudentDashboard'))
const LandingPage = lazy(() => import('../features/landing/LandingPage'))

type CampusPanel = 'map' | 'settings' | null

function ViewportError({ onRetry, message }: { onRetry: () => void; message: string }) {
  return (
    <div className="viewport-message">
      <div className="viewport-message-card">
        <p role="alert">{message}</p>
        <button type="button" className="action-button" onClick={onRetry}>Retry 3D view</button>
      </div>
    </div>
  )
}

function Viewport({
  onRetry,
  panel,
  setPanel,
  guideOpen,
  avatarOpen,
  onOpenAvatar,
  onCloseAvatar,
  onCloseGuide,
}: {
  onRetry: () => void
  panel: CampusPanel
  setPanel: (next: CampusPanel | ((current: CampusPanel) => CampusPanel)) => void
  guideOpen: boolean
  avatarOpen: boolean
  onOpenAvatar: () => void
  onCloseAvatar: () => void
  onCloseGuide: () => void
}) {
  const target = useCampusStore((state) => state.cameraTarget)
  const preset = useCampusStore((state) => state.graphicsPreset)
  const avatarGender = useCampusStore((state) => state.avatarGender)
  const avatarChosen = useCampusStore((state) => state.avatarChosen)
  const confirmAvatarChoice = useCampusStore((state) => state.confirmAvatarChoice)
  const settings = graphicsPresets[preset]
  const systemMotion = useReducedMotion()
  const [status, setStatus] = useState<'loading' | 'ready' | 'lost'>('loading')
  const [preloaderDone, setPreloaderDone] = useState(false)
  const onReady = useCallback(() => setStatus('ready'), [])
  const onContextLost = useCallback(() => setStatus('lost'), [])
  const focus = useRef<HTMLDivElement>(null)
  const game = useCampusGame(focus)
  const { walk, scene, action, activity, loading } = game
  const [look, setLook] = useState(readLook)
  const [sprintOn, setSprintOn] = useState(getSprintLocked)
  const boardEditorOpen = useCampusStore((s) => s.boardEditorOpen)

  function toggleSprint() {
    setSprintOn((prev) => {
      const nextSprint = !prev
      setSprintLocked(nextSprint)
      return nextSprint
    })
    focus.current?.focus()
  }
  const setBoardEditorOpen = useCampusStore((s) => s.setBoardEditorOpen)

  function changeLook(nextSettings: LookSettings) {
    setLook(nextSettings)
    saveLook(nextSettings)
  }

  function closePanel() {
    setPanel(null)
    focus.current?.focus()
  }

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderDone(true)
    if (!avatarChosen && !activity) {
      unlockView()
      onOpenAvatar()
    }
  }, [activity, avatarChosen, onOpenAvatar])

  const handleCloseGuide = useCallback(() => {
    onCloseGuide()
    focus.current?.focus()
  }, [onCloseGuide])

  const handleConfirmAvatar = useCallback((gender: 'female' | 'male') => {
    confirmAvatarChoice(gender)
    onCloseAvatar()
    focus.current?.focus()
  }, [confirmAvatarChoice, onCloseAvatar])

  const handleCancelAvatar = useCallback(() => {
    if (!avatarChosen) confirmAvatarChoice(avatarGender)
    onCloseAvatar()
    focus.current?.focus()
  }, [avatarChosen, avatarGender, confirmAvatarChoice, onCloseAvatar])

  useEffect(() => {
    if (guideOpen || avatarOpen || panel) {
      unlockView()
    }
  }, [guideOpen, avatarOpen, panel])

  const reducedMotion = isMotionReduced(settings, systemMotion)
  const next = objectives.find(({ id }) => !game.progress.includes(id))
  const objective = next?.id
  useEffect(() => { useCampusStore.setState({ objective }) }, [objective])

  const isOverlayActive = !preloaderDone || loading || !!activity || !!panel || boardEditorOpen || guideOpen || avatarOpen
  const onActivateRef = useRef(game.interact)
  useEffect(() => {
    onActivateRef.current = game.interact
  })
  const handleActivate = useCallback(() => {
    onActivateRef.current()
  }, [])
  const viewportView = useMemo(
    () => ({ settings: look, onActivate: handleActivate }),
    [look, handleActivate],
  )

  const onInteractKey = useEffectEvent((event: KeyboardEvent) => {
    if (status !== 'ready' || !preloaderDone || event.repeat || activity || loading || guideOpen || avatarOpen ||
      (event.target instanceof HTMLElement && event.target.closest('select, input, textarea, dialog, [contenteditable]'))) return
    const key = event.key.toLowerCase()
    if (key === 'escape' && panel) { closePanel(); return }
    if (boardEditorOpen) {
      if (key === 'escape') setBoardEditorOpen(false)
      return
    }
    if (key === 'escape' && scene !== 'campus' && walk) {
      event.preventDefault()
      unlockView()
      game.exitRoom(false)
      return
    }
    if (key === 'escape' && scene === 'campus' && game.seated) {
      event.preventDefault()
      game.interact()
      return
    }
    if (key === 'm') { unlockView(); setPanel((current) => (current === 'map' ? null : 'map')); return }
    if (panel || !walk) return
    if (key === 'v') changeLook({ ...look, third: !look.third })
    if (key === 'e' || (key === ' ' && game.seated)) {
      if (key === ' ') event.preventDefault()
      game.interact()
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onInteractKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <div
      className="viewport-renderer"
      ref={focus}
      tabIndex={-1}
      data-scene={scene}
      data-perspective={!walk ? 'map' : look.third ? 'third' : 'first'}
      data-render-status={status}
      data-reduced-motion={isMotionReduced(settings, systemMotion)}
    >
      <Suspense>
        <WorldViewport
          target={target}
          settings={settings}
          onReady={onReady}
          onContextLost={onContextLost}
          walk={status === 'lost' ? null : walk}
          scene={scene}
          paused={isOverlayActive}
          reducedMotion={reducedMotion}
          onPosition={game.onPosition}
          seated={game.seated}
          progress={game.progress}
          view={viewportView}
        />
      </Suspense>

      {walk && status === 'ready' && !isOverlayActive && <span className="crosshair" aria-hidden="true" />}

      {status === 'ready' && !isOverlayActive && (
        <div className="walk-overlay">
          {walk ? <>
            <button type="button" className="walk-btn-settings" onClick={() => { unlockView(); setPanel('settings') }}>Settings</button>
            {scene === 'campus' ? <>
              <button
                type="button"
                className={`sprint-toggle-btn ${sprintOn ? 'is-active' : ''}`}
                aria-pressed={sprintOn}
                onClick={toggleSprint}
                title="Toggle Sprint mode (or hold Shift)"
              >
                {sprintOn ? 'Sprint: On' : 'Sprint'} <kbd>Shift</kbd>
              </button>
              <button type="button" className="walk-btn-reset" onClick={() => game.start(campus.spawn.position)}>Reset to spawn</button>
              <label className="walk-district-picker">Go to district <select value="" onChange={(event) => {
                const choice = event.currentTarget.value
                if (choice === 'guide') {
                  game.start(campus.spawn.position)
                }
                else if (choice === 'mentor') {
                  game.start(campus.pathNodes.astra)
                }
                else if (choice === 'plaza') game.start([0, 0.18, 6.1])
                else if (choice === 'pond') game.start([-1, 0, 16.5])
                else {
                  const district = campus.districts.find(({ id }) => id === choice)
                  if (district) game.start(district.interaction.center)
                }
              }}>
                <option value="" disabled>Choose destination</option>
                <option value="guide">Campus Gate · Hikari</option>
                <option value="mentor">Astra Observatory · AI Mentor</option>
                <option value="plaza">Knowledge Campus · Indian Flag</option>
                <option value="pond">Tranquil Pond</option>
                {campus.districts.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select></label>
            </> : game.seated ? (
              <>
                <button type="button" className="action-button" onClick={game.openSeatedActivity}>
                  {scene === 'practice' ? 'Open Lab' : scene === 'learn' ? 'Open Lesson' : scene === 'teach' ? 'Open Teaching Studio' : 'Open Arena'}
                </button>
                <button type="button" onClick={() => game.exitRoom(true)}>Return to spawn</button>
                <button
                  type="button"
                  className="walk-btn-exit-yellow"
                  onClick={() => game.exitRoom(false)}
                  title="Exit building back to campus (Esc)"
                >
                  Exit to campus <kbd>Esc</kbd>
                </button>
              </>
            ) : <>
              <button type="button" onClick={() => game.start(roomStation)}>Go to station</button>
              <button type="button" onClick={() => game.start(roomExit)}>Go to exit</button>
              <button type="button" onClick={() => { unlockView(); setBoardEditorOpen(true) }}>Edit Board</button>
              <button type="button" onClick={() => game.exitRoom(true)}>Return to spawn</button>
              <button
                type="button"
                className="walk-btn-exit-yellow"
                onClick={() => game.exitRoom(false)}
                title="Exit building back to campus (Esc)"
              >
                Exit to campus <kbd>Esc</kbd>
              </button>
            </>}
            {action && <button type="button" className="action-button" onClick={() => { game.interact(); focus.current?.focus() }}>
              {action.label} <kbd>E</kbd>
            </button>}
            <WalkControls />
          </> : (
            <button type="button" className="action-button" onClick={() => game.start(campus.spawn.position)}>Walk campus</button>
          )}
        </div>
      )}

      {walk && status === 'ready' && !isOverlayActive && (
        <AstraFlagStoryCard
          open={Boolean(scene === 'campus' && game.seated?.benchId?.startsWith('plaza-bench-'))}
          onStandUp={game.interact}
        />
      )}

      {walk && status === 'ready' && !isOverlayActive && (
        <MovementControllerHud elevated={scene === 'teach'} />
      )}

      {panel === 'settings' && (
        <div className="viewport-message gameplay-panel">
          <div className="gameplay-panel-card">
            <GameplaySettings settings={look} update={changeLook} reset={() => changeLook(defaultLook)} />
            <button type="button" className="action-button" onClick={closePanel}>Return to exploration</button>
          </div>
        </div>
      )}

      <CampusMapModal
        open={panel === 'map' && status === 'ready'}
        scene={scene}
        progress={game.progress}
        onTravel={game.travelTo}
        onInspectAerial={game.inspect}
        onClose={closePanel}
      />

      {walk && status === 'ready' && preloaderDone && (
        <div className="quest-tracker">
          <strong>{scene === 'campus' ? 'Knowledge Campus' : rooms[scene].name}</strong>
          <span>Journey of Knowledge · {game.progress.length}/{objectives.length}</span>
          <span className="quest-tracker-next">{next?.label ?? 'Exploration complete'}</span>
        </div>
      )}

      {loading && (
        <div className="viewport-message entering-place-overlay" role="status">
          <div className="viewport-message-card entering-place-card">
            <CodysseyLogo className="entering-place-logo" variant="light" />
            <p className="entering-place-title">{game.enteringLabel ?? 'Entering Knowledge Campus…'}</p>
            <span className="entering-place-sub">Preparing interactive interior</span>
          </div>
        </div>
      )}

      {game.error && <p className="scene-error" role="alert">{game.error}</p>}

      {activity && (
        <ActivityDialog
          key={activity}
          station={activity}
          skipGreeting={game.directActivity}
          onClose={game.closeActivity}
        />
      )}

      {boardEditorOpen && scene !== 'campus' && (
        <BoardEditorModal
          room={scene}
          onClose={() => {
            setBoardEditorOpen(false)
            focus.current?.focus()
          }}
        />
      )}

      {walk && status === 'ready' && !isOverlayActive && scene === 'teach' && (
        <ReverseClassroomInWorldBar onOpenFullStudio={() => {
          unlockView()
          game.openStationActivity()
        }} />
      )}

      <LogoCutoutPreloader
        ready={status !== 'loading'}
        alwaysPlay
        subtitle={
          scene === 'campus'
            ? '3D Knowledge Campus'
            : `Entering ${campus.districts.find((d) => d.id === scene)?.name ?? rooms[scene].name}`
        }
        logoTargetSelector='[data-campus-logo="true"]'
        onComplete={handlePreloaderComplete}
      />

      <CampusGuideModal open={guideOpen && status === 'ready'} onClose={handleCloseGuide} />

      <AvatarSelectorModal
        open={avatarOpen && status === 'ready'}
        currentGender={avatarGender}
        canCancel={avatarChosen}
        onConfirm={handleConfirmAvatar}
        onCancel={handleCancelAvatar}
      />

      {status === 'lost' && <ViewportError message="The browser lost the 3D view." onRetry={onRetry} />}
    </div>
  )
}

export default function App() {
  const antialias = useCampusStore((state) => graphicsPresets[state.graphicsPreset].antialias)
  const [attempt, setAttempt] = useState(0)
  const [pathname, setPathname] = useState(() => window.location.pathname)
  const [panel, setPanel] = useState<CampusPanel>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const retry = () => setAttempt((count) => count + 1)

  const handleOpenGuide = useCallback(() => {
    unlockView()
    setPanel(null)
    setAvatarOpen(false)
    setGuideOpen(true)
  }, [])

  const handleCloseGuide = useCallback(() => {
    setGuideOpen(false)
  }, [])

  const handleOpenAvatar = useCallback(() => {
    unlockView()
    setPanel(null)
    setGuideOpen(false)
    setAvatarOpen(true)
  }, [])

  const handleCloseAvatar = useCallback(() => {
    setAvatarOpen(false)
  }, [])

  const handleToggleMap = useCallback(() => {
    unlockView()
    setGuideOpen(false)
    setAvatarOpen(false)
    setPanel((current) => (current === 'map' ? null : 'map'))
  }, [])

  useEffect(() => {
    const syncRoute = () => {
      const nextPath = window.location.pathname
      setPathname(nextPath)
      if (isLandingRoute(nextPath) || isDashboardRoute(nextPath)) {
        setPanel(null)
        setGuideOpen(false)
        setAvatarOpen(false)
      }
    }
    window.addEventListener('popstate', syncRoute)
    window.addEventListener('codyssey:route', syncRoute)
    return () => {
      window.removeEventListener('popstate', syncRoute)
      window.removeEventListener('codyssey:route', syncRoute)
    }
  }, [])

  const campusShellRef = useRef<HTMLDivElement>(null)
  const isCampusView = !isLandingRoute(pathname) && !isDashboardRoute(pathname)

  useEffect(() => {
    if (!isCampusView) return
    window.scrollTo(0, 0)
    const shell = campusShellRef.current
    if (!shell) return

    const preventViewportOverscroll = (event: WheelEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null
      if (
        target?.closest(
          '.activity-dialog, .gameplay-panel, .campus-guide-body, .avatar-modal-shell, .iso-map-shell, .iso-map-sidebar, .edu-workspace-fullpage, .edu-scroll-box, .edu-chat-log, .campus-mentor-chat, .monaco-editor, textarea',
        )
      ) {
        return
      }
      event.preventDefault()
    }

    shell.addEventListener('wheel', preventViewportOverscroll, { passive: false })
    return () => {
      shell.removeEventListener('wheel', preventViewportOverscroll)
    }
  }, [isCampusView])

  if (isLandingRoute(pathname)) {
    return (
      <RenderBoundary
        key={`landing-${attempt}`}
        fallback={<ViewportError message="Something went wrong loading the home page." onRetry={retry} />}
      >
        <Suspense fallback={null}>
          <LandingPage />
        </Suspense>
      </RenderBoundary>
    )
  }

  if (isDashboardRoute(pathname)) {
    return (
      <RenderBoundary
        key={`dashboard-${attempt}`}
        fallback={<ViewportError message="Something went wrong loading the Student Dashboard." onRetry={retry} />}
      >
        <Suspense fallback={<div className="viewport-message" role="status">Loading Student Dashboard…</div>}>
          <StudentDashboard />
        </Suspense>
      </RenderBoundary>
    )
  }

  return (
    <div className="campus-shell" ref={campusShellRef}>
      <div className="campus-top-right-stack">
        <CampusHud onOpenGuide={handleOpenGuide} onOpenAvatar={handleOpenAvatar} />
        <footer className="campus-tools">
          <div className="viewport-caption">
            <p>Campus greybox</p>
            <p>{campus.dimensions.width} × {campus.dimensions.depth} units</p>
          </div>
          <CampusMinimap onOpenMap={handleToggleMap} />
        </footer>
      </div>
      <main className="campus-workspace" aria-label="3D campus greybox">
        <section className="campus-viewport" aria-label="Campus viewport">
          <RenderBoundary
            key={`${antialias}-${attempt}`}
            fallback={<ViewportError message="The 3D view couldn’t start. Check that your browser supports WebGL 2." onRetry={retry} />}
          >
            <Viewport
              onRetry={retry}
              panel={panel}
              setPanel={setPanel}
              guideOpen={guideOpen}
              avatarOpen={avatarOpen}
              onOpenAvatar={handleOpenAvatar}
              onCloseAvatar={handleCloseAvatar}
              onCloseGuide={handleCloseGuide}
            />
          </RenderBoundary>
        </section>
      </main>
    </div>
  )
}
