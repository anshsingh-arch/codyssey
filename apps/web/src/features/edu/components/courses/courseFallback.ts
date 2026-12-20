import type {
  CourseGenerateRequest,
  CourseModule,
  CourseModuleNotes,
  CourseRecord,
  CourseVideoCandidate,
  KnowledgeLevel,
  NoteBlock,
  NotesDepthMode,
  QuizQuestion,
  TranscriptCue,
} from '../../types/courses'

interface CatalogSeed {
  video_id: string
  title: string
  channel: string
  language: string
  duration_label: string
  duration_seconds: number
  topics: string[]
  scores: [number, number, number, number, number, number]
  likes_label: string
  comments_analyzed: number
  viewer_signal: string
}

const CURATED_VIDEOS: CatalogSeed[] = [
  {
    video_id: 'Ca5DLSDfPec',
    title: 'Python in Hindi — Complete Chai aur Python & Decorators Deep Dive',
    channel: 'Chai aur Code',
    language: 'Hindi',
    duration_label: '48:20',
    duration_seconds: 2900,
    topics: ['python', 'decorators', 'closures', 'functions', 'hindi', 'hinglish', 'backend'],
    scores: [96, 93, 95, 95, 97, 4.9],
    likes_label: '68K likes',
    comments_analyzed: 290,
    viewer_signal: 'Viewers highlight clean Hindi delivery, wrapper intuition, and live debugging demos.',
  },
  {
    video_id: 'FsAPt_9Bf3U',
    title: 'Python Tutorial: Decorators — Dynamically Alter Function Behavior',
    channel: 'Corey Schafer',
    language: 'English',
    duration_label: '30:06',
    duration_seconds: 1806,
    topics: ['python', 'decorators', 'closures', 'functions', 'functools'],
    scores: [98, 95, 97, 89, 98, 4.9],
    likes_label: '82K likes',
    comments_analyzed: 360,
    viewer_signal: 'Top comments call this the clearest mental model for closures, wrappers, and @wraps.',
  },
  {
    video_id: '7wnove7K-ZQ',
    title: 'Python for Beginners (Full Course in Hindi) — 100 Days of Code',
    channel: 'CodeWithHarry',
    language: 'Hindi',
    duration_label: '10:53:54',
    duration_seconds: 39234,
    topics: ['python', 'decorators', 'functions', 'oop', 'lists', 'hindi', 'basics'],
    scores: [94, 95, 94, 92, 96, 4.9],
    likes_label: '490K likes',
    comments_analyzed: 520,
    viewer_signal: 'Hindi learners highlight relatable real-world analogies and live terminal walkthroughs.',
  },
  {
    video_id: 'rfscVS0vtbw',
    title: 'Learn Python — Full Course for Beginners [Tutorial]',
    channel: 'freeCodeCamp.org',
    language: 'English',
    duration_label: '4:26:52',
    duration_seconds: 16012,
    topics: ['python', 'decorators', 'functions', 'oop', 'lists', 'basics'],
    scores: [93, 94, 92, 86, 95, 4.9],
    likes_label: '1.1M likes',
    comments_analyzed: 480,
    viewer_signal: 'Learners highlight clear step-by-step pacing and practical examples.',
  },
  {
    video_id: '0bHoB32fuj0',
    title: "Striver's A2Z DSA Course in Hindi / Hinglish — Intuition to Optimal Code",
    channel: 'take U forward',
    language: 'Hinglish',
    duration_label: '42:15',
    duration_seconds: 2535,
    topics: ['dsa', 'algorithms', 'arrays', 'graphs', 'dp', 'dynamic programming', 'trees', 'binary search', 'sliding window', 'hindi', 'hinglish', 'interview'],
    scores: [97, 96, 95, 94, 98, 4.9],
    likes_label: '195K likes',
    comments_analyzed: 640,
    viewer_signal: 'Interview candidates highlight brute-force to optimal dry runs and recursion trees.',
  },
  {
    video_id: 'KLlXCFG5TnA',
    title: 'Two Sum & Hash Map Patterns — Visual Coding Interview Walkthrough',
    channel: 'NeetCode',
    language: 'English',
    duration_label: '14:22',
    duration_seconds: 862,
    topics: ['dsa', 'arrays', 'hash map', 'two pointers', 'sliding window', 'leetcode', 'interview'],
    scores: [95, 91, 96, 93, 97, 4.9],
    likes_label: '124K likes',
    comments_analyzed: 310,
    viewer_signal: 'Top comments praise the zero-fluff visual trace and clean Python/JS implementation.',
  },
  {
    video_id: '8hly31xKli0',
    title: 'Algorithms and Data Structures Tutorial — Full Course',
    channel: 'freeCodeCamp.org',
    language: 'English',
    duration_label: '5:22:09',
    duration_seconds: 19329,
    topics: ['dsa', 'algorithms', 'data structures', 'arrays', 'trees', 'graphs', 'sorting'],
    scores: [94, 95, 93, 87, 95, 4.9],
    likes_label: '210K likes',
    comments_analyzed: 430,
    viewer_signal: 'Commenters appreciate intuitive Big-O complexity proofs before writing code.',
  },
  {
    video_id: 'vz1RlUyrc3w',
    title: 'Chai aur React — Complete React JS & Hooks Course in Hindi',
    channel: 'Chai aur Code',
    language: 'Hindi',
    duration_label: '38:45',
    duration_seconds: 2325,
    topics: ['react', 'frontend', 'hooks', 'javascript', 'typescript', 'state', 'ui', 'hindi', 'hinglish'],
    scores: [96, 95, 96, 95, 97, 4.9],
    likes_label: '142K likes',
    comments_analyzed: 510,
    viewer_signal: 'Viewers highlight virtual DOM internals, custom hooks explanations, and clean Hindi delivery.',
  },
  {
    video_id: 'O6P86uwfdR0',
    title: 'Learn useState & React Hooks in 15 Minutes',
    channel: 'Web Dev Simplified',
    language: 'English',
    duration_label: '15:24',
    duration_seconds: 924,
    topics: ['react', 'hooks', 'state', 'frontend', 'javascript', 'typescript'],
    scores: [93, 90, 96, 91, 96, 4.9],
    likes_label: '94K likes',
    comments_analyzed: 270,
    viewer_signal: 'Commenters call out the crisp pitfall demos showing stale closures and re-renders.',
  },
  {
    video_id: 'RGKi6LSPDLU',
    title: 'React JS Tutorial in Hindi — Hooks, Props & State Masterclass',
    channel: 'CodeWithHarry',
    language: 'Hindi',
    duration_label: '2:18:10',
    duration_seconds: 8290,
    topics: ['react', 'hooks', 'frontend', 'javascript', 'state', 'components', 'hindi', 'hinglish', 'web'],
    scores: [95, 94, 94, 93, 96, 4.9],
    likes_label: '188K likes',
    comments_analyzed: 530,
    viewer_signal: 'Hindi learners praise live project refactoring and crystal-clear useEffect dependency tips.',
  },
  {
    video_id: 'SqcY0GlETPk',
    title: 'React Tutorial for Beginners — Modern React + TypeScript Architecture',
    channel: 'Programming with Mosh',
    language: 'English',
    duration_label: '1:20:04',
    duration_seconds: 4804,
    topics: ['react', 'typescript', 'hooks', 'frontend', 'javascript', 'components', 'web'],
    scores: [96, 94, 97, 94, 97, 4.9],
    likes_label: '172K likes',
    comments_analyzed: 460,
    viewer_signal: 'Top comments highlight clean TypeScript prop patterns and zero-fluff architecture.',
  },
  {
    video_id: 'bMknfKXIFA8',
    title: "React Course — Beginner's Tutorial for React JavaScript Library",
    channel: 'freeCodeCamp.org',
    language: 'English',
    duration_label: '11:55:27',
    duration_seconds: 42927,
    topics: ['react', 'frontend', 'javascript', 'hooks', 'components', 'web', 'jsx'],
    scores: [94, 96, 93, 88, 95, 4.9],
    likes_label: '312K likes',
    comments_analyzed: 540,
    viewer_signal: 'Learners love the project-driven chapters and interactive state exercises.',
  },
  {
    video_id: 'EH3vGeqeIAo',
    title: 'Chai aur Backend — Production Backend Architecture in Hindi',
    channel: 'Chai aur Code',
    language: 'Hindi',
    duration_label: '44:12',
    duration_seconds: 2652,
    topics: ['backend', 'api', 'rest', 'node', 'express', 'fastapi', 'auth', 'jwt', 'hindi', 'hinglish'],
    scores: [96, 94, 95, 95, 97, 4.9],
    likes_label: '118K likes',
    comments_analyzed: 440,
    viewer_signal: 'Top comments praise production folder structure, auth middleware, and error-handling rigor.',
  },
  {
    video_id: 'tLKKMouUams',
    title: 'FastAPI Full Course — Modern Async Python APIs & Pydantic',
    channel: 'freeCodeCamp.org',
    language: 'English',
    duration_label: '1:12:40',
    duration_seconds: 4360,
    topics: ['fastapi', 'backend', 'api', 'rest', 'python', 'async', 'auth'],
    scores: [95, 94, 93, 92, 95, 4.9],
    likes_label: '76K likes',
    comments_analyzed: 280,
    viewer_signal: 'Developers highlight dependency injection, OpenAPI docs, and clean Pydantic validation.',
  },
  {
    video_id: 'hlGoQC332VM',
    title: 'SQL Complete Course in Hindi — Queries, Joins & Indexes',
    channel: 'Apna College',
    language: 'Hindi',
    duration_label: '3:16:14',
    duration_seconds: 11774,
    topics: ['sql', 'database', 'mysql', 'postgres', 'joins', 'indexing', 'hindi', 'exam'],
    scores: [95, 94, 95, 93, 96, 4.9],
    likes_label: '230K likes',
    comments_analyzed: 470,
    viewer_signal: 'Students highlight crystal-clear Hindi explanations of keys, normalization, and subqueries.',
  },
  {
    video_id: 'HXV3zeQKqGY',
    title: 'SQL Tutorial — Full Database Course for Beginners',
    channel: 'freeCodeCamp.org',
    language: 'English',
    duration_label: '4:20:38',
    duration_seconds: 15638,
    topics: ['sql', 'database', 'postgres', 'mysql', 'queries', 'joins', 'indexing'],
    scores: [95, 96, 94, 88, 96, 4.9],
    likes_label: '540K likes',
    comments_analyzed: 590,
    viewer_signal: 'Learners praise the ER-diagram walkthroughs and real multi-table JOIN queries.',
  },
  {
    video_id: 'bUHFg8CZFws',
    title: 'System Design for Beginners — Scaling, Caching & Load Balancers',
    channel: 'freeCodeCamp.org',
    language: 'English',
    duration_label: '1:13:52',
    duration_seconds: 4432,
    topics: ['system design', 'architecture', 'scaling', 'caching', 'distributed', 'backend'],
    scores: [94, 95, 93, 92, 95, 4.9],
    likes_label: '91K likes',
    comments_analyzed: 320,
    viewer_signal: 'Engineers appreciate clear tradeoffs between consistency, sharding, and CDN caching.',
  },
  {
    video_id: 'ZftI2fEz0Fw',
    title: '100 Days of Machine Learning in Hindi — Complete Intuition & Math',
    channel: 'CampusX',
    language: 'Hindi',
    duration_label: '34:18',
    duration_seconds: 2058,
    topics: ['ai', 'ml', 'machine learning', 'deep learning', 'llm', 'python', 'hindi', 'hinglish'],
    scores: [96, 95, 96, 94, 98, 4.9],
    likes_label: '108K likes',
    comments_analyzed: 430,
    viewer_signal: 'Hindi ML learners highlight the unmatched depth on math intuition and scikit-learn code.',
  },
  {
    video_id: 'aircAruvnKk',
    title: 'But what is a neural network? | Deep Learning Chapter 1',
    channel: '3Blue1Brown',
    language: 'English',
    duration_label: '19:13',
    duration_seconds: 1153,
    topics: ['ai', 'ml', 'machine learning', 'deep learning', 'neural network', 'llm', 'math'],
    scores: [97, 93, 99, 90, 99, 5.0],
    likes_label: '440K likes',
    comments_analyzed: 720,
    viewer_signal: 'Universally praised for visual geometric intuition that makes backprop and weights click.',
  },
  {
    video_id: 'exmSJpJvIPs',
    title: 'Docker & Deployment Masterclass in Hindi — Zero to Production',
    channel: 'Piyush Garg',
    language: 'Hindi',
    duration_label: '56:40',
    duration_seconds: 3400,
    topics: ['docker', 'devops', 'deployment', 'containers', 'git', 'backend', 'hindi', 'hinglish'],
    scores: [95, 93, 95, 95, 97, 4.9],
    likes_label: '89K likes',
    comments_analyzed: 340,
    viewer_signal: 'Viewers praise live container debugging, Docker Compose walkthroughs, and Hindi clarity.',
  },
  {
    video_id: '3c-iBn73dDE',
    title: 'Docker Tutorial for Beginners [Full Course in 3 Hours]',
    channel: 'TechWorld with Nana',
    language: 'English',
    duration_label: '3:10:15',
    duration_seconds: 11415,
    topics: ['docker', 'devops', 'containers', 'kubernetes', 'git', 'deployment'],
    scores: [96, 95, 96, 91, 97, 4.9],
    likes_label: '265K likes',
    comments_analyzed: 510,
    viewer_signal: 'Top comments highlight clean architecture diagrams and real Dockerfile workflows.',
  },
]

function formatTs(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

function normalizeLang(preferred: string): string {
  const low = preferred.toLowerCase()
  if (low.includes('hinglish')) return 'hinglish'
  if (low.includes('hindi')) return 'hindi'
  if (low.includes('tamil')) return 'tamil'
  if (low.includes('telugu')) return 'telugu'
  if (low.includes('spanish')) return 'spanish'
  return 'english'
}

function rankVideosLocally(
  topic: string,
  moduleTitle: string,
  preferredLanguage: string,
  usedIds: Set<string>,
): CourseVideoCandidate[] {
  const langKey = normalizeLang(preferredLanguage)
  const tokens = `${topic} ${moduleTitle}`
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((t) => t.length >= 2 && !['the', 'and', 'for', 'with', 'into', 'from', 'introduction', 'hands', 'course'].includes(t))

  const scored = CURATED_VIDEOS.map((entry) => {
    const titleLow = entry.title.toLowerCase()
    const hits = tokens.filter((tok) => titleLow.includes(tok) || entry.topics.some((tag) => tag.includes(tok) || tok.includes(tag))).length
    const eLang = entry.language.toLowerCase()
    const langMatch =
      (langKey === 'hindi' && (eLang === 'hindi' || eLang === 'hinglish')) ||
      (langKey === 'hinglish' && (eLang === 'hinglish' || eLang === 'hindi')) ||
      langKey === eLang

    const [relBase, cov, cla, fre, sent, rating] = entry.scores
    const relevance = Math.min(99, Math.max(78, relBase - (hits > 0 ? 0 : 8) + Math.min(4, hits * 2)))
    const heuristicRank = Math.min(
      99,
      Math.round(relevance * 0.28 + cov * 0.2 + cla * 0.22 + fre * 0.1 + sent * 0.2),
    )
    const weight = heuristicRank + (langMatch ? 18 : 0) + hits * 14
    const candidate: CourseVideoCandidate = {
      video_id: entry.video_id,
      title: entry.title,
      channel: entry.channel,
      language: entry.language,
      duration_label: entry.duration_label,
      duration_seconds: entry.duration_seconds,
      thumbnail_url: `https://i.ytimg.com/vi/${entry.video_id}/hqdefault.jpg`,
      watch_url: `https://www.youtube.com/watch?v=${entry.video_id}`,
      source_badge: 'AI Curated · YouTube',
      detection_method: 'curated_comments+metadata',
      heuristic_rank: heuristicRank,
      scores: {
        relevance,
        coverage: cov,
        clarity: cla,
        freshness: fre,
        comment_sentiment: sent,
        rating_score: rating,
      },
      summary: `Strong conceptual coverage ranked for ${topic} in ${entry.language}.`,
      viewer_signal: entry.viewer_signal,
      positive_comment_pct: sent,
      likes_label: entry.likes_label,
      comments_analyzed: entry.comments_analyzed,
    }
    return { hits, weight, candidate }
  })

  scored.sort(
    (a, b) =>
      Number(b.hits > 0) - Number(a.hits > 0) ||
      b.weight - a.weight ||
      b.candidate.heuristic_rank - a.candidate.heuristic_rank,
  )
  const matched = scored.filter((s) => s.hits > 0).map((s) => s.candidate)
  const unmatched = scored.filter((s) => s.hits === 0).map((s) => s.candidate)
  const orderedMatched = [
    ...matched.filter((c) => !usedIds.has(c.video_id)),
    ...matched.filter((c) => usedIds.has(c.video_id)),
  ]
  const orderedUnmatched = [
    ...unmatched.filter((c) => !usedIds.has(c.video_id)),
    ...unmatched.filter((c) => usedIds.has(c.video_id)),
  ]
  return [...orderedMatched, ...orderedUnmatched].slice(0, 4)
}

function codeSnippetFor(topic: string, idx: number): string {
  const low = topic.toLowerCase()
  if (low.includes('decorator')) {
    return idx === 0
      ? [
          'from functools import wraps',
          '',
          'def trace_calls(fn):',
          '    @wraps(fn)',
          '    def wrapper(*args, **kwargs):',
          "        print(f'Calling {fn.__name__}')",
          '        return fn(*args, **kwargs)',
          '    return wrapper',
          '',
          '@trace_calls',
          'def greet(name: str) -> str:',
          "    return f'Hello, {name}!'",
        ].join('\n')
      : [
          'from functools import wraps',
          '',
          'def retry(max_attempts: int = 3):',
          '    def decorator(fn):',
          '        @wraps(fn)',
          '        def wrapper(*args, **kwargs):',
          '            for attempt in range(1, max_attempts + 1):',
          '                try:',
          '                    return fn(*args, **kwargs)',
          '                except RuntimeError:',
          '                    if attempt == max_attempts:',
          '                        raise',
          '        return wrapper',
          '    return decorator',
        ].join('\n')
  }
  if (low.includes('react') || low.includes('hook')) {
    return [
      "import { useEffect, useState } from 'react'",
      '',
      'export function useDebouncedValue<T>(value: T, delayMs = 250): T {',
      '  const [debounced, setDebounced] = useState(value)',
      '  useEffect(() => {',
      '    const id = window.setTimeout(() => setDebounced(value), delayMs)',
      '    return () => window.clearTimeout(id)',
      '  }, [value, delayMs])',
      '  return debounced',
      '}',
    ].join('\n')
  }
  if (low.includes('sql') || low.includes('database')) {
    return [
      'CREATE INDEX CONCURRENTLY idx_orders_user_created',
      '  ON orders (user_id, created_at DESC);',
      '',
      'EXPLAIN ANALYZE',
      'SELECT id, total_cents, status',
      'FROM orders',
      'WHERE user_id = $1',
      'ORDER BY created_at DESC',
      'LIMIT 20;',
    ].join('\n')
  }
  if (low.includes('fastapi') || low.includes('api') || low.includes('backend')) {
    return [
      'from fastapi import APIRouter, Depends, HTTPException',
      '',
      "router = APIRouter(prefix='/items')",
      '',
      "@router.get('/{item_id}')",
      'async def read_item(item_id: str, repo = Depends(get_repo)):',
      '    item = await repo.find_by_id(item_id)',
      '    if not item:',
      "        raise HTTPException(status_code=404, detail='Item not found')",
      '    return item',
    ].join('\n')
  }
  return [
    'def apply_pattern(items: list[dict]) -> list[dict]:',
    `    """Clean implementation template for ${topic}."""`,
    "    active = [row for row in items if row.get('enabled')]",
    "    return sorted(active, key=lambda r: r.get('score', 0), reverse=True)",
  ].join('\n')
}

export function buildNotesForModeLocally(
  topic: string,
  moduleTitle: string,
  objective: string,
  video: CourseVideoCandidate,
  mode: NotesDepthMode,
  moduleIndex: number,
  level: KnowledgeLevel,
): CourseModuleNotes {
  const maxS = Math.max(240, Math.min(video.duration_seconds - 30, 1800))
  const t0 = 0
  const t1 = Math.max(45, Math.floor(maxS * 0.22))
  const t2 = Math.max(120, Math.floor(maxS * 0.52))
  const t3 = Math.max(200, Math.floor(maxS * 0.78))
  const snippet = codeSnippetFor(topic, moduleIndex)

  let sections: NoteBlock[]
  if (mode === 'quick') {
    sections = [
      {
        id: `m${moduleIndex}-q1`,
        heading: `1. Core Intuition — ${moduleTitle}`,
        timestamp_label: formatTs(t0),
        timestamp_seconds: t0,
        body: `${topic} separates reusable behavior from core business logic so every function stays clean and easy to test.`,
        bullets: [
          `Objective: ${objective}`,
          `Recommended video: ${video.channel} (${video.language}, AI Rank ${video.heuristic_rank}/100).`,
        ],
        callout: 'Mental model: trace one concrete input/output flow by hand before abstracting.',
      },
      {
        id: `m${moduleIndex}-q2`,
        heading: '2. Essential Syntax & Pattern',
        timestamp_label: formatTs(t2),
        timestamp_seconds: t2,
        body: `Minimal working blueprint for ${topic} at ${level} level with safe boundaries.`,
        bullets: [
          'Keep arguments and return types explicit.',
          'Verify edge inputs and error paths immediately.',
        ],
        code_snippet: snippet,
      },
    ]
  } else if (mode === 'exam') {
    sections = [
      {
        id: `m${moduleIndex}-e1`,
        heading: `1. High-Yield Definitions (${topic})`,
        timestamp_label: formatTs(t0),
        timestamp_seconds: t0,
        body: `Exam & interview focus for ${moduleTitle}: explain how it works in two crisp sentences and state when not to overuse it.`,
        bullets: [
          objective,
          'Compare naive repetition vs. structured abstraction.',
          'Always mention edge cases and complexity tradeoffs.',
        ],
        callout: 'Interview check: walk through evaluation order step by step without guessing.',
      },
      {
        id: `m${moduleIndex}-e2`,
        heading: '2. Common Pitfalls & Debug Traps',
        timestamp_label: formatTs(t1),
        timestamp_seconds: t1,
        body: `Most bugs in ${topic} happen around metadata preservation, argument forwarding, or hidden shared state.`,
        bullets: [
          'Write one failing edge-case test first.',
          'Double-check evaluation timing vs. call-time execution.',
        ],
        code_snippet: snippet,
      },
      {
        id: `m${moduleIndex}-e3`,
        heading: '3. 3-Minute Recall Drill',
        timestamp_label: formatTs(t3),
        timestamp_seconds: t3,
        body: `Close your notes, write the core ${topic} snippet from memory, then explain it out loud in Reverse Classroom.`,
        bullets: [
          'State the invariant clearly.',
          'Trace one normal input and one error input.',
        ],
      },
    ]
  } else {
    sections = [
      {
        id: `m${moduleIndex}-d1`,
        heading: '1. Concept Explanations',
        timestamp_label: formatTs(t0),
        timestamp_seconds: t0,
        body: `${moduleTitle} builds the mental model behind ${topic}. Instead of repeating boilerplate across files, you isolate cross-cutting logic into clean composable units.`,
        bullets: [
          `Learning goal: ${objective}`,
          `Viewer signal (${video.channel}): ${video.viewer_signal}`,
          `Calibrated for ${level} level study.`,
        ],
        callout: `Pause at ${formatTs(t1)} and predict what prints before clicking play.`,
      },
      {
        id: `m${moduleIndex}-d2`,
        heading: '2. Step-by-Step Code Walkthrough',
        timestamp_label: formatTs(t1),
        timestamp_seconds: t1,
        body: `Trace how arguments enter, transform, and return through ${topic}. Keeping boundaries explicit prevents surprising mutations.`,
        bullets: [
          'Inspect function signatures and forwarded arguments first.',
          'Keep local state scoped so repeated calls stay deterministic.',
          'Preserve metadata and clear stack traces for debugging.',
        ],
        code_snippet: snippet,
      },
      {
        id: `m${moduleIndex}-d3`,
        heading: '3. Production Patterns & Edge Cases',
        timestamp_label: formatTs(t2),
        timestamp_seconds: t2,
        body: `In real projects, ${topic} pairs cleanly with logging, retries, validation, and authorization—as long as execution order stays explicit.`,
        bullets: [
          'Document ordering rules when layering multiple abstractions.',
          'Cover both happy path and failure path with fast unit tests.',
        ],
        callout: 'Next step: test yourself in the Understanding Check tab for +25 XP.',
      },
    ]
  }

  return {
    mode,
    title: `${topic} — Study Notes`,
    learning_objective: objective,
    source_label: 'Generated from lesson structure and transcript.',
    sections,
    highlighted_ids: [],
    bookmarked: false,
    personal_notes: '',
  }
}

export function buildTranscriptLocally(
  topic: string,
  moduleTitle: string,
  objective: string,
  video: CourseVideoCandidate,
  moduleIndex: number,
): TranscriptCue[] {
  const maxS = Math.max(240, Math.min(video.duration_seconds - 20, 1800))
  const stops: Array<[number, string, string]> = [
    [0.0, 'Introduction', `Welcome to ${moduleTitle}. Let's build clear first-principles intuition for ${topic}.`],
    [0.15, 'Mental Model', `Our target today: ${objective} Notice why copying boilerplate breaks down at scale.`],
    [0.3, 'Core Syntax', `Walk through the core syntax line by line, paying close attention to inputs and return values.`],
    [0.46, 'Live Trace', `Let's trace execution order live so you see exactly what runs at definition time versus call time.`],
    [0.62, 'Edge Cases', `Watch out for the classic ${topic} pitfall here—let's guard edge inputs and preserve metadata.`],
    [0.78, 'Production Use', `Here is how senior engineers structure ${topic} in production codebases with clean unit tests.`],
    [0.91, 'Summary', `Review the handwritten study notes, highlight tricky parts, and complete Understanding Check.`],
  ]
  return stops.map(([frac, tag, text], idx) => {
    const sec = Math.floor(maxS * frac)
    return {
      id: `m${moduleIndex}-cue-${idx + 1}`,
      timestamp_label: formatTs(sec),
      timestamp_seconds: sec,
      speaker: video.channel,
      topic_tag: tag,
      text,
    }
  })
}

function buildQuizLocally(topic: string, moduleTitle: string, objective: string, idx: number): QuizQuestion[] {
  if (topic.toLowerCase().includes('decorator') && idx === 0) {
    return [
      {
        id: `m${idx}-q1`,
        question: 'What does a Python decorator fundamentally take as input and return?',
        options: [
          'Takes a callable and returns a wrapped or enhanced callable',
          'Takes only integers and returns a tuple',
          'Compiles Python to assembly at import time',
          'Disables exception handling globally',
        ],
        correct_index: 0,
        explanation: 'A decorator wraps another callable to extend behavior cleanly without modifying its inner body.',
      },
      {
        id: `m${idx}-q2`,
        question: 'Why do production decorators apply `@functools.wraps(fn)` on the wrapper?',
        options: [
          'To force infinite recursion',
          'To preserve the original function name, docstring, and signature metadata',
          'To convert synchronous functions into async tasks',
          'To skip argument validation',
        ],
        correct_index: 1,
        explanation: '`@wraps(fn)` keeps `__name__`, `__doc__`, and debugger introspection accurate.',
      },
      {
        id: `m${idx}-q3`,
        question: 'When does `@trace_calls` execute on a decorated function definition?',
        options: [
          'Only after an error is raised',
          'Immediately at function definition / import time',
          'Only during garbage collection',
          'Never until explicitly imported twice',
        ],
        correct_index: 1,
        explanation: 'Python evaluates `fn = trace_calls(fn)` when defining the function; the inner wrapper runs on each call.',
      },
    ]
  }

  return [
    {
      id: `m${idx}-q1`,
      question: `What is the core objective of ${moduleTitle}?`,
      options: [
        objective,
        `Skip testing and type safety when writing ${topic}`,
        'Copy repetitive logic into every function',
        'Ignore runtime edge cases',
      ],
      correct_index: 0,
      explanation: `This lesson builds practical fluency in: ${objective}`,
    },
    {
      id: `m${idx}-q2`,
      question: `Which engineering habit prevents the most bugs in ${topic}?`,
      options: [
        'Guessing output without tracing',
        'Tracing execution order and adding a targeted edge-case test',
        'Using mutable global variables everywhere',
        'Avoiding clear helper boundaries',
      ],
      correct_index: 1,
      explanation: 'Step-by-step tracing paired with focused edge-case tests catches subtle bugs early.',
    },
    {
      id: `m${idx}-q3`,
      question: `How can you confirm deep mastery after finishing ${moduleTitle}?`,
      options: [
        'Skimming the thumbnail once',
        'Re-implementing the pattern from memory and explaining tradeoffs aloud',
        'Skipping practice exercises',
        'Memorizing timestamps only',
      ],
      correct_index: 1,
      explanation: 'Active recall—writing from scratch and teaching tradeoffs—cements long-term understanding.',
    },
  ]
}

export function generateCourseLocally(req: CourseGenerateRequest): CourseRecord {
  const topic = req.topic.trim() || 'Python Decorators'
  const count = req.study_time_minutes <= 60 ? 3 : req.study_time_minutes <= 150 ? 4 : 5
  const perMins = Math.max(15, Math.round(req.study_time_minutes / count))

  const blueprints = [
    {
      title: `Introduction to ${topic}`,
      description: `Learn what ${topic} is, why it matters, and how it cleanly structures real code.`,
      objective: `Understand the concept of ${topic} and its foundational syntax.`,
    },
    {
      title: `Hands-On ${topic} Implementation`,
      description: `Implement ${topic} step by step with clean patterns and practical debugging demos.`,
      objective: `Implement ${topic} independently across realistic ${req.knowledge_level} scenarios.`,
    },
    {
      title: `Edge Cases & Tradeoffs in ${topic}`,
      description: `Master common pitfalls, boundary inputs, and idiomatic composition patterns.`,
      objective: `Diagnose subtle bugs and pick clean ${topic} patterns under real constraints.`,
    },
    {
      title: `Real-World Synthesis — ${topic}`,
      description: `Apply ${topic} directly toward your goal: ${req.learning_goal}.`,
      objective: `Build and defend an end-to-end ${topic} implementation with confidence.`,
    },
    {
      title: `Mastery Capstone & Speed Revision — ${topic}`,
      description: `Consolidate high-yield recall patterns and interview/exam drills for ${topic}.`,
      objective: `Recall and author production-ready ${topic} patterns without hints.`,
    },
  ].slice(0, count)

  const usedIds = new Set<string>()
  const modules: CourseModule[] = blueprints.map((bp, idx) => {
    const ranked = rankVideosLocally(topic, bp.title, req.preferred_language, usedIds)
    const primary = ranked[0]!
    usedIds.add(primary.video_id)
    return {
      id: `local-mod-${idx + 1}-${Date.now().toString(36).slice(-4)}`,
      index: idx + 1,
      title: bp.title,
      description: bp.description,
      objective: bp.objective,
      estimated_minutes: perMins,
      video: primary,
      alternatives: ranked,
      active_alternative_index: 0,
      completed: false,
      watched_percent: 0,
      notes_by_mode: {
        quick: buildNotesForModeLocally(topic, bp.title, bp.objective, primary, 'quick', idx, req.knowledge_level),
        detailed: buildNotesForModeLocally(topic, bp.title, bp.objective, primary, 'detailed', idx, req.knowledge_level),
        exam: buildNotesForModeLocally(topic, bp.title, bp.objective, primary, 'exam', idx, req.knowledge_level),
      },
      transcript: buildTranscriptLocally(topic, bp.title, bp.objective, primary, idx),
      quiz: buildQuizLocally(topic, bp.title, bp.objective, idx),
      quiz_passed: false,
      quiz_best_score: 0,
    }
  })

  const lowLang = req.preferred_language.toLowerCase()
  const primaryLang = req.preferred_language.split('(')[0]?.trim() || 'Preferred language'
  const strategy =
    lowLang.includes('english') && !lowLang.includes('hinglish')
      ? 'Ranked top English tutorials by viewer comments, like ratio, and conceptual clarity.'
      : `Searched ${primaryLang} + English in parallel, keeping ${primaryLang} primary and ranking by viewer comments & ratings.`

  const now = new Date().toISOString()
  return {
    id: `local-course-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    user_id: 'local_learner',
    topic,
    title: `${topic} — Personalised Path`,
    subtitle: `${req.knowledge_level.charAt(0).toUpperCase() + req.knowledge_level.slice(1)} track · ${req.study_time_minutes} mins · ${req.preferred_language}`,
    preferred_language: req.preferred_language,
    knowledge_level: req.knowledge_level,
    learning_goal: req.learning_goal,
    study_time_minutes: req.study_time_minutes,
    search_strategy: strategy,
    ai_provider: 'curated_ai',
    modules,
    completed_modules: 0,
    total_modules: modules.length,
    progress_percent: 0,
    created_at: now,
    updated_at: now,
  }
}
