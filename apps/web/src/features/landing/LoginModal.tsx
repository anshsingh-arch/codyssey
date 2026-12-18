import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Lock, Mail, User, X } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { authService } from '../edu/services/authService'
import { MascotLogo } from './Illustrations'

export function LoginModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean
  onClose: () => void
  onSuccess: (learnerName: string) => void
}) {
  const [name, setName] = useState('Ansh Singh')
  const [email, setEmail] = useState('ansh@codyssey.dev')
  const [password, setPassword] = useState('codyssey123')
  const [submitting, setSubmitting] = useState(false)

  const titleId = useId()
  const nameId = useId()
  const emailId = useId()
  const passwordId = useId()
  const nameInputRef = useRef<HTMLInputElement>(null)
  const openRef = useRef(open)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    nameInputRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, submitting, onClose])

  const signInWithAccount = async (learnerName: string, learnerEmail: string, learnerPass: string) => {
    setSubmitting(true)
    try {
      const res = await authService.login(learnerEmail, learnerPass)
      if (openRef.current) onSuccess(res.user.full_name || learnerName)
      return
    } catch {
      try {
        const localPart = learnerEmail.split('@')[0] ?? ''
        const username = localPart.replace(/[^a-zA-Z0-9_]/g, '') || 'demo_learner'
        const res = await authService.register({
          username,
          email: learnerEmail,
          full_name: learnerName,
          password: learnerPass,
        })
        if (openRef.current) onSuccess(res.user.full_name || learnerName)
        return
      } catch {
        // Graceful fallback if backend is offline or account uses default demo session
        if (openRef.current) onSuccess(learnerName || 'Demo Learner')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void signInWithAccount(
      name.trim() || 'Demo Learner',
      email.trim() || 'ansh@codyssey.dev',
      password || 'codyssey123',
    )
  }

  const handleDemoQuickSignIn = () => {
    setName('Ansh Singh')
    setEmail('ansh@codyssey.dev')
    setPassword('codyssey123')
    void signInWithAccount('Ansh Singh', 'ansh@codyssey.dev', 'codyssey123')
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!submitting) onClose()
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="nb-card relative w-full max-w-md rounded-3xl bg-[#fffaf4] p-6 sm:p-8 text-[#111]"
          >
            <button
              type="button"
              onClick={() => {
                if (!submitting) onClose()
              }}
              aria-label="Close sign-in dialog"
              className="nb-cmd-close absolute top-5 right-5 inline-flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
            >
              <X className="h-4 w-4 stroke-[2.2]" />
            </button>

            <div className="flex items-center gap-3">
              <MascotLogo className="w-10 h-10" />
              <div>
                <div className="font-display text-lg font-bold tracking-tight">CODYSSEY</div>
                <div className="text-[11px] font-medium text-[#14532d]">3D Knowledge Campus</div>
              </div>
            </div>

            <h2 id={titleId} className="font-display mt-5 text-2xl font-bold tracking-tight">
              Sign in to your campus
            </h2>
            <p className="mt-1.5 text-sm text-[#111]/70">
              Sign in with your learner account or continue with the pre-filled demo profile.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor={nameId} className="block text-xs font-semibold text-[#111]/80 mb-1.5">
                  Learner name
                </label>
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#111] bg-white px-3 py-2.5 focus-within:ring-2 focus-within:ring-[#ff5a5f]/40">
                  <User className="h-4 w-4 text-[#111]/50 shrink-0" />
                  <input
                    ref={nameInputRef}
                    id={nameId}
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium outline-none"
                    placeholder="Your name"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={emailId} className="block text-xs font-semibold text-[#111]/80 mb-1.5">
                  Email
                </label>
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#111] bg-white px-3 py-2.5 focus-within:ring-2 focus-within:ring-[#ff5a5f]/40">
                  <Mail className="h-4 w-4 text-[#111]/50 shrink-0" />
                  <input
                    id={emailId}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium outline-none"
                    placeholder="learner@codyssey.dev"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={passwordId} className="block text-xs font-semibold text-[#111]/80 mb-1.5">
                  Password
                </label>
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#111] bg-white px-3 py-2.5 focus-within:ring-2 focus-within:ring-[#ff5a5f]/40">
                  <Lock className="h-4 w-4 text-[#111]/50 shrink-0" />
                  <input
                    id={passwordId}
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="nb-btn-coral mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Sign in & Open Dashboard'}
                <ArrowRight className="h-4 w-4 stroke-[2.25]" />
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleDemoQuickSignIn}
                className="nb-login-demo-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                Continue as Demo Learner (Ansh Singh)
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
