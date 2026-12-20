export interface BotAction {
  label: string
  action: 'route' | 'hash' | 'login' | 'external'
  target: string
}

export interface BotReply {
  text: string
  actions: readonly BotAction[]
  followUps?: readonly string[]
}

interface KnowledgeTopic {
  id: string
  patterns: readonly RegExp[]
  keywords: readonly string[]
  reply: BotReply
}

const TOPICS: readonly KnowledgeTopic[] = [
  {
    id: 'reverse-classroom',
    patterns: [/reverse\s*class/i, /teach\s*(back|ai|student)/i, /prot[eé]g[eé]/i, /misconception/i],
    keywords: ['reverse', 'teach', 'student', 'bug', 'rubric', 'explain', 'role', 'flip'],
    reply: {
      text: 'Reverse Classroom is Codyssey’s signature stage: roles flip and an AI student brings you a real coding bug. You prove understanding by diagnosing the root cause, explaining the fix in your own words, and passing a follow-up rubric check—you can try a live 3-bug mini sandbox right on this page!',
      actions: [
        { label: 'Try Live Sandbox ↓', action: 'hash', target: '#try-reverse' },
        { label: 'Open Reverse Studio ↗', action: 'route', target: '/reverse-classroom' },
      ],
      followUps: ['How is Astra different from ChatGPT?', 'How is mastery verified?'],
    },
  },
  {
    id: 'astra-mentor',
    patterns: [/astra/i, /chat\s*gpt/i, /chatbot/i, /regular\s*ai/i, /socratic/i, /hint/i, /copy[\s-]*paste/i],
    keywords: ['astra', 'ai', 'mentor', 'bot', 'gpt', 'hints', 'spoiler', 'guardrail', 'help'],
    reply: {
      text: 'Unlike unrestricted AI chatbots that dump full copy-paste answers (which field research links to a −17% exam drop), Astra is a Socratic mentor with strict pedagogy guardrails. Astra reads your failing test output and walks you through 3 progressive hint tiers so you find and understand the fix yourself.',
      actions: [
        { label: 'Compare AI vs. Astra ↓', action: 'hash', target: '#pedagogy-compare' },
        { label: 'Read Research Evidence ↓', action: 'hash', target: '#research' },
      ],
      followUps: ['What is Reverse Classroom?', 'What research backs Codyssey?'],
    },
  },
  {
    id: 'tracks-curriculum',
    patterns: [/track/i, /course/i, /learn/i, /python/i, /mern/i, /dsa/i, /javascript/i, /react/i, /syllabus/i, /language/i],
    keywords: ['tracks', 'python', 'mern', 'dsa', 'coding', 'labs', 'fullstack', 'monaco', 'sandbox', 'curriculum', 'topics'],
    reply: {
      text: 'Codyssey connects four hands-on districts into one skill graph: Python Fundamentals, Full-Stack MERN Workshops (React, Node, APIs), Reverse Classroom teaching rubrics, and DSA + timed Code Battle duels. Every lab runs inside an isolated Monaco sandbox with deterministic server-side tests.',
      actions: [
        { label: 'View Campus Tracks ↓', action: 'hash', target: '#tracks' },
        { label: 'Open Python Labs ↗', action: 'route', target: '/labs/python' },
      ],
      followUps: ['Is Codyssey beginner friendly?', 'How does Code Battle work?'],
    },
  },
  {
    id: 'beginners-prerequisites',
    patterns: [/beginner/i, /experience/i, /prereq/i, /new\s*to\s*cod/i, /student/i, /who\s*is\s*(this|codyssey)/i],
    keywords: ['beginner', 'start', 'experience', 'prerequisites', 'students', 'college', 'new', 'skill'],
    reply: {
      text: 'Codyssey is built for coding students who want to develop real debugging and problem-solving judgment—from Python fundamentals up to full-stack MERN and DSA. Temple Classroom guides you step by step before you enter isolated labs, Reverse Classroom, and timed duels.',
      actions: [
        { label: 'See 4-Stage Journey ↓', action: 'hash', target: '#how-it-works' },
        { label: 'Try Live Sandbox ↓', action: 'hash', target: '#try-reverse' },
      ],
      followUps: ['Which coding tracks are included?', 'Can I try without signing in?'],
    },
  },
  {
    id: 'pricing-access',
    patterns: [/free/i, /price|pricing/i, /cost/i, /pay|paid/i, /fee/i, /try\s*without/i],
    keywords: ['free', 'price', 'pricing', 'cost', 'fee', 'demo', 'access', 'try'],
    reply: {
      text: 'You can try the live Reverse Classroom mini-sandbox right on the landing page with zero sign-in, and explore the 3D Knowledge Campus, coding labs, and Student Dashboard immediately using the pre-filled demo learner profile or your own account.',
      actions: [
        { label: 'Enter 3D Campus ↗', action: 'route', target: '/campus' },
        { label: 'Open Sign In', action: 'login', target: 'login' },
      ],
      followUps: ['How do I navigate the 3D Campus?', 'How do I contact the team?'],
    },
  },
  {
    id: 'campus-3d-navigation',
    patterns: [/3d\s*campus/i, /navigate/i, /controls?/i, /mobile/i, /phone/i, /touch/i, /wasd/i, /plaza/i, /temple/i],
    keywords: ['3d', 'campus', 'walk', 'move', 'mobile', 'keyboard', 'map', 'plaza', 'temple', 'explore', 'district'],
    reply: {
      text: 'You can explore the 3D Knowledge Campus in first-person or third-person using keyboard/mouse or mobile touch controls—and you never need precise 3D movement. Use the campus map or Quick Jump menu anytime to teleport straight to Knowledge Campus center, Temple Classroom, Coding Labs, Reverse Classroom, or Code Battle Arena.',
      actions: [
        { label: 'Enter 3D Campus ↗', action: 'route', target: '/campus' },
        { label: 'Preview Campus Zones ↓', action: 'hash', target: '#campus' },
      ],
      followUps: ['Which coding tracks are included?', 'How does Code Battle work?'],
    },
  },
  {
    id: 'code-battle-mastery',
    patterns: [/code\s*battle/i, /arena/i, /mastery/i, /certificate/i, /xp/i, /leaderboard/i, /verify|verified/i, /badge|stamp/i],
    keywords: ['battle', 'arena', 'duel', 'unseen', 'mastery', 'xp', 'score', 'rank', 'leaderboard', 'verified', 'record', 'dashboard'],
    reply: {
      text: 'XP tracks effort, while unseen challenges prove mastery. In Code Battle Arena you solve fresh, hint-free debugging and DSA variants under the clock (+250 Arena XP). Every win is verified on the server, lights up the matching Knowledge Core landmark on campus, and updates your Verified Mastery Record on the Student Dashboard.',
      actions: [
        { label: 'Enter Code Battle ↗', action: 'route', target: '/arena' },
        { label: 'Open Student Dashboard ↗', action: 'route', target: '/dashboard' },
      ],
      followUps: ['What research backs Codyssey?', 'What is Reverse Classroom?'],
    },
  },
  {
    id: 'journey-how-it-works',
    patterns: [/how\s*(it|codyssey|does)\s*work/i, /journey/i, /stage/i, /step/i, /flow/i],
    keywords: ['how', 'works', 'journey', 'stages', 'steps', 'process', 'flight', 'path'],
    reply: {
      text: 'Your learning journey follows a 4-stage loop: (1) Temple Classroom for step-by-step concepts with Astra, (2) Reverse Classroom where you diagnose an AI student’s bug, (3) Coding Labs in an isolated Python/MERN sandbox, and (4) Code Battle on unseen timed problems.',
      actions: [
        { label: 'See Learning Journey ↓', action: 'hash', target: '#how-it-works' },
        { label: 'Enter 3D Campus ↗', action: 'route', target: '/campus' },
      ],
      followUps: ['What is Reverse Classroom?', 'How is mastery verified?'],
    },
  },
  {
    id: 'research-science',
    patterns: [/research/i, /study|studies/i, /science/i, /pnas/i, /paper/i, /why\s*codyssey/i, /evidence/i, /proof/i],
    keywords: ['research', 'science', 'pnas', 'freeman', 'bastani', 'chase', 'apa', 'roediger', 'why', 'exists'],
    reply: {
      text: 'Codyssey is built on four peer-reviewed learning findings: active learning cuts STEM failure rates (21.8% vs 33.8%, Freeman et al. PNAS), unrestricted GPT-4 drops later exam scores by −17% (Bastani et al. PNAS 2025), teaching a virtual agent boosts effort (Protégé Effect, Chase et al.), and retrieval testing beats passive study (61% vs 40%, Roediger & Karpicke).',
      actions: [
        { label: 'Read Research Cards ↓', action: 'hash', target: '#research' },
        { label: 'Compare AI vs. Astra ↓', action: 'hash', target: '#pedagogy-compare' },
      ],
      followUps: ['How is Astra different from ChatGPT?', 'What is Reverse Classroom?'],
    },
  },
  {
    id: 'signin-account',
    patterns: [/sign\s*in/i, /log\s*in/i, /account/i, /profile/i, /register/i, /signup|sign\s*up/i],
    keywords: ['signin', 'login', 'account', 'profile', 'ansh', 'dashboard', 'join'],
    reply: {
      text: 'You can try the live Reverse Classroom mini-sandbox right here with zero sign-in, or open the Sign-In dialog to continue with a learner account or the pre-filled demo profile and inspect your Student Dashboard.',
      actions: [
        { label: 'Open Sign In', action: 'login', target: 'login' },
        { label: 'Open Dashboard ↗', action: 'route', target: '/dashboard' },
      ],
      followUps: ['Which coding tracks are included?', 'How do I contact the team?'],
    },
  },
  {
    id: 'contact-support',
    patterns: [/contact/i, /email|mail|gmail/i, /whatsapp/i, /phone|number|call/i, /instagram|insta/i, /reach/i, /support/i],
    keywords: ['contact', 'email', 'gmail', 'whatsapp', 'instagram', 'reach', 'message', 'support', 'team'],
    reply: {
      text: 'You can reach the Codyssey team directly via WhatsApp (9140046724), Instagram (@oopsanshdidit), or email at replycodyssey@gmail.com—all three direct links are also in the footer below.',
      actions: [
        { label: 'Email replycodyssey@gmail.com ↗', action: 'external', target: 'https://mail.google.com/mail/?view=cm&fs=1&to=replycodyssey@gmail.com' },
        { label: 'WhatsApp ↗', action: 'external', target: 'https://wa.me/919140046724' },
        { label: 'Instagram ↗', action: 'external', target: 'https://www.instagram.com/oopsanshdidit/' },
      ],
      followUps: ['Can I try without signing in?', 'What is Reverse Classroom?'],
    },
  },
  {
    id: 'greeting',
    patterns: [/^(hi|hello|hey|yo|hola|namaste|good\s*(morning|afternoon|evening))\b/i],
    keywords: ['hello', 'hey', 'hi'],
    reply: {
      text: 'Hey! I’m Astra, your Codyssey Campus Guide. Ask me anything about the 3D Knowledge Campus, Reverse Classroom, Python & MERN labs, Code Battle, or how our Socratic hint system works.',
      actions: [
        { label: 'Try Live Sandbox ↓', action: 'hash', target: '#try-reverse' },
        { label: 'Enter 3D Campus ↗', action: 'route', target: '/campus' },
      ],
      followUps: ['What is Reverse Classroom?', 'How is Astra different from ChatGPT?'],
    },
  },
]

export const STARTER_QUESTIONS: readonly string[] = [
  'What is Reverse Classroom?',
  'How is Astra different from ChatGPT?',
  'Which coding tracks are included?',
  'How do I contact the team?',
]

export function answerWebsiteQuestion(rawInput: string): BotReply {
  const input = rawInput.trim()
  if (!input) {
    return {
      text: 'Ask me anything about Codyssey—like how Reverse Classroom works, which tracks are available, or how mastery is verified.',
      actions: [{ label: 'See FAQ ↓', action: 'hash', target: '#faq' }],
      followUps: STARTER_QUESTIONS.slice(0, 2),
    }
  }

  const lower = input.toLowerCase()
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean)

  let bestTopic: KnowledgeTopic | null = null
  let bestScore = 0

  for (const topic of TOPICS) {
    let score = 0
    for (const pattern of topic.patterns) {
      if (pattern.test(input)) score += 6
    }
    for (const kw of topic.keywords) {
      if (tokens.includes(kw)) score += 3
      else if (lower.includes(kw) && kw.length >= 4) score += 1.5
    }
    if (score > bestScore) {
      bestScore = score
      bestTopic = topic
    }
  }

  if (bestTopic && bestScore >= 2.5) {
    return bestTopic.reply
  }

  return {
    text: 'I can help with anything on Codyssey—including the 3D Knowledge Campus, Reverse Classroom, Python/MERN/DSA labs, Astra Socratic hints, Code Battle mastery verification, research citations, or team contact details. Try one of the quick jumps below or pick a follow-up!',
    actions: [
      { label: 'Browse FAQ ↓', action: 'hash', target: '#faq' },
      { label: 'Try Reverse Classroom ↓', action: 'hash', target: '#try-reverse' },
      { label: 'Email Team ↗', action: 'external', target: 'https://mail.google.com/mail/?view=cm&fs=1&to=replycodyssey@gmail.com' },
    ],
    followUps: ['What is Reverse Classroom?', 'Which coding tracks are included?'],
  }
}
