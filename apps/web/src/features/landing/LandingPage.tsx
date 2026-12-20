import { useState } from 'react'
import { MotionConfig } from 'motion/react'
import { navigateCampusUrl } from '../edu/campusRouter'
import { Navbar } from './Navbar'
import { LogoCutoutPreloader } from './LogoCutoutPreloader'
import { HeroAndAtAGlance } from './HeroAndAtAGlance'
import { CampusAndWhyLearn } from './CampusAndWhyLearn'
import { ReverseClassroomMiniDemo } from './ReverseClassroomMiniDemo'
import { TrackAndJourney } from './TrackAndJourney'
import { RewardsAndMethod } from './RewardsAndMethod'
import { PricingFaqFooter } from './PricingFaqFooter'
import { LoginModal } from './LoginModal'
import { CampusCommandPalette } from './CampusCommandPalette'
import DoodleCrewFooter from './ui/doodle-crew-footer-sunny'
import './landing.css'

export default function LandingPage() {
  const [loginOpen, setLoginOpen] = useState(false)
  const [heroRevealed, setHeroRevealed] = useState(false)

  const navigateTo = (path: string) => {
    navigateCampusUrl(path)
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' })
  }

  const openDashboard = () => navigateTo('/dashboard')
  const openCampus = () => navigateTo('/campus')

  const handleLoginSuccess = (name: string) => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('codyssey_demo_user', name)
      }
    } catch {
      // Ignore restricted storage environments
    }
    setLoginOpen(false)
    openDashboard()
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="landing-root min-h-screen bg-[var(--bg-peach)] text-[#171717]">
        <LogoCutoutPreloader onHeroRevealOverlap={() => setHeroRevealed(true)} />
        <Navbar
          onOpenDashboard={openDashboard}
          onOpenCampus={openCampus}
          onOpenLogin={() => setLoginOpen(true)}
        />
        <LoginModal
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          onSuccess={handleLoginSuccess}
        />
        <CampusCommandPalette
          onNavigate={navigateTo}
          onOpenLogin={() => setLoginOpen(true)}
        />
        <main>
          <HeroAndAtAGlance
            onOpenCampus={openCampus}
            onOpenDashboard={openDashboard}
            onNavigate={navigateTo}
            heroRevealed={heroRevealed}
          />
          <CampusAndWhyLearn onNavigate={navigateTo} />
          <ReverseClassroomMiniDemo onNavigate={navigateTo} />
          <TrackAndJourney />
          <RewardsAndMethod />
          <PricingFaqFooter />
        </main>
        <DoodleCrewFooter
          className="border-t-2 border-[#111]"
          palette={{
            background: '#fff1b8',
            ink: '#111111',
            accent: '#ff5a5f',
          }}
          fontFamily='"Space Grotesk", "Inter", system-ui, sans-serif'
          serifFamily='"Inter", system-ui, sans-serif'
          wordmark="CODYSSEY"
          brand="CODYSSEY"
          blurb="Explore a 3D Knowledge Campus built around Astra AI Mentor, Python and MERN coding labs, Reverse Classroom, and Code Battle."
          tagline="Contact Us"
          actions={[
            {
              label: 'WhatsApp: 9140046724',
              href: 'https://wa.me/919140046724',
              contactIcon: 'whatsapp',
              variant: 'contact',
              external: true,
            },
            {
              label: 'Instagram',
              href: 'https://www.instagram.com/oopsanshdidit/',
              contactIcon: 'instagram',
              variant: 'contact',
              external: true,
            },
            {
              label: 'replycodyssey@gmail.com',
              href: 'https://mail.google.com/mail/?view=cm&fs=1&to=replycodyssey@gmail.com',
              contactIcon: 'gmail',
              variant: 'contact',
              external: true,
            },
          ]}
          crew={[
            { kind: 'yeti', letter: 0, seat: 'front', offset: -0.32, name: 'Astra', says: 'Meet me on Knowledge Campus!' },
            { kind: 'bird', letter: 1, seat: 'top', offset: 0.02, name: 'Pip', says: 'Temple Classroom is open!' },
            { kind: 'mushroom', letter: 2, seat: 'front', offset: 0.12, scale: 0.95, name: 'Morel', says: 'Python + MERN Labs ready!' },
            { kind: 'kid', letter: 4, seat: 'top', offset: -0.05, name: 'Juno', says: 'Code Battle starts now!' },
            { kind: 'ghost', letter: 6, seat: 'behind', offset: 0, name: 'Boo', says: 'Check your edge cases!' },
            { kind: 'cat', letter: 7, seat: 'front', offset: 0.42, flip: true, name: 'Patch', says: 'Reverse Classroom unlocked!' },
          ]}
          doodles={['sparkle', 'bolt', 'plane', 'star', 'flame', 'heart']}
          doodleCount={10}
          columns={[
            {
              title: '3D Campus',
              links: [
                { label: 'Knowledge Campus', href: '/campus' },
                { label: 'Temple Classroom', href: '/classroom' },
                { label: 'Coding Labs', href: '/labs' },
                { label: 'Reverse Classroom', href: '/reverse-classroom' },
              ],
            },
            {
              title: 'Workspaces',
              links: [
                { label: 'Python Labs', href: '/labs/python' },
                { label: 'Full-Stack MERN', href: '/labs/map/fullstack' },
                { label: 'DSA Practice', href: '/labs/dsa' },
                { label: 'Code Battle Arena', href: '/arena' },
              ],
            },
            {
              title: 'Overview',
              links: [
                { label: 'Campus Zones', href: '#campus' },
                { label: 'Tracks', href: '#tracks' },
                { label: 'How It Works', href: '#how-it-works' },
                { label: 'FAQ', href: '#faq' },
              ],
            },
            {
              title: 'Learner',
              links: [
                { label: 'Student Dashboard', href: '/dashboard' },
                { label: 'Analytics', href: '/analytics' },
                { label: 'Reports', href: '/reports' },
              ],
            },
          ]}
          copyright="© 2026 CODYSSEY. Explore. Learn. Build. Master."
          legal={[
            { label: 'Sign in', onClick: () => setLoginOpen(true) },
            { label: 'Dashboard', href: '/dashboard' },
            { label: '3D Campus', href: '/campus' },
          ]}
          socials={[]}
        />
      </div>
    </MotionConfig>
  )
}
