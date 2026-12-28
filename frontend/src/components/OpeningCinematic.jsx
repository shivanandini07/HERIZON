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
  const [introDismissing, setIntroDismissing] = useState(false)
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
        defaults: { ease: 'power2.out' },
        onComplete: () => {
          ScrollTrigger.refresh()
        },
      })

      if (introOverlayRef.current && introActive) {
        // Exact 10.5s Luxury Brand-Reveal Sequence:
        // 0.0-1.5s: Concentrated golden flash at exact centre + volumetric expansion + fragments
        // 1.5-5.5s: Original 3D Kyra assembles at centre + slow push-in + golden energy sweep
        // 5.5-7.5s: 3D BRIEFREADY wordmark appears beneath Kyra
        // 7.5-9.5s: 3D "From Unclear to Unstoppable." tagline appears word-by-word
        // 9.5-10.5s: Final brand composition holds + ENTER BRIEFREADY button reveals
        tl.fromTo(
          '.intro-flash-core',
          { scale: 0.1, opacity: 0 },
          { scale: 1.6, opacity: 0.95, duration: 0.55, ease: 'expo.out' },
          0
        )
          .to('.intro-flash-core', { scale: 2.8, opacity: 0.28, duration: 0.95, ease: 'power2.out' }, 0.55)
          .fromTo('.intro-volumetric', { opacity: 0, scale: 0.7 }, { opacity: 0.45, scale: 1, duration: 1.3 }, 0.2)
          .fromTo(
            '.intro-kyra',
            { opacity: 0, scale: 0.88 },
            { opacity: 1, scale: 1.04, duration: 2.2, ease: 'power3.out' },
            1.5
          )
          .fromTo(
            '.intro-energy-ring',
            { scale: 0.65, opacity: 0 },
            { scale: 1.35, opacity: 0.85, duration: 0.8, ease: 'power2.out' },
            4.5
          )
          .to('.intro-energy-ring', { scale: 1.7, opacity: 0, duration: 0.7 }, 5.1)
          .to('.intro-kyra', { scale: 1.0, duration: 0.8, ease: 'power2.out' }, 4.7)
          .fromTo('.intro-wordmark', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 5.45)
          .fromTo('.intro-cta-row', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 9.8)
      }

      // Existing Homepage Hero Reveal (unchanged)
      const heroStart = 0.1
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
    if (introDismissing) return
    setIntroDismissing(true)
    try {
      sessionStorage.setItem('briefready-intro-seen', '1')
    } catch {
      // ignore
    }
    setTimeout(() => {
      setIntroActive(false)
      ScrollTrigger.refresh()
    }, 620)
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
      {/* Cinematic 3D Brand Intro: Golden Flash -> Kyra Assembly -> 3D BRIEFREADY -> 3D Tagline -> ENTER BRIEFREADY */}
      <AnimatePresence>
        {introActive && (
          <div
            ref={introOverlayRef}
            className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#0C241D] via-[#102F27] to-[#1B4338] px-4 text-center text-[#F4ECDD] transition-opacity duration-600 ${
              introDismissing ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* 0-1.5s Concentrated Central Golden Flash & Volumetric Glow */}
            <div
              aria-hidden="true"
              className="intro-flash-core pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
              style={{ background: 'radial-gradient(circle, rgba(217,182,100,0.75) 0%, rgba(200,162,74,0.28) 45%, transparent 72%)' }}
            />
            <div
              aria-hidden="true"
              className="intro-volumetric pointer-events-none absolute inset-y-0 w-[min(90vw,520px)] opacity-0"
              style={{ background: 'linear-gradient(180deg, rgba(200,162,74,0.16) 0%, rgba(62,105,91,0.08) 55%, transparent 90%)' }}
            />

            {/* Central Axis Brand Composition: 1. Kyra (Central Hero) -> 2. 3D BRIEFREADY -> 3. 3D Tagline */}
            <div className="relative z-10 flex flex-col items-center justify-center">
              <div className="intro-kyra relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  className="intro-energy-ring pointer-events-none absolute h-52 w-52 rounded-full border border-[#D9B664]/65 opacity-0 shadow-[0_0_40px_rgba(217,182,100,0.35)]"
                />
                <Kyra3D size={216} state="happy" assemble trackCursor interactive360 />
              </div>

              <div className="intro-wordmark relative -mt-2">
                <IntroWordmark3D />
              </div>

              <div className="intro-cta-row mt-4 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleSkipIntro}
                  className="rounded-full border border-[#C8A24A]/65 bg-[#102F27]/75 px-7 py-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#F4ECDD] shadow-lg transition hover:border-[#D9B664] hover:bg-[#1B4338] hover:shadow-[0_0_24px_rgba(200,162,74,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B664]"
                  style={{ fontFamily: '"Manrope", sans-serif' }}
                >
                  ENTER BRIEFREADY
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSkipIntro}
              className="absolute bottom-5 right-5 z-20 rounded-full border border-[#C8A24A]/35 px-4 py-1.5 text-xs font-semibold text-[#F4ECDD]/70 transition hover:border-[#C8A24A] hover:text-[#F4ECDD]"
            >
              Skip Intro
            </button>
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
