import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useSound } from '../context/SoundContext'

gsap.registerPlugin(ScrollTrigger)

const CARDS = [
  {
    num: '01',
    tag: 'Capture',
    title: 'Paste, Speak, or Upload',
    desc: 'Drop in raw client chats, emails, wireframes, or English voice notes. BriefReady accepts unstructured reality without rigid forms.',
    highlight: 'Text · Image Specs · Voice Notes',
  },
  {
    num: '02',
    tag: 'Ground',
    title: 'AI Evidence Analysis',
    desc: 'Kyra extracts every requirement and verifies each claim against exact verbatim quotes—zero silent assumptions.',
    highlight: 'Confirmed · Unclear · Missing',
  },
  {
    num: '03',
    tag: 'Clarify',
    title: 'Targeted Client Questions',
    desc: 'Prioritized questions link directly to vague or missing decisions. Answer one and watch the Project Completeness Meter climb live.',
    highlight: 'Instant Completeness Recalculation',
  },
  {
    num: '04',
    tag: 'Deliver',
    title: 'Refine & Export Brief',
    desc: 'Edit sections inline, keep full version history, and export a polished PDF, DOCX, Markdown, or JSON brief.',
    highlight: 'PDF · DOCX · Markdown · JSON',
  },
]

export default function StackedFlashcards() {
  const wrapRef = useRef(null)
  const [active, setActive] = useState(0)
  const { animationsPaused } = useTheme()
  const { playChime } = useSound()

  useEffect(() => {
    if (animationsPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const el = wrapRef.current
    if (!el) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top+=90',
        end: '+=1500',
        pin: true,
        scrub: 0.6,
        onUpdate: (self) => {
          const next = Math.min(CARDS.length - 1, Math.floor(self.progress * CARDS.length))
          setActive(next)
        },
      })
    }, wrapRef)

    return () => ctx.revert()
  }, [animationsPaused])

  const selectCard = (idx) => {
    setActive(idx)
    playChime(480 + idx * 70, 0.18)
  }

  return (
    <section ref={wrapRef} id="how" className="mx-auto max-w-7xl px-5 py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold">How It Works • Stacked Deck</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-text-main md:text-4xl">
            From Raw Message to Ready Brief
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous card"
            onClick={() => selectCard(Math.max(0, active - 1))}
            disabled={active === 0}
            className="rounded-full border border-emerald-primary/35 bg-surface/80 p-2 text-text-main transition hover:border-gold disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-xs font-bold text-gold">
            0{active + 1} / 0{CARDS.length}
          </span>
          <button
            type="button"
            aria-label="Next card"
            onClick={() => selectCard(Math.min(CARDS.length - 1, active + 1))}
            disabled={active === CARDS.length - 1}
            className="rounded-full border border-emerald-primary/35 bg-surface/80 p-2 text-text-main transition hover:border-gold disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3D Perspective Stacked Flashcards */}
      <div className="relative mx-auto h-[330px] max-w-4xl [perspective:1400px] sm:h-[300px]">
        {CARDS.map((card, idx) => {
          const offset = idx - active
          const isPast = offset < 0
          const scale = isPast ? 1.05 : Math.max(0.84, 1 - offset * 0.055)
          const translateY = isPast ? -48 : offset * 18
          const rotateX = isPast ? 10 : offset * -2.5
          const opacity = isPast ? 0 : Math.max(0.25, 1 - offset * 0.24)
          const zIndex = CARDS.length - Math.abs(offset)

          return (
            <article
              key={card.num}
              onClick={() => selectCard(idx)}
              style={{
                zIndex,
                opacity,
                transform: `translate3d(0, ${translateY}px, ${-Math.max(0, offset) * 40}px) scale(${scale}) rotateX(${rotateX}deg)`,
                pointerEvents: isPast ? 'none' : 'auto',
              }}
              className={`absolute inset-x-0 top-0 cursor-pointer rounded-3xl border bg-[#1B4338]/95 p-6 text-[#F4ECDD] backdrop-blur-md transition-all duration-500 ease-out md:p-9 ${
                offset === 0 ? 'border-[#C8A24A]/70 shadow-[0_24px_60px_rgba(16,47,39,0.55)]' : 'border-[#3E695B]/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-display text-4xl font-bold text-gold">{card.num}</span>
                <span className="rounded-full border border-emerald-primary/40 bg-emerald-primary/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-accent">
                  {card.tag}
                </span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-text-main md:text-3xl">{card.title}</h3>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-text-muted md:text-base">{card.desc}</p>
              <div className="mt-5 inline-flex items-center rounded-full border border-gold/30 bg-bg-secondary/70 px-3.5 py-1 font-mono text-xs font-semibold text-gold">
                {card.highlight}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
