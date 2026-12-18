import { useState } from 'react'
import { motion } from 'motion/react'
import { Reveal } from './SmoothMotion'
import { AstraVsChatbotCompare } from './AstraVsChatbotCompare'
import { WhyCodysseyExists } from './WhyCodysseyExists'

const FAQS = [
  {
    q: 'How do I navigate the 3D Knowledge Campus?',
    a: 'You can explore in first-person or third-person using keyboard, mouse, or mobile touch controls, or jump directly to any district using the campus map and quick-access menu—no precise 3D movement required.',
  },
  {
    q: 'How is Astra AI Mentor different from a regular chatbot?',
    a: 'Astra is guided by Codyssey’s pedagogy policy. Instead of handing you a copy-paste solution, Astra inspects your test results and offers progressive, reasoning-first hints that help you diagnose bugs yourself.',
  },
  {
    q: 'What happens inside Reverse Classroom?',
    a: 'Roles flip: an AI student presents a realistic coding misconception. You identify the root cause, explain why it fails, guide the correction, and answer a follow-up check evaluated on a clear rubric.',
  },
  {
    q: 'How is mastery verified in Code Battle?',
    a: 'XP alone never grants mastery. To unlock a topic’s mastery landmark, you pass a separate unseen variant inside an isolated sandbox with deterministic server-side tests and no solution-revealing hints.',
  },
]

const ICON_SPRING = { type: 'spring', stiffness: 320, damping: 24, mass: 0.85 } as const

export function PricingFaqFooter() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <>
      {/* FAQ Section */}
      <section id="faq" className="bg-[var(--bg-peach)] py-20 sm:py-24 px-5 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <Reveal className="text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#c93b40]">
              Questions, answered
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-[#111]">
              How Codyssey works
            </h2>
          </Reveal>

          <div className="mt-12 space-y-4">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <Reveal key={faq.q} delay={idx * 0.05}>
                  <div
                    className={`group nb-card-sm overflow-hidden rounded-2xl transition-[transform,box-shadow,background-color] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-[0_6px_0_#111] motion-reduce:transition-none ${
                      isOpen ? 'bg-[#fffcf7]' : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="nb-faq-trigger flex items-center justify-between gap-4 text-left text-[15px] sm:text-base font-bold text-[#111] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#111]"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                    >
                      <span>{faq.q}</span>

                      {/* Buttery spring-animated Plus -> Coral Cross morph */}
                      <motion.span
                        aria-hidden="true"
                        animate={{
                          backgroundColor: isOpen ? '#fff0ef' : '#fff8f0',
                          borderColor: isOpen ? '#ea5467' : 'rgba(17, 17, 17, 0.22)',
                          scale: isOpen ? 1.04 : 1,
                        }}
                        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-transform duration-200 group-hover:scale-105"
                      >
                        <motion.span
                          animate={{
                            rotate: isOpen ? 135 : 0,
                          }}
                          transition={ICON_SPRING}
                          className="relative block h-3.5 w-3.5"
                        >
                          <motion.span
                            animate={{ backgroundColor: isOpen ? '#ea5467' : '#111111' }}
                            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute left-0 top-1/2 h-[2px] w-full -translate-y-1/2 rounded-full"
                          />
                          <motion.span
                            animate={{ backgroundColor: isOpen ? '#ea5467' : '#111111' }}
                            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute top-0 left-1/2 h-full w-[2px] -translate-x-1/2 rounded-full"
                          />
                        </motion.span>
                      </motion.span>
                    </button>

                    <div
                      id={`faq-panel-${idx}`}
                      role="region"
                      aria-hidden={!isOpen}
                      className="faq-grid"
                      data-open={isOpen}
                    >
                      <div>
                        <div className="faq-answer border-t border-[#111]/10 px-6 sm:px-7 pb-6 pt-4 text-sm sm:text-[15px] leading-relaxed text-[#111]/75">
                          {faq.a}
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </div>
        </div>
      </section>

      {/* Interactive Pedagogy Diff: Regular AI Chatbot vs. Astra Socratic Mentor */}
      <AstraVsChatbotCompare />

      {/* Why CODYSSEY Exists — Research Evidence Cards */}
      <WhyCodysseyExists />
    </>
  )
}
