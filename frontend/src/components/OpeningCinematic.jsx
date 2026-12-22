import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion } from 'motion/react'
import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react'
import Mascot from './Mascot'
import MagneticButton from './MagneticButton'
import { useTheme } from '../context/ThemeContext'

gsap.registerPlugin(ScrollTrigger)

const AmbientField3D = lazy(() => import('./AmbientField3D'))

const KYRA_STATES = [
  { state: 'idle', bubble: 'Move your cursor — I’m Kyra, your requirements companion.' },
  { state: 'curious', bubble: 'Share a messy client chat and watch vagueness unfold into clarity.' },
  { state: 'analysing', bubble: 'Every Confirmed requirement is grounded in an exact quote.' },
  { state: 'happy', bubble: 'Ready whenever you are — let’s build your first brief!' },
]

const HEADLINE_WORDS = ['Every', 'great', 'project', 'starts', 'with', 'clarity.']

export default function OpeningCinematic() {
  const sectionRef = useRef(null)
  const portalRef = useRef(null)
  const paperLeftRef = useRef(null)
  const paperRightRef = useRef(null)
  const kyraWrapRef = useRef(null)
  const navigate = useNavigate()
  const { animationsPaused } = useTheme()

  const [kyraIdx, setKyraIdx] = useState(0)
  const [enteringApp, setEnteringApp] = useState(false)

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (animationsPaused || reduced) return

    const ctx = gsap.context(() => {
      // Non-blocking 8-stage choreographed Clarity Portal timeline
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

      // Stage 1 (2.0s): Luminous flowing surface gradually reveals
      tl.fromTo('.portal-surface', { opacity: 0 }, { opacity: 1, duration: 2.0, ease: 'sine.inOut' })

        // Stage 2 (2.0s): Organic Clarity Portal expands & paper-like brief layers unfold
        .fromTo(
          portalRef.current,
          { clipPath: 'circle(8% at 50% 48%)', scale: 0.9, opacity: 0.4 },
          { clipPath: 'circle(75% at 50% 50%)', scale: 1, opacity: 1, duration: 2.0, ease: 'expo.out' },
          0.35
        )
        .fromTo(
          paperLeftRef.current,
          { opacity: 0, x: 40, rotate: 6, scale: 0.92 },
          { opacity: 1, x: 0, rotate: -2, scale: 1, duration: 1.5, ease: 'expo.out' },
          1.1
        )
        .fromTo(
          paperRightRef.current,
          { opacity: 0, x: -40, rotate: -6, scale: 0.92 },
          { opacity: 1, x: 0, rotate: 2, scale: 1, duration: 1.5, ease: 'expo.out' },
          1.25
        )

        // Stage 3 (2.0s): Kyra emerges smoothly and settles
        .fromTo(
          kyraWrapRef.current,
          { opacity: 0, y: 42, scale: 0.85 },
          { opacity: 1, y: 0, scale: 1, duration: 2.0, ease: 'expo.out' },
          1.4
        )

        // Stage 5 (2.0s): Main headline reveals word-by-word using masks
        .fromTo(
          '.headline-word',
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 1.2, stagger: 0.14, ease: 'expo.out' },
          2.1
        )

        // Stage 6 (1.5s): Supporting text reveals with staggered motion
        .fromTo(
          '.opening-subcopy',
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 1.5, ease: 'power3.out' },
          2.9
        )

        // Stage 7 (1.0s): Magnetic buttons enter smoothly
        .fromTo(
          '.opening-actions',
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out' },
          3.4
        )

      // Stage 8: Scroll-controlled transition into the BriefReady experience
      gsap.to(portalRef.current, {
        scale: 0.94,
        y: -48,
        borderRadius: '48px',
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      })

      gsap.to(paperLeftRef.current, {
        x: -52,
        rotate: -6,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      })

      gsap.to(paperRightRef.current, {
        x: 52,
        rotate: 6,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      })
    }, sectionRef)

    return () => ctx.revert()
  }, [animationsPaused])

  function handleEnterApp() {
    if (animationsPaused) {
      navigate('/app')
      return
    }
    setEnteringApp(true)
    setTimeout(() => navigate('/app'), 420)
  }

  const currentKyra = KYRA_STATES[kyraIdx]

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[94vh] flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-10"
    >
      {/* Stage 1: Flowing Organic Luminous Surface */}
      <div className="portal-surface pointer-events-none absolute inset-0">
        <Suspense fallback={null}>
          <AmbientField3D />
        </Suspense>
      </div>

      {/* Liquid Portal Exit Transition */}
      {enteringApp && (
        <motion.div
          initial={{ scale: 0.2, opacity: 0.5 }}
          animate={{ scale: 18, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed left-1/2 top-1/2 z-50 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg-secondary"
        />
      )}

      {/* Stage 2: Organic Expanding Clarity Portal */}
      <div
        ref={portalRef}
        className="glass-panel relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center rounded-[44px] border-gold/30 px-6 py-12 text-center shadow-2xl md:px-14 md:py-14"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-bg/50 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
          <Sparkles className="h-3.5 w-3.5" />
          Clarity Portal • BriefReady
        </span>

        {/* Stage 3 & 4: Kyra + Unfolding Paper Layers */}
        <div className="relative mt-7 flex w-full items-center justify-center gap-6">
          <div
            ref={paperLeftRef}
            className="glass-panel hidden max-w-[205px] rounded-2xl border-gold/30 p-4 text-left md:block"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-gold">Unfolding Input</span>
            <p className="mt-1 font-mono text-xs text-text-main">“Make it modern & fast”</p>
            <div className="mt-2 h-px w-full bg-gold/25" />
            <p className="mt-2 text-[11px] text-text-muted">Flagged as Unclear until metrics are set</p>
          </div>

          <div
            ref={kyraWrapRef}
            data-cursor="illustration"
            onClick={() => setKyraIdx((i) => (i + 1) % KYRA_STATES.length)}
            title="Click Kyra to interact"
            className="flex cursor-pointer flex-col items-center"
          >
            <Mascot
              size={162}
              state={enteringApp ? 'celebrating' : currentKyra.state}
              message={currentKyra.bubble}
            />
            <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-gold/85">
              Click Kyra • {currentKyra.state}
            </span>
          </div>

          <div
            ref={paperRightRef}
            className="glass-panel hidden max-w-[205px] rounded-2xl border-emerald-soft/35 p-4 text-left md:block"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-accent">Structured Brief</span>
            <p className="mt-1 font-mono text-xs text-text-main">“Ready within one month”</p>
            <div className="mt-2 h-px w-full bg-emerald-soft/25" />
            <p className="mt-2 text-[11px] text-text-muted">Confirmed & linked to verbatim quote</p>
          </div>
        </div>

        {/* Stage 5: Masked Word-by-Word Headline */}
        <h1 className="mt-7 max-w-4xl font-display text-4xl font-bold leading-[1.06] tracking-tight text-text-main sm:text-5xl lg:text-[4rem]">
          {HEADLINE_WORDS.map((word, idx) => (
            <span key={idx} className="mr-[0.26em] inline-block overflow-hidden align-bottom">
              <span
                className={`headline-word inline-block ${word.includes('clarity') ? 'text-gold' : ''}`}
              >
                {word}
              </span>
            </span>
          ))}
        </h1>

        {/* Stage 6: Supporting Message */}
        <p className="opening-subcopy mt-4 max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">
          Meet Kyra. Your intelligent companion for transforming ideas into development-ready requirements.
        </p>

        {/* Stage 7: Magnetic Actions */}
        <div className="opening-actions mt-8 flex flex-wrap items-center justify-center gap-4">
          <MagneticButton
            onClick={handleEnterApp}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-primary px-7 py-3.5 text-sm font-bold text-bg shadow-lg transition-all hover:opacity-95"
          >
            Enter BriefReady
            <ArrowRight className="h-4 w-4" />
          </MagneticButton>

          <MagneticButton
            href="#scroll-story"
            className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-surface/80 px-6 py-3 text-sm font-semibold text-text-main transition-all hover:border-gold"
          >
            Watch How Kyra Works
            <ArrowDown className="h-4 w-4 text-gold" />
          </MagneticButton>
        </div>
      </div>
    </section>
  )
}
