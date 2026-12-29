import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import Kyra3D from './Kyra3D'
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
  const introVideoRef = useRef(null)
  const introDismissTimerRef = useRef(null)
  const introDismissStartedRef = useRef(false)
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
    if (!introActive) return undefined

    const header = document.querySelector('header')
    const overlay = introOverlayRef.current
    if (!header || !overlay) return undefined

    const updateIntroOffset = () => {
      overlay.style.top = `${header.getBoundingClientRect().bottom}px`
    }

    updateIntroOffset()
    const resizeObserver = new ResizeObserver(updateIntroOffset)
    resizeObserver.observe(header)
    window.addEventListener('resize', updateIntroOffset)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateIntroOffset)
    }
  }, [introActive])

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (animationsPaused || reduced) {
      return
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        onComplete: () => {
          ScrollTrigger.refresh()
        },
      })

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

    return () => {
      ctx.revert()
      if (introDismissTimerRef.current) {
        clearTimeout(introDismissTimerRef.current)
      }
    }
  }, [animationsPaused])

  function dismissIntro() {
    if (introDismissStartedRef.current) return
    introDismissStartedRef.current = true
    introVideoRef.current?.pause()
    setIntroDismissing(true)
    try {
      sessionStorage.setItem('briefready-intro-seen', '1')
    } catch {
      // ignore
    }
    introDismissTimerRef.current = setTimeout(() => {
      setIntroActive(false)
      ScrollTrigger.refresh()
    }, 620)
  }

  function handleIntroCanPlay() {
    const video = introVideoRef.current
    if (!video) return
    video.play().catch(() => {
      video.pause()
    })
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
      {/* Exact uploaded BriefReady introduction video */}
      <AnimatePresence>
        {introActive && (
          <div
            ref={introOverlayRef}
            style={{ top: '65px' }}
            className={`fixed inset-x-0 bottom-0 z-50 overflow-hidden bg-[#102F27] text-center transition-opacity duration-600 ${
              introDismissing ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <video
              ref={introVideoRef}
              src="/BriefReady Intro.mp4"
              autoPlay
              muted
              playsInline
              controls={false}
              preload="auto"
              aria-label="BriefReady introduction"
              className="absolute inset-0 h-full w-full object-contain"
              onCanPlay={handleIntroCanPlay}
              onEnded={dismissIntro}
              onError={dismissIntro}
            />
            <button
              type="button"
              onClick={dismissIntro}
              className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-10 inline-flex -translate-x-1/2 items-center justify-center rounded-full border border-[#C8A24A]/70 bg-[#102F27]/70 px-5 py-2 text-xs font-semibold tracking-[0.08em] text-[#F2EBDD] transition duration-300 hover:-translate-y-0.5 hover:border-[#D9B664] hover:bg-[#185844]/80 hover:text-[#D9B664] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B664]"
            >
              Skip Intro →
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
