import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Compass,
  Footprints,
  Map,
  MessageSquareCode,
  Sparkles,
  Swords,
  Terminal,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useReducedMotion } from '../../world/config/useReducedMotion'
import './CampusGuideModal.css'

interface GuideCardItem {
  id: string
  icon: LucideIcon
  title: string
  subtitle: string
}

interface GuideStep {
  number: number
  tabLabel: string
  heading: string
  description: string
  cards: readonly [GuideCardItem, GuideCardItem, GuideCardItem]
}

const GUIDE_STEPS: readonly [GuideStep, GuideStep, GuideStep] = [
  {
    number: 1,
    tabLabel: 'Welcome',
    heading: 'Find your way around',
    description:
      'Use the map and marked entrances to find classes, practice areas, and places to meet.',
    cards: [
      {
        id: 'bearings',
        icon: Map,
        title: 'Get your bearings',
        subtitle: 'Explore the campus map and the marked district entrances.',
      },
      {
        id: 'learn-place',
        icon: BookOpen,
        title: 'Find a place to learn',
        subtitle: 'Step into Temple Classroom or pick up your current coding track.',
      },
      {
        id: 'mentor-room',
        icon: Users,
        title: 'Visit Astra, your AI Mentor',
        subtitle: 'Walk up to Astra on Knowledge Campus or sit on a center bench by the Indian Flag.',
      },
    ],
  },
  {
    number: 2,
    tabLabel: 'Learn',
    heading: 'Build, teach & duel live',
    description:
      'Every building on campus unlocks an interactive engineering room tied directly to your XP and streaks.',
    cards: [
      {
        id: 'coding-labs',
        icon: Terminal,
        title: 'Hands-on Coding Labs',
        subtitle: 'Solve real backend, frontend, database, and Python tasks in-world.',
      },
      {
        id: 'reverse-classroom',
        icon: MessageSquareCode,
        title: 'Reverse Classroom Studio',
        subtitle: 'Teach Sora by voice or text and prove genuine concept mastery.',
      },
      {
        id: 'coding-arena',
        icon: Swords,
        title: 'Coding & Debugging Arena',
        subtitle: 'Crack live debugging duels and DSA runs to earn Campus Wallet XP.',
      },
    ],
  },
  {
    number: 3,
    tabLabel: 'Explore',
    heading: 'Move freely at your pace',
    description:
      'Walk the sunlit walkways in first- or third-person, quick-travel to any district, or check your quest tracker.',
    cards: [
      {
        id: 'walk-controls',
        icon: Footprints,
        title: 'Walk, look & zoom smoothly',
        subtitle: 'Move with WASD or arrow keys, drag on mouse/trackpad to look, and scroll or pinch to zoom.',
      },
      {
        id: 'shortcuts',
        icon: Compass,
        title: 'Instant keyboard shortcuts',
        subtitle: 'Press E to interact, Shift to sprint, M for the map, and V to switch camera view.',
      },
      {
        id: 'journey-tracker',
        icon: Sparkles,
        title: 'Follow your Knowledge Journey',
        subtitle: 'Track milestones top-left and inspect rewards inside Campus Wallet.',
      },
    ],
  },
]

function readLearnerFirstName(): string {
  try {
    const raw = window.localStorage.getItem('codyssey_demo_user')?.trim()
    if (raw) {
      const firstWord = raw.split(/\s+/)[0]
      if (firstWord) return firstWord
    }
  } catch {
    // Ignore storage restrictions
  }
  return 'Ansh'
}

/** Original crisp architectural/pixel SVG of the sunlit Codyssey Campus Gateway */
function CampusGatewayIllustration() {
  return (
    <svg
      className="campus-guide-art-svg"
      viewBox="0 0 340 162"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Crisp stepped pixel clouds */}
      <g fill="#FFF9F3">
        <rect x="24" y="42" width="44" height="8" />
        <rect x="36" y="34" width="24" height="8" />
        <rect x="44" y="29" width="12" height="5" />

        <rect x="262" y="26" width="52" height="9" />
        <rect x="274" y="18" width="28" height="8" />
        <rect x="284" y="13" width="12" height="5" />
      </g>

      {/* Pixel meadow & lawn checkerboard strip */}
      <rect x="0" y="96" width="340" height="44" fill="#A9C884" />
      <g fill="#9BBF75">
        <rect x="0" y="96" width="20" height="14" />
        <rect x="40" y="96" width="20" height="14" />
        <rect x="80" y="96" width="20" height="14" />
        <rect x="240" y="96" width="20" height="14" />
        <rect x="280" y="96" width="20" height="14" />
        <rect x="320" y="96" width="20" height="14" />
        <rect x="20" y="110" width="20" height="14" />
        <rect x="60" y="110" width="20" height="14" />
        <rect x="260" y="110" width="20" height="14" />
        <rect x="300" y="110" width="20" height="14" />
      </g>
      <line x1="0" y1="96" x2="340" y2="96" stroke="#6E9254" strokeWidth="2" />

      {/* Left stepped pixel bush */}
      <g>
        <rect x="34" y="112" width="32" height="18" fill="#50744D" />
        <rect x="40" y="106" width="20" height="8" fill="#638A5C" />
        <rect x="52" y="112" width="14" height="18" fill="#3C5B3D" />
      </g>

      {/* Right stepped pixel bush */}
      <g>
        <rect x="274" y="116" width="30" height="16" fill="#50744D" />
        <rect x="280" y="110" width="18" height="8" fill="#638A5C" />
        <rect x="292" y="116" width="12" height="16" fill="#3C5B3D" />
      </g>

      {/* Ascending golden sandstone entrance stairs */}
      <rect x="112" y="96" width="116" height="10" fill="#FFE8B6" />
      <rect x="104" y="106" width="132" height="10" fill="#FFDD9A" />
      <rect x="94" y="116" width="152" height="10" fill="#FFD17E" />
      <rect x="84" y="126" width="172" height="10" fill="#F5BE68" />
      <line x1="112" y1="106" x2="228" y2="106" stroke="#E5B869" strokeWidth="1.5" />
      <line x1="104" y1="116" x2="236" y2="116" stroke="#DCA956" strokeWidth="1.5" />
      <line x1="94" y1="126" x2="246" y2="126" stroke="#D39D49" strokeWidth="1.5" />

      {/* Gateway Pillars */}
      {/* Left pillar */}
      <rect x="84" y="68" width="36" height="48" fill="#FFE6B5" stroke="#111111" strokeWidth="2.4" />
      <rect x="120" y="68" width="5" height="48" fill="#D59E5E" stroke="#111111" strokeWidth="2" />
      <line x1="86" y1="80" x2="118" y2="80" stroke="#E6BF82" strokeWidth="2" />
      <line x1="86" y1="92" x2="118" y2="92" stroke="#E6BF82" strokeWidth="2" />
      <line x1="86" y1="104" x2="118" y2="104" stroke="#E6BF82" strokeWidth="2" />

      {/* Right pillar */}
      <rect x="220" y="68" width="36" height="48" fill="#FFE6B5" stroke="#111111" strokeWidth="2.4" />
      <rect x="256" y="68" width="5" height="48" fill="#D59E5E" stroke="#111111" strokeWidth="2" />
      <line x1="222" y1="80" x2="254" y2="80" stroke="#E6BF82" strokeWidth="2" />
      <line x1="222" y1="92" x2="254" y2="92" stroke="#E6BF82" strokeWidth="2" />
      <line x1="222" y1="104" x2="254" y2="104" stroke="#E6BF82" strokeWidth="2" />

      {/* Top Coral CAMPUS Gateway Lintel */}
      <rect x="72" y="42" width="196" height="28" fill="#FF7364" stroke="#111111" strokeWidth="2.5" />
      <rect x="268" y="42" width="7" height="28" fill="#B84339" stroke="#111111" strokeWidth="2.2" />
      <rect x="74" y="44" width="192" height="4" fill="#FF9285" />
      <text
        x="170"
        y="61"
        textAnchor="middle"
        fill="#111111"
        fontFamily="'JetBrains Mono', 'Space Grotesk', monospace"
        fontSize="15"
        fontWeight="800"
        letterSpacing="3.2"
      >
        CAMPUS
      </text>

      {/* Crisp earth & ink ground base */}
      <rect x="0" y="136" width="340" height="10" fill="#7D5D49" />
      <rect x="0" y="146" width="340" height="5" fill="#111111" />
      <rect x="0" y="151" width="340" height="11" fill="#F7E2D4" />
    </svg>
  )
}

export function CampusGuideModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const reducedMotion = useReducedMotion()
  const [stepIndex, setStepIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [learnerName] = useState<string>(() => readLearnerFirstName())

  const step = GUIDE_STEPS[stepIndex] ?? GUIDE_STEPS[0]
  const isFirst = stepIndex === 0
  const isLast = stepIndex === GUIDE_STEPS.length - 1

  const goToStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(GUIDE_STEPS.length - 1, nextIdx))
    if (clamped === stepIndex) return
    setDirection(clamped > stepIndex ? 1 : -1)
    setStepIndex(clamped)
  }

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        setDirection(1)
        setStepIndex((idx) => Math.min(GUIDE_STEPS.length - 1, idx + 1))
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setDirection(-1)
        setStepIndex((idx) => Math.max(0, idx - 1))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  return (
    <AnimatePresence
      onExitComplete={() => {
        setStepIndex(0)
        setDirection(1)
      }}
    >
      {open && (
        <motion.div
          className="campus-guide-backdrop"
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.08 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose()
          }}
        >
          <motion.div
            className="campus-guide-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="campus-guide-modal-title"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
            }
          >
            {/* Header */}
            <div className="campus-guide-header">
              <div className="campus-guide-header-left">
                <span className="campus-guide-brand-tile" aria-hidden="true">
                  <Compass size={19} strokeWidth={2.2} />
                </span>
                <h2 id="campus-guide-modal-title" className="campus-guide-title">
                  Campus guide
                </h2>
              </div>

              <button
                type="button"
                className="campus-guide-close-btn"
                onClick={onClose}
                aria-label="Close campus guide"
              >
                <X size={18} strokeWidth={2.3} />
              </button>
            </div>

            {/* 2-Column Split Body */}
            <div className="campus-guide-body">
              {/* Left Welcome + Gateway Art */}
              <div className="campus-guide-left">
                <div className="campus-guide-welcome-copy">
                  <h3 className="campus-guide-welcome-heading">
                    Welcome back,
                    <span className="campus-guide-welcome-name">{learnerName}.</span>
                  </h3>
                  <p className="campus-guide-welcome-sub">
                    Your space to learn, build, and connect.
                  </p>
                </div>

                <div className="campus-guide-art-wrap">
                  <CampusGatewayIllustration />
                </div>
              </div>

              {/* Right 3-Step Interactive Panel */}
              <div className="campus-guide-right">
                <div className="campus-guide-tabs" role="tablist" aria-label="Campus guide steps">
                  {GUIDE_STEPS.map((item, idx) => {
                    const active = idx === stepIndex
                    return (
                      <button
                        key={item.number}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-active={active}
                        className="campus-guide-tab"
                        onClick={() => goToStep(idx)}
                      >
                        {active && (
                          <motion.span
                            layoutId="campusGuideActiveTab"
                            className="campus-guide-tab-pill"
                            transition={
                              reducedMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 460, damping: 36, mass: 0.7 }
                            }
                          />
                        )}
                        <span className="campus-guide-tab-inner">
                          <span className="campus-guide-tab-num">{item.number}</span>
                          <span>{item.tabLabel}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="campus-guide-step-viewport">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={step.number}
                      initial={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction > 0 ? 16 : -16 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction > 0 ? -16 : 16 }
                      }
                      transition={{
                        duration: reducedMotion ? 0.08 : 0.24,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <h4 className="campus-guide-step-heading">{step.heading}</h4>
                      <p className="campus-guide-step-desc">{step.description}</p>

                      <div className="campus-guide-cards">
                        {step.cards.map((card) => {
                          const Icon = card.icon
                          return (
                            <div key={card.id} className="campus-guide-card">
                              <span className="campus-guide-card-icon" aria-hidden="true">
                                <Icon size={18} strokeWidth={2.1} />
                              </span>
                              <div className="campus-guide-card-copy">
                                <p className="campus-guide-card-title">{card.title}</p>
                                <p className="campus-guide-card-sub">{card.subtitle}</p>
                              </div>
                              <ChevronRight
                                size={16}
                                strokeWidth={2.2}
                                className="campus-guide-card-arrow"
                                aria-hidden="true"
                              />
                            </div>
                          )
                        })}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Footer Navigation */}
            <div className="campus-guide-footer">
              {isFirst ? (
                <button
                  type="button"
                  className="campus-guide-btn-secondary"
                  onClick={onClose}
                >
                  Skip tour
                </button>
              ) : (
                <button
                  type="button"
                  className="campus-guide-btn-secondary"
                  onClick={() => goToStep(stepIndex - 1)}
                >
                  <ArrowLeft size={15} strokeWidth={2.4} className="campus-guide-btn-arrow-left" />
                  Previous
                </button>
              )}

              <span className="campus-guide-step-counter">
                Step <strong>{step.number}</strong> of {GUIDE_STEPS.length}
              </span>

              <button
                type="button"
                className="campus-guide-btn-primary"
                data-final={isLast}
                onClick={() => {
                  if (isLast) {
                    onClose()
                  } else {
                    goToStep(stepIndex + 1)
                  }
                }}
              >
                <span>{isLast ? 'Start exploring' : 'Next step'}</span>
                <ArrowRight size={15} strokeWidth={2.4} className="campus-guide-btn-arrow" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
