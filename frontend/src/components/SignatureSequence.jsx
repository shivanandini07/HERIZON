import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CheckCircle2, AlertTriangle, HelpCircle, FileText, Puzzle, ArrowRight } from 'lucide-react'
import Mascot from './Mascot'
import { useTheme } from '../context/ThemeContext'

gsap.registerPlugin(ScrollTrigger)

/**
 * BeachHack "The road to the beach" inspired 6-milestone journey:
 * 1. Raw vague project request
 * 2. Kyra analyses the message
 * 3. Confirmed requirements
 * 4. Unclear requirements
 * 5. Missing details
 * 6. Completed structured brief
 * Includes interactive "Tap to fit together" requirement fragment assembly.
 */
const MILESTONES = [
  {
    num: '01',
    title: 'Raw Vague Project Request',
    kyra: 'listening',
    msg: 'Listening closely to the unstructured client message...',
    badge: 'Milestone 01 • Input',
    summary: '“I need a modern e-commerce website ready in one month. Not sure about payments.”',
    fragment: 'Client Goal: Online Storefront',
  },
  {
    num: '02',
    title: 'Kyra Analyses the Message',
    kyra: 'thinking',
    msg: 'Checking every sentence against verbatim client quotes.',
    badge: 'Milestone 02 • Analysis',
    summary: 'Extracts claims, separates facts from subjective wording, and detects gaps.',
    fragment: 'Evidence Check: 100% Grounded',
  },
  {
    num: '03',
    title: 'Confirmed Requirements',
    kyra: 'understanding',
    msg: 'Product browsing on mobile & 1-month timeline are explicitly confirmed.',
    badge: 'Milestone 03 • Confirmed',
    summary: 'Product catalog browsing, mobile responsiveness, and 30-day delivery target.',
    fragment: 'Confirmed: Mobile Catalog + 1 Mo',
  },
  {
    num: '04',
    title: 'Unclear Requirements',
    kyra: 'confused',
    msg: '“Modern” aesthetic is subjective—flagging for client clarification.',
    badge: 'Milestone 04 • Unclear',
    summary: 'Subjective terms like “modern” are marked Unclear until measurable criteria are set.',
    fragment: 'Unclear: Visual Style Reference',
  },
  {
    num: '05',
    title: 'Missing Details',
    kyra: 'concerned',
    msg: 'Payment gateway is undecided—kept explicitly “To be confirmed”.',
    badge: 'Milestone 05 • Missing',
    summary: 'Critical decisions the client has not made yet are surfaced as targeted questions.',
    fragment: 'Missing: Payment Gateway (TBC)',
  },
  {
    num: '06',
    title: 'Completed Structured Brief',
    kyra: 'happy',
    msg: 'All fragments fitted together into a development-ready brief!',
    badge: 'Milestone 06 • Destination',
    summary: 'Verified brief ready to feed into the How It Works stack and export.',
    fragment: 'Ready Brief: Verified & Exportable',
  },
]

export default function SignatureSequence() {
  const wrapRef = useRef(null)
  const [active, setActive] = useState(0)
  const [fitted, setFitted] = useState(() => new Set([0, 1]))
  const { animationsPaused } = useTheme()

  useEffect(() => {
    if (animationsPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const el = wrapRef.current
    if (!el) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top+=84',
        end: '+=3200',
        pin: true,
        scrub: 1.2,
        onUpdate: (self) => {
          const idx = Math.min(MILESTONES.length - 1, Math.floor(self.progress * MILESTONES.length))
          setActive(idx)
        },
      })

      gsap.fromTo(
        '.road-travel-track',
        { xPercent: 4 },
        {
          xPercent: -4,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top top+=84',
            end: '+=3200',
            scrub: 1.2,
          },
        }
      )
    }, wrapRef)

    return () => ctx.revert()
  }, [animationsPaused])

  const current = MILESTONES[active]
  const allFitted = fitted.size === MILESTONES.length

  function toggleFit(idx) {
    setActive(idx)
    setFitted((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  return (
    <div className="glass-panel relative overflow-hidden rounded-3xl border border-gold/30 p-6 md:p-8" ref={wrapRef}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-primary/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-accent">
            Example Transformation • The Road to Clarity
          </span>
          <h3 className="mt-2 font-display text-2xl font-bold text-text-main md:text-3xl">
            From Raw Message to Ready Brief
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setFitted(allFitted ? new Set([0]) : new Set(MILESTONES.map((_, i) => i)))}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-surface px-4 py-2 text-xs font-bold text-gold transition hover:bg-gold/15"
        >
          <Puzzle className="h-3.5 w-3.5" />
          {allFitted ? 'Reset Fragments' : 'Tap to Fit All Together'}
        </button>
      </div>

      {/* Connected Road Track & Numbered Milestones */}
      <div className="road-travel-track relative mb-7">
        <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-primary via-emerald-accent to-gold transition-all duration-500"
            style={{ width: `${((active + 1) / MILESTONES.length) * 100}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {MILESTONES.map((m, idx) => {
            const isCurrent = idx === active
            const isFitted = fitted.has(idx)
            return (
              <button
                key={m.num}
                type="button"
                onClick={() => toggleFit(idx)}
                className={`rounded-xl border px-2.5 py-2 text-left transition-all ${
                  isCurrent
                    ? 'border-gold bg-emerald-primary/25 text-text-main shadow-sm'
                    : isFitted
                      ? 'border-emerald-primary/45 bg-surface/80 text-emerald-accent'
                      : 'border-gold/15 bg-bg-secondary/50 text-text-muted hover:border-gold/40'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                  <span>{m.num}</span>
                  <span>{isFitted ? '✓' : '+'}</span>
                </div>
                <p className="mt-0.5 truncate text-[11px] font-semibold">{m.title}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Active Milestone Stage + Kyra */}
      <div className="grid items-center gap-6 md:grid-cols-[200px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-primary/25 bg-bg-secondary/80 p-4">
          <Mascot size={110} state={current.kyra} message={current.msg} />
          <span className="mt-1 text-center font-mono text-[11px] font-bold text-gold">{current.badge}</span>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="font-display text-xl font-bold text-text-main md:text-2xl">{current.title}</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{current.summary}</p>
          </div>

          {/* Interactive "Tap to fit together" Structured Brief Assembly */}
          <div className="rounded-2xl border border-gold/25 bg-surface/75 p-4">
            <div className="mb-2.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gold">
              <span>Tap fragments to fit into the Structured Brief</span>
              <span>{fitted.size} / {MILESTONES.length} Fitted</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {MILESTONES.map((m, idx) => {
                const isFitted = fitted.has(idx)
                return (
                  <button
                    key={m.num}
                    type="button"
                    onClick={() => toggleFit(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                      isFitted
                        ? 'border-emerald-accent/60 bg-emerald-primary/20 text-text-main'
                        : 'border-dashed border-gold/35 bg-bg-secondary/40 text-text-muted hover:border-gold'
                    }`}
                  >
                    {idx === 2 ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-accent" />
                    ) : idx === 3 ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-gold" />
                    ) : idx === 4 ? (
                      <HelpCircle className="h-3.5 w-3.5 text-emerald-soft" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-gold" />
                    )}
                    <span>{m.fragment}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>Destination feeds directly into the How It Works deck below.</span>
            <a href="#how" className="inline-flex items-center gap-1 font-bold text-gold hover:underline">
              Continue to Stacked Deck <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
