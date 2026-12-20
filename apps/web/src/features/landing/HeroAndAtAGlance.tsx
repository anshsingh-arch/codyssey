import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  SquareTerminal,
  Zap,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Reveal } from './SmoothMotion'
import { useReducedMotion } from '../../world/config/useReducedMotion'
import FeltBoyHeadTracker from './FeltBoyHeadTracker'

const HERO_PROMPT =
  'Learn coding by building, debugging, and teaching back.'

const FLIGHT_STAGES = [
  {
    stage: 'STAGE 01',
    title: 'Temple Classroom',
    description:
      'AI-ranked YouTube courses in your preferred language with handwritten study notes and transcripts.',
    Icon: Landmark,
    href: '#campus',
    signature: false,
  },
  {
    stage: 'STAGE 02',
    title: 'Reverse Classroom',
    description:
      'An AI student brings you a real bug. Find the root cause and explain the fix.',
    Icon: ArrowLeftRight,
    href: '#try-reverse',
    signature: true,
  },
  {
    stage: 'STAGE 03',
    title: 'Coding Labs',
    description:
      'Real Python, MERN & DSA in an isolated sandbox. Build it, run it, debug it.',
    Icon: SquareTerminal,
    href: '#tracks',
    signature: false,
  },
  {
    stage: 'STAGE 04',
    title: 'Coding Battle',
    description:
      'Go head to head on unseen problems. Server-verified wins climb the Knowledge Campus leaderboard.',
    Icon: Zap,
    href: '#how-it-works',
    signature: false,
  },
] as const

function useHeroTypewriter(text: string, disabled: boolean) {
  const [count, setCount] = useState(disabled ? text.length : 0)

  useEffect(() => {
    if (disabled) return
    let index = 0
    let intervalId: number | undefined
    const startId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        index += 1
        setCount(index)
        if (index >= text.length && intervalId !== undefined) {
          window.clearInterval(intervalId)
        }
      }, 28)
    }, 300)

    return () => {
      window.clearTimeout(startId)
      if (intervalId !== undefined) window.clearInterval(intervalId)
    }
  }, [text, disabled])

  const shown = disabled ? text.length : count
  return {
    displayed: text.slice(0, shown),
    done: shown >= text.length,
  }
}

export function HeroAndAtAGlance({
  onNavigate,
  heroRevealed = true,
}: {
  onOpenCampus: () => void
  onOpenDashboard: () => void
  onNavigate: (path: string) => void
  heroRevealed?: boolean
}) {
  const reducedMotion = useReducedMotion()
  const { displayed, done } = useHeroTypewriter(HERO_PROMPT, reducedMotion)

  return (
    <section className="relative bg-[var(--bg-peach)] overflow-hidden">
      {/* Full-bleed Hero extending behind the floating Navbar so the colour pattern is continuous */}
      <div className="relative min-h-screen overflow-hidden">
        <FeltBoyHeadTracker />

        <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-5 sm:px-8 pt-[116px] pb-14 lg:pt-[96px] lg:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-6">
            {/* Left Column: Blurred Intro, Typewriter Headline, and Reverse Classroom USP */}
            <div className="relative z-10 lg:col-span-6 max-w-xl">
              <p
                className="pointer-events-none select-none mb-4 sm:mb-5 font-display text-[clamp(18px,2.4vw,24px)] font-medium leading-[1.3] text-[#30251d]/70 blur-[2.5px]"
                aria-hidden="true"
              >
                Hey there, welcome to Codyssey,
                <br />
                your 3D Knowledge Campus
              </p>

              <h1 className="sr-only">
                Codyssey — Learn coding in a 3D Knowledge Campus
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={heroRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
                transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                className="mb-6 min-h-[72px] sm:min-h-[84px] font-display text-[clamp(24px,3vw,36px)] font-bold leading-[1.22] tracking-[-0.025em] text-[#111]"
              >
                {displayed}
                {!done && (
                  <span
                    className="ml-1 inline-block h-[1.05em] w-[2.5px] bg-[#111] align-middle"
                    aria-hidden="true"
                  />
                )}
              </motion.p>

              {/* Core USP: Why Reverse Classroom Matters in the World of AI */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={heroRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                transition={{ duration: 0.48, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-lg border-l-2 border-[#ff5a5f] py-0.5 pl-4 sm:pl-5"
              >
                <p className="text-xs font-semibold tracking-[0.01em] text-[#c93b40]">
                  Why Reverse Classroom matters in the age of AI
                </p>
                <p className="mt-3 text-sm sm:text-[15px] leading-[1.68] text-[#111]/80">
                  AI can write working code in seconds, making it effortless to copy answers without
                  ever understanding them. In Codyssey’s Reverse Classroom, the roles flip—an AI
                  student brings you a real bug, and you prove mastery only when you diagnose the root
                  cause and explain the fix in your own words.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/reverse-classroom')}
                  className="nb-squiggle-link group mt-6 inline-flex items-center gap-2 font-display text-[19px] font-bold tracking-tight text-[#111] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
                >
                  <span>Experience Reverse Classroom</span>
                  <ArrowRight className="nb-arrow-pulse h-4 w-4 stroke-[2.5] text-[#ff5a5f]" />
                  <svg
                    className="nb-squiggle"
                    viewBox="0 0 100 8"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      pathLength={1}
                      d="M1 5 C10 1 16 7 25 4 S40 1 50 4 S66 7 75 4 S90 1 99 4"
                    />
                  </svg>
                </button>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Stage Flight Path Strip below the fold */}
      <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-4 pb-20 sm:pb-24">
        <Reveal delay={0.08}>
          <div className="nb-card rounded-3xl bg-white p-4 sm:p-6">
            {/* Top 4-Stage Interactive Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 items-stretch">
              {FLIGHT_STAGES.map(({ stage, title, description, Icon, href, signature }) => (
                <a
                  key={stage}
                  href={href}
                  className={
                    signature
                      ? 'group flex flex-col justify-between rounded-2xl border-[1.5px] border-[#d9444e] bg-[#fff3f2] p-5 transition-[transform,background-color,box-shadow] duration-250 ease-out hover:-translate-y-1 hover:bg-[#ffebe9] hover:shadow-[0_4px_0_#d9444e] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] motion-reduce:transition-none'
                      : 'group flex flex-col justify-between rounded-2xl border-[1.5px] border-transparent bg-transparent p-5 transition-[transform,background-color,border-color,box-shadow] duration-250 ease-out hover:-translate-y-1 hover:border-[#30251d]/20 hover:bg-[#fff8f0] hover:shadow-[0_4px_0_rgba(48,37,29,0.16)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] motion-reduce:transition-none'
                  }
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#111] bg-[#ffc96d] text-[#111] transition-transform duration-250 ease-out group-hover:scale-108 group-hover:-rotate-6 motion-reduce:transition-none">
                        <Icon className="h-[18px] w-[18px] stroke-[2]" aria-hidden="true" />
                      </span>
                      <span className="whitespace-nowrap font-mono text-[11px] font-semibold tracking-[0.08em] text-[#5a4638]">
                        {stage}
                      </span>
                      {signature ? (
                        <span className="ml-auto shrink-0 rounded-full bg-[#d93a49] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                          SIGNATURE
                        </span>
                      ) : (
                        <ArrowUpRight
                          className="ml-auto h-4 w-4 shrink-0 text-[#5a4638]/0 transition-[color,transform] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#5a4638]/75 motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <h2 className="mt-4 font-display text-[17px] sm:text-lg font-bold tracking-tight text-[#111]">
                      {title}
                    </h2>
                    <p className="mt-2 text-[13.5px] leading-[1.6] text-[#111]/72">
                      {description}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
