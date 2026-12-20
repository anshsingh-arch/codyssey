import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Briefcase, Check, Copy, Globe, Lock, Plus, X } from 'lucide-react'
import type { ProjectListItem } from '../types/api'
import { storageService } from '../services/storageService'

const STORAGE_KEY = 'codyssey.portfolio.v1'

interface StoredPortfolio {
  name: string
  intro: string
  avatarDataUrl: string | null
  slug: string
  headline: string
  skills: string[]
  githubUrl: string
  websiteUrl: string
  isPublic: boolean
}

function loadStoredPortfolio(defaultName: string, defaultSlug: string): StoredPortfolio {
  const fallback: StoredPortfolio = {
    name: defaultName,
    intro: '',
    avatarDataUrl: null,
    slug: defaultSlug,
    headline: '',
    skills: ['TypeScript', 'React', 'Python'],
    githubUrl: '',
    websiteUrl: '',
    isPublic: false,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<StoredPortfolio>
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : fallback.name,
      intro: typeof parsed.intro === 'string' ? parsed.intro : '',
      avatarDataUrl: typeof parsed.avatarDataUrl === 'string' ? parsed.avatarDataUrl : null,
      slug: typeof parsed.slug === 'string' ? parsed.slug : fallback.slug,
      headline: typeof parsed.headline === 'string' ? parsed.headline : '',
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : fallback.skills,
      githubUrl: typeof parsed.githubUrl === 'string' ? parsed.githubUrl : '',
      websiteUrl: typeof parsed.websiteUrl === 'string' ? parsed.websiteUrl : '',
      isPublic: Boolean(parsed.isPublic),
    }
  } catch {
    return fallback
  }
}

function sanitizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-{2,}/g, '-')
    .slice(0, 30)
}

export interface PortfolioBuilderProps {
  defaultName: string
  defaultUsername: string
  avatarInitials: string
  projects: ProjectListItem[]
}

export function PortfolioBuilder({
  defaultName,
  defaultUsername,
  avatarInitials,
  projects,
}: PortfolioBuilderProps) {
  const [form, setForm] = useState<StoredPortfolio>(() =>
    loadStoredPortfolio(defaultName, sanitizeSlug(defaultUsername)),
  )
  const [skillInput, setSkillInput] = useState('')
  const [savedIntro, setSavedIntro] = useState(false)
  const [savedDetails, setSavedDetails] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const persist = (next: StoredPortfolio) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage quota or private-mode failures
    }
  }

  const handleSaveIntro = (e: FormEvent) => {
    e.preventDefault()
    persist(form)
    setSavedIntro(true)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setSavedIntro(false), 2200)
  }

  const handleSaveDetails = (e: FormEvent) => {
    e.preventDefault()
    const cleaned = { ...form, slug: sanitizeSlug(form.slug) }
    setForm(cleaned)
    persist(cleaned)
    setSavedDetails(true)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setSavedDetails(false), 2200)
  }

  const toggleVisibility = () => {
    setForm((prev) => {
      const next = { ...prev, isPublic: !prev.isPublic }
      persist(next)
      return next
    })
  }

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      return
    }
    // Immediate local preview, then persist to Supabase Storage when backend is online
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => {
          const next = { ...prev, avatarDataUrl: reader.result as string }
          persist(next)
          return next
        })
      }
    }
    reader.readAsDataURL(file)

    void storageService
      .uploadFile(file, 'avatar')
      .then((uploaded) => {
        const persistedUrl = uploaded.public_url || uploaded.download_url
        if (persistedUrl) {
          setForm((prev) => {
            const next = { ...prev, avatarDataUrl: persistedUrl }
            persist(next)
            return next
          })
        }
      })
      .catch(() => {
        /* local preview remains active when offline */
      })
  }

  const addSkill = () => {
    const trimmed = skillInput.trim()
    if (!trimmed) return
    if (form.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('')
      return
    }
    setForm((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }))
    setSkillInput('')
  }

  const removeSkill = (skill: string) => {
    setForm((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }))
  }

  const copyPublicUrl = () => {
    const slug = sanitizeSlug(form.slug) || 'your-name'
    const url = `https://codyssey.dev/u/${slug}`
    void navigator.clipboard?.writeText(url).catch(() => undefined)
    setCopiedLink(true)
    window.setTimeout(() => setCopiedLink(false), 1800)
  }

  return (
    <div className="dash-port-wrap">
      {/* Top Banner: Build your portfolio */}
      <section className="dash-port-banner" aria-label="Portfolio overview">
        <div className="dash-port-stairs" aria-hidden="true">
          <span className="dash-port-pixel dash-port-px-1" />
          <span className="dash-port-pixel dash-port-px-2" />
          <span className="dash-port-pixel dash-port-px-3" />
          <span className="dash-port-step dash-port-step-1" />
          <span className="dash-port-step dash-port-step-2" />
          <span className="dash-port-step dash-port-step-3" />
          <span className="dash-port-step dash-port-step-4" />
          <span className="dash-port-step dash-port-step-5" />
        </div>

        <div className="dash-port-banner-left">
          <div className="dash-port-icon-box" aria-hidden="true">
            <Briefcase size={24} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="dash-port-banner-title">Build your portfolio</h1>
            <p className="dash-port-banner-sub">
              Add your skills and projects, then share one public link.
            </p>
          </div>
        </div>

        <div className="dash-port-banner-right">
          {form.isPublic && form.slug && (
            <button
              type="button"
              className="dash-port-status-pill"
              onClick={copyPublicUrl}
              title="Copy public portfolio link"
            >
              {copiedLink ? <Check size={14} strokeWidth={2.2} /> : <Copy size={14} strokeWidth={2} />}
              <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
            </button>
          )}
          <button
            type="button"
            className="dash-port-status-pill"
            data-public={form.isPublic}
            onClick={toggleVisibility}
            aria-pressed={form.isPublic}
          >
            {form.isPublic ? <Globe size={14} strokeWidth={2.2} /> : <Lock size={14} strokeWidth={2.2} />}
            <span>{form.isPublic ? 'Public' : 'Private'}</span>
          </button>
        </div>
      </section>

      {/* Two-Column Builder */}
      <div className="dash-port-grid">
        {/* Left Card: About you */}
        <form className="dash-port-card" onSubmit={handleSaveIntro}>
          <div className="dash-port-about-head">
            <div className="dash-port-avatar-wrap">
              {form.avatarDataUrl ? (
                <img src={form.avatarDataUrl} alt={form.name} className="dash-port-avatar-img" />
              ) : (
                <span className="dash-port-avatar-initials" aria-hidden="true">
                  {avatarInitials}
                </span>
              )}
              <button
                type="button"
                className="dash-port-avatar-edit"
                onClick={() => fileInputRef.current?.click()}
              >
                Edit
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="dash-sr-only"
                onChange={handleAvatarChange}
                aria-label="Upload portfolio avatar"
              />
            </div>

            <div className="dash-port-about-copy">
              <h2 className="dash-port-card-title">About you</h2>
              <p className="dash-port-card-sub">
                Your name and introduction appear on your public portfolio.
              </p>
            </div>
          </div>

          <div className="dash-port-fields">
            <label className="dash-port-field">
              <span className="dash-port-label">Name</span>
              <input
                type="text"
                className="dash-port-input"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your full name"
                required
              />
            </label>

            <label className="dash-port-field">
              <span className="dash-port-label">Introduction</span>
              <textarea
                className="dash-port-textarea"
                rows={5}
                value={form.intro}
                onChange={(e) => setForm((p) => ({ ...p, intro: e.target.value }))}
                placeholder="A short intro about you"
              />
            </label>
          </div>

          <button type="submit" className="dash-port-submit">
            {savedIntro ? (
              <>
                <Check size={16} strokeWidth={2.5} />
                <span>Introduction saved</span>
              </>
            ) : (
              <span>Save introduction</span>
            )}
          </button>
        </form>

        {/* Right Card: Portfolio details */}
        <form className="dash-port-card" onSubmit={handleSaveDetails}>
          <div className="dash-port-details-head">
            <h2 className="dash-port-card-title">Portfolio details</h2>
            <p className="dash-port-card-sub">
              Add a short headline, your skills, projects, and links.
            </p>
          </div>

          <div className="dash-port-fields">
            <label className="dash-port-field">
              <span className="dash-port-label">Public link</span>
              <div className="dash-port-slug-group">
                <span className="dash-port-slug-prefix">codyssey.dev/u/</span>
                <input
                  type="text"
                  className="dash-port-slug-input"
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: sanitizeSlug(e.target.value) }))}
                  placeholder="your-name"
                />
              </div>
              <span className="dash-port-hint">
                Use 3–30 lowercase letters, numbers, or hyphens. Avoid sharing personal contact details you don&apos;t want public.
              </span>
            </label>

            <label className="dash-port-field">
              <span className="dash-port-label">Professional headline</span>
              <input
                type="text"
                className="dash-port-input"
                value={form.headline}
                onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                placeholder="Frontend developer · B.Tech student"
              />
            </label>

            <div className="dash-port-field">
              <span className="dash-port-label">Skills</span>
              <div className="dash-port-skill-row">
                <input
                  type="text"
                  className="dash-port-input"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addSkill()
                    }
                  }}
                  placeholder="Add a skill (e.g. FastAPI, SQL, Docker)"
                />
                <button
                  type="button"
                  className="dash-btn-secondary"
                  onClick={addSkill}
                >
                  <Plus size={15} strokeWidth={2.2} />
                  <span>Add</span>
                </button>
              </div>
              {form.skills.length > 0 && (
                <div className="dash-port-chips">
                  {form.skills.map((skill) => (
                    <span key={skill} className="dash-port-chip">
                      <span>{skill}</span>
                      <button
                        type="button"
                        className="dash-port-chip-remove"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                      >
                        <X size={12} strokeWidth={2.4} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="dash-two-col">
              <label className="dash-port-field">
                <span className="dash-port-label">GitHub</span>
                <input
                  type="url"
                  className="dash-port-input"
                  value={form.githubUrl}
                  onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))}
                  placeholder="https://github.com/username"
                />
              </label>

              <label className="dash-port-field">
                <span className="dash-port-label">Website or LinkedIn</span>
                <input
                  type="url"
                  className="dash-port-input"
                  value={form.websiteUrl}
                  onChange={(e) => setForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                  placeholder="https://linkedin.com/in/username"
                />
              </label>
            </div>

            {projects.length > 0 && (
              <div className="dash-port-field">
                <span className="dash-port-label">Codyssey campus projects</span>
                <div className="dash-port-projects">
                  {projects.slice(0, 4).map((proj) => (
                    <div key={proj.id} className="dash-port-proj-item">
                      <div>
                        <strong>{proj.title}</strong>
                        <span>{proj.completed ? 'Completed' : 'In progress'}</span>
                      </div>
                      <span className="dash-badge dash-badge-amber">+{proj.xp_reward} XP</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button type="submit" className="dash-port-submit">
            <Check size={16} strokeWidth={2.5} />
            <span>{savedDetails ? 'Portfolio saved' : 'Save portfolio'}</span>
          </button>
        </form>
      </div>
    </div>
  )
}
