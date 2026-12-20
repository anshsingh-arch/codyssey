import { Compass, Trophy, Check } from 'lucide-react'
import { CertificateCardIllustration } from './Illustrations'
import { Reveal, SpotlightCard } from './SmoothMotion'

const MASTERY_BULLETS = [
  'Server-verified Python, MERN, and DSA lab completions',
  'Reverse Classroom root-cause teaching rubrics',
  'Independent, hint-free Code Battle duel results',
  'Live 3D Knowledge Core progression across campus',
]

export function RewardsAndMethod() {
  return (
    <>
      {/* 8. Campus Progression & Code Battle Band */}
      <section className="bg-[var(--butter-yellow)] py-20 sm:py-24 px-5 sm:px-8 border-y border-[#30251d]/12">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Reveal>
            <SpotlightCard className="group nb-card h-full rounded-3xl bg-white p-6 sm:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffc96d] transition-transform duration-300 ease-out group-hover:scale-108 group-hover:-rotate-6 motion-reduce:transition-none">
                <Compass className="h-5 w-5 stroke-[1.75] text-[#111]" />
              </div>
              <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#7c5a33]">
                Knowledge Core progression
              </p>
              <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#111]">
                Unlock Knowledge Core landmarks and mastery badges
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#111]/72">
                Each completed lab and Reverse Classroom rubric awards tracked Campus XP, lights up
                the matching landmark on Knowledge Campus, and adds verified proof to your Student
                Dashboard.
              </p>
            </SpotlightCard>
          </Reveal>

          <Reveal delay={0.08}>
            <SpotlightCard
              spotlightColor="rgba(255, 201, 109, 0.2)"
              className="group nb-card h-full rounded-3xl bg-[#181513] p-6 sm:p-8 text-white"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 h-48 w-48 rounded-full border-2 border-dashed border-[#ffc96d]/20 transition-transform duration-500 ease-out group-hover:rotate-12 group-hover:scale-105 motion-reduce:transition-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(234,84,103,0.18)_0%,rgba(246,162,26,0.08)_45%,transparent_70%)]"
              />
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#ffc96d] bg-[#ffc96d] text-[#111] transition-transform duration-300 ease-out group-hover:scale-108 group-hover:rotate-6 motion-reduce:transition-none">
                <Trophy className="h-5 w-5 stroke-[1.75]" />
              </div>
              <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#ffc96d]">
                Asynchronous Code Battle
              </p>
              <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Earn leaderboard rank and topic mastery stamps
              </h2>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-white/75">
                Solve unseen debugging and DSA challenges under the clock for +250 Arena XP,
                timestamped leaderboard placement, and server-verified mastery stamps—no vague
                prizes or fabricated competitors.
              </p>
            </SpotlightCard>
          </Reveal>
        </div>
      </section>

      {/* 9. Verified Mastery Showcase */}
      <section className="bg-[#141413] py-20 sm:py-24 px-5 sm:px-8 text-white">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <Reveal className="lg:col-span-6">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#ffc96d]">
              Proof of understanding
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-white">
              XP tracks effort. Unseen challenges prove mastery.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-[1.7] text-white/75">
              Every completed lab, Reverse Classroom explanation, and hint-free Code Battle win is
              validated on the server—building a verifiable record of real coding judgment rather
              than passive course completion.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 border-t border-white/10 pt-8">
              {MASTERY_BULLETS.map((b) => (
                <div
                  key={b}
                  className="group flex items-start gap-3 text-sm leading-snug font-medium text-white/90 transition-transform duration-200 ease-out hover:translate-x-1 motion-reduce:transition-none"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#22c55e]/20 text-[#4ade80] transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:transition-none">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6 relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(255,201,109,0.14)_0%,rgba(234,84,103,0.08)_42%,transparent_72%)]"
            />
            <div className="group relative mx-auto max-w-[460px] pt-3 transition-transform duration-300 ease-out hover:-translate-y-1.5 motion-reduce:transition-none">
              <span className="absolute -top-0.5 left-5 z-20 rounded-full border-2 border-[#111] bg-[#ffc96d] px-4 py-1 text-xs font-bold tracking-tight text-[#111] shadow-[0_3px_0_#111]">
                Mastery record preview
              </span>
              <CertificateCardIllustration />
            </div>
            <p className="mx-auto mt-5 max-w-md text-center text-xs leading-relaxed text-white/55">
              Mastery records update automatically as you pass isolated lab suites and unseen arena
              variants.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  )
}
