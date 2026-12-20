import { create } from 'zustand'
import { env } from '../config/env'
import type { GraphicsPreset } from '../world/config/graphics'
import type { CameraTarget } from '../world/interactions/cameraTargets'
import type { DistrictId, Point3 } from '../world/config/types'
import type { ObjectiveId, SceneId } from '../world/interactions/districtScenes'

export type AvatarGender = 'female' | 'male'

export interface AvatarProfile {
  id: AvatarGender
  name: string
  genderLabel: string
  badge: string
  description: string
}

export const AVATAR_PROFILES: Record<AvatarGender, AvatarProfile> = {
  female: {
    id: 'female',
    name: 'Pip',
    genderLabel: 'Female',
    badge: 'Voxel Explorer',
    description: 'Equipped with studio headphones, pleated skirt, code emblem hoodie, and explorer backpack.',
  },
  male: {
    id: 'male',
    name: 'Patch',
    genderLabel: 'Male',
    badge: 'Voxel Builder',
    description: 'Equipped with studio headphones, patch-adorned hoodie, utility belt, and builder backpack.',
  },
}

const AVATAR_STORAGE_KEY = 'codyssey.avatar.v1'

function readSavedAvatar(): AvatarGender {
  try {
    const saved = localStorage.getItem(AVATAR_STORAGE_KEY)
    if (saved === 'male' || saved === 'female') return saved
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
  return 'female'
}

function saveAvatar(gender: AvatarGender) {
  try {
    localStorage.setItem(AVATAR_STORAGE_KEY, gender)
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
}

interface CampusState {
  cameraTarget: CameraTarget
  graphicsPreset: GraphicsPreset
  mapPlayer: { position: Point3; scene: SceneId } | null
  objective: ObjectiveId | undefined
  mentorSpeaking: boolean
  soraSpeech: { text: string; speaking: boolean }
  boardText: Partial<Record<DistrictId, string>>
  boardEditorOpen: boolean
  avatarGender: AvatarGender
  avatarChosen: boolean
  setCameraTarget: (target: CameraTarget) => void
  setGraphicsPreset: (preset: GraphicsPreset) => void
  setSoraSpeech: (text: string, speaking?: boolean) => void
  setBoardText: (room: DistrictId, text: string) => void
  setBoardEditorOpen: (open: boolean) => void
  setAvatarGender: (gender: AvatarGender) => void
  confirmAvatarChoice: (gender: AvatarGender) => void
}

export const useCampusStore = create<CampusState>((set) => ({
  cameraTarget: 'spawn',
  mapPlayer: null,
  objective: undefined,
  graphicsPreset: env.defaultGraphics,
  mentorSpeaking: false,
  soraSpeech: {
    text: 'Wait... if a list has 4 items, why does items[4] crash?',
    speaking: false,
  },
  boardText: {},
  boardEditorOpen: false,
  avatarGender: readSavedAvatar(),
  avatarChosen: false,
  setCameraTarget: (cameraTarget) => set({ cameraTarget }),
  setGraphicsPreset: (graphicsPreset) => set({ graphicsPreset }),
  setSoraSpeech: (text, speaking = false) => set({ soraSpeech: { text, speaking } }),
  setBoardText: (room, text) =>
    set((state) => ({ boardText: { ...state.boardText, [room]: text } })),
  setBoardEditorOpen: (boardEditorOpen) => set({ boardEditorOpen }),
  setAvatarGender: (avatarGender) => {
    saveAvatar(avatarGender)
    set({ avatarGender })
  },
  confirmAvatarChoice: (avatarGender) => {
    saveAvatar(avatarGender)
    set({ avatarGender, avatarChosen: true })
  },
}))
