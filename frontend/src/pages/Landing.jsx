import { useEffect, useRef, useState } from 'react'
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
import Demo from '../components/Demo'
import OpeningCinematic from '../components/OpeningCinematic'
import ScrollStory from '../components/ScrollStory'
import SignatureSequence from '../components/SignatureSequence'
import MagneticButton from '../components/MagneticButton'
import { ctaPrimary } from '../layouts/Site'
import { useTheme } from '../context/ThemeContext'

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
  const { animationsPaused } = useTheme()
  const [hoveredStep, setHoveredStep] = useState(null)

  useEffect(() => {
    if (animationsPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal-section').forEach((section) => {
        gsap.from(section, {
          y: 36,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true,
          },
        })
      })

      gsap.utils.toArray('[data-parallax]').forEach((el) => {
        const speed = Number(el.getAttribute('data-parallax') || 24)
        gsap.to(el, {
          y: -speed,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        })
      })
      gsap.utils.toArray('.stagger-grid').forEach((grid) => {
        const cards = grid.querySelectorAll('.stagger-card')
        if (!cards.length) return
        gsap.from(cards, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: grid,
            start: 'top 84%',
            once: true,
          },
        })
      })
    }, rootRef)
    return () => ctx.revert()
  }, [animationsPaused])

  return (
    <main ref={rootRef} className="overflow-hidden">
      {/* Casa di Solare-inspired Opening Experience with Kyra */}
      <OpeningCinematic />

      {/* Pinned GSAP Scroll Storytelling */}
      <div id="scroll-story" className="relative z-10">
        <ScrollStory />
      </div>

      {/* Signature Visual Sequence */}
      <div className="mx-auto mt-10 max-w-7xl px-5" data-parallax="14">
        <SignatureSequence />
      </div>

      {/* Interactive Demo */}
      <section id="demo" className="reveal-section mx-auto max-w-7xl px-5 py-16">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-gold">Interactive Demo</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-text-main md:text-4xl">
            See How Kyra Reads Between the Lines
          </h2>
        </div>
        <Demo />
      </section>

      {/* How It Works — with Hover-Revealed Illustrations */}
      <section id="how" className="reveal-section mx-auto max-w-7xl px-5 py-16">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-gold">End-to-End Workflow</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-text-main md:text-4xl">
            From Raw Message to Ready Brief
          </h2>
        </div>
        <div className="stagger-grid grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((st, idx) => (
            <motion.div
              key={st.num}
              data-cursor="illustration"
              whileHover={{ y: -5, scale: 1.015 }}
              transition={{ type: 'spring', stiffness: 280, damping: 22 }}
              onMouseEnter={() => setHoveredStep(idx)}
              onMouseLeave={() => setHoveredStep(null)}
              className="stagger-card card-editorial group relative overflow-hidden rounded-2xl p-6"
            >
              <div className="flex items-start justify-between">
                <span className="font-display text-3xl font-bold text-gold">{st.num}</span>
                <motion.div
                  initial={false}
                  animate={{
                    opacity: hoveredStep === idx ? 1 : 0.45,
                    scale: hoveredStep === idx ? 1.08 : 0.96,
                    y: hoveredStep === idx ? -2 : 0,
                  }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                >
                  {st.svg}
                </motion.div>
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-text-main">{st.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{st.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="reveal-section mx-auto max-w-7xl px-5 py-16">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-gold">Capabilities</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-text-main md:text-4xl">
            Built for Real Requirements Engineering
          </h2>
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

      {/* About & CTA */}
      <section id="about" className="reveal-section mx-auto max-w-7xl px-5 py-16">
        <div className="glass-panel grid items-center gap-8 rounded-3xl p-8 md:grid-cols-12 md:p-12">
          <div className="md:col-span-8">
            <p className="text-xs font-bold uppercase tracking-wider text-gold">Who BriefReady Is For</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-text-main">
              Stop Guessing What the Client Meant.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-text-muted">
              Designed for freelancers, software developers, UI/UX designers, startup founders, agencies, project
              managers, and student teams who receive unstructured requests and want alignment before writing code.
            </p>
          </div>
          <div className="flex md:col-span-4 md:justify-end">
            <MagneticButton to="/app" className={ctaPrimary}>
              Start Your First Brief
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
          </div>
        </div>
      </section>
    </main>
  )
}
