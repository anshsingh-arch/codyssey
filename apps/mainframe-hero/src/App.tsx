import { useEffect, useState } from 'react'
import ScrubVideo from './ScrubVideo'
import { useTypewriter } from './useTypewriter'

const NAV_LINKS = ['Labs', 'Studio', 'Openings', 'Shop']
const PILLS = ['Pitch us an idea', 'Come work here', 'Send a brief hello', 'See how we operate']
const EMAIL = 'hello@mainframe.co'
const TYPED = 'Glad you stopped in. Good taste tends to find us. Now, what are we building?'

const pillBase =
  'inline-flex items-center justify-center rounded-full text-[13px] sm:text-[15px] px-4 sm:px-5 py-[0.3em] mx-[0.2em] mb-[0.4em] whitespace-nowrap cursor-pointer'

function CopyIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="1" y="1" width="7" height="7" rx="1" />
    </svg>
  )
}

function Navbar() {
  const [open, setOpen] = useState(false)
  const bar = 'block w-6 h-[2px] bg-white transition-all duration-300'

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-10 flex items-center justify-between px-5 sm:px-8 py-4 sm:py-5">
        <div className="flex items-center gap-3">
          <span
            className="text-[21px] sm:text-[26px] tracking-tight text-white"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            Mainframe®
          </span>
          <span className="text-[25px] sm:text-[30px] text-white select-none" style={{ letterSpacing: '-0.02em' }}>
            ✳︎
          </span>
        </div>

        <div className="hidden md:flex text-[23px] text-white">
          {NAV_LINKS.map((l, i) => (
            <span key={l}>
              <a href="#" className="hover:opacity-60 transition-opacity">{l}</a>
              {i < NAV_LINKS.length - 1 ? ', ' : ''}
            </span>
          ))}
        </div>

        <a href="#" className="hidden md:block text-[23px] text-white underline underline-offset-2 hover:opacity-60 transition-opacity">
          Get in touch
        </a>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="md:hidden flex flex-col gap-[5px] relative z-[11] p-1"
        >
          <span className={`${bar} ${open ? 'rotate-45 translate-y-[7px]' : ''}`} />
          <span className={`${bar} ${open ? 'opacity-0' : ''}`} />
          <span className={`${bar} ${open ? '-rotate-45 -translate-y-[7px]' : ''}`} />
        </button>
      </nav>

      <div
        className="md:hidden fixed inset-0 z-[9] bg-black/90 backdrop-blur-md flex flex-col justify-center items-start px-8 gap-8 transition-opacity duration-300"
        style={{ opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none' }}
      >
        {NAV_LINKS.map((l) => (
          <a key={l} href="#" onClick={() => setOpen(false)} className="text-[32px] font-medium text-white">{l}</a>
        ))}
        <a href="#" onClick={() => setOpen(false)} className="text-[32px] font-medium text-white underline">Get in touch</a>
      </div>
    </>
  )
}

export default function App() {
  const { displayed, done } = useTypewriter(TYPED, 38, 600)
  const [showPills, setShowPills] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => setShowPills(true), 400)
    return () => window.clearTimeout(t)
  }, [])

  const copy = () => {
    void navigator.clipboard.writeText(EMAIL).catch(() => undefined)
  }

  return (
    <>
      <ScrubVideo />
      <Navbar />
      <section className="relative z-[1] h-screen flex flex-col justify-end pb-12 md:justify-center md:pb-0 px-5 sm:px-8 md:px-10 overflow-hidden">
        <div className="relative z-10 max-w-xl">
          <p
            className="pointer-events-none select-none mb-5 sm:mb-6"
            style={{ fontSize: 'clamp(18px, 4vw, 26px)', lineHeight: 1.3, fontWeight: 400, color: '#fff', filter: 'blur(4px)' }}
          >
            Hey there, meet A.R.I.A,
            <br />
            Mainframe&apos;s Adaptive Response Interface Agent
          </p>

          <p
            className="text-white mb-5 sm:mb-6"
            style={{ fontSize: 'clamp(18px, 4vw, 26px)', lineHeight: 1.35, fontWeight: 400, minHeight: 54 }}
          >
            {displayed}
            {!done && (
              <span
                className="inline-block w-[2px] h-[1.1em] bg-white align-middle ml-[2px]"
                style={{ animation: 'blink 1s step-end infinite' }}
              />
            )}
          </p>

          <div
            className="flex flex-wrap gap-y-1"
            style={{
              opacity: showPills ? 1 : 0,
              transform: showPills ? 'translateY(0)' : 'translateY(8px)',
              transition: 'opacity 0.4s ease, transform 0.4s ease',
            }}
          >
            {PILLS.map((p) => (
              <button
                key={p}
                type="button"
                className={`${pillBase} bg-white text-black border border-black/10 hover:bg-black hover:text-white transition-colors duration-200`}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              onClick={copy}
              className={`${pillBase} gap-2 sm:gap-3 text-white bg-transparent border border-white hover:bg-white hover:text-black transition-colors duration-200`}
            >
              <span>
                Reach us: <span className="underline underline-offset-1">{EMAIL}</span>
              </span>
              <CopyIcon />
            </button>
          </div>
        </div>
      </section>
    </>
  )
}
