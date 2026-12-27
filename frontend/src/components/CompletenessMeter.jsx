import { CheckCircle2, Loader2 } from 'lucide-react'

export const KYRA_STATUSES = [
  'Understanding',
  'Reading Attachments',
  'Identifying Missing Details',
  'Analysing',
]

/**
 * Map a pipeline stage / busy label to one of Kyra's 4 live processing statuses.
 */
export function resolveKyraStatus(rawLabel = '') {
  const s = String(rawLabel || '').toLowerCase()
  if (!s) return null
  if (
    s.includes('attach') ||
    s.includes('image') ||
    s.includes('audio') ||
    s.includes('voice') ||
    s.includes('transcrib') ||
    s.includes('reading requirements from') ||
    s.includes('upload')
  ) {
    return 'Reading Attachments'
  }
  if (
    s.includes('missing') ||
    s.includes('unclear') ||
    s.includes('question') ||
    s.includes('detecting') ||
    s.includes('identifying')
  ) {
    return 'Identifying Missing Details'
  }
  if (s.includes('understanding') || s.includes('normalis') || s.includes('loading')) {
    return 'Understanding'
  }
  return 'Analysing'
}

/**
 * Prominent, permanently visible Project Completeness Meter placed directly
 * below the project title at the top of every project workspace.
 */
export default function CompletenessMeter({
  percentage = 0,
  confirmed = 0,
  unclear = 0,
  missing = 0,
  openQuestions = 0,
  answeredQuestions = 0,
  total = 0,
  isProcessing = false,
  activeStatus = null,
  statusDetail = '',
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percentage) || 0)))
  const currentStep = isProcessing ? activeStatus || resolveKyraStatus(statusDetail) || 'Analysing' : null
  const activeIdx = currentStep ? KYRA_STATUSES.indexOf(currentStep) : -1

  const toneLabel = isProcessing
    ? statusDetail || `Kyra is ${currentStep}...`
    : total === 0
      ? 'Ready to analyse — submit project input to compute completeness.'
      : clamped === 100
        ? 'Brief complete — all extracted requirements are confirmed.'
        : `Calculated from ${confirmed} confirmed, ${unclear} unclear, and ${missing} missing requirement(s)${
            answeredQuestions > 0 ? ` · ${answeredQuestions} answered` : ''
          }${openQuestions > 0 ? ` · ${openQuestions} open Q(s)` : ''}.`

  return (
    <section
      aria-label="Project Completeness Meter"
      aria-live="polite"
      className={`glass-panel rounded-2xl border border-emerald-primary/35 p-4 md:p-5 ${className}`}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold">
              Project Completeness Meter
            </span>
            {isProcessing ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-primary/40 bg-emerald-primary/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-accent">
                <Loader2 className="h-3 w-3 animate-spin" />
                {currentStep}
              </span>
            ) : clamped === 100 && total > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-primary/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-accent">
                <CheckCircle2 className="h-3 w-3" />
                Complete
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-text-muted">{toneLabel}</p>
        </div>

        <div className="flex items-baseline gap-1">
          <span
            data-testid="completeness-percentage"
            className="font-display text-3xl font-bold tabular-nums leading-none text-emerald-accent md:text-4xl"
          >
            {clamped}%
          </span>
        </div>
      </div>

      {/* Animated Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Project completeness percentage"
        className="relative mt-3 h-3 w-full overflow-hidden rounded-full bg-surface-elevated"
      >
        <div
          className={`relative h-full rounded-full bg-gradient-to-r from-emerald-primary via-emerald-accent to-emerald-primary transition-all duration-700 ease-out ${
            isProcessing ? 'br-progress-active' : ''
          }`}
          style={{ width: `${clamped}%` }}
        />
        {isProcessing && clamped === 0 && (
          <div className="br-progress-indeterminate absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-emerald-primary via-emerald-accent to-gold/80" />
        )}
      </div>

      {/* Kyra's Live Processing Statuses */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {KYRA_STATUSES.map((status, idx) => {
          const isActive = isProcessing && currentStep === status
          const isDone =
            (!isProcessing && total > 0 && clamped > 0) ||
            (isProcessing && activeIdx >= 0 && idx < activeIdx)
          return (
            <div
              key={status}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all duration-300 ${
                isActive
                  ? 'border-emerald-accent/60 bg-emerald-primary/20 text-emerald-accent shadow-sm'
                  : isDone
                    ? 'border-emerald-primary/35 bg-emerald-primary/10 text-emerald-accent/90'
                    : 'border-emerald-primary/15 bg-bg-secondary/45 text-text-muted'
              }`}
            >
              {isActive ? (
                <Loader2 className="h-3 w-3 shrink-0 animate-spin text-emerald-accent" />
              ) : isDone ? (
                <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-accent" />
              ) : (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-text-muted/50" />
              )}
              <span className="truncate">{status}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
