import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react'
import Mascot from './Mascot'

const POINTS = [
  {
    phrase: 'e-commerce website',
    label: 'Confirmed',
    note: 'Explicitly stated: the client is asking for an online store.',
    ask: 'Roughly how many products and categories will launch on day one?',
  },
  {
    phrase: 'modern',
    label: 'Unclear',
    note: 'Subjective aesthetic term with no visual reference or brand guide.',
    ask: 'Which 2 or 3 existing websites match the look and feel you want?',
  },
  {
    phrase: 'use it on mobile',
    label: 'Confirmed',
    note: 'Mobile responsiveness is explicitly required.',
    ask: 'Is a mobile-responsive web app sufficient, or do you need a native app later?',
  },
  {
    phrase: 'within one month',
    label: 'Unclear',
    note: 'A 1-month target is stated, but launch scope and content readiness are undefined.',
    ask: 'Who will provide product photos and descriptions, and by what date?',
  },
  {
    phrase: "don't know what payment options",
    label: 'Missing',
    note: 'Payment provider and checkout methods are unresolved. BriefReady marks this "To be confirmed".',
    ask: 'Which countries and payment methods (cards, Apple Pay, UPI, PayPal) must be supported?',
  },
]

const SAMPLE_REQUEST =
  "I need a modern e-commerce website for my business. Customers should be able to browse products and use it on mobile. I want it ready within one month. I don't know what payment options to use."

export default function Demo() {
  const [selected, setSelected] = useState(1)
  const regex = new RegExp(`(${POINTS.map((p) => p.phrase).join('|')})`)
  const parts = SAMPLE_REQUEST.split(regex)
  const active = POINTS[selected]

  const badgeStyle =
    active.label === 'Confirmed'
      ? 'bg-emerald-primary/15 text-emerald-accent border-emerald-primary/35'
      : active.label === 'Unclear'
        ? 'bg-gold/15 text-gold border-gold/40'
        : 'bg-surface-elevated text-emerald-soft border-emerald-soft/35'

  const Icon = active.label === 'Confirmed' ? CheckCircle2 : active.label === 'Unclear' ? AlertTriangle : HelpCircle

  return (
    <div data-cursor="illustration" className="card-editorial rounded-3xl p-6 md:p-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-gold">
          Interactive Explore — Click any highlighted phrase
        </p>
        <span className="text-xs text-text-muted">Evidence-linked requirement inspection with Kyra</span>
      </div>

      <p className="mt-4 font-display text-xl leading-relaxed text-text-main md:text-2xl">
        {parts.map((part, idx) => {
          const matchIdx = POINTS.findIndex((p) => p.phrase === part)
          if (matchIdx < 0) return <span key={idx}>{part}</span>
          const isSelected = selected === matchIdx
          return (
            <motion.button
              key={idx}
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setSelected(matchIdx)}
              aria-pressed={isSelected}
              className={`mx-0.5 rounded-md px-1.5 py-0.5 font-bold transition-colors underline decoration-gold decoration-4 underline-offset-4 ${
                isSelected ? 'bg-gold/25 text-text-main shadow-xs' : 'hover:bg-gold/15'
              }`}
            >
              {part}
            </motion.button>
          )
        })}
      </p>

      <div
        className="mt-8 flex flex-col gap-5 rounded-2xl border border-gold/25 bg-bg-secondary/80 p-5 sm:flex-row sm:items-start"
        aria-live="polite"
      >
        <Mascot
          size={76}
          state={active.label === 'Confirmed' ? 'happy' : active.label === 'Missing' ? 'guiding' : 'confused'}
          className="shrink-0"
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={selected}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-bold ${badgeStyle}`}>
                <Icon className="h-3.5 w-3.5" />
                {active.label}
              </span>
              <span className="font-mono text-xs text-text-muted">Quote: “{active.phrase}”</span>
            </div>
            <p className="text-base text-text-main">{active.note}</p>
            <p className="rounded-xl border border-gold/20 bg-surface/80 px-3.5 py-2 text-sm font-semibold text-gold">
              Kyra suggests asking: {active.ask}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
