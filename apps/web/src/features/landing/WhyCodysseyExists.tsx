import type { CSSProperties, MouseEvent } from 'react'
import { ArrowRight, BadgeCheck, LockKeyhole, UserRoundCheck, Zap } from 'lucide-react'
import { motion } from 'motion/react'
import { Reveal } from './SmoothMotion'

const CARD_EASE = [0.16, 1, 0.3, 1] as const

function AnimatedBar({ width, delay = 0 }: { width: string; delay?: number }) {
  return (
    <span className="research-bar-track" aria-hidden="true">
      <motion.span
        style={{ width }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.75, delay, ease: CARD_EASE }}
      />
    </span>
  )
}

/**
 * "Why CODYSSEY exists" research section with the 4 research cards, citations,
 * and silky 3D card-deal viewport transitions matching the rest of the landing page.
 */
export function WhyCodysseyExists() {
  const handleCardMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  return (
    <section
      id="research"
      className="research-deal bg-peach-grid border-t border-[#30251d]/10"
      aria-labelledby="research-title"
    >
      <div className="research-deal-stage">
        <div className="research-deal-inner">
          <Reveal>
            <header className="research-header">
              <p>Why CODYSSEY exists</p>
              <h2 id="research-title" className="font-display">
                Built on what the research says about how students really learn.
              </h2>
            </header>
          </Reveal>

          <div className="research-grid">
            {/* 01 */}
            <motion.div
              className="research-slot"
              initial={{ opacity: 0, y: 36, rotateY: -8, rotateX: 8, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, rotateY: 0, rotateX: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14, margin: '0px 0px -30px 0px' }}
              transition={{ duration: 0.72, delay: 0, ease: CARD_EASE }}
            >
              <article
                className="research-card nb-spotlight-card"
                onMouseMove={handleCardMouseMove}
                style={{ '--spotlight-color': 'rgba(255, 201, 109, 0.34)' } as CSSProperties}
              >
                <div
                  className="nb-spotlight-layer pointer-events-none absolute -inset-px"
                  aria-hidden="true"
                />
                <div className="research-card-top">
                  <span aria-hidden="true">01</span>
                  <Zap size={19} aria-hidden="true" />
                </div>
                <h3 className="font-display">Active beats passive</h3>
                <div className="research-stat font-display">21.8% vs 33.8%</div>
                <p className="research-caption">
                  Failure rate: active learning vs traditional lecturing
                </p>
                <div className="research-bars">
                  <div className="research-bar">
                    <span>Active learning</span>
                    <AnimatedBar width="21.8%" delay={0.18} />
                    <strong>21.8%</strong>
                  </div>
                  <div className="research-bar">
                    <span>Lecturing</span>
                    <AnimatedBar width="33.8%" delay={0.26} />
                    <strong>33.8%</strong>
                  </div>
                </div>
                <p className="research-body">
                  Across 225 STEM studies, learning by doing cut failure rates. In CODYSSEY, every
                  concept is something you do.
                </p>
                <ul className="research-sources" aria-label="Sources">
                  <li>
                    <a
                      href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4060654/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Freeman et al., PNAS, 2014
                    </a>
                  </li>
                </ul>
              </article>
            </motion.div>

            {/* 02 */}
            <motion.div
              className="research-slot"
              initial={{ opacity: 0, y: 36, rotateY: 8, rotateX: 8, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, rotateY: 0, rotateX: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14, margin: '0px 0px -30px 0px' }}
              transition={{ duration: 0.72, delay: 0.09, ease: CARD_EASE }}
            >
              <article
                className="research-card nb-spotlight-card"
                onMouseMove={handleCardMouseMove}
                style={{ '--spotlight-color': 'rgba(255, 201, 109, 0.34)' } as CSSProperties}
              >
                <div
                  className="nb-spotlight-layer pointer-events-none absolute -inset-px"
                  aria-hidden="true"
                />
                <div className="research-card-top">
                  <span aria-hidden="true">02</span>
                  <LockKeyhole size={19} aria-hidden="true" />
                </div>
                <h3 className="font-display">The AI crutch</h3>
                <div className="research-stat font-display">−17%</div>
                <p className="research-caption">
                  Exam score after practising with unrestricted GPT-4
                </p>
                <div className="research-bars">
                  <div className="research-bar">
                    <span>Never had GPT-4</span>
                    <AnimatedBar width="100%" delay={0.24} />
                    <strong>100</strong>
                  </div>
                  <div className="research-bar">
                    <span>Unrestricted</span>
                    <AnimatedBar width="83%" delay={0.32} />
                    <strong>83</strong>
                  </div>
                  <p className="research-note">Relative exam score, control = 100</p>
                </div>
                <p className="research-body">
                  In a field study of nearly 1,000 students, a tutor with guardrails avoided the
                  drop. We give hints, never answers.
                </p>
                <ul className="research-sources" aria-label="Sources">
                  <li>
                    <a
                      href="https://doi.org/10.1073/pnas.2422633122"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Bastani et al., PNAS, 2025
                    </a>
                  </li>
                </ul>
              </article>
            </motion.div>

            {/* 03 (Featured) */}
            <motion.div
              className="research-slot"
              initial={{ opacity: 0, y: 36, rotateY: -8, rotateX: 8, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, rotateY: 0, rotateX: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14, margin: '0px 0px -30px 0px' }}
              transition={{ duration: 0.72, delay: 0.14, ease: CARD_EASE }}
            >
              <article
                className="research-card nb-spotlight-card"
                data-featured="true"
                onMouseMove={handleCardMouseMove}
                style={{ '--spotlight-color': 'rgba(255, 241, 184, 0.28)' } as CSSProperties}
              >
                <div
                  className="nb-spotlight-layer pointer-events-none absolute -inset-px"
                  aria-hidden="true"
                />
                <div className="research-card-top">
                  <span aria-hidden="true">03</span>
                  <UserRoundCheck size={19} aria-hidden="true" />
                </div>
                <h3 className="font-display">Learning by teaching</h3>
                <div className="research-stat font-display">The protégé effect</div>
                <p className="research-caption">
                  Students put more effort into learning when they teach a virtual agent.
                </p>
                <div className="research-flow">
                  <span>You teach</span>
                  <ArrowRight size={13} aria-hidden="true" />
                  <span>AI student errs</span>
                  <ArrowRight size={13} aria-hidden="true" />
                  <span>You fix it</span>
                </div>
                <p className="research-body">
                  That is the Reverse Classroom: you teach an AI student that makes mistakes, and
                  you catch them.
                </p>
                <ul className="research-sources" aria-label="Sources">
                  <li>
                    <a
                      href="https://doi.org/10.1007/s10956-009-9180-4"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Chase et al., J. Sci. Educ. Technol., 2009
                    </a>
                  </li>
                </ul>
              </article>
            </motion.div>

            {/* 04 */}
            <motion.div
              className="research-slot"
              initial={{ opacity: 0, y: 36, rotateY: 8, rotateX: 8, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, rotateY: 0, rotateX: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14, margin: '0px 0px -30px 0px' }}
              transition={{ duration: 0.72, delay: 0.22, ease: CARD_EASE }}
            >
              <article
                className="research-card nb-spotlight-card"
                onMouseMove={handleCardMouseMove}
                style={{ '--spotlight-color': 'rgba(255, 201, 109, 0.34)' } as CSSProperties}
              >
                <div
                  className="nb-spotlight-layer pointer-events-none absolute -inset-px"
                  aria-hidden="true"
                />
                <div className="research-card-top">
                  <span aria-hidden="true">04</span>
                  <BadgeCheck size={19} aria-hidden="true" />
                </div>
                <h3 className="font-display">Performance isn’t learning</h3>
                <div className="research-stat font-display">61% vs 40%</div>
                <p className="research-caption">
                  Recalled after one week: repeated testing vs study only
                </p>
                <div className="research-bars">
                  <div className="research-bar">
                    <span>Repeated testing</span>
                    <AnimatedBar width="61%" delay={0.3} />
                    <strong>61%</strong>
                  </div>
                  <div className="research-bar">
                    <span>Study only</span>
                    <AnimatedBar width="40%" delay={0.38} />
                    <strong>40%</strong>
                  </div>
                </div>
                <p className="research-body">
                  The APA warns AI can lift immediate performance without building knowledge. We
                  check mastery on a fresh problem.
                </p>
                <ul className="research-sources" aria-label="Sources">
                  <li>
                    <a
                      href="https://www.apa.org/news/press/releases/2026/09/education-technology-engagement"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      APA, 2026
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://journals.sagepub.com/doi/full/10.1111/j.1467-9280.2006.01693.x"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Roediger &amp; Karpicke, 2006
                    </a>
                  </li>
                </ul>
              </article>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
