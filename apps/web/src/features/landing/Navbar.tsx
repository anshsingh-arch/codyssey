import { useEffect, useState } from 'react'
import { Compass, Layers, Route, HelpCircle, ArrowUpRight, Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { CodysseyLogo } from '../../components/CodysseyLogo'

function NavbarBrandLogo({
  compact,
  className = 'w-10 h-10',
}: {
  compact: boolean
  className?: string
}) {
  return (
    <span
      data-brand-logo="true"
      className={`relative inline-flex shrink-0 items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105 motion-reduce:transition-none ${
        compact ? 'scale-[0.82]' : 'scale-100'
      } ${className}`}
      aria-hidden="true"
    >
      <CodysseyLogo className="h-full w-full" variant="light" />
    </span>
  )
}

type NavId = 'campus' | 'tracks' | 'how-it-works' | 'faq'

const NAV_ITEMS: Array<{ id: NavId; label: string; href: string; Icon: typeof Compass }> = [
  { id: 'campus', label: 'Campus', href: '#campus', Icon: Compass },
  { id: 'tracks', label: 'Tracks', href: '#tracks', Icon: Layers },
  { id: 'how-it-works', label: 'How it works', href: '#how-it-works', Icon: Route },
  { id: 'faq', label: 'FAQ', href: '#faq', Icon: HelpCircle },
]

export function Navbar({
  onOpenDashboard,
  onOpenCampus,
  onOpenLogin,
}: {
  onOpenDashboard: () => void
  onOpenCampus: () => void
  onOpenLogin: () => void
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [active, setActive] = useState<NavId>('campus')
  const [hovered, setHovered] = useState<NavId | null>(null)
  const [compact, setCompact] = useState(false)

  // Airbnb-style scroll morph with hysteresis (zero jitter around threshold)
  useEffect(() => {
    let rafId = 0
    const updateScroll = () => {
      rafId = 0
      const y = window.scrollY
      setCompact((prev) => {
        if (!prev && y > 56) return true
        if (prev && y < 24) return false
        return prev
      })
    }
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll)
    }
    updateScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    const sections = NAV_ITEMS.map(({ id }) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    )
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target.id) {
          setActive(visible[0].target.id as NavId)
        }
      },
      { rootMargin: '-15% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 w-full px-4 sm:px-8 transition-[padding] duration-[560ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        compact ? 'py-2.5' : 'pt-4 pb-2'
      }`}
    >
      {/* Full-width warm peach backdrop frame that fades in on scroll so page images/text never slice above the bar */}
      <div
        aria-hidden="true"
        data-navbar-backdrop="true"
        className={`nb-nav-backdrop pointer-events-none absolute inset-0 ${
          compact ? 'is-visible' : ''
        }`}
      />
      <div
        data-navbar-shell="true"
        data-compact={compact ? 'true' : 'false'}
        className={`nb-nav-shell relative z-10 mx-auto flex items-center justify-between border-2 border-[#30251d] backdrop-blur-lg ${
          compact ? 'is-compact' : ''
        }`}
      >
        {/* Left: Brand Logo + Wordmark (subtitle smoothly collapses when compact) */}
        <a
          href="#"
          onClick={() => setActive('campus')}
          className={`flex shrink-0 items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] transition-[gap] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            compact ? 'gap-2' : 'gap-3'
          }`}
          aria-label="CODYSSEY home"
        >
          <NavbarBrandLogo compact={compact} className="w-10 h-10" />
          <div className="leading-none">
            <div
              className={`font-display font-bold tracking-tight text-[#111] transition-[font-size] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                compact ? 'text-[16px]' : 'text-lg'
              }`}
            >
              <span className="sr-only">Codyssey</span>
              <span aria-hidden="true" className="inline-flex">
                {'Codyssey'.split('').map((ch, idx) => (
                  <span key={idx} data-wordmark-char={idx} className="inline-block">
                    {ch}
                  </span>
                ))}
              </span>
            </div>
            <div
              className={`overflow-hidden whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5a4638] transition-[max-height,max-width,opacity,margin] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                compact ? 'max-h-0 max-w-0 opacity-0 mt-0' : 'max-h-4 max-w-[180px] opacity-100 mt-0.5'
              }`}
            >
              3D Knowledge Campus
            </div>
          </div>
        </a>

        {/* Center: Navigation links morphing seamlessly from warm tray to sleek Airbnb-style pill segments */}
        <nav
          aria-label="Primary"
          onMouseLeave={() => setHovered(null)}
          className={`hidden lg:flex items-center transition-[background-color,border-color,border-radius,padding,gap] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            compact
              ? 'gap-0 rounded-[22px] border-[1.5px] border-transparent bg-transparent p-0'
              : 'gap-0.5 rounded-[12px] border-[1.5px] border-[#ddc7b5] bg-[#f1dfcf] p-1'
          }`}
        >
          {NAV_ITEMS.map(({ id, label, href, Icon }, idx) => {
            const isActive = active === id
            const isHovered = hovered === id && !isActive
            const pillRadius = compact ? 'rounded-[18px]' : 'rounded-[9px]'
            return (
              <div key={id} className="flex items-center">
                {compact && idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="mx-1 h-3 w-px bg-[#30251d]/14 transition-opacity duration-300"
                  />
                )}
                <a
                  href={href}
                  aria-current={isActive ? 'location' : undefined}
                  onMouseEnter={() => setHovered(id)}
                  onFocus={() => setHovered(id)}
                  onBlur={() => setHovered((prev) => (prev === id ? null : prev))}
                  onClick={() => setActive(id)}
                  className={`relative flex items-center gap-1.5 whitespace-nowrap ${pillRadius} text-xs font-semibold transition-[color,padding,border-radius] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] ${
                    compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
                  } ${isActive || isHovered ? 'text-[#111]' : 'text-[#30251d]/75 hover:text-[#111]'}`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="navHoverPill"
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className={`absolute inset-0 ${pillRadius} ${
                        compact
                          ? 'bg-[#f1dfcf]/65'
                          : 'border-[1.5px] border-[#cbb29d] bg-[#fffaf4]/95'
                      }`}
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="navActivePill"
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className={`absolute inset-0 ${pillRadius} ${
                        compact
                          ? 'bg-[#f1dfcf] border-[1.5px] border-[#30251d]/20'
                          : 'border-[1.5px] border-[#30251d] bg-[#fff8e8] shadow-[0_2px_0_#30251d]'
                      }`}
                    />
                  )}
                  <Icon
                    className={`relative z-10 shrink-0 stroke-[1.75] transition-[width,height,opacity] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      compact ? 'h-3.5 w-3.5 opacity-85' : 'h-3.5 w-3.5 opacity-100'
                    }`}
                  />
                  <span className="relative z-10">{label}</span>
                </a>
              </div>
            )
          })}
        </nav>

        {/* Right: Actions smoothly condense as the capsule shrinks */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div
            className={`hidden sm:block overflow-hidden transition-[max-width,opacity,margin] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
              compact ? 'max-w-0 opacity-0 -mr-2.5 pointer-events-none' : 'max-w-[96px] opacity-100 mr-0'
            }`}
          >
            <button
              type="button"
              onClick={onOpenLogin}
              tabIndex={compact ? -1 : 0}
              className="nb-nav-text-btn inline-flex items-center whitespace-nowrap text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]"
            >
              Sign in
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenDashboard}
            className={`nb-nav-secondary-btn hidden sm:inline-flex items-center whitespace-nowrap text-xs font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] ${
              compact ? 'is-compact' : ''
            }`}
          >
            Dashboard
          </button>

          <button
            type="button"
            onClick={onOpenCampus}
            className={`nb-nav-cta-btn nb-glossy-yellow inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-bold active:translate-y-px cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] ${
              compact ? 'is-compact' : ''
            }`}
          >
            <span className="hidden sm:inline">Enter 3D Campus</span>
            <span className="sm:hidden">3D Campus</span>
            <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.25]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="nb-nav-icon-btn inline-flex lg:hidden items-center justify-center cursor-pointer"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-2 max-w-6xl rounded-2xl border-2 border-[#30251d] bg-[#fffaf4] p-3 shadow-[0_4px_0_#30251d] lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ id, label, href, Icon }) => (
                <a
                  key={id}
                  href={href}
                  onClick={() => {
                    setActive(id)
                    setMobileOpen(false)
                  }}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                    active === id ? 'bg-[#f1dfcf] text-[#111]' : 'text-[#111]/80 hover:bg-[#f1dfcf]/60'
                  }`}
                >
                  <Icon className="h-4 w-4 stroke-[1.75]" />
                  {label}
                </a>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#30251d]/12 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenDashboard()
                  }}
                  className="nb-nav-secondary-btn flex items-center justify-center text-xs font-semibold cursor-pointer"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenLogin()
                  }}
                  className="nb-nav-secondary-btn flex items-center justify-center text-xs font-semibold cursor-pointer"
                >
                  Sign in
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
