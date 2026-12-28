import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, HelpCircle, Loader2, Send, ShieldAlert } from 'lucide-react'
import Mascot from '../components/Mascot'
import { publicApi } from '../services/api'

export default function ClientReview() {
  const { token } = useParams()
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)

  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [reqActions, setReqActions] = useState({})
  const [qAnswers, setQAnswers] = useState({})
  const [additionalReqs, setAdditionalReqs] = useState('')
  const [constraints, setConstraints] = useState('')
  const [overallComment, setOverallComment] = useState('')

  const [reviewStep, setReviewStep] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    publicApi(`/review/${encodeURIComponent(token || '')}`)
      .then((res) => {
        if (!active) return
        setData(res)
        if (res.already_submitted) setSubmitted(true)
        const initReq = {}
        for (const r of res.requirements || []) {
          initReq[r.id] = { requirement_id: r.id, action: 'confirmed', correction_text: '', comment: '' }
        }
        setReqActions(initReq)
        const initQ = {}
        for (const q of res.clarification_questions || []) {
          initQ[q.id] = q.answer_text || ''
        }
        setQAnswers(initQ)
      })
      .catch((e) => {
        if (active) setLoadError(e.message || 'This review link is unavailable.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  async function handleSubmit() {
    if (submitting || submitted) return
    setSubmitting(true)
    setSubmitError('')
    try {
      await publicApi(`/review/${encodeURIComponent(token || '')}/submit`, 'POST', {
        client_name: clientName,
        client_email: clientEmail,
        requirement_responses: Object.values(reqActions),
        question_answers: Object.entries(qAnswers)
          .filter(([, ans]) => String(ans || '').trim().length > 0)
          .map(([question_id, answer_text]) => ({ question_id, answer_text })),
        additional_requirements: additionalReqs,
        constraints_preferences: constraints,
        overall_comment: overallComment,
      })
      setSubmitted(true)
    } catch (e) {
      setSubmitError(e.message || 'Could not submit feedback.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-5 py-16 text-center">
        <Mascot size={90} state="thinking" message="Loading your project review..." />
      </main>
    )
  }

  if (loadError || !data) {
    return (
      <main className="mx-auto max-w-xl px-5 py-16 text-center">
        <div className="glass-panel rounded-3xl border border-gold/35 p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-gold" />
          <h1 className="mt-4 font-display text-2xl font-bold text-text-main">Review Link Unavailable</h1>
          <p className="mt-2 text-sm text-text-muted">
            {loadError || 'This review link is invalid, expired, or has been revoked.'}
          </p>
        </div>
      </main>
    )
  }

  if (submitted) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-16 text-center">
        <div className="glass-panel rounded-3xl border border-emerald-primary/40 p-8">
          <Mascot size={92} state="celebrating" />
          <h1 className="mt-3 font-display text-2xl font-bold text-text-main">Feedback Submitted</h1>
          <p className="mt-2 text-sm text-text-muted">
            Thank you for reviewing <strong>{data.project_title}</strong>. Your responses have been securely saved and
            sent to the project team for review.
          </p>
        </div>
      </main>
    )
  }

  const confirmedReqs = (data.requirements || []).filter((r) => r.classification === 'Confirmed')
  const unclearReqs = (data.requirements || []).filter((r) => r.classification === 'Unclear')
  const missingReqs = (data.requirements || []).filter((r) => r.classification === 'Missing')
  const questions = data.clarification_questions || []

  const confirmedCount = Object.values(reqActions).filter((r) => r.action === 'confirmed').length
  const correctedCount = Object.values(reqActions).filter((r) => r.action === 'corrected').length
  const answeredQCount = Object.values(qAnswers).filter((v) => String(v || '').trim().length > 0).length

  return (
    <main className="mx-auto max-w-4xl px-5 py-8 space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl border border-gold/30 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Mascot size={74} state="guiding" />
          <div className="min-w-0 flex-1">
            <span className="rounded-full bg-emerald-primary/15 px-3 py-0.5 text-xs font-bold text-emerald-accent">
              {data.domain} · Client Review
            </span>
            <h1 className="mt-1.5 font-display text-2xl font-bold text-text-main md:text-3xl">
              {data.project_title}
            </h1>
            {data.project_summary && (
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{data.project_summary}</p>
            )}
          </div>
        </div>
      </div>

      {/* Optional Client Contact */}
      <section className="card-editorial rounded-2xl p-5">
        <h2 className="font-display text-base font-bold text-text-main">Your Details (Optional)</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Your name"
            aria-label="Your name"
            className="br-input rounded-xl px-3.5 py-2.5 text-sm"
          />
          <input
            type="email"
            value={clientEmail}
            onChange={(e) => setClientEmail(e.target.value)}
            placeholder="Your email (optional)"
            aria-label="Your email"
            className="br-input rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>
      </section>

      {/* Requirements Review */}
      {[
        { title: 'Confirmed Requirements', icon: CheckCircle2, tone: 'text-emerald-accent', items: confirmedReqs },
        { title: 'Unclear Requirements (Needs Clarification)', icon: AlertTriangle, tone: 'text-gold', items: unclearReqs },
        { title: 'Missing Information', icon: HelpCircle, tone: 'text-emerald-soft', items: missingReqs },
      ].map((group) => {
        if (group.items.length === 0) return null
        const Icon = group.icon
        return (
          <section key={group.title} className="space-y-3">
            <div className="flex items-center gap-2">
              <Icon className={`h-4 w-4 ${group.tone}`} />
              <h2 className="font-display text-lg font-bold text-text-main">
                {group.title} ({group.items.length})
              </h2>
            </div>

            {group.items.map((r) => {
              const state = reqActions[r.id] || {
                requirement_id: r.id,
                action: 'confirmed',
                correction_text: '',
                comment: '',
              }
              return (
                <div key={r.id} className="card-editorial rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-xs font-bold text-emerald-accent">{r.req_code}</span>
                      <p className="mt-1 text-sm font-semibold text-text-main">{r.description}</p>
                      {r.explanation && <p className="mt-1 text-xs text-text-muted">{r.explanation}</p>}
                    </div>

                    <div className="flex shrink-0 gap-1.5">
                      {[
                        { id: 'confirmed', label: 'Confirm' },
                        { id: 'corrected', label: 'Correct' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setReqActions((prev) => ({
                              ...prev,
                              [r.id]: { ...state, action: opt.id },
                            }))
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                            state.action === opt.id
                              ? 'border-emerald-primary bg-emerald-primary text-bg'
                              : 'border-emerald-primary/30 bg-bg-secondary text-text-main hover:border-emerald-accent'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {state.action === 'corrected' && (
                    <div className="space-y-2 border-t border-emerald-primary/15 pt-3">
                      <input
                        type="text"
                        value={state.correction_text}
                        onChange={(e) =>
                          setReqActions((prev) => ({
                            ...prev,
                            [r.id]: { ...state, correction_text: e.target.value },
                          }))
                        }
                        placeholder="Write the corrected requirement..."
                        aria-label={`Correction for ${r.req_code}`}
                        className="br-input w-full rounded-xl px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        value={state.comment}
                        onChange={(e) =>
                          setReqActions((prev) => ({
                            ...prev,
                            [r.id]: { ...state, comment: e.target.value },
                          }))
                        }
                        placeholder="Optional reason or note..."
                        aria-label={`Comment for ${r.req_code}`}
                        className="br-input w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </section>
        )
      })}

      {/* Clarification Questions */}
      {questions.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-text-main">
            Questions Requiring Clarification ({questions.length})
          </h2>
          {questions.map((q) => (
            <div key={q.id} className="card-editorial rounded-2xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-emerald-accent">{q.q_code}</span>
                <span className="rounded-full bg-bg-secondary px-2.5 py-0.5 text-xs font-semibold text-text-main">
                  {q.category}
                </span>
              </div>
              <p className="text-sm font-bold text-text-main">{q.question_text}</p>
              {q.reason && <p className="text-xs text-text-muted">{q.reason}</p>}
              {q.choices?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {q.choices.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setQAnswers((prev) => ({ ...prev, [q.id]: c }))}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        qAnswers[q.id] === c
                          ? 'border-emerald-primary bg-emerald-primary text-bg'
                          : 'border-emerald-primary/25 bg-bg-secondary text-text-main'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                rows={2}
                value={qAnswers[q.id] || ''}
                onChange={(e) => setQAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Type your answer..."
                aria-label={`Answer for ${q.q_code}`}
                className="br-input w-full rounded-xl p-3 text-sm"
              />
            </div>
          ))}
        </section>
      )}

      {/* Additional Requirements, Constraints & Overall Comment */}
      <section className="card-editorial rounded-2xl p-5 space-y-4">
        <div>
          <label htmlFor="client-add-reqs" className="block font-display text-sm font-bold text-text-main">
            Additional Requirements (Optional)
          </label>
          <textarea
            id="client-add-reqs"
            rows={3}
            value={additionalReqs}
            onChange={(e) => setAdditionalReqs(e.target.value)}
            placeholder="Any new features, workflows, or deliverables not listed above..."
            className="br-input mt-1.5 w-full rounded-xl p-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="client-constraints" className="block font-display text-sm font-bold text-text-main">
            Constraints or Preferences (Optional)
          </label>
          <textarea
            id="client-constraints"
            rows={2}
            value={constraints}
            onChange={(e) => setConstraints(e.target.value)}
            placeholder="Timeline, budget, design preferences, or technical constraints..."
            className="br-input mt-1.5 w-full rounded-xl p-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="client-overall" className="block font-display text-sm font-bold text-text-main">
            Overall Comment (Optional)
          </label>
          <textarea
            id="client-overall"
            rows={2}
            value={overallComment}
            onChange={(e) => setOverallComment(e.target.value)}
            placeholder="Any final notes for the development team..."
            className="br-input mt-1.5 w-full rounded-xl p-3 text-sm"
          />
        </div>
      </section>

      {submitError && (
        <div role="alert" className="rounded-2xl border border-gold bg-gold/15 p-3.5 text-sm font-semibold text-text-main">
          {submitError}
        </div>
      )}

      {/* Review Before Submit */}
      <div className="glass-panel rounded-3xl border border-gold/30 p-5">
        {!reviewStep ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-text-muted">
              {confirmedCount} confirmed · {correctedCount} corrected · {answeredQCount} question(s) answered
            </p>
            <button
              type="button"
              onClick={() => setReviewStep(true)}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-primary px-6 py-2.5 text-sm font-bold text-bg hover:bg-emerald-accent"
            >
              Review Responses & Submit
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="font-display text-base font-bold text-text-main">Ready to submit your review?</p>
            <p className="text-xs text-text-muted">
              Summary: {confirmedCount} requirement(s) confirmed, {correctedCount} correction(s), {answeredQCount}{' '}
              clarification answer(s)
              {additionalReqs.trim() ? ', plus additional requirements' : ''}.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-primary px-6 py-2.5 text-sm font-bold text-bg hover:bg-emerald-accent disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {submitting ? 'Submitting...' : 'Confirm & Submit Feedback'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setReviewStep(false)}
                className="rounded-full border border-emerald-primary/35 px-5 py-2.5 text-xs font-bold text-text-main hover:border-emerald-accent"
              >
                Back to Edit
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
