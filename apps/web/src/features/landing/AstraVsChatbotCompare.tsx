import { useState, type CSSProperties, type MouseEvent } from 'react'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  Copy,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Reveal } from './SmoothMotion'

interface HintTier {
  tier: string
  title: string
  prompt: string
}

interface CompareScenario {
  id: string
  label: string
  studentPrompt: string
  errorTrace: string
  chatbotDump: string[]
  chatbotOutcome: {
    label: string
    retentionPct: number
    note: string
  }
  astraHints: readonly [HintTier, HintTier, HintTier]
  astraOutcome: {
    label: string
    retentionPct: number
    note: string
  }
}

const SCENARIOS: readonly [CompareScenario, ...CompareScenario[]] = [
  {
    id: 'recursion',
    label: 'Python · Recursion',
    studentPrompt: '“My factorial function keeps crashing with RecursionError—can you fix it?”',
    errorTrace: 'RecursionError: maximum recursion depth exceeded',
    chatbotDump: [
      'def factorial(n):',
      '    if n <= 1: return 1',
      '    return n * factorial(n - 1)',
      '# Just paste this—done!',
    ],
    chatbotOutcome: {
      label: 'Instant answer · zero struggle',
      retentionPct: 38,
      note: 'Code runs now, but on an unseen recursive tree problem next week you stall again.',
    },
    astraHints: [
      {
        tier: 'Tier 1 · Concept Nudge',
        title: 'Trace the stopping condition',
        prompt:
          '“Walk through factorial(3) → factorial(2) → factorial(1) → factorial(0). What tells Python to stop calling itself?”',
      },
      {
        tier: 'Tier 2 · Line Focus',
        title: 'Check line 2 before the recursive call',
        prompt:
          '“Your function jumps straight into n * factorial(n - 1) without checking when n reaches 1 or 0. Add a base case at the top.”',
      },
      {
        tier: 'Tier 3 · Reasoning Check',
        title: 'Verify edge cases before running',
        prompt:
          '“Nice base case! Before we pass the test suite, what should factorial(0) return—and why won’t n == 1 catch it?”',
      },
    ],
    astraOutcome: {
      label: 'Guided reasoning · 0 spoilers',
      retentionPct: 91,
      note: 'You diagnosed the missing base case yourself and can apply it to any recursive problem.',
    },
  },
  {
    id: 'react-effect',
    label: 'React · Effect Loop',
    studentPrompt: '“My useEffect fetches my profile infinitely and freezes the tab!”',
    errorTrace: 'Warning: Maximum update depth exceeded in ProfileCard',
    chatbotDump: [
      'useEffect(() => {',
      '  fetchProfile().then(setUser);',
      '}, []); // Replaced your deps array',
    ],
    chatbotOutcome: {
      label: 'Patched blindly · root cause skipped',
      retentionPct: 34,
      note: 'Adding [] silences the loop here, but hides why object/state dependencies re-trigger effects.',
    },
    astraHints: [
      {
        tier: 'Tier 1 · Concept Nudge',
        title: 'Inspect what triggers a re-render',
        prompt:
          '“Look at your dependency array [user]. What happens to user right after setUser(data) runs inside the effect?”',
      },
      {
        tier: 'Tier 2 · Line Focus',
        title: 'Compare object identity across renders',
        prompt:
          '“Each fetch creates a brand-new user object reference, so React sees [user] changed and re-runs the effect in a loop.”',
      },
      {
        tier: 'Tier 3 · Reasoning Check',
        title: 'Pick the minimal true dependency',
        prompt:
          '“Which stable value (like userId) actually decides when to refetch without referencing the state you’re updating?”',
      },
    ],
    astraOutcome: {
      label: 'Mental model locked in',
      retentionPct: 94,
      note: 'You understand React render cycles and dependency equality—not just an empty [] trick.',
    },
  },
  {
    id: 'dsa-window',
    label: 'DSA · Sliding Window',
    studentPrompt: '“My max subarray sum passes small arrays but times out on 100,000 items.”',
    errorTrace: 'Time Limit Exceeded (2.00s) · O(n × k) nested loop',
    chatbotDump: [
      'window = sum(nums[:k])',
      'best = window',
      'for i in range(k, len(nums)):',
      '    window += nums[i] - nums[i - k]',
      '    best = max(best, window)',
    ],
    chatbotOutcome: {
      label: 'Memorized template · fragile in interviews',
      retentionPct: 41,
      note: 'Copying the O(n) loop passes today’s test, but fails when a Code Battle adds a variable-size window.',
    },
    astraHints: [
      {
        tier: 'Tier 1 · Concept Nudge',
        title: 'Spot the repeated work',
        prompt:
          '“Compare the window [0..3] with [1..4]. Which elements did your inner loop just sum a second time?”',
      },
      {
        tier: 'Tier 2 · Line Focus',
        title: 'Update incrementally in O(1)',
        prompt:
          '“Instead of re-summing all k items, what single element leaves the left edge and what single element enters on the right?”',
      },
      {
        tier: 'Tier 3 · Reasoning Check',
        title: 'Prove the complexity drop',
        prompt:
          '“Each item is added once and removed once. What is the new time complexity—and how does it hold for n = 100,000?”',
      },
    ],
    astraOutcome: {
      label: 'O(n) intuition built from scratch',
      retentionPct: 92,
      note: 'You derived incremental state updates yourself and can adapt sliding windows under pressure.',
    },
  },
] as const

type ViewMode = 'compare' | 'chatbot' | 'astra'

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

export function AstraVsChatbotCompare() {
  const [scenarioIdx, setScenarioIdx] = useState(0)
  const [viewMode, setViewMode] = useState<ViewMode>('compare')
  const [hoveredMode, setHoveredMode] = useState<ViewMode | null>(null)
  const [hintStep, setHintStep] = useState(0)
  const [copiedFake, setCopiedFake] = useState(false)

  const scenario = SCENARIOS[scenarioIdx] ?? SCENARIOS[0]
  const currentHint = scenario.astraHints[hintStep] ?? scenario.astraHints[0]

  const switchScenario = (idx: number) => {
    setScenarioIdx(idx)
    setHintStep(0)
    setCopiedFake(false)
  }

  const handleCardMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  const showChatbot = viewMode === 'compare' || viewMode === 'chatbot'
  const showAstra = viewMode === 'compare' || viewMode === 'astra'

  return (
    <section
      id="pedagogy-compare"
      className="bg-[var(--bg-program)] py-20 sm:py-24 px-5 sm:px-8 border-t border-[#30251d]/10"
    >
      <div className="mx-auto max-w-6xl">
        {/* Header + Controls */}
        <Reveal className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c93b40]">
              Pedagogy in action
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              Copy-paste AI vs. Astra Socratic Mentor
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#111]/72">
              Unrestricted chatbots give you the patch in one second—and cost you real skill.
              Compare how Astra guides you through the exact same bug without spoiling the answer.
            </p>
          </div>

          {/* Animated Mode Toggle (matching Navbar's gliding hover + active pill) */}
          <div
            role="tablist"
            aria-label="Comparison view mode"
            onMouseLeave={() => setHoveredMode(null)}
            className="inline-flex self-start lg:self-auto items-center gap-1 rounded-2xl border-2 border-[#111] bg-[#f7e2d4] p-1.5 shadow-[0_3px_0_#111]"
          >
            {(
              [
                { id: 'compare', label: 'Side-by-Side' },
                { id: 'chatbot', label: 'Regular AI' },
                { id: 'astra', label: 'Astra Mentor' },
              ] as const
            ).map((tab) => {
              const isActive = viewMode === tab.id
              const isHovered = hoveredMode === tab.id && !isActive
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onMouseEnter={() => setHoveredMode(tab.id)}
                  onFocus={() => setHoveredMode(tab.id)}
                  onBlur={() => setHoveredMode((prev) => (prev === tab.id ? null : prev))}
                  onClick={() => setViewMode(tab.id)}
                  className={`nb-compare-seg relative rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                    isActive || isHovered ? 'is-active' : ''
                  }`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="compareHoverThumb"
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-xl border-[1.5px] border-[#cbb29d] bg-[#fffaf4]/95"
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="compareModeThumb"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl border-[1.5px] border-[#30251d] bg-[#fff8e8] shadow-[0_2px_0_#30251d]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </Reveal>

        {/* Scenario Switcher + Shared Student Prompt Banner */}
        <Reveal delay={0.06} className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#111] bg-white px-5 py-4 shadow-[0_4px_0_#111]">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#fff0cf] border border-[#111]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#684d30]">
                  Student Question
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#c93b40]">
                  {scenario.errorTrace}
                </span>
              </div>
              <p className="mt-2 font-display text-sm sm:text-base font-bold text-[#111]">
                {scenario.studentPrompt}
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Choose coding scenario">
              {SCENARIOS.map((item, idx) => {
                const active = idx === scenarioIdx
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchScenario(idx)}
                    className={`nb-demo-tab cursor-pointer ${active ? 'is-active' : ''}`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          </div>
        </Reveal>

        {/* Interactive Side-by-Side / Focused Comparison Grid */}
        <div
          className={`mt-6 grid grid-cols-1 gap-6 items-stretch ${
            viewMode === 'compare' ? 'lg:grid-cols-2' : 'max-w-3xl mx-auto'
          }`}
        >
          {/* Left Panel: Unrestricted AI Chatbot */}
          {showChatbot && (
            <Reveal delay={0.08} className="h-full">
              <article
                onMouseMove={handleCardMouseMove}
                style={{ '--spotlight-color': 'rgba(234, 84, 103, 0.16)' } as CSSProperties}
                className="nb-card nb-card-hover nb-spotlight-card group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-white p-6 sm:p-8"
              >
                <div
                  className="nb-spotlight-layer pointer-events-none absolute -inset-px"
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffe4e6] text-[#c93b40] transition-transform duration-300 ease-out group-hover:scale-108 group-hover:-rotate-6 motion-reduce:transition-none">
                        <AlertTriangle className="h-5 w-5 stroke-[2]" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="font-display text-lg font-bold text-[#111]">
                          Unrestricted AI Chatbot
                        </div>
                        <div className="text-xs font-medium text-[#111]/60">
                          Hands you the final answer immediately
                        </div>
                      </div>
                    </div>

                    <span className="rounded-full border border-[#d93a49]/35 bg-[#fff0ef] px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#c93b40]">
                      −17% exam score
                    </span>
                  </div>

                  {/* Tempting Copy-Paste Code Dump */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={scenario.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                      className="mt-6 rounded-2xl border border-[#ffc96d]/45 bg-[#181824] p-5 text-white shadow-[0_3px_0_#111] transition-[transform,border-color,box-shadow] duration-250 ease-out hover:-translate-y-0.5 hover:border-[#ffc96d]/80 hover:shadow-[0_4px_0_#111] motion-reduce:transition-none"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                        <span className="font-mono text-[11px] text-white/65">
                          Full spoiler patch
                        </span>
                        <button
                          type="button"
                          onClick={() => setCopiedFake(true)}
                          className="nb-compare-copy inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer"
                        >
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>{copiedFake ? 'Copied without learning' : 'Copy solution'}</span>
                        </button>
                      </div>

                      <pre className="mt-3 overflow-x-auto font-mono text-xs leading-relaxed text-[#fca5a5]">
                        {scenario.chatbotDump.join('\n')}
                      </pre>
                    </motion.div>
                  </AnimatePresence>

                  {/* Warning Signals */}
                  <ul className="mt-5 space-y-2.5 text-xs sm:text-sm text-[#111]/78">
                    <li className="flex items-start gap-2.5">
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#d93a49]"
                        aria-hidden="true"
                      />
                      <span>Skips root-cause diagnosis—you copy code without tracing why it failed.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#d93a49]"
                        aria-hidden="true"
                      />
                      <span>Creates false fluency that collapses on unseen tests and interviews.</span>
                    </li>
                  </ul>
                </div>

                {/* Retention Meter */}
                <div className="relative z-10 mt-6 rounded-2xl border-[1.5px] border-[#d93a49]/25 bg-[#fff5f5] p-4">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#881337]">{scenario.chatbotOutcome.label}</span>
                    <span className="font-mono text-[#c93b40]">
                      {scenario.chatbotOutcome.retentionPct}% 1-week recall
                    </span>
                  </div>
                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#ffe4e6]">
                    <motion.div
                      key={`chat-bar-${scenario.id}`}
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                      style={{
                        width: `${scenario.chatbotOutcome.retentionPct}%`,
                        transformOrigin: 'left center',
                      }}
                      className="h-full rounded-full bg-[#ea5467]"
                    />
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#111]/70">
                    {scenario.chatbotOutcome.note}
                  </p>
                </div>
              </article>
            </Reveal>
          )}

          {/* Right Panel: Astra Socratic Mentor */}
          {showAstra && (
            <Reveal delay={0.14} className="h-full">
              <article
                onMouseMove={handleCardMouseMove}
                style={{ '--spotlight-color': 'rgba(255, 201, 109, 0.28)' } as CSSProperties}
                className="nb-card nb-card-hover nb-spotlight-card group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-[#fffdf8] p-6 sm:p-8"
              >
                <div
                  className="nb-spotlight-layer pointer-events-none absolute -inset-px"
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffc96d] text-[#111] transition-transform duration-300 ease-out group-hover:scale-108 group-hover:rotate-6 motion-reduce:transition-none">
                        <Bot className="h-5 w-5 stroke-[2]" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="font-display text-lg font-bold text-[#111]">
                          Astra Socratic Mentor
                        </div>
                        <div className="text-xs font-medium text-[#111]/60">
                          Progressive guardrailed hints in Codyssey
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full border border-[#15803d]/35 bg-[#dcfce7] px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#14532d]">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      0 spoilers
                    </span>
                  </div>

                  {/* Interactive 3-Tier Hint Stepper */}
                  <div className="mt-6 rounded-2xl border-2 border-[#111] bg-[#dcfce7] p-5 shadow-[0_4px_0_#111]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5" role="tablist" aria-label="Astra hint tiers">
                        {scenario.astraHints.map((h, idx) => {
                          const isCurrent = idx === hintStep
                          return (
                            <button
                              key={h.tier}
                              type="button"
                              role="tab"
                              aria-selected={isCurrent}
                              onClick={() => setHintStep(idx)}
                              className={`nb-compare-tier cursor-pointer ${isCurrent ? 'is-active' : ''}`}
                            >
                              Tier {idx + 1}
                            </button>
                          )
                        })}
                      </div>

                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#14532d]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {currentHint.tier.split('·')[1]?.trim()}
                      </span>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${scenario.id}-${hintStep}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                        className="mt-4 rounded-xl border-[1.5px] border-[#111]/15 bg-white p-4"
                      >
                        <div className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#15803d]">
                          {currentHint.title}
                        </div>
                        <p className="mt-2 text-sm leading-relaxed font-medium text-[#111]">
                          {currentHint.prompt}
                        </p>
                      </motion.div>
                    </AnimatePresence>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-[11px] font-semibold text-[#14532d]/80">
                        {hintStep < 2
                          ? 'Still stuck? Step deeper without spoiling the fix.'
                          : 'You trace and write the exact fix yourself.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setHintStep((prev) => (prev + 1) % 3)}
                        className="nb-compare-next inline-flex shrink-0 items-center gap-1 text-xs font-bold cursor-pointer"
                      >
                        <span>{hintStep < 2 ? `Next hint (${hintStep + 2}/3)` : 'Restart hints'}</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Positive Pedagogy Signals */}
                  <ul className="mt-5 space-y-2.5 text-xs sm:text-sm text-[#111]/80">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]"
                        aria-hidden="true"
                      />
                      <span>Adapts hints to your exact test failure without leaking final code.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]"
                        aria-hidden="true"
                      />
                      <span>Followed by Reverse Classroom and unseen Code Battle verification.</span>
                    </li>
                  </ul>
                </div>

                {/* Retention Meter */}
                <div className="relative z-10 mt-6 rounded-2xl border-[1.5px] border-[#15803d]/25 bg-[#f0fdf4] p-4">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#14532d]">{scenario.astraOutcome.label}</span>
                    <span className="font-mono text-[#15803d]">
                      {scenario.astraOutcome.retentionPct}% 1-week recall
                    </span>
                  </div>
                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#bbf7d0]/70">
                    <motion.div
                      key={`astra-bar-${scenario.id}`}
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.75, delay: 0.08, ease: EASE_OUT_EXPO }}
                      style={{
                        width: `${scenario.astraOutcome.retentionPct}%`,
                        transformOrigin: 'left center',
                      }}
                      className="h-full rounded-full bg-gradient-to-r from-[#22c55e] to-[#15803d]"
                    />
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#111]/72">
                    {scenario.astraOutcome.note}
                  </p>
                </div>
              </article>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  )
}
