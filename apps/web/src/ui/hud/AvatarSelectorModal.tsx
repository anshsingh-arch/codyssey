import { useEffect, useState } from 'react'
import { Check, Sparkles } from 'lucide-react'
import { AVATAR_PROFILES, type AvatarGender } from '../../state/useCampusStore'
import './AvatarSelectorModal.css'

/** Crisp isometric voxel character illustration matching our 3D Pip & Patch avatars 1-to-1. */
function VoxelAvatarPreviewSvg({ gender }: { gender: AvatarGender }) {
  const isFemale = gender === 'female'
  const hairMain = isFemale ? '#5B3620' : '#432717'
  const hairLight = isFemale ? '#704429' : '#583420'
  const hairDark = isFemale ? '#3F2414' : '#2E1A0E'
  const pantsMain = isFemale ? '#242024' : '#513422'
  const pantsDark = isFemale ? '#171418' : '#3C2518'
  const accentCol = isFemale ? '#E8636F' : '#F6AE3C'

  return (
    <svg viewBox="0 0 220 220" className="avatar-voxel-svg" aria-hidden="true">
      <defs>
        <radialGradient id={`av-glow-${gender}`} cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor={isFemale ? '#E8636F' : '#F6AE3C'} stopOpacity="0.28" />
          <stop offset="65%" stopColor="#1D2F54" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#091326" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft nocturnal studio spotlight & twinkling stars */}
      <circle cx="110" cy="112" r="96" fill={`url(#av-glow-${gender})`} />
      <circle cx="34" cy="34" r="1.8" fill="#FFF7DF" opacity="0.7" />
      <circle cx="182" cy="46" r="1.5" fill="#BBD8FF" opacity="0.75" />
      <circle cx="48" cy="156" r="1.4" fill="#FFE599" opacity="0.55" />
      <circle cx="176" cy="148" r="1.7" fill="#FFFFFF" opacity="0.6" />

      {/* Ground contact shadow */}
      <ellipse cx="110" cy="192" rx="44" ry="12" fill="#050A14" opacity="0.55" />

      {/* Left & Right Voxel Legs + Sneakers */}
      <g>
        {/* Left leg */}
        <rect x="82" y="138" width="22" height="36" rx="2" fill={pantsDark} stroke="#141010" strokeWidth="2.2" />
        <rect x="82" y="138" width="16" height="36" fill={pantsMain} />
        {/* Right leg */}
        <rect x="114" y="138" width="22" height="36" rx="2" fill={pantsDark} stroke="#141010" strokeWidth="2.2" />
        <rect x="114" y="138" width="16" height="36" fill={pantsMain} />
        {/* Male cargo pocket */}
        {!isFemale && (
          <rect x="131" y="149" width="6" height="12" rx="1" fill="#3B2416" stroke="#141010" strokeWidth="1.5" />
        )}
        {/* White & navy sneakers */}
        <rect x="78" y="172" width="28" height="14" rx="2" fill="#F5F3EE" stroke="#141010" strokeWidth="2.2" />
        <rect x="78" y="181" width="28" height="5" fill="#273147" />
        <rect x="94" y="175" width="10" height="5" fill="#2F436B" />

        <rect x="112" y="172" width="28" height="14" rx="2" fill="#F5F3EE" stroke="#141010" strokeWidth="2.2" />
        <rect x="112" y="181" width="28" height="5" fill="#273147" />
        <rect x="128" y="175" width="10" height="5" fill="#2F436B" />
      </g>

      {/* Female Pleated Navy Skirt OR Male Utility Belt */}
      {isFemale ? (
        <g>
          <rect x="74" y="126" width="72" height="19" rx="2" fill="#263554" stroke="#141010" strokeWidth="2.2" />
          <line x1="90" y1="127" x2="90" y2="144" stroke="#182238" strokeWidth="2.4" />
          <line x1="108" y1="127" x2="108" y2="144" stroke="#182238" strokeWidth="2.4" />
          <line x1="126" y1="127" x2="126" y2="144" stroke="#182238" strokeWidth="2.4" />
          <rect x="131" y="131" width="6" height="6" fill="#F6AE3C" />
        </g>
      ) : (
        <g>
          <rect x="78" y="131" width="64" height="10" rx="1.5" fill="#2C221D" stroke="#141010" strokeWidth="2" />
          <rect x="103" y="132" width="14" height="8" fill="#F6AE3C" stroke="#141010" strokeWidth="1.5" />
        </g>
      )}

      {/* Left & Right Articulated Hoodie Arms */}
      <g>
        {/* Left arm */}
        <rect x="59" y="88" width="19" height="38" rx="2" fill="#E6DFD6" stroke="#141010" strokeWidth="2.2" />
        <rect x="61" y="126" width="15" height="11" rx="2" fill="#F3CBB0" stroke="#141010" strokeWidth="2" />
        {/* Right arm */}
        <rect x="142" y="88" width="19" height="38" rx="2" fill="#F4EFE7" stroke="#141010" strokeWidth="2.2" />
        <rect x="144" y="126" width="15" height="11" rx="2" fill="#F3CBB0" stroke="#141010" strokeWidth="2" />
      </g>

      {/* Cream-White Code-Emblem Hoodie Torso */}
      <rect x="77" y="84" width="66" height="48" rx="3" fill="#F4EFE7" stroke="#141010" strokeWidth="2.4" />
      <rect x="88" y="114" width="44" height="14" rx="2" fill="#E5DDD2" stroke="#141010" strokeWidth="1.6" />

      {/* Lanyard & Campus ID Badge + Code Emblem */}
      <path d="M98 86 L104 108 L116 108 L122 86" fill="none" stroke="#C93645" strokeWidth="3.5" strokeLinejoin="round" />
      <rect x="103" y="102" width="14" height="16" rx="2" fill="#FFFFFF" stroke="#141010" strokeWidth="1.8" />
      <rect x="106" y="106" width="8" height="4" fill="#E8636F" />
      <rect x="126" y="103" width="9" height="7" rx="1" fill={accentCol} stroke="#141010" strokeWidth="1.4" />

      {/* Studio Headphones around collar */}
      <rect x="81" y="82" width="11" height="18" rx="2.5" fill="#242C3E" stroke="#141010" strokeWidth="2" />
      <rect x="83" y="86" width="4" height="10" fill={accentCol} />
      <rect x="128" y="82" width="11" height="18" rx="2.5" fill="#242C3E" stroke="#141010" strokeWidth="2" />
      <rect x="133" y="86" width="4" height="10" fill={accentCol} />

      {/* Chunky Voxel Head */}
      <g>
        {/* Back/side hair silhouette */}
        <rect x="68" y="34" width="84" height={isFemale ? 56 : 38} rx="4" fill={hairDark} stroke="#141010" strokeWidth="2.4" />
        {/* Ears */}
        <rect x="65" y="54" width="8" height="14" rx="1.5" fill="#E8BC9F" stroke="#141010" strokeWidth="2" />
        <rect x="147" y="54" width="8" height="14" rx="1.5" fill="#E8BC9F" stroke="#141010" strokeWidth="2" />
        {/* Face block */}
        <rect x="74" y="38" width="72" height="50" rx="3" fill="#F3CBB0" stroke="#141010" strokeWidth="2.4" />

        {/* Pixel Eyes with crisp white glints */}
        <rect x="86" y="55" width="13" height="15" rx="1.5" fill="#FFFFFF" stroke="#141010" strokeWidth="1.6" />
        <rect x="90" y="57" width="8" height="12" fill="#1B263D" />
        <rect x="94" y="58" width="3.5" height="3.5" fill="#FFFFFF" />

        <rect x="121" y="55" width="13" height="15" rx="1.5" fill="#FFFFFF" stroke="#141010" strokeWidth="1.6" />
        <rect x="122" y="57" width="8" height="12" fill="#1B263D" />
        <rect x="126" y="58" width="3.5" height="3.5" fill="#FFFFFF" />

        {/* Eyebrows */}
        <rect x="87" y="50" width="11" height="3.5" fill={hairMain} />
        <rect x="122" y="50" width="11" height="3.5" fill={hairMain} />

        {/* Cheerful voxel smile & female rosy cheeks */}
        <path d="M104 75 Q110 80 116 75" fill="none" stroke="#B84B58" strokeWidth="3" strokeLinecap="round" />
        {isFemale && (
          <>
            <rect x="79" y="71" width="10" height="5.5" rx="1.5" fill="#F29AA6" opacity="0.85" />
            <rect x="131" y="71" width="10" height="5.5" rx="1.5" fill="#F29AA6" opacity="0.85" />
          </>
        )}

        {/* Layered Voxel Hair Cap, Studs & Bangs */}
        <rect x="70" y="27" width="80" height="17" rx="3" fill={hairMain} stroke="#141010" strokeWidth="2.4" />
        {/* Chunky top voxel hair studs */}
        <rect x="84" y="20" width="24" height="9" rx="2" fill={hairLight} stroke="#141010" strokeWidth="2" />
        <rect x="114" y="21" width="20" height="8" rx="2" fill={hairMain} stroke="#141010" strokeWidth="2" />
        {/* Forehead bangs */}
        <rect x="78" y="39" width="18" height="9" fill={hairLight} />
        <rect x="116" y="39" width="22" height="8" fill={hairLight} />
        {/* Side hair locks (long for Pip, neat sideburns for Patch) */}
        <rect x="70" y="42" width="9" height={isFemale ? 44 : 18} fill={hairMain} stroke="#141010" strokeWidth="1.8" />
        <rect x="141" y="42" width="9" height={isFemale ? 44 : 18} fill={hairMain} stroke="#141010" strokeWidth="1.8" />
      </g>
    </svg>
  )
}

function AvatarSelectorModalBody({
  currentGender,
  canCancel,
  onConfirm,
  onCancel,
}: {
  currentGender: AvatarGender
  canCancel: boolean
  onConfirm: (gender: AvatarGender) => void
  onCancel: () => void
}) {
  const [selected, setSelected] = useState<AvatarGender>(currentGender)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && canCancel) {
        onCancel()
      } else if (event.key === 'ArrowLeft') {
        setSelected('female')
      } else if (event.key === 'ArrowRight') {
        setSelected('male')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canCancel, onCancel])

  const activeProfile = AVATAR_PROFILES[selected]

  return (
    <div
      className="avatar-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-modal-title"
      onClick={(event) => {
        if (canCancel && event.target === event.currentTarget) onCancel()
      }}
    >
      <div className="avatar-modal-shell">
        <header className="avatar-modal-head">
          <p className="avatar-modal-eyebrow">
            <Sparkles size={14} strokeWidth={2.4} />
            <span>KNOWLEDGE CAMPUS · VIRTUAL WORLD</span>
          </p>
          <h2 id="avatar-modal-title" className="avatar-modal-title">Choose Your Avatar</h2>
          <p className="avatar-modal-subtitle">
            Pick whether you want to explore the 3D night campus as a female or male character. You can switch avatars anytime from the top bar.
          </p>
        </header>

        <div className="avatar-card-grid" role="radiogroup" aria-label="Choose character avatar">
          {(['female', 'male'] as const).map((gender) => {
            const profile = AVATAR_PROFILES[gender]
            const isSelected = selected === gender
            return (
              <button
                key={gender}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`avatar-choice-card ${isSelected ? 'is-selected' : ''} avatar-choice-${gender}`}
                onClick={() => setSelected(gender)}
              >
                <div className="avatar-stage">
                  {isSelected && (
                    <span className="avatar-selected-pill">
                      <Check size={13} strokeWidth={3} />
                      <span>Selected</span>
                    </span>
                  )}
                  <span className="avatar-gender-chip">{profile.genderLabel}</span>
                  <VoxelAvatarPreviewSvg gender={gender} />
                </div>

                <div className="avatar-card-meta">
                  <div className="avatar-card-title-row">
                    <strong>{profile.name}</strong>
                    <span className="avatar-role-badge">{profile.badge}</span>
                  </div>
                  <p>{profile.description}</p>
                </div>
              </button>
            )
          })}
        </div>

        <footer className="avatar-modal-foot">
          {canCancel && (
            <button type="button" className="avatar-btn-cancel" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button
            type="button"
            className="avatar-btn-confirm"
            onClick={() => onConfirm(selected)}
          >
            Enter Virtual World as {activeProfile.name}
          </button>
        </footer>
      </div>
    </div>
  )
}

export function AvatarSelectorModal({
  open,
  currentGender,
  canCancel = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  currentGender: AvatarGender
  canCancel?: boolean
  onConfirm: (gender: AvatarGender) => void
  onCancel: () => void
}) {
  if (!open) return null
  return (
    <AvatarSelectorModalBody
      currentGender={currentGender}
      canCancel={canCancel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}
