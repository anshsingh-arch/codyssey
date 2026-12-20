import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  Command,
  Compass,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  Layers,
  LogIn,
  MessageCircle,
  RotateCcw,
  Search,
  Send,
  SquareTerminal,
  Swords,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import {
  answerWebsiteQuestion,
  STARTER_QUESTIONS,
  type BotAction,
} from './codysseyGuideBot'

type CommandGroup = '3D Campus & Workspaces' | 'Jump on This Page' | 'Account'
type CategoryFilter = 'all' | 'campus' | 'page' | 'account'
type PaletteMode = 'jump' | 'chat'

interface CommandEntry {
  id: string
  group: CommandGroup
  category: Exclude<CategoryFilter, 'all'>
  label: string
  subtitle: string
  keywords: string
  iconBg: string
  Icon: typeof Compass
  action: 'route' | 'hash' | 'login'
  target: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  actions?: readonly BotAction[]
  followUps?: readonly string[]
}

const COMMANDS: readonly CommandEntry[] = [
  {
    id: 'campus-plaza',
    group: '3D Campus & Workspaces',
    category: 'campus',
    label: 'Knowledge Campus (3D World)',
    subtitle: 'Spawn onto the interactive 3D Knowledge Campus',
    keywords: '3d world spawn explore campus plaza map',
    iconBg: 'bg-[#ffc96d]',
    Icon: Compass,
    action: 'route',
    target: '/campus',
  },
  {
    id: 'reverse-studio',
    group: '3D Campus & Workspaces',
    category: 'campus',
    label: 'Reverse Classroom Studio',
    subtitle: 'Diagnose bugs and teach the AI student',
    keywords: 'teach bug misconception rubric signature',
    iconBg: 'bg-[#ffcfc9]',
    Icon: ArrowLeftRight,
    action: 'route',
    target: '/reverse-classroom',
  },
  {
    id: 'python-labs',
    group: '3D Campus & Workspaces',
    category: 'campus',
    label: 'Python Coding Labs',
    subtitle: 'Isolated Monaco editor & deterministic tests',
    keywords: 'code python sandbox monaco terminal',
    iconBg: 'bg-[#bbf7d0]',
    Icon: SquareTerminal,
    action: 'route',
    target: '/labs/python',
  },
  {
    id: 'mern-labs',
    group: '3D Campus & Workspaces',
    category: 'campus',
    label: 'Full-Stack MERN Workshop',
    subtitle: 'React, Node, APIs & database debugging',
    keywords: 'react node mongodb javascript fullstack mern',
    iconBg: 'bg-[#dbeafe]',
    Icon: Layers,
    action: 'route',
    target: '/labs/map/fullstack',
  },
  {
    id: 'temple',
    group: '3D Campus & Workspaces',
    category: 'campus',
    label: 'Temple Classroom',
    subtitle: 'Step-by-step guided concepts with Astra',
    keywords: 'lesson concept astra mentor board',
    iconBg: 'bg-[#ffc96d]',
    Icon: Landmark,
    action: 'route',
    target: '/classroom',
  },
  {
    id: 'arena',
    group: '3D Campus & Workspaces',
    category: 'campus',
    label: 'Code Battle Arena',
    subtitle: 'Timed unseen duels & server-verified stamps',
    keywords: 'battle compete leaderboard unseen timed dsa',
    iconBg: 'bg-[#e9d8fd]',
    Icon: Swords,
    action: 'route',
    target: '/arena',
  },
  {
    id: 'dashboard',
    group: '3D Campus & Workspaces',
    category: 'campus',
    label: 'Student Dashboard',
    subtitle: 'XP history, mastery stamps & analytics',
    keywords: 'profile xp progress portfolio reports',
    iconBg: 'bg-[#fff1b8]',
    Icon: LayoutDashboard,
    action: 'route',
    target: '/dashboard',
  },
  {
    id: 'sec-try-reverse',
    group: 'Jump on This Page',
    category: 'page',
    label: 'Try Reverse Classroom Live',
    subtitle: 'Interactive spot-the-bug mini sandbox',
    keywords: 'demo sandbox live interactive try bug',
    iconBg: 'bg-[#ffcfc9]',
    Icon: ArrowLeftRight,
    action: 'hash',
    target: '#try-reverse',
  },
  {
    id: 'sec-pedagogy',
    group: 'Jump on This Page',
    category: 'page',
    label: 'Copy-Paste AI vs. Astra Mentor',
    subtitle: 'Compare hint tiers against raw chatbot dumps',
    keywords: 'ai chatbot socratic hints comparison',
    iconBg: 'bg-[#bbf7d0]',
    Icon: Bot,
    action: 'hash',
    target: '#pedagogy-compare',
  },
  {
    id: 'sec-tracks',
    group: 'Jump on This Page',
    category: 'page',
    label: 'Campus Learning Tracks',
    subtitle: 'Four hands-on districts & outcomes',
    keywords: 'curriculum syllabus tracks districts',
    iconBg: 'bg-[#dbeafe]',
    Icon: Layers,
    action: 'hash',
    target: '#tracks',
  },
  {
    id: 'sec-research',
    group: 'Jump on This Page',
    category: 'page',
    label: 'Why CODYSSEY Exists (Research)',
    subtitle: 'PNAS, Protégé Effect & testing citations',
    keywords: 'science papers pnas evidence research',
    iconBg: 'bg-[#ffc96d]',
    Icon: BookOpen,
    action: 'hash',
    target: '#research',
  },
  {
    id: 'sec-faq',
    group: 'Jump on This Page',
    category: 'page',
    label: 'Frequently Asked Questions',
    subtitle: 'Navigation, Astra guardrails & verification',
    keywords: 'help questions answers faq',
    iconBg: 'bg-[#e9d8fd]',
    Icon: HelpCircle,
    action: 'hash',
    target: '#faq',
  },
  {
    id: 'account-signin',
    group: 'Account',
    category: 'account',
    label: 'Sign in to Codyssey',
    subtitle: 'Open learner sign-in or demo profile',
    keywords: 'login auth account sign in',
    iconBg: 'bg-[#fff1b8]',
    Icon: LogIn,
    action: 'login',
    target: 'login',
  },
] as const

const CATEGORY_TABS: ReadonlyArray<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'campus', label: '3D Campus' },
  { id: 'page', label: 'This Page' },
  { id: 'account', label: 'Account' },
]

const GROUP_ORDER: readonly CommandGroup[] = [
  '3D Campus & Workspaces',
  'Jump on This Page',
  'Account',
]

const WELCOME_MESSAGE: ChatMessage = {
  id: 'astra-welcome',
  role: 'assistant',
  text: 'Hi! I’m Astra, your Codyssey website guide. Ask me anything about the 3D Knowledge Campus, Reverse Classroom, Python/MERN labs, Code Battle, or how to reach the team.',
}

const MODAL_SPRING = { type: 'spring', stiffness: 360, damping: 28, mass: 0.85 } as const
const ROW_SPRING = { type: 'spring', stiffness: 460, damping: 34 } as const

export function CampusCommandPalette({
  onNavigate,
  onOpenLogin,
}: {
  onNavigate: (path: string) => void
  onOpenLogin: () => void
}) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<PaletteMode>('jump')
  const [hoveredMode, setHoveredMode] = useState<PaletteMode | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [activeIndex, setActiveIndex] = useState(0)
  const [showPill, setShowPill] = useState(false)

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE])
  const [chatInput, setChatInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const chatInputRef = useRef<HTMLInputElement>(null)
  const chatBottomRef = useRef<HTMLDivElement>(null)
  const replyTimerRef = useRef<number | null>(null)
  const msgSeqRef = useRef(0)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return COMMANDS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false
      if (!q) return true
      return (
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
      )
    })
  }, [query, category])

  const grouped = useMemo(() => {
    const indexMap = new Map<string, number>()
    filtered.forEach((item, idx) => indexMap.set(item.id, idx))

    return GROUP_ORDER.map((groupName) => ({
      groupName,
      items: filtered
        .filter((item) => item.group === groupName)
        .map((item) => ({ item, flatIndex: indexMap.get(item.id) ?? 0 })),
    })).filter((section) => section.items.length > 0)
  }, [filtered])

  const clampedIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0

  const openPalette = (initialMode: PaletteMode = 'jump') => {
    previousFocusRef.current = document.activeElement as HTMLElement | null
    setMode(initialMode)
    setQuery('')
    setCategory('all')
    setActiveIndex(0)
    setOpen(true)
  }

  // Cleanup pending reply timer on unmount
  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current)
      }
    }
  }, [])

  // Auto-scroll chat thread when messages or typing state changes
  useEffect(() => {
    if (open && mode === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages, isTyping, open, mode])

  // Show unobtrusive bottom-right Quick Jump + Ask Astra dock once scrolled past hero
  useEffect(() => {
    let rafId = 0
    const check = () => {
      rafId = 0
      const y = window.scrollY
      const remaining = document.documentElement.scrollHeight - (y + window.innerHeight)
      setShowPill(y > 380 && remaining > 520)
    }
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => {
          if (!prev) {
            previousFocusRef.current = document.activeElement as HTMLElement | null
            setMode('jump')
            setQuery('')
            setCategory('all')
            setActiveIndex(0)
          }
          return !prev
        })
      } else if (e.key === 'Escape' && open) {
        e.preventDefault()
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  // Focus appropriate input on open or mode switch, restore previous focus on close
  useEffect(() => {
    if (open) {
      const id = window.requestAnimationFrame(() => {
        if (mode === 'chat') chatInputRef.current?.focus()
        else searchInputRef.current?.focus()
      })
      return () => window.cancelAnimationFrame(id)
    }
    if (previousFocusRef.current) {
      previousFocusRef.current.focus()
      previousFocusRef.current = null
    }
  }, [open, mode])

  const executeAction = (action: BotAction['action'], target: string) => {
    setOpen(false)
    if (action === 'login') {
      onOpenLogin()
      return
    }
    if (action === 'external') {
      window.open(target, '_blank', 'noopener,noreferrer')
      return
    }
    if (action === 'route') {
      onNavigate(target)
      return
    }
    const el = document.querySelector(target)
    if (el) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    }
  }

  const sendQuestion = (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed) return

    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current)
    }

    msgSeqRef.current += 1
    const userMsg: ChatMessage = {
      id: `user-${msgSeqRef.current}`,
      role: 'user',
      text: trimmed,
    }
    setMessages((prev) => [...prev, userMsg])
    setChatInput('')
    setIsTyping(true)

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const delayMs = reduced ? 0 : 240

    replyTimerRef.current = window.setTimeout(() => {
      const reply = answerWebsiteQuestion(trimmed)
      msgSeqRef.current += 1
      setMessages((prev) => [
        ...prev,
        {
          id: `astra-${msgSeqRef.current}`,
          role: 'assistant',
          text: reply.text,
          actions: reply.actions,
          ...(reply.followUps ? { followUps: reply.followUps } : {}),
        },
      ])
      setIsTyping(false)
      replyTimerRef.current = null
    }, delayMs)
  }

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault()
    sendQuestion(chatInput)
  }

  const askAstraFromSearch = (questionText: string) => {
    setMode('chat')
    setQuery('')
    sendQuestion(questionText)
  }

  const resetChat = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current)
      replyTimerRef.current = null
    }
    setIsTyping(false)
    setMessages([WELCOME_MESSAGE])
    setChatInput('')
    chatInputRef.current?.focus()
  }

  return (
    <>
      {/* Dual-action floating Quick Jump + Ask Astra pill (visible mid-page, hides over hero & footer) */}
      <AnimatePresence>
        {showPill && !open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={MODAL_SPRING}
            className="fixed right-4 bottom-4 sm:right-5 sm:bottom-5 z-40 inline-flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => openPalette('jump')}
              aria-label="Open Quick Jump command palette (Ctrl+K)"
              className="nb-cmd-fab group hidden sm:inline-flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg border-[1.5px] border-[#111] bg-[#ffc96d] text-[#111] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none">
                <Command className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
              </span>
              <span className="font-display text-xs font-bold tracking-tight">Quick Jump</span>
              <kbd className="rounded-md border border-[#30251d]/25 bg-[#f7e2d4] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#30251d]">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => openPalette('chat')}
              aria-label="Ask Astra a question about Codyssey"
              className="nb-cmd-fab-ask group inline-flex items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg border-[1.5px] border-[#111] bg-[#bbf7d0] text-[#111] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:rotate-6 motion-reduce:transition-none">
                <Bot className="h-3.5 w-3.5 stroke-[2.2]" aria-hidden="true" />
              </span>
              <span className="font-display text-xs font-bold tracking-tight">Ask Astra</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Command Palette + Ask Astra Modal */}
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[8vh] sm:pt-[10vh]"
            role="dialog"
            aria-modal="true"
            aria-label="Quick Jump and Ask Astra menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-[#141413]/42 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, y: -18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={MODAL_SPRING}
              className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border-2 border-[#111] bg-[#fffaf4] shadow-[0_10px_0_#111,0_24px_48px_rgba(20,20,19,0.22)]"
            >
              {/* Top Mode Switcher Bar: Quick Jump | Ask Astra */}
              <div className="flex items-center justify-between gap-3 border-b border-[#111]/10 bg-[#f7e2d4]/75 px-5 py-3">
                <div
                  role="tablist"
                  aria-label="Menu mode"
                  onMouseLeave={() => setHoveredMode(null)}
                  className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-[#30251d] bg-[#fffaf4] p-1 shadow-[0_2px_0_#30251d]"
                >
                  {(
                    [
                      { id: 'jump', label: 'Quick Jump', Icon: Command, dot: false },
                      { id: 'chat', label: 'Ask Astra', Icon: MessageCircle, dot: true },
                    ] as const
                  ).map(({ id, label, Icon, dot }) => {
                    const isActive = mode === id
                    const isHovered = hoveredMode === id && !isActive
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onMouseEnter={() => setHoveredMode(id)}
                        onFocus={() => setHoveredMode(id)}
                        onBlur={() => setHoveredMode((prev) => (prev === id ? null : prev))}
                        onClick={() => setMode(id)}
                        className={`nb-cmd-mode relative inline-flex items-center gap-1.5 cursor-pointer ${
                          isActive ? 'is-active' : ''
                        }`}
                      >
                        {isHovered && (
                          <motion.span
                            layoutId="cmdTopModeHover"
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute inset-0 rounded-full border border-[#cbb29d] bg-[#f7e2d4]/75"
                          />
                        )}
                        {isActive && (
                          <motion.span
                            layoutId="cmdTopModePill"
                            transition={ROW_SPRING}
                            className="absolute inset-0 rounded-full border border-[#ffc96d]/60 bg-[#111111]"
                          />
                        )}
                        <Icon
                          className="relative z-10 h-3.5 w-3.5 stroke-[2.2]"
                          aria-hidden="true"
                        />
                        <span className="relative z-10">{label}</span>
                        {dot && (
                          <span
                            aria-hidden="true"
                            className="relative z-10 h-1.5 w-1.5 rounded-full bg-[#4ade80]"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center gap-2">
                  {mode === 'chat' && messages.length > 1 && (
                    <button
                      type="button"
                      onClick={resetChat}
                      className="nb-cmd-clear inline-flex h-8 items-center gap-1.5 px-3 text-[11px] font-bold cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close quick jump menu"
                    className="nb-cmd-close inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full cursor-pointer"
                  >
                    <X className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {mode === 'jump' ? (
                  <motion.div
                    key="mode-jump"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {/* Search Input & Filter Chips */}
                    <div className="border-b-2 border-[#111]/10 bg-white px-5 pt-4 pb-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#111] bg-[#fff0cf] text-[#111]">
                          <Search className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
                        </span>
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={query}
                          onChange={(e) => {
                            setQuery(e.target.value)
                            setActiveIndex(0)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowDown') {
                              e.preventDefault()
                              setActiveIndex((prev) =>
                                filtered.length ? (prev + 1) % filtered.length : 0,
                              )
                            } else if (e.key === 'ArrowUp') {
                              e.preventDefault()
                              setActiveIndex((prev) =>
                                filtered.length
                                  ? (prev - 1 + filtered.length) % filtered.length
                                  : 0,
                              )
                            } else if (e.key === 'Enter') {
                              e.preventDefault()
                              if (filtered[clampedIndex]) {
                                const hit = filtered[clampedIndex]
                                executeAction(hit.action, hit.target)
                              } else if (query.trim()) {
                                askAstraFromSearch(query)
                              }
                            }
                          }}
                          placeholder="Jump to a 3D district, lab, or type a question…"
                          className="w-full bg-transparent font-display text-sm sm:text-[15px] font-semibold text-[#111] placeholder:font-normal placeholder:text-[#5a4638]/55 focus:outline-none"
                        />
                        {query && (
                          <button
                            type="button"
                            onClick={() => {
                              setQuery('')
                              setActiveIndex(0)
                              searchInputRef.current?.focus()
                            }}
                            className="nb-cmd-clear shrink-0 text-[11px] font-bold cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div
                          className="flex flex-wrap items-center gap-1.5"
                          role="tablist"
                          aria-label="Filter quick jump destinations"
                        >
                          {CATEGORY_TABS.map((tab) => {
                            const isActive = category === tab.id
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => {
                                  setCategory(tab.id)
                                  setActiveIndex(0)
                                }}
                                className={`nb-cmd-chip relative cursor-pointer ${
                                  isActive ? 'is-active' : ''
                                }`}
                              >
                                {isActive && (
                                  <motion.span
                                    layoutId="cmdFilterPill"
                                    transition={ROW_SPRING}
                                    className="absolute inset-0 rounded-full border border-[#ffc96d]/60 bg-[#111111]"
                                  />
                                )}
                                <span className="relative z-10">{tab.label}</span>
                              </button>
                            )
                          })}
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-[#5a4638]/70">
                          {filtered.length} {filtered.length === 1 ? 'match' : 'matches'}
                        </span>
                      </div>
                    </div>

                    {/* Grouped Results */}
                    <div className="nb-cmd-scroll max-h-[48vh] overflow-y-auto px-3 py-3">
                      {grouped.length === 0 ? (
                        <div className="py-10 text-center px-4">
                          <p className="font-display text-sm font-bold text-[#111]">
                            No direct shortcut for “{query}”
                          </p>
                          <p className="mt-1 text-xs text-[#5a4638]/75">
                            Ask Astra instead to get an instant answer about Codyssey.
                          </p>
                          <button
                            type="button"
                            onClick={() => askAstraFromSearch(query)}
                            className="nb-chat-action mt-4 inline-flex items-center gap-2 cursor-pointer"
                          >
                            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Ask Astra: “{query}” →</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {grouped.map(({ groupName, items }) => (
                            <div key={groupName}>
                              <div className="px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#c93b40]">
                                {groupName}
                              </div>
                              <ul className="space-y-1" role="listbox">
                                {items.map(({ item, flatIndex }) => {
                                  const isSelected = flatIndex === clampedIndex
                                  const Icon = item.Icon
                                  return (
                                    <li key={item.id} role="option" aria-selected={isSelected}>
                                      <button
                                        type="button"
                                        onMouseEnter={() => setActiveIndex(flatIndex)}
                                        onFocus={() => setActiveIndex(flatIndex)}
                                        onClick={() => executeAction(item.action, item.target)}
                                        className={`nb-cmd-row group relative flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left cursor-pointer ${
                                          isSelected ? 'is-selected' : ''
                                        }`}
                                      >
                                        {isSelected && (
                                          <motion.span
                                            layoutId="cmdActiveRow"
                                            transition={ROW_SPRING}
                                            className="absolute inset-0 rounded-2xl border-[1.5px] border-[#30251d] bg-[#fff4de] shadow-[0_2.5px_0_#30251d]"
                                          />
                                        )}

                                        <span className="relative z-10 flex min-w-0 items-center gap-3">
                                          <span
                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#111] ${item.iconBg} text-[#111] shadow-[0_2px_0_#111] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                              isSelected
                                                ? 'scale-110 -rotate-6'
                                                : 'group-hover:scale-110 group-hover:-rotate-6'
                                            }`}
                                          >
                                            <Icon
                                              className="h-[17px] w-[17px] stroke-[2]"
                                              aria-hidden="true"
                                            />
                                          </span>
                                          <span className="min-w-0">
                                            <span className="block truncate font-display text-sm font-bold text-[#111]">
                                              {item.label}
                                            </span>
                                            <span className="block truncate text-xs text-[#5a4638]/80">
                                              {item.subtitle}
                                            </span>
                                          </span>
                                        </span>

                                        <span
                                          className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-[transform,background-color,border-color,color] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                            isSelected
                                              ? 'translate-x-0.5 -translate-y-0.5 border-[#111] bg-[#ffc96d] text-[#111]'
                                              : 'border-transparent bg-transparent text-[#5a4638]/55'
                                          }`}
                                        >
                                          <ArrowUpRight
                                            className="h-3.5 w-3.5 stroke-[2.25]"
                                            aria-hidden="true"
                                          />
                                        </span>
                                      </button>
                                    </li>
                                  )
                                })}
                              </ul>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Keyboard Legend Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#111]/10 bg-[#f7e2d4]/65 px-5 py-3 text-[11px] font-semibold text-[#5a4638]">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <kbd className="rounded border border-[#30251d]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111]">
                            ↑
                          </kbd>
                          <kbd className="rounded border border-[#30251d]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111]">
                            ↓
                          </kbd>
                          <span>Move</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <kbd className="rounded border border-[#30251d]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111]">
                            ↵
                          </kbd>
                          <span>Open</span>
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1">
                        <kbd className="rounded border border-[#30251d]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111]">
                          Esc
                        </kbd>
                        <span>Close</span>
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="mode-chat"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col"
                  >
                    {/* Chat Thread */}
                    <div
                      aria-live="polite"
                      className="nb-cmd-scroll max-h-[50vh] min-h-[280px] overflow-y-auto px-5 py-4 space-y-4"
                    >
                      {messages.map((msg, msgIdx) => {
                        const isLatestAssistant =
                          msg.role === 'assistant' &&
                          msgIdx === messages.length - 1 &&
                          !isTyping &&
                          msg.followUps &&
                          msg.followUps.length > 0

                        return msg.role === 'user' ? (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="flex justify-end"
                          >
                            <div className="max-w-[82%] rounded-2xl rounded-br-md border border-[#ffc96d]/40 bg-[#111111] px-4 py-2.5 text-xs sm:text-sm font-medium leading-relaxed text-[#fffaf4] shadow-[0_3px_0_rgba(17,17,17,0.2)]">
                              {msg.text}
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                            className="space-y-2.5"
                          >
                            <div className="group flex items-start gap-3">
                              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#111] bg-[#ffc96d] text-[#111] shadow-[0_2px_0_#111] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none">
                                <Bot className="h-[17px] w-[17px] stroke-[2]" aria-hidden="true" />
                              </span>
                              <div className="max-w-[85%] rounded-2xl rounded-tl-md border-[1.5px] border-[#111] bg-white px-4 py-3.5 shadow-[0_3px_0_#111]">
                                <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#c93b40]">
                                  Astra · Campus Guide
                                </div>
                                <p className="mt-1.5 text-xs sm:text-[13.5px] leading-relaxed text-[#111]/85">
                                  {msg.text}
                                </p>
                                {msg.actions && msg.actions.length > 0 && (
                                  <div className="mt-3.5 flex flex-wrap gap-2">
                                    {msg.actions.map((act) => (
                                      <button
                                        key={act.label}
                                        type="button"
                                        onClick={() => executeAction(act.action, act.target)}
                                        className="nb-chat-action cursor-pointer"
                                      >
                                        {act.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Contextual follow-up pills under Astra's latest reply */}
                            {isLatestAssistant && msg.followUps && (
                              <div className="flex flex-wrap items-center gap-2 pl-12">
                                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#5a4638]/65">
                                  Ask next:
                                </span>
                                {msg.followUps.map((fq) => (
                                  <button
                                    key={fq}
                                    type="button"
                                    onClick={() => sendQuestion(fq)}
                                    className="nb-chat-followup cursor-pointer"
                                  >
                                    {fq}
                                  </button>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        )
                      })}

                      {/* Starter Question Chips (shown on initial welcome state) */}
                      {messages.length === 1 && !isTyping && (
                        <div className="pl-12 pt-1">
                          <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5a4638]/70">
                            Suggested questions
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {STARTER_QUESTIONS.map((q) => (
                              <button
                                key={q}
                                type="button"
                                onClick={() => sendQuestion(q)}
                                className="nb-chat-chip cursor-pointer"
                              >
                                {q}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Typing indicator */}
                      {isTyping && (
                        <div className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#111] bg-[#ffc96d] text-[#111] shadow-[0_2px_0_#111]">
                            <Bot className="h-[17px] w-[17px] stroke-[2]" aria-hidden="true" />
                          </span>
                          <div className="inline-flex items-center gap-1.5 rounded-2xl border-[1.5px] border-[#111] bg-white px-4 py-3 shadow-[0_3px_0_#111]">
                            <span className="h-2 w-2 rounded-full bg-[#ea5467] animate-pulse" />
                            <span className="h-2 w-2 rounded-full bg-[#f6a21a] animate-pulse [animation-delay:120ms]" />
                            <span className="h-2 w-2 rounded-full bg-[#ffc96d] animate-pulse [animation-delay:240ms]" />
                          </div>
                        </div>
                      )}

                      <div ref={chatBottomRef} />
                    </div>

                    {/* Chat Composer */}
                    <form
                      onSubmit={handleChatSubmit}
                      className="flex items-center gap-2.5 border-t-2 border-[#111]/10 bg-white px-4 py-3.5"
                    >
                      <input
                        ref={chatInputRef}
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask anything about Codyssey, tracks, or Reverse Classroom…"
                        className="nb-chat-input w-full rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#111] placeholder:text-[#5a4638]/55"
                      />
                      <button
                        type="submit"
                        disabled={!chatInput.trim() || isTyping}
                        aria-label="Send question to Astra"
                        className="nb-chat-send group inline-flex shrink-0 items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <span className="hidden sm:inline">Ask</span>
                        <Send
                          className="h-3.5 w-3.5 stroke-[2.2] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden="true"
                        />
                      </button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
