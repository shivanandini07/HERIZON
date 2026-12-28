import { useState } from 'react'
import { Check, Copy, Link2, Loader2, Mail, MessageCircle, ShieldOff, X } from 'lucide-react'
import { api } from '../services/api'

const EXPIRY_OPTIONS = [
  { label: '24 hours', days: 1 },
  { label: '7 days (recommended)', days: 7 },
  { label: '30 days', days: 30 },
  { label: 'No expiry', days: null },
]

export default function ShareReviewModal({ project, open, onClose, onProjectUpdated }) {
  const [expiresInDays, setExpiresInDays] = useState(7)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [generatedLink, setGeneratedLink] = useState(null)
  const [copied, setCopied] = useState(false)

  if (!open || !project) return null

  const shareUrl = generatedLink ? `${window.location.origin}${generatedLink.review_path}` : ''
  const activeLinks = (project.review_links || []).filter((l) => l.status === 'active')

  async function handleGenerate() {
    setBusy(true)
    setError('')
    try {
      const res = await api(`/projects/${project.id}/review-links`, 'POST', {
        expires_in_days: expiresInDays,
      })
      setGeneratedLink(res)
      const refreshed = await api(`/projects/${project.id}`)
      onProjectUpdated?.(refreshed)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleRevoke(linkId) {
    setBusy(true)
    setError('')
    try {
      const updated = await api(`/projects/${project.id}/review-links/${linkId}/revoke`, 'POST')
      onProjectUpdated?.(updated)
      if (generatedLink?.id === linkId) {
        setGeneratedLink(null)
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  function handleCopy() {
    if (!shareUrl) return
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const shareMessage = `Hi! Please review the project requirements and answer a few quick clarification questions for "${project.title}": ${shareUrl}`

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share for Client Review"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-w-lg rounded-3xl border border-gold/35 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gold">Client Collaboration</span>
            <h2 className="mt-1 font-display text-xl font-bold text-text-main">Share for Client Review</h2>
            <p className="mt-0.5 text-xs text-text-muted">{project.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="rounded-full p-1.5 text-text-muted hover:bg-surface-elevated hover:text-text-main"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-text-muted">
          Generate a secure, unguessable review link so your client can confirm requirements, correct misunderstandings,
          and answer open questions without creating an account.
        </p>

        {error && (
          <div role="alert" className="mt-3 rounded-xl border border-gold bg-gold/15 p-3 text-xs font-semibold text-text-main">
            {error}
          </div>
        )}

        {!generatedLink ? (
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="review-expiry" className="block text-xs font-bold uppercase text-text-muted">
                Link Expiry
              </label>
              <select
                id="review-expiry"
                value={expiresInDays === null ? 'none' : String(expiresInDays)}
                onChange={(e) => setExpiresInDays(e.target.value === 'none' ? null : Number(e.target.value))}
                className="br-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              >
                {EXPIRY_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.days === null ? 'none' : String(opt.days)}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleGenerate}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-primary px-5 py-3 text-sm font-bold text-bg transition hover:bg-emerald-accent disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              Generate Review Link
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3 rounded-2xl border border-emerald-primary/35 bg-bg-secondary/75 p-4">
            <p className="text-xs font-bold uppercase text-emerald-accent">Secure Review Link Ready</p>
            <div className="flex items-center gap-2 rounded-xl border border-emerald-primary/25 bg-surface px-3 py-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Client review link"
                className="w-full bg-transparent font-mono text-xs text-text-main focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-primary px-3 py-1 text-xs font-bold text-bg hover:bg-emerald-accent"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-primary/35 bg-surface px-3.5 py-1.5 text-xs font-bold text-emerald-accent hover:bg-surface-elevated"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Share via WhatsApp
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent(`Review Project Brief: ${project.title}`)}&body=${encodeURIComponent(shareMessage)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-primary/35 bg-surface px-3.5 py-1.5 text-xs font-bold text-emerald-accent hover:bg-surface-elevated"
              >
                <Mail className="h-3.5 w-3.5" />
                Share via Email
              </a>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRevoke(generatedLink.id)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-gold/50 px-3.5 py-1.5 text-xs font-bold text-gold hover:bg-gold/15 disabled:opacity-50"
              >
                <ShieldOff className="h-3.5 w-3.5" />
                Revoke Link
              </button>
            </div>
          </div>
        )}

        {activeLinks.length > 0 && !generatedLink && (
          <div className="mt-5 border-t border-emerald-primary/20 pt-4">
            <p className="text-xs font-bold uppercase text-text-muted">Active Review Links ({activeLinks.length})</p>
            <div className="mt-2 space-y-2">
              {activeLinks.map((lnk) => (
                <div
                  key={lnk.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-primary/20 bg-bg-secondary/60 px-3 py-2 text-xs"
                >
                  <span className="text-text-muted">
                    Created {new Date(lnk.created_at).toLocaleDateString()}
                    {lnk.expires_at ? ` · Expires ${new Date(lnk.expires_at).toLocaleDateString()}` : ' · No expiry'}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRevoke(lnk.id)}
                    className="font-bold text-gold hover:underline disabled:opacity-50"
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
