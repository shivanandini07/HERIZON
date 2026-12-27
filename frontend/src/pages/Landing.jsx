import { lazy, Suspense, useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  GitCompare,
  History,
  Image as ImageIcon,
  MessageSquareMore,
  SearchCheck,
  Sparkles,
} from 'lucide-react'
import LiveAnalysis from '../components/LiveAnalysis'
import OpeningCinematic from '../components/OpeningCinematic'
import ScrollStory from '../components/ScrollStory'
import SignatureSequence from '../components/SignatureSequence'
import StackedFlashcards from '../components/StackedFlashcards'
import MagneticButton from '../components/MagneticButton'
import { notifyKyra } from '../components/KyraCompanion'
import { ctaPrimary } from '../layouts/Site'
import { useTheme } from '../context/ThemeContext'

const CinematicStage3D = lazy(() => import('../components/CinematicStage3D'))

gsap.registerPlugin(ScrollTrigger)

const FEATURES = [
  {
    icon: SearchCheck,
    title: 'Requirement Classification',
    desc: 'Separates every client request into Confirmed, Unclear, and Missing with exact quote evidence.',
  },
  {
    icon: Sparkles,
    title: 'Ambiguity Detection',
    desc: 'Flags subjective phrases like “modern”, “fast”, or “ASAP” and explains why they create risk.',
  },
  {
    icon: GitCompare,
    title: 'Contradiction Identification',
    desc: 'Surfaces conflicting constraints side-by-side without silently guessing a resolution.',
  },
  {
    icon: MessageSquareMore,
    title: 'Intelligent Clarification',
    desc: 'Generates targeted client questions and refines the brief dynamically from their answers.',
  },
  {
    icon: ImageIcon,
    title: 'Multimodal Image & Voice',
    desc: 'Upload wireframes, screenshots, or record English voice notes for unified AI analysis.',
  },
  {
    icon: FileCheck2,
    title: 'Editable Brief & Exports',
    desc: 'Edit every section inline, track versions, and export branded PDF, DOCX, Markdown, or JSON.',
  },
  {
    icon: History,
    title: 'Persistent Project History',
    desc: 'Save, search, resume, and audit every analysis, voice note, and brief revision across sessions.',
  },
  {
    icon: CheckCircle2,
    title: 'Zero Silent Assumptions',
    desc: 'Unresolved decisions stay explicitly marked “To be confirmed” until the client decides.',
  },
]

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Paste, Speak, or Upload',
    desc: 'Drop in raw chat messages, emails, screenshots, or voice recordings.',
    svg: (
      <svg viewBox="0 0 64 44" className="h-10 w-14 text-gold" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="4" y="6" width="32" height="32" rx="6" />
        <path d="M12 16h16M12 23h10" />
        <circle cx="48" cy="22" r="10" stroke="#78947F" />
        <path d="M48 17v10M44 21v2M52 20v4" stroke="#B08A4F" />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'AI Evidence Analysis',
    desc: 'Kyra extracts requirements, checks quotes, and flags ambiguities & conflicts.',
    svg: (
      <svg viewBox="0 0 64 44" className="h-10 w-14 text-gold" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="26" cy="22" r="13" />
        <path d="M36 31l10 8" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 22l4 4 8-8" stroke="#78947F" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Clarify With Your Client',
    desc: 'Send prioritized questions, record answers, or mark items undecided.',
    svg: (
      <svg viewBox="0 0 64 44" className="h-10 w-14 text-gold" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M8 10h30v18H20l-8 7v-7H8z" rx="4" />
        <path d="M28 24h24v14h-6v5l-6-5H28z" stroke="#78947F" />
      </svg>
    ),
  },
  {
    num: '04',
    title: 'Refine & Export Brief',
    desc: 'Re-analyze answers automatically and export a polished PDF or DOCX.',
    svg: (
      <svg viewBox="0 0 64 44" className="h-10 w-14 text-gold" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 5h22l10 10v24H14z" />
        <path d="M36 5v10h10" stroke="#78947F" />
        <path d="M22 24l6 6 11-11" stroke="#B08A4F" strokeLinecap="round" />
      </svg>
    ),
  },
]

export default function Landing() {
  const rootRef = useRef(null)
  const scrollProgressRef = useRef(0)
  const { animationsPaused } = useTheme()

  useEffect(() => {
    if (animationsPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const ctx = gsap.context(() => {
      // Master scroll progress driving the fixed 3D WebGL camera & sculpture
      ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress
        },
      })

      // Continuous, reversible chapter-to-chapter transitions + contextual Kyra emotions
      const chapterEmotion = (trigger, state, title, tip) => {
        ScrollTrigger.create({
          trigger,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: () => notifyKyra({ state, title, tip }),
          onEnterBack: () => notifyKyra({ state, title, tip }),
        })
      }

      chapterEmotion('#explore', 'curious', 'Chapter 02 • Explore', 'Watching vague client input transform into clear requirements.')
      chapterEmotion('#scroll-story', 'listening', 'Product Story', 'Listening closely as raw messages become structured clarity.')
      chapterEmotion('#transform-seq', 'understanding', 'Example Transformation', 'Thinking through evidence, then celebrating confirmed clarity!')
      chapterEmotion('#how', 'curious', 'How It Works • Stacked Deck', 'Attentive through every step from capture to export.')
      chapterEmotion('#features', 'confident', 'Capabilities', 'Built for real requirements engineering with zero silent assumptions.')
      chapterEmotion('#about', 'proud', 'Chapter 06 • Final Brief', 'Proud and ready! Let’s assemble your verified brief.')

      // 1. Home -> Explore (Oversized letterform portal entrance + purposeful exit)
      gsap.fromTo(
        '.transition-explore',
        { y: 72, scale: 0.92, opacity: 0.15, rotateX: 8 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          rotateX: 0,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.transition-explore', start: 'top 95%', end: 'top 38%', scrub: 1.0 },
        }
      )
      gsap.fromTo(
        '.explore-heading-reveal',
        { letterSpacing: '0.14em', fontWeight: 400, scale: 0.93 },
        {
          letterSpacing: '-0.02em',
          fontWeight: 700,
          scale: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#explore', start: 'top 88%', end: 'top 42%', scrub: 1.0 },
        }
      )
      gsap.to('.transition-explore', {
        y: -28,
        scale: 0.97,
        opacity: 0.85,
        ease: 'none',
        scrollTrigger: { trigger: '.transition-explore', start: 'bottom 55%', end: 'bottom top', scrub: 0.9 },
      })

      // 2. Explore -> Product Story (Variable typography weight & scale transition)
      gsap.fromTo(
        '.story-heading-morph',
        { scale: 0.92, letterSpacing: '0.08em', fontWeight: 500 },
        {
          scale: 1,
          letterSpacing: '-0.02em',
          fontWeight: 700,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#scroll-story', start: 'top 88%', end: 'top 40%', scrub: 0.7 },
        }
      )

      // 3. Example Transformation (Simple, natural fade + slight upward movement)
      gsap.fromTo(
        '.transition-transform',
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.transition-transform', start: 'top 88%', end: 'top 52%', scrub: 0.6 },
        }
      )

      // 4. Capabilities — THE CAPABILITY PORTAL (Masked typographic focal reveal + progressive emergence)
      gsap.fromTo(
        '.capabilities-heading-morph',
        { clipPath: 'inset(0% 0% 100% 0%)', letterSpacing: '0.08em', fontWeight: 400, y: 18 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          letterSpacing: '-0.02em',
          fontWeight: 700,
          y: 0,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#features', start: 'top 86%', end: 'top 50%', scrub: 0.9 },
        }
      )
      gsap.fromTo(
        '.capability-portal-line',
        { scaleX: 0, opacity: 0.2 },
        {
          scaleX: 1,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#features', start: 'top 84%', end: 'top 48%', scrub: 0.9 },
        }
      )
      gsap.fromTo(
        '.transition-capabilities .stagger-card',
        { clipPath: 'inset(14% 0% 0% 0% round 16px)', y: 26, opacity: 0.2 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
          y: 0,
          opacity: 1,
          stagger: 0.14,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#features .stagger-grid', start: 'top 86%', end: 'bottom 68%', scrub: 0.9 },
        }
      )

      // 5. Chapter 06 Final Brief — THE FINAL UNVEILING (Document uncovering in natural reading order)
      gsap.fromTo(
        '.transition-final',
        { clipPath: 'inset(0% 0% 82% 0% round 24px)', y: 32, opacity: 0.3 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 24px)',
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '.transition-final', start: 'top 88%', end: 'top 44%', scrub: 1.0 },
        }
      )
      gsap.fromTo(
        '.final-brief-title',
        { clipPath: 'inset(0% 0% 100% 0%)', y: 16 },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          y: 0,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#about', start: 'top 84%', end: 'top 50%', scrub: 0.9 },
        }
      )
      gsap.fromTo(
        '.final-brief-subcopy',
        { y: 14, opacity: 0.15 },
        {
          y: 0,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#about', start: 'top 80%', end: 'top 48%', scrub: 0.9 },
        }
      )
      gsap.fromTo(
        '.final-brief-cat',
        { y: 18, opacity: 0.15 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.14,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#about', start: 'top 76%', end: 'top 42%', scrub: 0.9 },
        }
      )
      gsap.fromTo(
        '.final-brief-cta',
        { y: 16, scale: 0.95, opacity: 0.2 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: { trigger: '#about', start: 'top 72%', end: 'top 40%', scrub: 0.9 },
        }
      )

      document.fonts?.ready.then(() => ScrollTrigger.refresh())
    }, rootRef)
    return () => ctx.revert()
  }, [animationsPaused])

  return (
    <main ref={rootRef} className="relative overflow-x-clip">
      {/* Continuous Scroll-Controlled 3D WebGL Stage */}
      <Suspense fallback={null}>
        <CinematicStage3D scrollProgressRef={scrollProgressRef} />
      </Suspense>

      <div className="relative z-10">
        {/* Chapter 1: Home — Full-screen Kyra Intro & Letter-by-Letter Reveal */}
        <OpeningCinematic />

        {/* Chapter 2: Explore — BeachHack Progressive Scroll Reveal */}
        <section id="explore" className="transition-explore mx-auto max-w-7xl px-5 py-16 [perspective:1200px]">
          <div id="demo" className="mb-8 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-gold">Chapter 02 • Explore</p>
            <h2 className="explore-heading-reveal mt-2 font-display text-3xl font-bold text-text-main md:text-4xl">
              See How Kyra Reads Between the Lines
            </h2>
          </div>
          <LiveAnalysis />
        </section>

        {/* Chapter 3 & 4: Brief Analysis & Results — Pinned Scroll Storytelling */}
        <div id="scroll-story">
          <ScrollStory />
        </div>

        {/* Chapter 5: Example Transformation — Fragment Convergence */}
        <section id="transform-seq" className="transition-transform mx-auto max-w-7xl px-5 py-10">
          <SignatureSequence />
        </section>

        {/* Stacked How It Works Flashcards */}
        <StackedFlashcards />

        {/* Capabilities — The Capability Portal */}
        <section id="features" className="transition-capabilities mx-auto max-w-7xl px-5 py-16">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-gold">Capabilities</p>
            <h2 className="capabilities-heading-morph mt-2 font-display text-3xl font-bold text-text-main md:text-4xl">
              Built for Real Requirements Engineering
            </h2>
            <div className="capability-portal-line mt-4 h-px w-48 origin-left bg-gradient-to-r from-[#C8A24A] via-[#C8A24A]/60 to-transparent" />
          </div>
          <div className="stagger-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <motion.div
                  key={f.title}
                  data-cursor="illustration"
                  whileHover={{ y: -5, scale: 1.015 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                  className="stagger-card card-editorial group rounded-2xl p-5"
                >
                  <div className="inline-flex rounded-xl bg-gold/15 p-2.5 text-gold transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-text-main">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{f.desc}</p>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* Chapter 06: Final Brief — The Final Unveiling */}
        <section id="about" className="transition-final mx-auto max-w-7xl px-5 py-16">
          <div className="glass-panel grid items-center gap-8 rounded-3xl border border-gold/30 p-8 md:grid-cols-12 md:p-12">
            <div className="md:col-span-8">
              <p className="text-xs font-bold uppercase tracking-wider text-gold">Chapter 06 • Final Brief</p>
              <h2 className="final-brief-title mt-2 font-display text-3xl font-bold text-text-main">
                Stop Guessing What the Client Meant.
              </h2>
              <p className="final-brief-subcopy mt-3 max-w-2xl text-base leading-relaxed text-text-muted">
                Every verified brief organises Confirmed Requirements, Unclear Information, Missing Details, and
                Clarification Questions before development begins.
              </p>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-4">
                {[
                  ['Confirmed', 'Quote-backed scope'],
                  ['Unclear', 'Needs metrics'],
                  ['Missing', 'To be confirmed'],
                  ['Questions', 'Client clarifications'],
                ].map(([label, desc]) => (
                  <div key={label} className="final-brief-cat rounded-xl border border-emerald-primary/30 bg-bg-secondary/70 p-2.5 text-xs">
                    <p className="font-bold text-emerald-accent">{label}</p>
                    <p className="mt-0.5 text-text-muted">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="final-brief-cta flex md:col-span-4 md:justify-end">
              <MagneticButton to="/app" className={ctaPrimary}>
                Start Your First Brief
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
