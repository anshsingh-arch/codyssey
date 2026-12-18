import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { motion } from 'motion/react'

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.988 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.1, margin: '0px 0px -36px 0px' }}
      transition={{ duration: 0.7, ease: EASE_OUT_EXPO, delay }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(255, 201, 109, 0.22)',
}: {
  children: ReactNode
  className?: string
  spotlightColor?: string
}) {
  const cardRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    el.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      style={{ '--spotlight-color': spotlightColor } as CSSProperties}
      className={`nb-spotlight-card nb-card-hover relative overflow-hidden ${className}`}
    >
      <div className="nb-spotlight-layer pointer-events-none absolute -inset-px" aria-hidden="true" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}
