import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import Kyra3D from './Kyra3D'
import IntroWordmark3D from './IntroWordmark3D'
import MagneticButton from './MagneticButton'
import { useTheme } from '../context/ThemeContext'

gsap.registerPlugin(ScrollTrigger)

const BRAND_LETTERS = ['B', 'R', 'I', 'E', 'F', 'R', 'E', 'A', 'D', 'Y']

const KYRA_STATES = [
  { state: 'happy', bubble: 'Hi, I’m Kyra. Welcome to BriefReady — let’s bring clarity to your next project.' },
  { state: 'curious', bubble: 'Share a messy client chat and watch vagueness unfold into clarity.' },
  { state: 'analysing', bubble: 'Every Confirmed requirement is grounded in an exact quote.' },
  { state: 'guiding', bubble: 'Scroll down to explore the journey, or click Enter BriefReady.' },
]

export default function OpeningCinematic() {
  const sectionRef = useRef(null)
  const introOverlayRef = useRef(null)
  const portalRef = useRef(null)
  const kyraWrapRef = useRef(null)
  const paperLeftRef = useRef(null)
  const paperRightRef = useRef(null)
  const navigate = useNavigate()
  const { animationsPaused } = useTheme()

  const [kyraIdx, setKyraIdx] = useState(0)
  const [enteringApp, setEnteringApp] = useState(false)
  const [introActive, setIntroActive] = useState(() => {
    try {
      return !sessionStorage.getItem('briefready-intro-seen')
    } catch {
      return true
    }
  })

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (animationsPaused || reduced) {
      setIntroActive(false)
      return
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'expo.out' },
        onComplete: () => {
          setIntroActive(false)
          try {
            sessionStorage.setItem('briefready-intro-seen', '1')
          } catch {
            // ignore
          }
          ScrollTrigger.refresh()
        },
      })

      if (introOverlayRef.current && introActive) {
        // Deliberate 6-Stage Master Timeline:
        // 1. Atmosphere (0.0s): forest-green volumetric light & depth
        // 2. Kyra Emergence (0.5s): original 360° 3D Kyra reveals & settles
        // 3. Brand Transformation (2.0s): golden light flows into 3D extruded BriefReady
        // 4. Text Reveal (3.6s -> 4.35s): headline, then supporting description separately
        // 5. Final Composition (5.05s): CTA reveals last
        // 6. Exit Handover (6.5s): smooth transition to unchanged homepage
        tl.fromTo('.intro-awakening-glow', { opacity: 0.15, scale: 0.85 }, { opacity: 0.65, scale: 1.08, duration: 1.6, ease: 'power2.out' }, 0)
          .fromTo('.intro-volumetric', { opacity: 0, scaleY: 0.8 }, { opacity: 0.45, scaleY: 1, duration: 1.8, ease: 'power2.out' }, 0.1)
          .fromTo('.intro-kyra', { opacity: 0, scale: 0.88, y: 24 }, { opacity: 1, scale: 1, y: 0, duration: 1.5, ease: 'power3.out' }, 0.5)
          .fromTo('.intro-light-bridge', { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 0.85, duration: 1.0, ease: 'power2.out' }, 1.8)
          .fromTo('.intro-wordmark', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 2.15)
          .fromTo('.intro-headline', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.0, ease: 'power2.out' }, 3.6)
          .fromTo('.intro-subcopy', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 4.35)
          .fromTo('.intro-cta-row', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.85, ease: 'power2.out' }, 5.05)
          .to(
            introOverlayRef.current,
            {
              opacity: 0,
              pointerEvents: 'none',
              duration: 1.1,
              ease: 'power2.inOut',
            },
            6.5
          )
      }

      // Stage 3: Coordinated Hero Reveal (Kyra -> Headline weight/scale -> Subcopy -> CTA)
      const heroStart = introOverlayRef.current && introActive ? 6.8 : 0.1
      tl.fromTo(
        portalRef.current,
        { scale: 0.96, opacity: 0.4 },
        { scale: 1, opacity: 1, duration: 1.2 },
        heroStart
      )
        .fromTo(
          kyraWrapRef.current,
          { opacity: 0, y: 24, scale: 0.9 },
          { opacity: 1, y: 0, scale: 1, duration: 1.1 },
          heroStart + 0.1
        )
        .fromTo(
          '.brand-letter',
          { yPercent: 100, opacity: 0, fontWeight: 300 },
          { yPercent: 0, opacity: 1, fontWeight: 700, duration: 0.85, stagger: 0.04 },
          heroStart + 0.2
        )
        .fromTo(
          paperLeftRef.current,
          { opacity: 0, x: 40, rotate: 4 },
          { opacity: 1, x: 0, rotate: -2, duration: 1.0 },
          heroStart + 0.35
        )
        .fromTo(
          paperRightRef.current,
          { opacity: 0, x: -40, rotate: -4 },
          { opacity: 1, x: 0, rotate: 2, duration: 1.0 },
          heroStart + 0.42
        )
        .fromTo(
          '.opening-headline',
          { opacity: 0, y: 26, scale: 0.96, fontWeight: 500 },
          { opacity: 1, y: 0, scale: 1, fontWeight: 700, duration: 1.0 },
          heroStart + 0.55
        )
        .fromTo(
          '.opening-subcopy',
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.85 },
          heroStart + 0.78
        )
        .fromTo(
          '.opening-actions',
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.8 },
          heroStart + 0.95
        )

      // Stage 4: Home -> Explore (Casa di Solare oversized letterform + golden portal sweep, reversible)
      gsap.to('.hero-letter-mask', {
        scale: 2.6,
        xPercent: -22,
        opacity: 0.08,
        letterSpacing: '0.68em',
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.0,
        },
      })

      gsap.fromTo(
        '.hero-gold-portal',
        { scale: 0.85, opacity: 0.25 },
        {
          scale: 2.2,
          opacity: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 1.0,
          },
        }
      )

      gsap.to(portalRef.current, {
        scale: 0.94,
        y: -44,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      })

      gsap.to(paperLeftRef.current, {
        x: -64,
        rotate: -7,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.8,
        },
      })

      gsap.to(paperRightRef.current, {
        x: 64,
        rotate: 7,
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

  function handleSkipIntro() {
    setIntroActive(false)
    try {
      sessionStorage.setItem('briefready-intro-seen', '1')
    } catch {
      // ignore
    }
  }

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
      className="relative flex min-h-screen flex-col items-center justify-center overflow-x-clip px-5 pb-14 pt-8"
    >
      {/* 6-Stage Cinematic 3D Intro Overlay — unmounts cleanly on completion/skip */}
      <AnimatePresence>
        {introActive && (
          <div
            ref={introOverlayRef}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0E2821] via-[#102F27] to-[#1B4338] px-5 text-center text-[#F4ECDD]"
          >
            <div
              aria-hidden="true"
              className="intro-awakening-glow pointer-events-none absolute h-[520px] w-[520px] rounded-full opacity-35 blur-3xl"
              style={{ background: 'radial-gradient(circle, rgba(200,162,74,0.38) 0%, rgba(62,105,91,0.35) 55%, transparent 78%)' }}
            />
            <div
              aria-hidden="true"
              className="intro-volumetric pointer-events-none absolute inset-y-0 w-[min(90vw,540px)] origin-top opacity-0"
              style={{ background: 'linear-gradient(180deg, rgba(200,162,74,0.16) 0%, rgba(62,105,91,0.08) 55%, transparent 90%)' }}
            />

            <div className="intro-kyra relative z-10">
              <Kyra3D size={216} state="happy" assemble trackCursor interactive360 />
            </div>

            <div
              aria-hidden="true"
              className="intro-light-bridge relative z-10 my-1 h-8 w-px origin-top bg-gradient-to-b from-[#D9B664] via-[#C8A24A]/70 to-transparent"
            />

            <div className="intro-wordmark relative z-10">
              <IntroWordmark3D />
            </div>

            <p
              className="intro-headline relative z-10 mt-2 max-w-xl text-xl font-semibold tracking-tight text-[#F4ECDD] sm:text-2xl"
              style={{ fontFamily: '"Manrope", sans-serif' }}
            >
              From vague ideas to clear direction.
            </p>
            <p
              className="intro-subcopy relative z-10 mt-2 max-w-md text-sm text-[#D8D0C0]"
              style={{ fontFamily: '"Manrope", sans-serif' }}
            >
              Meet Kyra — transforming unstructured client requests into verified, development-ready briefs.
            </p>

            <div className="intro-cta-row relative z-10 mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleSkipIntro}
                className="rounded-full bg-[#C8A24A] px-6 py-2.5 text-xs font-bold text-[#102F27] shadow-lg transition hover:bg-[#D9B664]"
                style={{ fontFamily: '"Manrope", sans-serif' }}
              >
                Enter BriefReady
              </button>
              <button
                type="button"
                onClick={handleSkipIntro}
                className="rounded-full border border-[#C8A24A]/50 px-5 py-2.5 text-xs font-semibold text-[#F4ECDD]/85 transition hover:border-[#C8A24A] hover:text-[#F4ECDD]"
                style={{ fontFamily: '"Manrope", sans-serif' }}
              >
                Skip Intro
              </button>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Liquid Portal Exit Transition */}
      {enteringApp && (
        <motion.div
          initial={{ scale: 0.2, opacity: 0.5 }}
          animate={{ scale: 18, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed left-1/2 top-1/2 z-50 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg-secondary"
        />
      )}

      <div
        ref={portalRef}
        className="glass-panel relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center rounded-[44px] border-gold/35 px-6 py-10 text-center shadow-2xl md:px-14 md:py-12"
      >
        {/* Subtle Casa di Solare gold portal ring for scroll handoff into Explore */}
        <div
          aria-hidden="true"
          className="hero-gold-portal pointer-events-none absolute -inset-4 rounded-[52px] border border-[#C8A24A]/25"
        />
        <div
          className="hero-letter-mask flex flex-wrap items-center justify-center gap-1.5 font-display text-xs font-bold tracking-[0.28em] text-gold sm:text-sm"
          style={{ perspective: 600 }}
          aria-label="BRIEFREADY"
        >
          {BRAND_LETTERS.map((ch, idx) => (
            <span key={idx} className="inline-block overflow-hidden">
              <span className="brand-letter inline-block">{ch}</span>
            </span>
          ))}
        </div>

        <div className="relative mt-6 flex w-full items-center justify-center gap-6">
          <div
            ref={paperLeftRef}
            className="glass-panel hidden max-w-[205px] rounded-2xl border-gold/30 p-4 text-left md:block"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-gold">Unfolding Input</span>
            <p className="mt-1 font-mono text-xs text-text-main">“Make it modern & fast”</p>
            <div className="mt-2 h-px w-full bg-gold/25" />
            <p className="mt-2 text-xs text-text-muted">Flagged as Unclear until metrics are set</p>
          </div>

          <div
            ref={kyraWrapRef}
            data-cursor="illustration"
            onClick={() => setKyraIdx((i) => (i + 1) % KYRA_STATES.length)}
            title="Click Kyra to interact"
            className="flex cursor-pointer flex-col items-center"
          >
            <Kyra3D
              size={188}
              state={enteringApp ? 'celebrating' : currentKyra.state}
              message={currentKyra.bubble}
            />
            <span className="mt-1 font-mono text-xs uppercase tracking-widest text-gold">
              Click 3D Kyra • {currentKyra.state}
            </span>
          </div>

          <div
            ref={paperRightRef}
            className="glass-panel hidden max-w-[205px] rounded-2xl border-emerald-soft/35 p-4 text-left md:block"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-accent">Structured Brief</span>
            <p className="mt-1 font-mono text-xs text-text-main">“Ready within one month”</p>
            <div className="mt-2 h-px w-full bg-emerald-soft/25" />
            <p className="mt-2 text-xs text-text-muted">Confirmed & linked to verbatim quote</p>
          </div>
        </div>

        <h1 className="opening-headline mt-6 max-w-4xl font-display text-4xl font-bold leading-[1.06] tracking-tight text-text-main sm:text-5xl lg:text-[3.85rem]">
          Every great project starts with <span className="text-gold">clarity.</span>
        </h1>

        <p className="opening-subcopy mt-4 max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">
          Meet Kyra. Your intelligent companion for transforming ideas into development-ready requirements.
        </p>

        <div className="opening-actions mt-8 flex flex-wrap items-center justify-center gap-4">
          <MagneticButton
            onClick={handleEnterApp}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-primary px-7 py-3.5 text-sm font-bold text-bg shadow-lg transition-all hover:opacity-95"
          >
            Enter BriefReady
            <ArrowRight className="h-4 w-4" />
          </MagneticButton>

          <MagneticButton
            href="#explore"
            className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-surface/80 px-6 py-3 text-sm font-semibold text-text-main transition-all hover:border-gold"
          >
            Begin the Journey
            <ArrowDown className="h-4 w-4 text-gold" />
          </MagneticButton>
        </div>
      </div>
    </section>
  )
}
