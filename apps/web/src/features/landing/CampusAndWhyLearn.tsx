import {
  Bot,
  Code2,
  Mic,
  Swords,
  CheckCircle2,
  Compass,
  ShieldCheck,
} from 'lucide-react'
import { CurvedCampusCarousel } from './CurvedCampusCarousel'
import { Reveal, SpotlightCard } from './SmoothMotion'

const CAMPUS_ZONES = [
  { id: 'plaza', title: 'Knowledge Campus', image: '/assets/showcase/plaza.jpg', route: '/campus' },
  { id: 'temple-close', title: 'Memory Layout Board', image: '/assets/showcase/temple-closeup.jpg', route: '/classroom' },
  { id: 'arena', title: 'Code Battle Arena', image: '/assets/showcase/arena.jpg', route: '/arena' },
  { id: 'plaza-aerial', title: '3D Campus Aerial', image: '/assets/showcase/plaza-closeup.jpg', route: '/campus' },
  { id: 'reverse', title: 'Reverse Classroom', image: '/assets/showcase/reverse.jpg', route: '/reverse-classroom' },
  { id: 'labs-close', title: 'AST Diagnostics Lab', image: '/assets/showcase/reverse-closeup.jpg', route: '/labs' },
  { id: 'temple', title: 'Temple Classroom', image: '/assets/showcase/temple.jpg', route: '/classroom' },
  { id: 'arena-close', title: 'Arena Leaderboard', image: '/assets/showcase/arena-closeup.jpg', route: '/arena' },
  { id: 'labs', title: 'Coding Labs', image: '/assets/showcase/labs.jpg', route: '/labs' },
] as const

const PILLARS = [
  {
    label: 'Astra AI Mentor',
    title: 'Guided reasoning without spoiler answers',
    body: 'Astra reads your attempt and asks targeted questions instead of dumping a full patch, keeping you in control of the debugging process.',
    dotBg: 'bg-[#ffc96d]',
    Icon: Bot,
  },
  {
    label: 'Isolated Coding Labs',
    title: 'Run real Python, MERN, and DSA exercises',
    body: 'Edit code in Monaco, inspect actual test output and edge cases, and build full-stack skills inside safe execution sandboxes.',
    dotBg: 'bg-[#bbf7d0]',
    Icon: Code2,
  },
  {
    label: 'Teach & Compete',
    title: 'Prove understanding in Reverse Classroom and Code Battle',
    body: 'Explaining a bug back and solving an unseen timed variant verifies real mastery—never passive video completion.',
    dotBg: 'bg-[#e9d8fd]',
    Icon: Swords,
  },
]

export function CampusAndWhyLearn({
  onNavigate,
}: {
  onNavigate: (path: string) => void
}) {
  return (
    <>
      {/* 4. Value Prop & Interactive 3D Campus Strip */}
      <section
        id="campus"
        className="bg-[var(--bg-program)] py-20 sm:py-24 border-y border-[#30251d]/10 overflow-hidden"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d9ae63] bg-[#fff0cf] px-3.5 py-1 text-xs font-semibold text-[#684d30]">
              <Compass className="h-3.5 w-3.5 stroke-[1.75] text-[#ff5a5f]" />
              <span>Inside the 3D Knowledge Campus</span>
            </div>
            <h2 className="font-display mt-4 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              One connected campus for learning, debugging, teaching, and competing
            </h2>
          </Reveal>

          {/* Full-bleed 3D Curved Panorama Carousel of real Codyssey campus views */}
        </div>

        <CurvedCampusCarousel
          zones={CAMPUS_ZONES}
          onNavigate={onNavigate}
        />

        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="mx-auto mt-1 max-w-xl text-center text-[15px] sm:text-base font-medium leading-[1.65] text-[#30251d]/72">
            Walk between live 3D classrooms, debug real code in isolated sandboxes,
            <br className="hidden sm:inline" /> and prove mastery by teaching back in Reverse Classroom.
          </p>

          {/* 3-Column Feature Row (individual top rule per column with clean gaps) */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            {PILLARS.map(({ label, title, body, dotBg, Icon }, idx) => (
              <Reveal
                key={title}
                delay={idx * 0.07}
                className="group border-t-2 border-[#30251d]/14 pt-6 transition-colors duration-250 hover:border-[#ea5467]/60"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#111] ${dotBg} text-[#111] transition-transform duration-250 ease-out group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none`}
                  >
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </span>
                  <span className="text-xs font-bold tracking-[0.02em] text-[#30251d]/80">
                    {label}
                  </span>
                </div>
                <h3 className="font-display mt-4 text-lg font-bold leading-snug text-[#111]">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#111]/72">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Why Codyssey Works */}
      <section className="bg-[var(--bg-peach)] py-20 sm:py-24 px-5 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c93b40]">
              Why Codyssey
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              Built to break passive tutorials and AI copy-pasting
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#111]/70">
              Every activity is designed around active recall, isolated code execution, and
              server-verified mastery.
            </p>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Card 1: Isolated Sandboxes */}
            <Reveal delay={0}>
              <SpotlightCard className="group nb-card nb-card-hover h-full rounded-3xl bg-white p-6">
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="rounded-2xl border-2 border-[#111] bg-[#181824] p-4 text-white transition-transform duration-250 ease-out group-hover:scale-[1.02] motion-reduce:transition-none">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#ff675f]" />
                          <span className="h-2.5 w-2.5 rounded-full bg-[#ffc96d]" />
                          <span className="h-2.5 w-2.5 rounded-full bg-[#4ade80]" />
                          <span className="ml-2 font-mono text-[11px] text-white/75">indexing_lab.py</span>
                        </div>
                        <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#7ce0b8] transition-transform duration-200 ease-out group-hover:scale-[1.05] motion-reduce:transition-none">
                          3/3 tests
                        </span>
                      </div>
                      <div className="mt-3 space-y-2 font-mono text-[11px] leading-relaxed">
                        <div>
                          <span className="text-[#ff7a70]">def</span>{' '}
                          <span className="text-[#ffc96d]">last_item</span>(arr):
                        </div>
                        <div className="pl-3 text-[#93c5fd]">return arr[len(arr) - 1]</div>
                        <div className="pl-3 text-[#a7f3d0]"># Hint tier 1: check zero-based bounds</div>
                      </div>
                    </div>

                    <div className="mt-6 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffcfc9] transition-transform duration-200 ease-out group-hover:scale-[1.08] group-hover:-rotate-3 motion-reduce:transition-none">
                      <Code2 className="h-5 w-5 stroke-[1.75] text-[#111]" />
                    </div>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#111]">
                      Isolated Python &amp; MERN labs
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#111]/70">
                      Write real code in Monaco, run deterministic server tests, and unlock
                      progressive hints based on your actual failure.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Card 2: Reverse Classroom */}
            <Reveal delay={0.06}>
              <SpotlightCard
                className="group nb-card nb-card-hover h-full rounded-3xl bg-white p-6"
                spotlightColor="rgba(158, 229, 184, 0.28)"
              >
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="rounded-2xl border-2 border-[#111] bg-[#dcfce7] p-4 transition-transform duration-250 ease-out group-hover:scale-[1.02] motion-reduce:transition-none">
                      <div className="flex items-center justify-between">
                        <span className="inline-block rounded-md border border-[#111] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#111] transition-transform duration-200 ease-out group-hover:scale-[1.05] motion-reduce:transition-none">
                          Reverse Classroom
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#14532d]">
                          Rubric · 4/4
                        </span>
                      </div>
                      <div className="mt-4 space-y-2 rounded-xl border border-[#14532d]/25 bg-white/85 p-3 text-xs text-[#111]">
                        <div className="font-semibold text-[#14532d]">AI Student misconception</div>
                        <p className="text-[#111]/75">
                          “Why does <code className="font-mono">items[len(items)]</code> raise IndexError?”
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#bbf7d0] transition-transform duration-200 ease-out group-hover:scale-[1.08] group-hover:rotate-3 motion-reduce:transition-none">
                      <Mic className="h-5 w-5 stroke-[1.75] text-[#111]" />
                    </div>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#111]">
                      Teach it back to cement it
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#111]/70">
                      Step into Reverse Classroom to identify root causes, explain concepts in your
                      own words, and answer follow-up questions.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Card 3: Server-Verified Mastery */}
            <Reveal delay={0.12}>
              <SpotlightCard
                className="group nb-card nb-card-hover h-full rounded-3xl bg-white p-6"
                spotlightColor="rgba(203, 178, 250, 0.28)"
              >
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="rounded-2xl border-2 border-[#111] bg-[#ede9fe] p-4 transition-transform duration-250 ease-out group-hover:scale-[1.02] motion-reduce:transition-none">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#111]">Unseen variant verified</span>
                        <CheckCircle2 className="h-5 w-5 text-[#16a34a] transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:transition-none" />
                      </div>
                      <div className="mt-3 h-3 w-full overflow-hidden rounded-full border border-[#111]/20 bg-white">
                        <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#4ade80] to-[#86efac] transition-[width] duration-500 ease-out group-hover:w-[95%] motion-reduce:transition-none" />
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full border border-[#111]/15 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#111] transition-transform duration-200 ease-out group-hover:scale-[1.04] motion-reduce:transition-none">
                          No solution hints
                        </span>
                        <span className="inline-block rounded-full bg-[#111] px-3 py-1 font-mono text-[11px] font-bold text-[#ffc96d] transition-transform duration-200 ease-out group-hover:scale-[1.06] motion-reduce:transition-none">
                          Core unlocked
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#dbeafe] transition-transform duration-200 ease-out group-hover:scale-[1.08] group-hover:-rotate-3 motion-reduce:transition-none">
                      <ShieldCheck className="h-5 w-5 stroke-[1.75] text-[#111]" />
                    </div>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#111]">
                      Evidence of real mastery
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#111]/70">
                      XP alone never grants mastery. Pass an unseen challenge independently and light
                      up the landmark on your 3D campus.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}
