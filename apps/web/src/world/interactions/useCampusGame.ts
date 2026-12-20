import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { campus } from '../config/campus'
import type { DistrictId, Point3 } from '../config/types'
import { nearbyAction, rooms, roomSpawn, roomStation, type Action, type ObjectiveId, type SceneId, type StationId } from './districtScenes'
import { unlockView } from '../player/lookInput'
import { useCampusStore } from '../../state/useCampusStore'
import { navigateCampusUrl, parseCampusRoute, stationBasePath } from '../../features/edu/campusRouter'

const questKey = 'codyssey.exploration.v1'
const stateKey = 'codyssey.campus.state.v1'

function readQuest(): ObjectiveId[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(questKey) ?? '[]')
    const allowed = new Set(['guide', 'plaza', 'learn', 'teacher', 'practice', 'student', 'compete'])
    return Array.isArray(data) ? [...new Set(data.filter((id): id is ObjectiveId => allowed.has(id)))] : []
  } catch { return [] }
}

interface SavedCampusState {
  scene: SceneId
  position: Point3
  exterior: Point3
}

function readSavedState(): SavedCampusState | null {
  try {
    const raw = sessionStorage.getItem(stateKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SavedCampusState>
    if (parsed.scene && Array.isArray(parsed.position) && parsed.position.length === 3) {
      return {
        scene: parsed.scene,
        position: parsed.position as Point3,
        exterior: Array.isArray(parsed.exterior) && parsed.exterior.length === 3
          ? (parsed.exterior as Point3)
          : campus.spawn.position,
      }
    }
    return null
  } catch { return null }
}

function writeSavedState(state: SavedCampusState) {
  try {
    sessionStorage.setItem(stateKey, JSON.stringify(state))
  } catch { /* Storage can be unavailable. */ }
}

function buildInitialGameSetup() {
  const route = parseCampusRoute()
  const saved = readSavedState()
  const scene: SceneId = route.fromUrl ? route.scene : (saved?.scene ?? 'campus')
  const start: Point3 = route.fromUrl
    ? (route.activity
      ? (route.scene === 'campus' ? campus.spawn.guide : roomStation)
      : (route.scene === 'campus' ? campus.spawn.position : roomSpawn))
    : (saved?.position ?? campus.spawn.position)
  const exterior: Point3 =
    saved?.exterior ??
    (scene !== 'campus'
      ? (campus.districts.find((d) => d.id === scene)?.interaction.center ?? campus.spawn.position)
      : campus.spawn.position)
  return {
    scene,
    start,
    exterior,
    activity: route.activity,
    arrival: scene === 'campus' && !saved && !route.fromUrl,
  }
}

export function useCampusGame(focus: RefObject<HTMLDivElement | null>) {
  const [initial] = useState(buildInitialGameSetup)

  const [walk, setWalk] = useState<{ start: Point3; attempt: number; arrival: boolean } | null>(
    () => ({ start: initial.start, attempt: 0, arrival: initial.arrival }),
  )
  const [scene, setScene] = useState<SceneId>(initial.scene)
  const [action, setAction] = useState<Action>()
  const [activity, setActivity] = useState<StationId | undefined>(initial.activity)
  const [directActivity, setDirectActivity] = useState<boolean>(Boolean(initial.activity))
  const [loading, setLoading] = useState(false)
  const [enteringLabel, setEnteringLabel] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [seated, setSeated] = useState<{ seat: Point3; stand: Point3; yaw?: number; benchId?: string } | null>(null)
  const [progress, setProgress] = useState(readQuest)
  const transition = useRef(false)
  const position = useRef<Point3>(initial.start)
  const exterior = useRef<Point3>(initial.exterior)
  const lastSavedPos = useRef<Point3>(initial.start)
  const lastSaveTime = useRef(0)
  const serial = useRef(0)

  useEffect(() => {
    try { localStorage.setItem(questKey, JSON.stringify(progress)) } catch { /* Storage can be unavailable. */ }
  }, [progress])

  // Sync browser Back/Forward buttons with 3D scene & activity dialog
  useEffect(() => {
    const onPopState = () => {
      const next = parseCampusRoute()
      setScene(next.scene)
      setActivity(next.activity)
      setDirectActivity(Boolean(next.activity))
      if (next.scene === 'campus') {
        const targetPos = exterior.current || campus.spawn.position
        position.current = targetPos
        setWalk({ start: targetPos, attempt: ++serial.current, arrival: false })
      } else if (!next.activity) {
        position.current = roomSpawn
        setWalk({ start: roomSpawn, attempt: ++serial.current, arrival: false })
      }
    }
    window.addEventListener('popstate', onPopState)
    window.addEventListener('codyssey:route', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('codyssey:route', onPopState)
    }
  }, [])

  const record = useCallback((id: ObjectiveId) => {
    setProgress((current) => current.includes(id) ? current : [...current, id])
  }, [])

  function start(point: Point3) {
    setSeated(null)
    position.current = point
    setAction(undefined)
    setWalk({ start: point, attempt: ++serial.current, arrival: false })
    writeSavedState({ scene, position: point, exterior: exterior.current })
    focus.current?.focus()
  }

  const travelTo = useCallback((point: Point3) => {
    setSeated(null)
    setScene('campus')
    setActivity(undefined)
    setDirectActivity(false)
    setAction(undefined)
    position.current = point
    exterior.current = point
    setWalk({ start: point, attempt: ++serial.current, arrival: false })
    writeSavedState({ scene: 'campus', position: point, exterior: point })
    navigateCampusUrl('/campus')
    focus.current?.focus()
  }, [focus])

  const onPosition = useCallback((point: Point3, targeted = true) => {
    if (seated) return
    const prev = position.current
    const movedSq =
      (point[0] - prev[0]) ** 2 +
      (point[1] - prev[1]) ** 2 +
      (point[2] - prev[2]) ** 2
    position.current = point

    const currentMapPlayer = useCampusStore.getState().mapPlayer
    if (!currentMapPlayer || currentMapPlayer.scene !== scene || movedSq > 0.0004) {
      useCampusStore.setState({ mapPlayer: { position: point, scene } })
    }

    const now = performance.now()
    const savedPrev = lastSavedPos.current
    const savedDistSq =
      (point[0] - savedPrev[0]) ** 2 +
      (point[1] - savedPrev[1]) ** 2 +
      (point[2] - savedPrev[2]) ** 2
    if (savedDistSq > 0.0625 || now - lastSaveTime.current > 750) {
      lastSavedPos.current = point
      lastSaveTime.current = now
      writeSavedState({ scene, position: point, exterior: exterior.current })
    }

    const next = targeted ? nearbyAction(scene, point) : undefined
    setAction((current) => current?.label === next?.label ? current : next)
    if (scene === 'campus' && Math.hypot(point[0], point[2]) <= campus.plaza.radius) record('plaza')
  }, [scene, record, seated])

  async function enter(district: DistrictId) {
    setSeated(null)
    transition.current = true
    const districtName = campus.districts.find((d) => d.id === district)?.name ?? rooms[district].name
    setEnteringLabel(`Entering ${districtName}…`)
    setLoading(true)
    setError('')
    exterior.current = position.current
    try {
      await Promise.all([
        import('../scene/DistrictRoom'),
        new Promise((resolve) => window.setTimeout(resolve, 680)),
      ])
      setScene(district)
      position.current = roomSpawn
      setAction(undefined)
      setWalk({ start: roomSpawn, attempt: ++serial.current, arrival: false })
      writeSavedState({ scene: district, position: roomSpawn, exterior: exterior.current })
      navigateCampusUrl(`/district/${district}`)
      if (district !== 'teach') record(district)
      focus.current?.focus()
    } catch {
      setError(`Could not load ${districtName}. You are still on campus.`)
    } finally {
      transition.current = false
      setLoading(false)
      setEnteringLabel(null)
    }
  }

  const exitRoom = useCallback((toSpawn = false) => {
    setSeated(null)
    const returnPos = toSpawn ? campus.spawn.position : (exterior.current || campus.spawn.position)
    setScene('campus')
    setActivity(undefined)
    setDirectActivity(false)
    setAction(undefined)
    position.current = returnPos
    setWalk({ start: returnPos, attempt: ++serial.current, arrival: false })
    writeSavedState({ scene: 'campus', position: returnPos, exterior: returnPos })
    navigateCampusUrl('/campus')
    focus.current?.focus()
  }, [focus])

  function interact() {
    if (transition.current || activity) return
    if (seated) {
      const standPos = seated.stand
      setSeated(null)
      start(standPos)
      return
    }
    if (!action) return
    if (action.id === 'sit') {
      unlockView()
      setSeated({
        seat: action.seat,
        stand: position.current,
        ...(action.yaw !== undefined ? { yaw: action.yaw } : {}),
        ...(action.benchId !== undefined ? { benchId: action.benchId } : {}),
      })
      setAction({ id: 'sit', seat: action.seat, label: 'Stand up' })
      focus.current?.focus()
      return
    }
    if (action.id === 'entry') void enter(action.district)
    if (action.id === 'exit') {
      exitRoom(false)
    }
    if (action.id === 'talk') {
      if (action.station === 'student' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const text = useCampusStore.getState().soraSpeech.text
        useCampusStore.getState().setSoraSpeech(text, true)
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.onend = () => useCampusStore.getState().setSoraSpeech(text, false)
        utterance.onerror = () => useCampusStore.getState().setSoraSpeech(text, false)
        window.speechSynthesis.speak(utterance)
      }
      setDirectActivity(false)
      setActivity(action.station)
      navigateCampusUrl(stationBasePath(action.station))
      if (action.station === 'guide' || action.station === 'teacher' || action.station === 'student') record(action.station)
    }
  }

  function openStationActivity() {
    if (scene === 'campus' || activity) return
    const station = rooms[scene].station
    setDirectActivity(true)
    setActivity(station)
    navigateCampusUrl(stationBasePath(station))
    if (station === 'teacher' || station === 'student') record(station)
  }

  function openSeatedActivity() {
    if (!seated) return
    openStationActivity()
  }

  function closeActivity() {
    setActivity(undefined)
    setDirectActivity(false)
    navigateCampusUrl(scene === 'campus' ? '/campus' : `/district/${scene}`)
    focus.current?.focus()
  }

  return { walk, scene, action, activity, directActivity, loading, enteringLabel, error, progress,
    seated: seated
      ? {
          seat: seated.seat,
          ...(seated.yaw !== undefined ? { yaw: seated.yaw } : {}),
          ...(seated.benchId !== undefined ? { benchId: seated.benchId } : {}),
        }
      : null,
    start, travelTo, onPosition, interact, exitRoom, openSeatedActivity, openStationActivity, closeActivity, inspect: () => {
      setWalk(null)
      useCampusStore.setState({ mapPlayer: null, cameraTarget: 'overview' })
    } }
}
