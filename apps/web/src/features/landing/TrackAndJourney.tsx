import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react'
import { Layers, Terminal, Mic, Swords, Check, Plane } from 'lucide-react'
import { Reveal, SpotlightCard } from './SmoothMotion'
import { useReducedMotion } from '../../world/config/useReducedMotion'

const TRACKS = [
  {
    id: 'python',
    num: '01',
    label: 'Python Labs',
    title: 'Python & Core Foundations',
    desc: 'Master indexing, loops, functions, and AST-verified debugging inside an isolated Python sandbox with progressive hints.',
    pills: ['Python', 'AST Checks', 'Progressive Hints'],
    outcome: 'Outcome · Debug and pass unseen Python variants',
    route: '/labs/python',
    bg: 'bg-[#fff4dd]',
    iconBg: 'bg-[#ffc96d]',
    cornerBg: 'bg-[#ffc96d]',
    spotlight: 'rgba(255, 201, 109, 0.35)',
    Icon: Terminal,
  },
  {
    id: 'mern',
    num: '02',
    label: 'Full-Stack MERN',
    title: 'Full-Stack MERN Workshops',
    desc: 'Build responsive frontend components, wire backend APIs, query databases, and ship complete full-stack features.',
    pills: ['React', 'APIs', 'Database', 'Full-Stack'],
    outcome: 'Outcome · Connect frontend, API, and data end to end',
    route: '/labs/map/fullstack',
    bg: 'bg-[#e3f9ec]',
    iconBg: 'bg-[#86efac]',
    cornerBg: 'bg-[#6ee7a8]',
    spotlight: 'rgba(134, 239, 172, 0.35)',
    Icon: Layers,
  },
  {
    id: 'reverse',
    num: '03',
    label: 'Reverse Classroom',
    title: 'Reverse Classroom & Astra AI',
    desc: 'Step into the teacher’s seat: spot an AI student’s misconception, explain the root cause clearly, and verify the corrected code.',
    pills: ['Astra AI Mentor', 'Root-Cause Rubric', 'Active Recall'],
    outcome: 'Outcome · Explain why a fix works in your own words',
    route: '/reverse-classroom',
    bg: 'bg-[#f3e8ff]',
    iconBg: 'bg-[#d8b4fe]',
    cornerBg: 'bg-[#d89bf8]',
    spotlight: 'rgba(216, 180, 254, 0.35)',
    Icon: Mic,
  },
  {
    id: 'arena',
    num: '04',
    label: 'Code Battle',
    title: 'DSA & Debugging Code Battle',
    desc: 'Test your problem-solving speed in timed debugging duels and unseen DSA challenges scored deterministically on the server.',
    pills: ['Debugging Duels', 'DSA Patterns', 'Timed Sprints'],
    outcome: 'Outcome · Prove independent mastery under time pressure',
    route: '/arena',
    bg: 'bg-[#e0ecff]',
    iconBg: 'bg-[#93c5fd]',
    cornerBg: 'bg-[#a5b4fc]',
    spotlight: 'rgba(147, 197, 253, 0.35)',
    Icon: Swords,
  },
]

const JOURNEY_STEPS = [
  {
    num: '01',
    stage: 'TEMPLE CLASSROOM',
    title: 'Step into our 3D Temple Classroom.',
    body: 'Meet your cohort in a real 3D campus. Walk into Temple Classroom, see concepts explained on the board, and learn together instead of studying alone.',
    pill: 'Live 3D campus · mentor-led',
    image: '/roadmap/world-1-classroom.jpg',
    imageAlt: 'World 1 Learn: Temple Classroom',
    align: 'left' as const,
  },
  {
    num: '02',
    stage: 'VIRTUAL LABS',
    title: 'Write & ship real code in MacBook-style terminal labs.',
    body: 'Jump straight into cloud sandboxes with a clean terminal workflow. Branch code, run integration tests, debug APIs, and get unstuck with Prof. Molt.',
    pill: 'MacBook terminal · live tests',
    image: '/roadmap/world-2-virtual-lab.jpg',
    imageAlt: 'World 2 Practice: Virtual Lab',
    align: 'right' as const,
  },
  {
    num: '03',
    stage: 'REVERSE CLASSROOM',
    title: 'Flip the mic: you explain, peers & mentors review.',
    body: 'In our reverse classroom sessions, you walk the cohort through your architecture and PRs. Teaching it back cements the mental model for real interviews.',
    pill: 'Peer-led · 1-on-1 feedback',
    image: '/roadmap/world-3-reverse-classroom.jpg',
    imageAlt: 'World 3 Teach: Reverse Classroom',
    align: 'left' as const,
  },
  {
    num: '04',
    stage: 'CODE BATTLE',
    title: 'Compete in live cohort code battles.',
    body: 'Put your DSA and full-stack speed to the test in timed team battles. Watch test cases turn green live, climb the XP leaderboard, and win rewards.',
    pill: 'Timed sprints · cohort XP',
    image: '/roadmap/world-4-code-battle.jpg',
    imageAlt: 'World 4 Compete: Code Battle Arena',
    align: 'right' as const,
  },
]

const FLIGHT_WAYPOINTS = [
  { cx: 270, cy: 155 },
  { cx: 880, cy: 475 },
  { cx: 270, cy: 815 },
  { cx: 880, cy: 1165 },
] as const

export function TrackAndJourney() {
  const reducedMotion = useReducedMotion()
  const timelineRef = useRef<HTMLDivElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const planeRef = useRef<SVGGElement>(null)

  useEffect(() => {
    if (reducedMotion) return
    const timeline = timelineRef.current
    const path = pathRef.current
    const plane = planeRef.current
    if (!timeline || !path || !plane) return

    const totalLen = path.getTotalLength()
    if (!Number.isFinite(totalLen) || totalLen <= 0) return

    // Precompute exact arc-length fraction (0..1) of each of the 4 stage waypoints
    const stageFractions = FLIGHT_WAYPOINTS.map((wp) => {
      let bestDist = 0
      let bestErr = Infinity
      const samples = 240
      for (let i = 0; i <= samples; i++) {
        const d = (i / samples) * totalLen
        const pt = path.getPointAtLength(d)
        const err = Math.hypot(pt.x - wp.cx, pt.y - wp.cy)
        if (err < bestErr) {
          bestErr = err
          bestDist = d
        }
      }
      return bestDist / totalLen
    })

    const placePlane = (fraction: number) => {
      const clamped = Math.max(0, Math.min(1, fraction))
      const d = clamped * totalLen
      const pt = path.getPointAtLength(d)
      const delta = 6
      const pPrev = path.getPointAtLength(Math.max(0, d - delta))
      const pNext = path.getPointAtLength(Math.min(totalLen, d + delta))
      const angleDeg = (Math.atan2(pNext.y - pPrev.y, pNext.x - pPrev.x) * 180) / Math.PI
      plane.setAttribute(
        'transform',
        `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) rotate(${angleDeg.toFixed(2)})`,
      )
    }

    const getViewportStageIndex = () => {
      const rect = timeline.getBoundingClientRect()
      const vh = window.innerHeight || 900
      // Normalized position of viewport center inside the timeline (0..1)
      const norm = Math.max(0, Math.min(1, (vh * 0.5 - rect.top) / Math.max(1, rect.height)))
      return Math.min(3, Math.floor(norm * 4))
    }

    const isTimelineVisible = () => {
      const rect = timeline.getBoundingClientRect()
      const vh = window.innerHeight || 900
      return rect.bottom > vh * 0.08 && rect.top < vh * 0.92
    }

    let progress = 0
    let wasVisible = false
    let lastStageIdx = -1
    let prevScrollY = window.scrollY
    let lastTime = performance.now()
    let rafId = 0

    // Crisp, even arc-length cruise speed (~5s full flight across all 4 stages)
    const CRUISE_SPEED = 0.2

    const launchFromPreviousStage = (stageIdx: number) => {
      const launchIdx = Math.max(0, stageIdx - 1)
      progress = stageFractions[launchIdx] ?? 0
      placePlane(progress)
    }

    const onScroll = () => {
      const currentY = window.scrollY
      const scrollingUp = currentY < prevScrollY - 1
      prevScrollY = currentY

      const visible = isTimelineVisible()
      if (!visible) {
        wasVisible = false
        lastStageIdx = -1
        return
      }

      const stageIdx = getViewportStageIndex()

      if (!wasVisible) {
        wasVisible = true
        lastStageIdx = stageIdx
        launchFromPreviousStage(stageIdx)
        return
      }

      // Immediate relaunch from previous stage (e.g. at 3rd pic -> launches right away from 2nd pic)
      if (stageIdx !== lastStageIdx) {
        const movedUp = stageIdx < lastStageIdx || scrollingUp
        lastStageIdx = stageIdx
        if (movedUp || progress < (stageFractions[Math.max(0, stageIdx - 1)] ?? 0) - 0.12) {
          launchFromPreviousStage(stageIdx)
        }
      }
    }

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      const visible = isTimelineVisible()
      if (visible) {
        if (!wasVisible) {
          wasVisible = true
          const stageIdx = getViewportStageIndex()
          lastStageIdx = stageIdx
          launchFromPreviousStage(stageIdx)
        }
        if (progress < 1) {
          progress = Math.min(1, progress + CRUISE_SPEED * dt)
        }
        placePlane(progress)
      } else {
        wasVisible = false
        lastStageIdx = -1
      }

      rafId = window.requestAnimationFrame(tick)
    }

    placePlane(0)
    window.addEventListener('scroll', onScroll, { passive: true })
    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [reducedMotion])

  return (
    <>
      {/* 6. Campus Learning Tracks */}
      <section id="tracks" className="bg-[var(--bg-peach)] py-20 sm:py-24 px-5 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Reveal className="max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c93b40]">
              Campus tracks
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              Four hands-on districts, one connected skill graph
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#111]/70">
              Move seamlessly between Python fundamentals, Full-Stack MERN workshops, Reverse
              Classroom teaching, and timed Code Battle duels.
            </p>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            {TRACKS.map(
              (
                { id, num, title, desc, pills, outcome, bg, iconBg, cornerBg, spotlight, Icon },
                idx,
              ) => (
                <Reveal key={id} delay={idx * 0.08} className="h-full">
                  <article
                    onMouseMove={(e: MouseEvent<HTMLElement>) => {
                      const rect = e.currentTarget.getBoundingClientRect()
                      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
                      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
                    }}
                    style={{ '--spotlight-color': spotlight } as CSSProperties}
                    className={`nb-spotlight-card group relative flex h-full flex-col justify-between overflow-hidden rounded-[1.5rem] border-2 border-[#111] ${bg} p-6 shadow-[0_5px_0_#111] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_0_#111] sm:p-8 motion-reduce:transition-none`}
                  >
                    <div
                      className="nb-spotlight-layer pointer-events-none absolute -inset-px"
                      aria-hidden="true"
                    />
                    {/* Decorative clipped background layer (silky 500ms rotations, zero jump) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                    >
                      <div
                        className={`absolute -right-12 -top-12 h-40 w-40 rotate-12 rounded-[2rem] border-2 border-[#111] ${cornerBg} opacity-90 transition-transform duration-500 group-hover:rotate-6 group-hover:scale-105 motion-reduce:transition-none`}
                      />
                      <div className="absolute -right-4 top-16 h-16 w-16 -rotate-12 rounded-2xl border-2 border-[#111] bg-white/80 transition-transform duration-500 group-hover:rotate-0 motion-reduce:transition-none" />
                      <div
                        className="absolute right-6 top-6 opacity-[0.16]"
                        style={{
                          backgroundImage: 'radial-gradient(#000 1.3px, transparent 1.3px)',
                          backgroundSize: '11px 11px',
                          width: '88px',
                          height: '56px',
                        }}
                      />
                      <div className="absolute -bottom-8 -left-8 h-28 w-28 rounded-full border-2 border-[#111]/10 bg-white/50" />
                      <Icon
                        aria-hidden="true"
                        className="absolute -bottom-5 right-3 h-[130px] w-[130px] -rotate-[10deg] stroke-[1.1] text-[#111]/[0.08] transition-transform duration-500 group-hover:rotate-0 group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </div>

                    <div className="relative">
                      <div className="flex items-center justify-between">
                        <span
                          className={`grid h-12 w-12 place-items-center rounded-2xl border-2 border-[#111] ${iconBg} shadow-[0_3px_0_#111] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 motion-reduce:transition-none`}
                        >
                          <Icon className="h-[22px] w-[22px] stroke-[2] text-[#111]" />
                        </span>
                        <span className="rounded-full border-2 border-[#111] bg-white px-2.5 py-1 font-display text-xs font-black text-[#111] shadow-[0_2px_0_#111]">
                          {num}
                        </span>
                      </div>

                      <h3 className="font-display mt-5 text-xl sm:text-2xl font-bold text-[#111]">
                        {title}
                      </h3>
                      <p className="mt-2 text-sm sm:text-[15px] leading-6 text-[#111]/70 max-w-md">
                        {desc}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {pills.map((p) => (
                          <span
                            key={p}
                            className="rounded-full border border-[#111]/20 bg-white/85 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-[#111]/70"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Outcome footer (no Open track button) */}
                    <div className="relative mt-6 border-t-2 border-dashed border-[#111]/15 pt-4 text-[11px] font-black uppercase tracking-[0.12em] text-[#111]/55">
                      {outcome}
                    </div>
                  </article>
                </Reveal>
              ),
            )}
          </div>
        </div>
      </section>

      {/* 7. Your Learning Journey */}
      <section
        id="how-it-works"
        className="relative bg-[var(--bg-program)] py-20 sm:py-24 px-5 sm:px-8 border-t border-[#30251d]/10 overflow-hidden"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#111] bg-white px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#111] shadow-[0_2px_0_#111]">
              <Plane className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
              <span>YOUR LEARNING JOURNEY</span>
            </div>
            <h2 className="font-display mt-5 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              From Temple Classroom to live code battles.
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#111]/70">
              Follow the flight path across four hands-on stages: Temple Classroom, Virtual Labs, Reverse
              Classroom, and Code Battle.
            </p>
          </Reveal>

          {/* Alternating Zig-Zag Timeline */}
          <div ref={timelineRef} className="relative mt-16 space-y-16 lg:space-y-24">
            <svg
              className="pointer-events-none absolute inset-0 hidden lg:block h-full w-full z-0"
              viewBox="0 0 1152 1360"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M 270 155 C 520 155, 650 475, 880 475 C 1060 475, 470 815, 270 815 C 90 815, 650 1165, 880 1165"
                stroke="#ffc96d"
                strokeWidth="12"
                strokeLinecap="round"
                strokeOpacity="0.28"
              />
              <path
                ref={pathRef}
                id="journeyFlightPath"
                d="M 270 155 C 520 155, 650 475, 880 475 C 1060 475, 470 815, 270 815 C 90 815, 650 1165, 880 1165"
                stroke="#ff5a5f"
                strokeWidth="4"
                strokeDasharray="14 10"
                strokeLinecap="round"
                strokeOpacity="0.85"
              />

              {FLIGHT_WAYPOINTS.map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.cx} cy={pt.cy} r="13" fill="#ffc96d" stroke="#111" strokeWidth="3" />
                  <circle cx={pt.cx} cy={pt.cy} r="5" fill="#ff5a5f" />
                </g>
              ))}

              {!reducedMotion && (
                <g ref={planeRef} transform="translate(270, 155)">
                  <g transform="translate(-20, -20)">
                    <circle cx="20" cy="20" r="21" fill="#fff8f0" stroke="#111" strokeWidth="2.5" />
                    <path
                      d="M32 20L14 11L17.5 18.5L11 18.5L9 15.5L7 15.5L8.5 20L7 24.5L9 24.5L11 21.5L17.5 21.5L14 29L32 20Z"
                      fill="#ff5a5f"
                      stroke="#111"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </g>
                </g>
              )}
            </svg>

            {JOURNEY_STEPS.map((item) => {
              const isRight = item.align === 'right'
              return (
                <Reveal
                  key={item.num}
                  className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center"
                >
                  {/* Visual Card */}
                  <div className={`lg:col-span-6 ${isRight ? 'lg:order-2' : 'lg:order-1'}`}>
                    <SpotlightCard className="group nb-card overflow-hidden rounded-3xl bg-white">
                      <div className="aspect-square w-full overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.imageAlt}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                      </div>
                    </SpotlightCard>
                  </div>

                  {/* Text Block */}
                  <div
                    className={`lg:col-span-6 ${
                      isRight ? 'lg:order-1 lg:pr-6 lg:text-right' : 'lg:order-2 lg:pl-6'
                    }`}
                  >
                    <div
                      className={`inline-flex items-center gap-3 rounded-full border-2 border-[#111] bg-white px-4 py-2 shadow-[0_3px_0_#111] transition-[transform,box-shadow] duration-250 ease-out hover:-translate-y-0.5 hover:shadow-[0_4.5px_0_#111] motion-reduce:transition-none ${
                        isRight ? 'lg:flex-row-reverse' : ''
                      }`}
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#111] bg-[#ffc96d] font-display text-xs font-black text-[#111]">
                        {item.num}
                      </span>
                      <span className="text-xs font-black uppercase tracking-[0.16em] text-[#ff5a5f]">
                        {item.stage}
                      </span>
                    </div>

                    <h3 className="font-display mt-4 text-2xl sm:text-4xl font-bold tracking-tight text-[#111]">
                      {item.title}
                    </h3>
                    <p
                      className={`mt-3 text-base leading-relaxed text-[#111]/75 max-w-lg ${
                        isRight ? 'lg:ml-auto' : ''
                      }`}
                    >
                      {item.body}
                    </p>
                    <div className="mt-6 inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#111] bg-[#fff0cf] px-4 py-2 text-xs font-extrabold text-[#111] transition-[transform,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#ffe7b3] motion-reduce:transition-none">
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#bbf7d0] border border-[#14532d]/30 text-[#14532d]">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                      {item.pill}
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>
    </>
  )
}
