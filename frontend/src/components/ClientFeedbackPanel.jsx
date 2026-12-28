import { Check, CheckCircle2, Link2, MessageSquare, ShieldOff, Sparkles, X } from 'lucide-react'

export default function ClientFeedbackPanel({
  project,
  busy,
  onDecision,
  onRevokeLink,
  onOpenShare,
}) {
  const links = project.review_links || []
  const feedbacks = project.client_feedbacks || []
  const suggestions = project.feedback_suggestions || []
  const openQuestions = (project.clarification_questions || []).filter((q) => q.status === 'unanswered')

  return (
    <div className="space-y-6">
      {/* Review Link Status */}
      <section className="card-editorial rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-text-main">Review Link Status</h2>
            <p className="text-xs text-text-muted">
              Manage external client review links and monitor submission status.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-primary px-4 py-2 text-xs font-bold text-bg hover:bg-emerald-accent"
          >
            <Link2 className="h-3.5 w-3.5" /> New Review Link
          </button>
        </div>

        {links.length === 0 ? (
          <p className="mt-4 text-sm text-text-muted">
            No review links created yet. Click <strong>Share for Client Review</strong> to invite your client.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {links.map((lnk) => (
              <div
                key={lnk.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-primary/20 bg-bg-secondary/65 px-4 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                      lnk.status === 'active'
                        ? 'bg-emerald-primary/20 text-emerald-accent'
                        : lnk.status === 'submitted'
                          ? 'bg-emerald-primary/20 text-emerald-accent'
                          : 'bg-gold/20 text-gold'
                    }`}
                  >
                    {lnk.status}
                  </span>
                  <span className="text-text-muted">
                    Created {new Date(lnk.created_at).toLocaleString()}
                    {lnk.expires_at ? ` · Expires ${new Date(lnk.expires_at).toLocaleDateString()}` : ''}
                  </span>
                  <span className="font-semibold text-text-main">
                    {lnk.submission_count > 0 ? 'Client submitted' : 'Awaiting client'}
                  </span>
                </div>
                {lnk.status === 'active' && (
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => onRevokeLink(lnk.id)}
                    className="inline-flex items-center gap-1 font-bold text-gold hover:underline disabled:opacity-45"
                  >
                    <ShieldOff className="h-3.5 w-3.5" /> Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI-Generated Suggestions for Developer Approval */}
      <section className="card-editorial rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-gold" />
          <h2 className="font-display text-lg font-bold text-text-main">
            AI-Suggested Requirement Changes ({suggestions.length})
          </h2>
        </div>
        <p className="mt-1 text-xs text-text-muted">
          Review each change derived from client feedback. Nothing modifies your brief until you accept it.
        </p>

        {suggestions.length === 0 ? (
          <p className="mt-4 text-sm text-text-muted">No pending or reviewed suggestions yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {suggestions.map((s) => (
              <div key={s.id} className="rounded-2xl border border-emerald-primary/25 bg-bg-secondary/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-bold uppercase text-gold">
                      {s.action_type.replace('_', ' ')}
                    </span>
                    <span className="rounded-full bg-emerald-primary/15 px-2.5 py-0.5 text-xs font-bold text-emerald-accent">
                      {s.proposed_classification}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        s.status === 'accepted'
                          ? 'bg-emerald-primary/20 text-emerald-accent'
                          : s.status === 'rejected'
                            ? 'bg-surface-elevated text-text-muted'
                            : 'bg-gold/20 text-gold'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>

                  {s.status === 'pending' ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() => onDecision(s.id, 'accepted')}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-primary px-3.5 py-1.5 text-xs font-bold text-bg hover:bg-emerald-accent disabled:opacity-45"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() => onDecision(s.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-full border border-gold/45 px-3.5 py-1.5 text-xs font-bold text-gold hover:bg-gold/15 disabled:opacity-45"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-text-muted">
                      {s.reviewed_at ? `Reviewed ${new Date(s.reviewed_at).toLocaleString()}` : ''}
                    </span>
                  )}
                </div>

                {s.original_description && s.original_description !== s.proposed_description && (
                  <p className="mt-2 text-xs text-text-muted line-through">Original: {s.original_description}</p>
                )}
                <p className="mt-1.5 text-sm font-semibold text-text-main">{s.proposed_description}</p>
                {s.rationale && <p className="mt-1 text-xs text-text-muted">Why: {s.rationale}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Submitted Client Feedback */}
      <section className="card-editorial rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-emerald-accent" />
            <h2 className="font-display text-lg font-bold text-text-main">
              Submitted Client Responses ({feedbacks.length})
            </h2>
          </div>
          {openQuestions.length > 0 && (
            <span className="text-xs font-semibold text-gold">
              {openQuestions.length} unanswered question(s) remaining
            </span>
          )}
        </div>

        {feedbacks.length === 0 ? (
          <p className="mt-4 text-sm text-text-muted">No client feedback submitted yet.</p>
        ) : (
          <div className="mt-4 space-y-5">
            {feedbacks.map((fb) => {
              const confirmedReqs = (fb.requirement_responses || []).filter((r) => r.action === 'confirmed')
              const correctedReqs = (fb.requirement_responses || []).filter((r) => r.action === 'corrected')
              return (
                <div key={fb.id} className="rounded-2xl border border-emerald-primary/25 bg-bg-secondary/65 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-primary/15 pb-2.5 text-xs">
                    <span className="font-bold text-text-main">
                      {fb.client_name || 'External Client'}
                      {fb.client_email ? ` (${fb.client_email})` : ''}
                    </span>
                    <span className="text-text-muted">{new Date(fb.created_at).toLocaleString()}</span>
                  </div>

                  {fb.ai_analysis?.summary && (
                    <div className="rounded-xl border border-gold/30 bg-gold/10 p-3 text-xs text-text-main">
                      <span className="font-bold uppercase text-gold">AI Analysis Summary: </span>
                      {fb.ai_analysis.summary}
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-2 text-xs">
                    <div>
                      <p className="font-bold uppercase text-emerald-accent">
                        Confirmed by Client ({confirmedReqs.length})
                      </p>
                      {confirmedReqs.length === 0 ? (
                        <p className="mt-1 text-text-muted">None</p>
                      ) : (
                        <ul className="mt-1.5 space-y-1">
                          {confirmedReqs.map((r, i) => (
                            <li key={i} className="flex items-start gap-1.5 text-text-main">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-accent" />
                              <span>
                                <strong>{r.req_code}:</strong> {r.original_description}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <p className="font-bold uppercase text-gold">
                        Corrections ({correctedReqs.length})
                      </p>
                      {correctedReqs.length === 0 ? (
                        <p className="mt-1 text-text-muted">None</p>
                      ) : (
                        <ul className="mt-1.5 space-y-1.5">
                          {correctedReqs.map((r, i) => (
                            <li key={i} className="rounded-lg bg-surface p-2 text-text-main">
                              <p className="font-semibold">
                                {r.req_code}: {r.correction_text || r.comment}
                              </p>
                              {r.comment && r.correction_text && (
                                <p className="mt-0.5 text-text-muted">{r.comment}</p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {(fb.question_answers || []).length > 0 && (
                    <div className="text-xs">
                      <p className="font-bold uppercase text-emerald-accent">Clarification Answers</p>
                      <div className="mt-1.5 space-y-1.5">
                        {fb.question_answers.map((qa, i) => (
                          <div key={i} className="rounded-lg bg-surface p-2">
                            <p className="font-semibold text-text-muted">
                              {qa.q_code}: {qa.question_text}
                            </p>
                            <p className="mt-0.5 text-text-main">{qa.answer_text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(fb.additional_requirements || fb.constraints_preferences || fb.overall_comment) && (
                    <div className="grid gap-3 md:grid-cols-3 text-xs">
                      {fb.additional_requirements && (
                        <div className="rounded-lg bg-surface p-2.5">
                          <p className="font-bold uppercase text-emerald-accent">New Requirements</p>
                          <p className="mt-1 whitespace-pre-wrap text-text-main">{fb.additional_requirements}</p>
                        </div>
                      )}
                      {fb.constraints_preferences && (
                        <div className="rounded-lg bg-surface p-2.5">
                          <p className="font-bold uppercase text-gold">Constraints & Preferences</p>
                          <p className="mt-1 whitespace-pre-wrap text-text-main">{fb.constraints_preferences}</p>
                        </div>
                      )}
                      {fb.overall_comment && (
                        <div className="rounded-lg bg-surface p-2.5">
                          <p className="font-bold uppercase text-text-muted">Overall Comment</p>
                          <p className="mt-1 whitespace-pre-wrap text-text-main">{fb.overall_comment}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
