import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { useCampusStore } from '../../state/useCampusStore'
import { useReducedMotion } from '../../world/config/useReducedMotion'
import './AstraFlagStoryCard.css'

export interface FlagStoryChapter {
  id: string
  tag: string
  title: string
  narration: string
  factLabel: string
  fact: string
}

export const INDIA_FLAG_CHAPTERS: readonly FlagStoryChapter[] = [
  {
    id: 'tiranga-meaning',
    tag: 'Chapter 1 of 6 · The Tiranga',
    title: 'Three Sacred Colors of India’s National Flag',
    narration:
      'Welcome! Look up at our proud Tiranga waving over Knowledge Campus. Deep Saffron (Kesari) at the top stands for courage, strength, and selfless sacrifice. Pure White in the middle represents truth and peace. India Green below symbolizes growth, vitality, and harmony with the land.',
    factLabel: 'Historic Fact',
    fact: 'Designed by Pingali Venkayya, the Tiranga was adopted by the Constituent Assembly on 22 July 1947 with an exact 3:2 width-to-height ratio.',
  },
  {
    id: 'ashoka-chakra',
    tag: 'Chapter 2 of 6 · The Ashoka Chakra',
    title: '24 Spokes of Eternal Progress & Dharma',
    narration:
      'At the heart of the white band shines the navy-blue Ashoka Chakra, inspired by Emperor Ashoka’s Lion Capital at Sarnath. Its 24 spokes represent the 24 hours of a day—reminding every Indian that true life lies in righteous movement, learning, and never standing still.',
    factLabel: 'Did You Know?',
    fact: 'The Flag Code of India allows every citizen to hoist the Tiranga with dignity and honor, day and night, under open skies.',
  },
  {
    id: 'ancient-genius',
    tag: 'Chapter 3 of 6 · Cradle of Knowledge',
    title: 'Where Zero, Nalanda & Modern Science Began',
    narration:
      'India’s greatness begins with an unbroken love for knowledge. Ancient Indian scholars gifted the world zero (0) and the decimal system, pioneered surgery in the Sushruta Samhita, calculated planetary orbits with Aryabhata, and built Takshashila and Nalanda—among humanity’s earliest great universities.',
    factLabel: 'Legacy of Learning',
    fact: 'Chess (Chaturanga), Yoga, Ayurveda, and foundational ideas in binary prosody and linguistics all originated in India.',
  },
  {
    id: 'space-isro',
    tag: 'Chapter 4 of 6 · Reaching the Stars',
    title: 'ISRO: First to the Moon’s South Pole & Mars',
    narration:
      'Modern India pairs ancient wisdom with fearless engineering. With Chandrayaan-3 in 2023, India became the first nation on Earth to softly land near the lunar South Pole. Earlier, Mangalyaan made India the first Asian nation to enter Mars orbit on its very first attempt!',
    factLabel: 'Engineering Marvel',
    fact: 'ISRO also holds a celebrated record for precision frugal space missions, launching 104 satellites on a single PSLV rocket in 2017.',
  },
  {
    id: 'digital-builders',
    tag: 'Chapter 5 of 6 · Building for Billions',
    title: 'UPI, Open Innovation & India’s Tech Generation',
    narration:
      'Today, India is a global powerhouse of software, AI, and digital public infrastructure. Innovations like UPI process billions of instant real-time transactions every month, empowering street vendors and global founders alike—and builders like you carry that torch forward.',
    factLabel: 'Global Impact',
    fact: 'India is one of the world’s fastest-growing open-source developer communities and startup ecosystems.',
  },
  {
    id: 'unity-diversity',
    tag: 'Chapter 6 of 6 · Spirit of Bharat',
    title: 'Vasudhaiva Kutumbakam — The World Is One Family',
    narration:
      'Across 22 official languages, classical arts, majestic architecture, Himalayas to Indian Ocean coasts, and 1.4 billion dreaming hearts, India’s greatest triumph is unity in diversity—guided by the timeless Upanishadic ideal: Vasudhaiva Kutumbakam. Proud to learn together. Jai Hind!',
    factLabel: 'Timeless Motto',
    fact: 'Satyameva Jayate — “Truth Alone Triumphs” — inscribed beneath the National Emblem guides India’s journey forward.',
  },
]

export function AstraFlagStoryCard({
  open,
  onStandUp,
}: {
  open: boolean
  onStandUp: () => void
}) {
  const reducedMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [voiceOn, setVoiceOn] = useState(true)

  const chapter = INDIA_FLAG_CHAPTERS[index] ?? INDIA_FLAG_CHAPTERS[0]!

  const stopVoice = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    useCampusStore.setState({ mentorSpeaking: false })
  }, [])

  const speakChapter = useCallback(
    (entry: FlagStoryChapter) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(
        `${entry.title}. ${entry.narration} ${entry.fact}`,
      )
      utterance.lang = 'en-IN'
      utterance.rate = 0.98
      utterance.onstart = () => useCampusStore.setState({ mentorSpeaking: true })
      utterance.onend = () => useCampusStore.setState({ mentorSpeaking: false })
      utterance.onerror = () => useCampusStore.setState({ mentorSpeaking: false })
      useCampusStore.setState({ mentorSpeaking: true })
      window.speechSynthesis.speak(utterance)
    },
    [],
  )

  useEffect(() => {
    if (!open) {
      stopVoice()
      return
    }
    if (voiceOn) {
      speakChapter(chapter)
    } else {
      stopVoice()
    }
    return () => {
      stopVoice()
    }
  }, [open, chapter, voiceOn, speakChapter, stopVoice])

  const goPrev = () => setIndex((i) => (i - 1 + INDIA_FLAG_CHAPTERS.length) % INDIA_FLAG_CHAPTERS.length)
  const goNext = () => setIndex((i) => (i + 1) % INDIA_FLAG_CHAPTERS.length)

  return (
    <AnimatePresence
      onExitComplete={() => {
        setIndex(0)
      }}
    >
      {open && (
        <motion.aside
          className="astra-flag-story"
          role="region"
          aria-label="Astra explains the Indian National Flag and India"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
          transition={{ duration: reducedMotion ? 0.08 : 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="astra-flag-tricolor" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          <div className="astra-flag-body">
            <div className="astra-flag-header">
              <div className="astra-flag-speaker">
                <span className="astra-flag-badge" aria-hidden="true">
                  <Sparkles size={17} strokeWidth={2.2} />
                </span>
                <div className="astra-flag-speaker-meta">
                  <span className="astra-flag-kicker">Astra · AI Mentor</span>
                  <h3 className="astra-flag-speaker-name">Our Tiranga &amp; Incredible India</h3>
                </div>
              </div>

              <div className="astra-flag-header-actions">
                <button
                  type="button"
                  className={`astra-flag-icon-btn ${voiceOn ? 'is-active' : ''}`}
                  onClick={() => setVoiceOn((v) => !v)}
                  title={voiceOn ? 'Mute Astra narration' : 'Enable Astra voice narration'}
                  aria-label={voiceOn ? 'Mute Astra narration' : 'Enable Astra voice narration'}
                >
                  {voiceOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
                </button>
                <button
                  type="button"
                  className="astra-flag-icon-btn"
                  onClick={() => {
                    stopVoice()
                    onStandUp()
                  }}
                  title="Stand up from bench (E or Space)"
                  aria-label="Stand up from bench"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <span className="astra-flag-chapter-tag">{chapter.tag}</span>

            <h4 className="astra-flag-title">{chapter.title}</h4>
            <p className="astra-flag-text">{chapter.narration}</p>

            <div className="astra-flag-fact">
              <strong>{chapter.factLabel}:</strong> {chapter.fact}
            </div>

            <div className="astra-flag-footer">
              <div className="astra-flag-dots" role="tablist" aria-label="Story chapters">
                {INDIA_FLAG_CHAPTERS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === index}
                    aria-label={`Chapter ${idx + 1}: ${item.title}`}
                    className={`astra-flag-dot ${idx === index ? 'is-active' : ''}`}
                    onClick={() => setIndex(idx)}
                  />
                ))}
              </div>

              <div className="astra-flag-nav">
                <button type="button" className="astra-flag-nav-btn" onClick={goPrev}>
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  className="astra-flag-nav-btn astra-flag-nav-btn-primary"
                  onClick={goNext}
                >
                  {index === INDIA_FLAG_CHAPTERS.length - 1 ? 'Replay' : 'Next Fact'}{' '}
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
