import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowRight, Award, BookOpen, Cpu, GraduationCap, Sparkles } from 'lucide-react'
import { dashboardService } from '../services/dashboardService'
import { labsService } from '../services/labsService'
import { navigateCampusUrl, parseCampusRoute } from '../campusRouter'
import type { DashboardResponse, LabListItem } from '../types/api'
import { CourseStudio } from './courses/CourseStudio'

const LearningActivity = lazy(() => import('../../learning/LearningActivity'))

type ClassroomTab = 'sensei' | 'courses' | 'progress'

export default function TempleClassroomPanel() {
  const [tab, setTab] = useState<ClassroomTab>(() => parseCampusRoute().classroomTab ?? 'sensei')
  const [overview, setOverview] = useState<DashboardResponse | null>(null)
  const [labs, setLabs] = useState<LabListItem[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const sync = () => {
      const parsed = parseCampusRoute()
      if (parsed.classroomTab) setTab(parsed.classroomTab)
    }
    window.addEventListener('popstate', sync)
    window.addEventListener('codyssey:route', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('codyssey:route', sync)
    }
  }, [])

  useEffect(() => {
    if (tab !== 'progress') return
    let cancelled = false
    Promise.all([
      dashboardService.getDashboard(),
      labsService.listLabs(),
    ])
      .then(([dash, labList]) => {
        if (!cancelled) {
          setOverview(dash)
          setLabs(labList)
          setError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Progress service unavailable.')
      })
    return () => {
      cancelled = true
    }
  }, [tab])

  const selectTab = (next: ClassroomTab, path: string) => {
    setTab(next)
    navigateCampusUrl(path)
  }

  return (
    <div
      className="edu-panel"
      style={{
        display: 'grid',
        gap: '16px',
        padding: '4px 0',
      }}
    >
      <div
        className="edu-row"
        role="tablist"
        aria-label="Temple Classroom modules"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          padding: '6px',
          borderRadius: '14px',
          background: '#fdf0e4',
          border: '2px solid #111111',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'courses'}
          data-active={tab === 'courses'}
          onClick={() => selectTab('courses', '/classroom/courses')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: tab === 'courses' ? '#ffc96d' : '#fffaf4',
          }}
        >
          <GraduationCap size={15} strokeWidth={2} />
          <span>AI Course Studio</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sensei'}
          data-active={tab === 'sensei'}
          onClick={() => selectTab('sensei', '/classroom')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: tab === 'sensei' ? '#ffc96d' : '#fffaf4',
          }}
        >
          <BookOpen size={15} strokeWidth={2} />
          <span>Sensei&apos;s Python Classroom</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'progress'}
          data-active={tab === 'progress'}
          onClick={() => selectTab('progress', '/classroom/progress')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: tab === 'progress' ? '#ffc96d' : '#fffaf4',
          }}
        >
          <Award size={15} strokeWidth={2} />
          <span>CS &amp; AI Tracks</span>
        </button>
      </div>

      {tab === 'courses' && <CourseStudio variant="classroom" />}

      {tab === 'sensei' && (
        <div style={{ display: 'grid', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '12px 16px',
              borderRadius: '14px',
              background: '#fff1b8',
              border: '2px solid #111111',
              boxShadow: '0 3px 0 #111111',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', color: '#111111' }}>
              <Sparkles size={16} strokeWidth={2.2} />
              <span>
                <strong>Custom AI Courses:</strong> Pick any topic &amp; language for AI-ranked YouTube lessons, handwritten notes &amp; transcripts.
              </span>
            </div>
            <button
              type="button"
              onClick={() => selectTab('courses', '/classroom/courses')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#ffc96d',
                minHeight: '36px',
                padding: '0 12px',
              }}
            >
              <span>Open AI Course Studio</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </button>
          </div>

          <Suspense fallback={<p className="edu-muted" role="status">Loading Python lesson…</p>}>
            <LearningActivity mode="teacher" />
          </Suspense>
        </div>
      )}

      {tab === 'progress' && (
        <div className="edu-panel" style={{ display: 'grid', gap: '16px' }}>
          {error && <p className="edu-alert" role="alert">{error}</p>}
          {overview && (
            <div className="edu-stat-grid">
              <div className="edu-stat">
                <span className="edu-muted">Solved Problems</span>
                <strong>{overview.stats.problems_solved} / {overview.stats.total_problems}</strong>
              </div>
              <div className="edu-stat">
                <span className="edu-muted">Lab Completion</span>
                <strong>{overview.stats.lab_completion_percent}%</strong>
              </div>
              <div className="edu-stat">
                <span className="edu-muted">Completed Projects</span>
                <strong>{overview.stats.projects_completed} / {overview.stats.total_projects}</strong>
              </div>
            </div>
          )}

          {labs.length > 0 && (
            <div className="edu-card">
              <h4 style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginTop: 0 }}>
                <Cpu size={15} /> CS &amp; AI/ML Concept Labs
              </h4>
              <div className="edu-list">
                {labs.map((lab) => (
                  <div key={lab.id} className="edu-list-item">
                    <div>
                      <strong>{lab.title}</strong>
                      <div className="edu-muted edu-small">{lab.category} · {lab.difficulty} · {lab.xp_reward} XP</div>
                    </div>
                    <span className="edu-tag">{lab.completed ? 'Completed' : 'Available'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
