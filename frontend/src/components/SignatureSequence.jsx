import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CheckCircle2, AlertTriangle, HelpCircle, FileText, Puzzle, ArrowRight } from 'lucide-react'
import Mascot from './Mascot'
import { useTheme } from '../context/ThemeContext'

gsap.registerPlugin(ScrollTrigger)

const STAGES = [
  {
    id: 'raw',
    step: '01',
    label: 'Raw Message',
    kyra: 'listening',
    msg: '“I need a modern e-commerce website ready in one month. Not sure about payments.”',
    detail: 'An unstructured client message arrives with hidden gaps and subjective terms.',
  },
  {
    id: 'analyse',
    step: '02',
    label: 'Kyra Analysis',
    kyra: 'thinking',
    msg: 'Examining every phrase against verbatim client quotes...',
    detail: 'Kyra separates explicit facts from vague adjectives and missing decisions.',
  },
  {
    id: 'confirmed',
    step: '03',
    label: 'Confirmed',
    kyra: 'understanding',
    msg: 'Product browsing, mobile access & 1-month timeline are confirmed.',
    detail: 'Verified requirements lock into the structured scope with exact quote evidence.',
  },
  {
    id: 'unclear',
    step: '04',
    label: 'Unclear',
    kyra: 'confused',
    msg: '“Modern” aesthetic is subjective — flagging for measurable criteria.',
    detail: 'Ambiguous wording is isolated visually instead of being silently guessed.',
  },
  {
    id: 'missing',
    step: '05',
    label: 'Missing Details',
    kyra: 'concerned',
    msg: 'Payment gateway is undecided — marked To Be Confirmed.',
    detail: 'Open decisions generate targeted clarification questions for the client.',
  },
  {
    id: 'brief',
    step: '06',
    label: 'Ready Brief',
    kyra: 'proud',
    msg: 'All requirements converged into a development-ready brief!',
    detail: 'Confirmed scope, flagged risks, and clarifications unite into one verified document.',
  },
]

const FRAGMENTS = [
  { id: 'confirmed', label: 'Mobile Product Catalog + 1 Mo', kind: 'Confirmed', icon: CheckCircle2 },
  { id: 'unclear', label: '“Modern” Visual Criteria', kind: 'Unclear', icon: AlertTriangle },
  { id: 'missing', label: 'Payment Gateway (TBC)', kind: 'Missing', icon: HelpCircle },
  { id: 'brief', label: 'Verified Structured Brief', kind: 'Ready', icon: FileText },
]

export default function SignatureSequence() {
  const wrapRef = useRef(null)
  const pathRef = useRef(null)
  const [stageIdx, setStageIdx] = useState(0)
  const [fitted, setFitted] = useState(() => new Set(['confirmed']))
  const { animationsPaused } = useTheme()

  useEffect(() => {
    if (animationsPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const el = wrapRef.current
    if (!el) return

    const ctx = gsap.context(() => {
      const path = pathRef.current
      const pathLen = path ? path.getTotalLength() : 600
      if (path) {
        gsap.set(path, { strokeDasharray: pathLen, strokeDashoffset: pathLen })
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: 'top top+=82',
          end: '+=4200',
          pin: true,
          scrub: 1.2,
          onUpdate: (self) => {
            const idx = Math.min(STAGES.length - 1, Math.floor(self.progress * STAGES.length))
            setStageIdx(idx)
          },
        },
      })

      // Continuous spatial camera + golden clarity path + progressive object transformation
      if (path) {
        tl.to(path, { strokeDashoffset: 0, duration: 6, ease: 'none' }, 0)
      }

      // Stage 1 -> 2: Raw message enters, shifts left as Kyra focuses
      tl.fromTo('.road-raw-quote', { scale: 1.04, y: 14, opacity: 0.9 }, { scale: 0.94, y: -6, duration: 1.2 }, 0)
        // Stage 3: Confirmed node emerges & locks in
        .fromTo('.road-node-confirmed', { x: -40, y: 24, scale: 0.82, opacity: 0.15 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.1 }, 1.6)
        // Stage 4: Unclear node separates with distinct visual contrast
        .fromTo('.road-node-unclear', { x: -24, y: 30, scale: 0.82, opacity: 0.15 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.1 }, 2.7)
        // Stage 5: Missing node surfaces
        .fromTo('.road-node-missing', { x: -16, y: 34, scale: 0.82, opacity: 0.15 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: 1.1 }, 3.8)
        // Stage 6: Destination Structured Brief converges & settles
        .fromTo('.road-brief-dest', { scale: 0.88, y: 36, opacity: 0.25 }, { scale: 1, y: 0, opacity: 1, duration: 1.4, ease: 'power2.out' }, 4.7)
    }, wrapRef)

    return () => ctx.revert()
  }, [animationsPaused])

  const current = STAGES[stageIdx]
  const allFitted = fitted.size === FRAGMENTS.length

  const toggleFit = (id) => {
    setFitted((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div
      ref={wrapRef}
      className="glass-panel relative overflow-hidden rounded-3xl border border-gold/35 p-6 md:p-10"
    >
      {/* Header + Live Journey Progress */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
            Example Transformation • The Road to Clarity
          </p>
          <h3 className="mt-1.5 font-display text-2xl font-bold text-text-main md:text-4xl">
            From Raw Message to Ready Brief
          </h3>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs font-bold text-gold">
          <span>STAGE {current.step} / 06</span>
          <span className="rounded-full border border-gold/35 bg-surface px-3 py-1 text-emerald-accent">
            {current.label}
          </span>
        </div>
      </div>

      {/* Continuous Golden Clarity Path */}
      <div className="relative mb-6">
        <svg viewBox="0 0 1000 56" className="h-10 w-full overflow-visible" aria-hidden="true">
          <path
            d="M 20 28 C 210 6, 320 50, 500 28 C 680 6, 790 50, 980 28"
            fill="none"
            stroke="rgba(200,162,74,0.18)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            ref={pathRef}
            d="M 20 28 C 210 6, 320 50, 500 28 C 680 6, 790 50, 980 28"
            fill="none"
            stroke="#C8A24A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
        <div className="mt-1 flex justify-between text-[11px] font-semibold text-text-muted">
          {STAGES.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStageIdx(idx)}
              className={`transition-colors ${idx <= stageIdx ? 'text-gold' : 'text-text-muted/60 hover:text-text-main'}`}
            >
              {st.step}
            </button>
          ))}
        </div>
      </div>

      {/* Connected Spatial Transformation Canvas */}
      <div className="grid items-center gap-6 lg:grid-cols-12">
        {/* Left: Raw Message -> Kyra Analysis Anchor */}
        <div className="space-y-4 lg:col-span-5">
          <div className="road-raw-quote rounded-2xl border border-gold/25 bg-surface/80 p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gold">01 • Raw Client Message</span>
            <p className="mt-1.5 font-display text-sm leading-relaxed text-text-main md:text-base">
              “I need a <span className="evidence-highlight">modern</span> e-commerce website. Customers should{' '}
              <span className="evidence-highlight">browse products on mobile</span> within{' '}
              <span className="evidence-highlight">one month</span>. Not sure about payments.”
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-emerald-primary/35 bg-bg-secondary/80 p-4">
            <Mascot size={92} state={current.kyra} />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11px] font-bold uppercase text-gold">{current.label}</p>
              <p className="mt-1 text-xs font-semibold leading-snug text-text-main">{current.msg}</p>
              <p className="mt-1 text-[11px] text-text-muted">{current.detail}</p>
            </div>
          </div>
        </div>

        {/* Center-Right: Emerging Requirement Nodes -> Converged Ready Brief */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="road-node-confirmed rounded-2xl border border-emerald-accent/45 bg-emerald-primary/15 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-accent">
                <CheckCircle2 className="h-4 w-4" /> 03 • Confirmed
              </div>
              <p className="mt-1.5 text-xs font-semibold text-text-main">Mobile catalog & 1-month target</p>
              <p className="mt-1 text-[11px] text-text-muted">Backed by exact quotes.</p>
            </div>

            <div className="road-node-unclear rounded-2xl border border-dashed border-gold/55 bg-gold/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-gold">
                <AlertTriangle className="h-4 w-4" /> 04 • Unclear
              </div>
              <p className="mt-1.5 text-xs font-semibold text-text-main">“Modern” visual style</p>
              <p className="mt-1 text-[11px] text-text-muted">Needs measurable criteria.</p>
            </div>

            <div className="road-node-missing rounded-2xl border border-emerald-soft/40 bg-surface-elevated p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-soft">
                <HelpCircle className="h-4 w-4" /> 05 • Missing
              </div>
              <p className="mt-1.5 text-xs font-semibold text-text-main">Payment gateway</p>
              <p className="mt-1 text-[11px] text-text-muted">Marked To Be Confirmed.</p>
            </div>
          </div>

          {/* Stage 06 Destination: Interactive "Tap to fit together" Structured Brief */}
          <div className="road-brief-dest rounded-2xl border border-gold/45 bg-surface/90 p-5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-gold" />
                <span className="font-display text-sm font-bold text-text-main">
                  06 • Destination: Structured Brief ({fitted.size}/{FRAGMENTS.length} fitted)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFitted(allFitted ? new Set(['confirmed']) : new Set(FRAGMENTS.map((f) => f.id)))}
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-bg-secondary px-3 py-1 text-[11px] font-bold text-gold hover:bg-gold/15"
              >
                <Puzzle className="h-3 w-3" />
                {allFitted ? 'Reset' : 'Tap to Fit Together'}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {FRAGMENTS.map((frag) => {
                const Icon = frag.icon
                const isOn = fitted.has(frag.id)
                return (
                  <button
                    key={frag.id}
                    type="button"
                    onClick={() => toggleFit(frag.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                      isOn
                        ? 'border-emerald-accent/60 bg-emerald-primary/20 text-text-main'
                        : 'border-dashed border-gold/35 bg-bg-secondary/50 text-text-muted hover:border-gold'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-gold" />
                    <span>{frag.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-gold/15 pt-2.5 text-xs text-text-muted">
              <span>{allFitted ? 'Structured brief assembled and ready.' : 'Tap fragments to dock into the brief.'}</span>
              <a href="#how" className="inline-flex items-center gap-1 font-bold text-gold hover:underline">
                Next: How It Works <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
