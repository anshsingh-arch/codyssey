import { useState, type CSSProperties, type MouseEvent } from 'react'
import {
  ArrowUpRight,
  Bug,
  Check,
  CheckCircle2,
  MessageSquareQuote,
  Play,
  RotateCcw,
  Terminal,
  Trophy,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Reveal } from './SmoothMotion'

interface CodeLine {
  num: number
  text: string
  fixedText?: string
  hint: string
}

interface DiagnosticChoice {
  id: 'A' | 'B' | 'C'
  label: string
  isCorrect: boolean
  studentReply: string
}

interface BugChallenge {
  id: string
  tab: string
  filename: string
  studentQuote: string
  bugLine: number
  bugOutput: string
  fixedOutput: string
  fixedLineComment: string
  lines: readonly CodeLine[]
  choices: readonly DiagnosticChoice[]
  successNote: string
}

const CHALLENGES: readonly [BugChallenge, ...BugChallenge[]] = [
  {
    id: 'python-index',
    tab: 'Python · Indexing',
    filename: 'last_item.py',
    studentQuote:
      '“I wrote len(scores) to grab the last score, so why does Python throw IndexError?”',
    bugLine: 4,
    bugOutput: 'Traceback: IndexError: list index out of range (index 3, len 3)',
    fixedOutput: 'Output: 97   ✓ 3/3 test cases passed',
    fixedLineComment: '# Fixed: 0-based indexing ends at len(scores) - 1',
    lines: [
      {
        num: 1,
        text: 'def get_last_score(scores):',
        hint: 'Line 1 only defines the function signature. Look inside the body.',
      },
      {
        num: 2,
        text: '    if not scores:',
        hint: 'Line 2 safely guards against empty lists — that part is solid.',
      },
      {
        num: 3,
        text: '        return None',
        hint: 'Line 3 only runs when scores is empty. Keep looking down.',
      },
      {
        num: 4,
        text: '    return scores[len(scores)]',
        fixedText: '    return scores[len(scores) - 1]',
        hint: 'Spot on! Line 4 steps one past the last valid index.',
      },
      {
        num: 5,
        text: '',
        hint: 'Empty line — click a line of code above or below.',
      },
      {
        num: 6,
        text: 'print(get_last_score([82, 91, 97]))',
        hint: 'Line 6 just calls the function with a valid 3-item list.',
      },
    ],
    choices: [
      {
        id: 'A',
        label: 'Python lists are 0-indexed, so the last valid index is len(scores) - 1, not len(scores).',
        isCorrect: true,
        studentReply:
          '“Ohh! For 3 items the indices are 0, 1, 2—so index 3 steps past the end. That makes total sense!”',
      },
      {
        id: 'B',
        label: 'len() only works on strings and crashes when passed a list of integers.',
        isCorrect: false,
        studentReply:
          '“Wait, len(scores) returns 3 without crashing—the error happens when indexing scores[3]. Try another angle?”',
      },
      {
        id: 'C',
        label: 'The function is missing a return type annotation, so Python rejects the lookup.',
        isCorrect: false,
        studentReply:
          '“Type hints are optional in Python! Look at the actual index number being requested.”',
      },
    ],
    successNote: 'Root cause explained · 0-based bounds verified',
  },
  {
    id: 'python-mutable',
    tab: 'Python · Default Args',
    filename: 'todo_queue.py',
    studentQuote:
      '“Every time I call add_task() with a fresh user, old tasks from previous calls show up!”',
    bugLine: 1,
    bugOutput: 'Expected ["Write tests"], got ["Read docs", "Write tests"] (state leaked!)',
    fixedOutput: 'Output: ["Write tests"]   ✓ 3/3 isolated calls passed',
    fixedLineComment: '# Fixed: create a fresh list inside the call when None',
    lines: [
      {
        num: 1,
        text: 'def add_task(task, queue=[]):',
        fixedText: 'def add_task(task, queue=None):  # queue = [] if None',
        hint: 'Nice catch! The mutable default list is shared across every call.',
      },
      {
        num: 2,
        text: '    queue.append(task)',
        hint: 'Line 2 mutates queue as expected—ask where that list originally came from.',
      },
      {
        num: 3,
        text: '    return queue',
        hint: 'Line 3 just returns the list. Look at the function definition.',
      },
      {
        num: 4,
        text: '',
        hint: 'Empty line — click a line of code above or below.',
      },
      {
        num: 5,
        text: 'add_task("Read docs")',
        hint: 'First call works as expected—the bug is in how queue is initialized.',
      },
      {
        num: 6,
        text: 'print(add_task("Write tests"))',
        hint: 'This shows the symptom, not the root cause. Check line 1.',
      },
    ],
    choices: [
      {
        id: 'A',
        label: 'append() always writes to a global list unless you call list.copy() first.',
        isCorrect: false,
        studentReply:
          '“append() only mutates the list you give it—why is it the same list on the second call?”',
      },
      {
        id: 'B',
        label: 'Default arguments are evaluated once at function definition, so [] is reused across calls.',
        isCorrect: true,
        studentReply:
          '“Aha! Python builds that [] once when def runs, not per call. Using queue=None fixes it cleanly!”',
      },
      {
        id: 'C',
        label: 'Python caches return values of functions automatically unless you clear memory.',
        isCorrect: false,
        studentReply:
          '“Python doesn’t auto-memoize functions. Look closely at what happens to queue=[] when def executes.”',
      },
    ],
    successNote: 'Root cause explained · Mutable default trap solved',
  },
  {
    id: 'js-closure',
    tab: 'JS · Loop Closure',
    filename: 'countdown.js',
    studentQuote:
      '“My loop counts 0, 1, 2—why does setTimeout print 3, 3, 3 instead?”',
    bugLine: 1,
    bugOutput: 'Console: 3, 3, 3   ✗ Expected: 0, 1, 2',
    fixedOutput: 'Console: 0, 1, 2   ✓ 3/3 async assertions passed',
    fixedLineComment: '// Fixed: let creates a fresh block-scoped binding per iteration',
    lines: [
      {
        num: 1,
        text: 'for (var i = 0; i < 3; i++) {',
        fixedText: 'for (let i = 0; i < 3; i++) {',
        hint: 'Right on! var shares a single binding across all three callbacks.',
      },
      {
        num: 2,
        text: '  setTimeout(() => {',
        hint: 'setTimeout schedules the callback—check which variable i it closes over.',
      },
      {
        num: 3,
        text: '    console.log(i);',
        hint: 'console.log prints whatever value i holds when the timer fires.',
      },
      {
        num: 4,
        text: '  }, 100);',
        hint: 'Changing the delay still runs after the synchronous loop finishes.',
      },
      {
        num: 5,
        text: '}',
        hint: 'Just the closing brace—look at how i is declared.',
      },
    ],
    choices: [
      {
        id: 'A',
        label: 'var is function-scoped, so all callbacks share one i that reaches 3 before timers run.',
        isCorrect: true,
        studentReply:
          '“Got it! By the time 100ms passes, the loop already finished with i = 3. Switching to let gives each turn its own i!”',
      },
      {
        id: 'B',
        label: 'setTimeout cannot read numbers inside a for-loop unless wrapped in JSON.stringify.',
        isCorrect: false,
        studentReply:
          '“It did read a number—it printed 3! Why was it 3 every single time instead of 0, 1, 2?”',
      },
      {
        id: 'C',
        label: 'The condition i < 3 is wrong and should be i <= 3 to print 0, 1, 2.',
        isCorrect: false,
        studentReply:
          '“Making it i <= 3 would just make it print 4 four times! Think about variable scope.”',
      },
    ],
    successNote: 'Root cause explained · Block scope & closures mastered',
  },
] as const

export function ReverseClassroomMiniDemo({
  onNavigate,
}: {
  onNavigate: (path: string) => void
}) {
  const [challengeIdx, setChallengeIdx] = useState(0)
  const [selectedLine, setSelectedLine] = useState<number | null>(null)
  const [bugFound, setBugFound] = useState(false)
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const [solvedIds, setSolvedIds] = useState<string[]>([])
  const [ranOutput, setRanOutput] = useState(false)

  const challenge = CHALLENGES[challengeIdx] ?? CHALLENGES[0]
  const isSolved = solvedIds.includes(challenge.id)
  const effectiveBugFound = bugFound || isSolved
  const activeLine = challenge.lines.find((l) => l.num === selectedLine) ?? null
  const activeChoice =
    challenge.choices.find((c) => c.id === selectedChoice) ??
    (isSolved ? challenge.choices.find((c) => c.isCorrect) ?? null : null)

  const xpEarned = solvedIds.length * 50

  const selectChallenge = (idx: number) => {
    setChallengeIdx(idx)
    setSelectedLine(null)
    setBugFound(false)
    setSelectedChoice(null)
    setRanOutput(false)
  }

  const handleLineClick = (line: CodeLine) => {
    if (!line.text.trim() || isSolved) return
    setSelectedLine(line.num)
    if (line.num === challenge.bugLine) {
      setBugFound(true)
    }
  }

  const handleChoiceClick = (choice: DiagnosticChoice) => {
    if (!effectiveBugFound || isSolved) return
    setSelectedChoice(choice.id)
    if (choice.isCorrect) {
      setRanOutput(true)
      setSolvedIds((prev) => (prev.includes(challenge.id) ? prev : [...prev, challenge.id]))
    }
  }

  const handleReset = () => {
    setSelectedLine(null)
    setBugFound(false)
    setSelectedChoice(null)
    setRanOutput(false)
    setSolvedIds((prev) => prev.filter((id) => id !== challenge.id))
  }

  const handleCardMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  return (
    <section
      id="try-reverse"
      className="bg-[var(--bg-program)] py-20 sm:py-24 px-5 sm:px-8 border-y border-[#30251d]/10"
    >
      <div className="mx-auto max-w-6xl">
        {/* Section Header + Challenge Tabs */}
        <Reveal className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c93b40]">
              Try Reverse Classroom live
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              Spot the bug. Teach the AI student why it breaks.
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#111]/70">
              Run the broken snippet, click the failing line, and explain the root cause to unlock
              the fix—no sign-in required.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Choose a Reverse Classroom bug"
            className="flex flex-wrap gap-2"
          >
            {CHALLENGES.map((item, idx) => {
              const isActive = idx === challengeIdx
              const itemSolved = solvedIds.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectChallenge(idx)}
                  className={`nb-demo-tab inline-flex items-center gap-2 cursor-pointer ${
                    isActive ? 'is-active' : ''
                  }`}
                >
                  {itemSolved && (
                    <Check
                      className={`h-3.5 w-3.5 stroke-[2.75] ${
                        isActive ? 'text-[#86efac]' : 'text-[#16a34a]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{item.tab}</span>
                </button>
              )
            })}
          </div>
        </Reveal>

        {/* Main Interactive Sandbox Card */}
        <Reveal delay={0.06} className="mt-10">
          <div
            onMouseMove={handleCardMouseMove}
            style={{ '--spotlight-color': 'rgba(255, 201, 109, 0.22)' } as CSSProperties}
            className="nb-card nb-spotlight-card relative overflow-hidden rounded-3xl bg-white p-6 sm:p-8"
          >
            <div
              className="nb-spotlight-layer pointer-events-none absolute -inset-px"
              aria-hidden="true"
            />

            {/* Top Interactive Session Status & XP Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b-2 border-dashed border-[#111]/12 pb-6 mb-6">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#111] px-3 py-1 text-xs font-bold transition-colors ${
                    effectiveBugFound
                      ? 'bg-[#dcfce7] text-[#14532d]'
                      : 'bg-[#fff0cf] text-[#111]'
                  }`}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#111] text-[10px] font-bold text-white">
                    {effectiveBugFound ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : '1'}
                  </span>
                  Locate bug
                </span>
                <span className="text-xs font-bold text-[#111]/30" aria-hidden="true">
                  →
                </span>
                <span
                  className={`inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#111] px-3 py-1 text-xs font-bold transition-colors ${
                    isSolved
                      ? 'bg-[#dcfce7] text-[#14532d]'
                      : effectiveBugFound
                        ? 'bg-[#fff0cf] text-[#111]'
                        : 'bg-[#f8f5f1] text-[#111]/45'
                  }`}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#111] text-[10px] font-bold text-white">
                    {isSolved ? <Check className="h-2.5 w-2.5 stroke-[3]" /> : '2'}
                  </span>
                  Teach root cause
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-[#5a4638]">
                  {solvedIds.length}/{CHALLENGES.length} bugs solved
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#111] bg-[#ffc96d] px-3 py-1 font-mono text-xs font-extrabold text-[#111] shadow-[0_2px_0_#111]">
                  <Trophy className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
                  <span>{xpEarned} XP</span>
                </span>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left Column: Interactive Code Editor + Console + Status */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="flex flex-1 flex-col justify-between rounded-2xl border-2 border-[#111] bg-[#181824] p-5 sm:p-6 text-white shadow-[0_4px_0_#111]">
                  <div>
                    {/* Terminal Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ff675f]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ffc96d]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#4ade80]" />
                        <Terminal className="ml-2 h-3.5 w-3.5 text-white/50" aria-hidden="true" />
                        <span className="font-mono text-xs font-medium text-white/90">
                          {challenge.filename}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRanOutput(true)}
                          className="nb-demo-run inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer"
                        >
                          <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                          <span>Run</span>
                        </button>
                        <span
                          className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                            isSolved
                              ? 'bg-[#22c55e]/20 text-[#86efac]'
                              : effectiveBugFound
                                ? 'bg-[#ff5a5f]/25 text-[#fca5a5]'
                                : 'bg-white/10 text-[#ffc96d]'
                          }`}
                        >
                          {isSolved
                            ? '3/3 passing'
                            : effectiveBugFound
                              ? `Line ${challenge.bugLine} flagged`
                              : 'Click buggy line'}
                        </span>
                      </div>
                    </div>

                    {/* Clickable Code Lines */}
                    <div className="mt-4 space-y-1.5 font-mono text-xs sm:text-[13px]">
                      {challenge.lines.map((line) => {
                        const isEmpty = !line.text.trim()
                        const isBugLine = line.num === challenge.bugLine
                        const isSelected = selectedLine === line.num
                        const showFixed = isSolved && isBugLine && line.fixedText

                        if (isEmpty) {
                          return (
                            <div
                              key={line.num}
                              className="flex items-center px-3 py-1 text-white/20"
                            >
                              <span className="w-6 select-none pr-3 text-right">{line.num}</span>
                              <span>&nbsp;</span>
                            </div>
                          )
                        }

                        return (
                          <button
                            key={line.num}
                            type="button"
                            onClick={() => handleLineClick(line)}
                            disabled={isSolved}
                            aria-pressed={isSelected}
                            className={`nb-demo-line group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left ${
                              isSolved ? 'cursor-default' : 'cursor-pointer'
                            } ${
                              showFixed
                                ? 'is-fixed'
                                : isSelected && isBugLine
                                  ? 'is-bug'
                                  : isSelected
                                    ? 'is-miss'
                                    : ''
                            }`}
                          >
                            <span className="flex min-w-0 items-center">
                              <span className="nb-demo-linenum w-6 shrink-0 select-none pr-3 text-right text-white/35 transition-colors">
                                {line.num}
                              </span>
                              <span className="truncate whitespace-pre">
                                {showFixed ? line.fixedText : line.text}
                              </span>
                            </span>

                            {showFixed ? (
                              <span className="shrink-0 rounded-md bg-[#22c55e]/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#86efac]">
                                Fixed
                              </span>
                            ) : !isSolved && isSelected && isBugLine ? (
                              <span className="shrink-0 rounded-md bg-[#ff5a5f]/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#fecaca]">
                                Bug
                              </span>
                            ) : !isSolved ? (
                              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-[#ffc96d]/0 transition-colors group-hover:text-[#ffc96d]/80">
                                Inspect
                              </span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Interactive Output Console */}
                  <AnimatePresence mode="wait">
                    {(ranOutput || isSolved) && (
                      <motion.div
                        key={isSolved ? 'fixed-console' : 'bug-console'}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className={`mt-5 rounded-xl border px-4 py-3 font-mono text-[11px] sm:text-xs leading-relaxed ${
                          isSolved
                            ? 'border-[#4ade80]/35 bg-[#22c55e]/12 text-[#86efac]'
                            : 'border-[#ff5a5f]/40 bg-[#ff5a5f]/12 text-[#fecaca]'
                        }`}
                      >
                        <div className="font-bold uppercase tracking-wider opacity-75 text-[10px]">
                          {isSolved ? 'Sandbox Console · Pass' : 'Sandbox Console · Failing Run'}
                        </div>
                        <div className="mt-1">
                          {isSolved ? challenge.fixedOutput : challenge.bugOutput}
                        </div>
                        {isSolved && (
                          <div className="mt-1 text-[#a7f3d0]/80">{challenge.fixedLineComment}</div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Live Hint / Reset Strip */}
                <div
                  aria-live="polite"
                  className="flex items-center justify-between gap-4 rounded-2xl border-[1.5px] border-[#111]/15 bg-[#fff8f0] px-4 py-3.5 text-xs sm:text-sm text-[#111]/80"
                >
                  <div className="flex items-center gap-3">
                    {isSolved ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#16a34a]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Bug className="h-4 w-4 shrink-0 text-[#ff5a5f]" aria-hidden="true" />
                    )}
                    <span>
                      {isSolved
                        ? challenge.successNote
                        : activeLine
                          ? activeLine.hint
                          : 'Hit Run to see the failure, or click any line above to pinpoint the bug.'}
                    </span>
                  </div>
                  {(selectedLine !== null || isSolved || ranOutput) && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="nb-demo-reset inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Right Column: AI Student Bubble & Root-Cause Teaching Choices */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-5">
                {/* AI Student Bubble */}
                <div className="rounded-2xl border-2 border-[#111] bg-[#dcfce7] p-5 sm:p-6 shadow-[0_4px_0_#111] transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#111] bg-white px-3 py-1 text-[11px] font-bold text-[#111]">
                      <MessageSquareQuote
                        className="h-3.5 w-3.5 text-[#15803d]"
                        aria-hidden="true"
                      />
                      AI Student
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#14532d]">
                      {isSolved
                        ? 'Rubric · 4/4 · +50 XP'
                        : effectiveBugFound
                          ? 'Ready for your fix'
                          : 'Waiting on line #'}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.p
                      key={activeChoice ? activeChoice.id : challenge.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className="mt-4 text-sm sm:text-[15px] font-medium leading-relaxed text-[#111]"
                    >
                      {activeChoice ? activeChoice.studentReply : challenge.studentQuote}
                    </motion.p>
                  </AnimatePresence>
                </div>

                {/* Step 2: Explanation Choices */}
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#5a4638]">
                    {effectiveBugFound
                      ? 'Teach the root cause:'
                      : 'Flag the buggy line first to unlock choices'}
                  </p>

                  <div className="mt-3 space-y-3">
                    {challenge.choices.map((choice) => {
                      const isPicked =
                        selectedChoice === choice.id || (isSolved && choice.isCorrect)
                      const stateClass = isPicked
                        ? choice.isCorrect
                          ? 'is-correct'
                          : 'is-wrong'
                        : ''

                      return (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={!effectiveBugFound || isSolved}
                          onClick={() => handleChoiceClick(choice)}
                          className={`nb-demo-choice group flex w-full items-start gap-3 text-left text-xs sm:text-sm leading-snug ${stateClass} ${
                            !effectiveBugFound || isSolved
                              ? 'cursor-not-allowed'
                              : 'cursor-pointer'
                          }`}
                        >
                          <span className="nb-demo-choice-key mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[#111] bg-[#fff8f0] font-mono text-[11px] font-extrabold text-[#111] transition-colors">
                            {choice.id}
                          </span>
                          <span>{choice.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('/reverse-classroom')}
                    className="nb-nav-cta-btn nb-glossy-yellow inline-flex items-center gap-2 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>
                      {isSolved ? 'Open full Reverse Classroom' : 'Jump to Reverse Classroom'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
                  </button>

                  {isSolved && (
                    <button
                      type="button"
                      onClick={() => selectChallenge((challengeIdx + 1) % CHALLENGES.length)}
                      className="nb-nav-secondary-btn inline-flex items-center text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      {solvedIds.length === CHALLENGES.length ? 'Replay next →' : 'Next bug →'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
