import { useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, Mic, MicOff, PhoneOff, RotateCcw, X } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const STATUS_META = {
  connecting: {
    label: 'Connecting',
    dotClass: 'bg-gold animate-pulse',
    pillClass: 'border-gold/35 bg-gold/10 text-gold',
  },
  listening: {
    label: 'Listening',
    dotClass: 'bg-emerald-accent animate-pulse',
    pillClass: 'border-emerald-primary/40 bg-emerald-primary/15 text-text-main',
  },
  thinking: {
    label: 'Thinking',
    dotClass: 'bg-gold animate-ping',
    pillClass: 'border-gold/40 bg-gold/15 text-gold',
  },
  speaking: {
    label: 'Speaking',
    dotClass: 'bg-gold animate-pulse',
    pillClass: 'border-gold/45 bg-gold/20 text-text-main',
  },
  ready: {
    label: 'Ready',
    dotClass: 'bg-emerald-soft',
    pillClass: 'border-gold/25 bg-surface-elevated/60 text-text-muted',
  },
  error: {
    label: 'Error',
    dotClass: 'bg-rose-400',
    pillClass: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
  },
}

function normalizeStatus(status) {
  const s = String(status || '').trim().toLowerCase()
  if (s === 'connecting') return 'connecting'
  if (s === 'listening') return 'listening'
  if (s === 'thinking') return 'thinking'
  if (s === 'speaking') return 'speaking'
  if (s === 'error') return 'error'
  return 'ready'
}

/**
 * Compute normalized RMS audio level (0..1) from an AnalyserNode using time-domain samples.
 */
function readAnalyserVolume(analyser, timeData) {
  if (!analyser || !timeData) return 0
  analyser.getByteTimeDomainData(timeData)
  let sumSq = 0
  for (let i = 0; i < timeData.length; i++) {
    const centered = (timeData[i] - 128) / 128
    sumSq += centered * centered
  }
  const rms = Math.sqrt(sumSq / timeData.length)
  return Math.min(1, Math.max(0, (rms - 0.008) * 4.5))
}

/**
 * Compute 4 smooth frequency band levels (0..1) from an AnalyserNode for organic speaking waves.
 */
function readFrequencyBands(analyser, freqData) {
  if (!analyser || !freqData) return [0, 0, 0, 0]
  analyser.getByteFrequencyData(freqData)
  const len = freqData.length
  const bands = [0, 0, 0, 0]
  const ranges = [
    [1, Math.max(2, Math.floor(len * 0.12))],
    [Math.max(2, Math.floor(len * 0.12)), Math.max(4, Math.floor(len * 0.28))],
    [Math.max(4, Math.floor(len * 0.28)), Math.max(6, Math.floor(len * 0.52))],
    [Math.max(6, Math.floor(len * 0.52)), Math.max(8, Math.floor(len * 0.8))],
  ]
  for (let b = 0; b < 4; b++) {
    const [start, end] = ranges[b]
    let sum = 0
    for (let i = start; i < end; i++) sum += freqData[i]
    const avg = sum / Math.max(1, end - start)
    bands[b] = Math.min(1, avg / 210)
  }
  return bands
}

function VoiceOrbCanvas({ statusKey, muted, micAnalyserRef, remoteAnalyserRef }) {
  const canvasRef = useRef(null)
  const glowRef = useRef(null)
  const statusRef = useRef(statusKey)
  const mutedRef = useRef(muted)

  useEffect(() => {
    statusRef.current = statusKey
  }, [statusKey])

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let micTimeData = null
    let remoteTimeData = null
    let remoteFreqData = null

    let smoothVol = 0
    let smoothBands = [0, 0, 0, 0]
    let phase = 0
    let lastTs = performance.now()

    const render = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000)
      lastTs = now

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      const cssSize = Math.max(180, Math.round(rect.width || 220))
      const targetPx = Math.round(cssSize * dpr)
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx
        canvas.height = targetPx
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, cssSize, cssSize)

      const state = statusRef.current
      const isMuted = mutedRef.current

      let targetVol = 0
      let targetBands = [0, 0, 0, 0]

      const micAnalyser = micAnalyserRef?.current
      if (state === 'listening' && !isMuted && micAnalyser) {
        if (!micTimeData || micTimeData.length !== micAnalyser.fftSize) {
          micTimeData = new Uint8Array(micAnalyser.fftSize)
        }
        targetVol = readAnalyserVolume(micAnalyser, micTimeData)
      }

      const remoteAnalyser = remoteAnalyserRef?.current
      if (state === 'speaking' && remoteAnalyser) {
        if (!remoteTimeData || remoteTimeData.length !== remoteAnalyser.fftSize) {
          remoteTimeData = new Uint8Array(remoteAnalyser.fftSize)
        }
        if (!remoteFreqData || remoteFreqData.length !== remoteAnalyser.frequencyBinCount) {
          remoteFreqData = new Uint8Array(remoteAnalyser.frequencyBinCount)
        }
        targetVol = readAnalyserVolume(remoteAnalyser, remoteTimeData)
        targetBands = readFrequencyBands(remoteAnalyser, remoteFreqData)
      }

      const lerpRate = state === 'speaking' || state === 'listening' ? 0.22 : 0.08
      smoothVol += (targetVol - smoothVol) * lerpRate
      for (let i = 0; i < 4; i++) {
        smoothBands[i] += (targetBands[i] - smoothBands[i]) * 0.2
      }

      const phaseSpeed =
        state === 'thinking'
          ? 2.2
          : state === 'speaking'
            ? 1.8 + smoothVol * 2.4
            : state === 'listening'
              ? 0.9 + smoothVol * 1.4
              : 0.55
      phase += dt * phaseSpeed

      const cx = cssSize / 2
      const cy = cssSize / 2
      const baseRadius = cssSize * 0.31

      const breathing = Math.sin(phase * 1.4) * 0.032
      let radiusScale = 1 + breathing
      if (state === 'listening') {
        radiusScale = 1 + breathing * 0.5 + smoothVol * 0.24
      } else if (state === 'thinking') {
        radiusScale = 1 + Math.sin(phase * 2.1) * 0.055
      } else if (state === 'speaking') {
        radiusScale = 1 + smoothVol * 0.22 + (smoothBands[0] + smoothBands[1]) * 0.05
      } else if (state === 'error') {
        radiusScale = 0.96 + Math.sin(phase * 1.2) * 0.02
      }

      const r = baseRadius * radiusScale

      if (glowRef.current) {
        const glowScale = 1 + smoothVol * 0.28 + (state === 'thinking' ? 0.08 : 0)
        const glowOpacity =
          state === 'error'
            ? 0.42
            : state === 'speaking'
              ? 0.55 + smoothVol * 0.35
              : state === 'listening'
                ? 0.42 + smoothVol * 0.35
                : 0.34
        glowRef.current.style.transform = `scale(${glowScale.toFixed(3)})`
        glowRef.current.style.opacity = glowOpacity.toFixed(3)
      }

      // Outer ripple ring driven by real audio volume
      if ((state === 'speaking' || state === 'listening') && smoothVol > 0.02) {
        const ringRadius = r + 10 + smoothVol * 20
        ctx.beginPath()
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2)
        ctx.strokeStyle =
          state === 'speaking'
            ? `rgba(212, 174, 110, ${(0.24 + smoothVol * 0.4).toFixed(3)})`
            : `rgba(120, 148, 127, ${(0.22 + smoothVol * 0.38).toFixed(3)})`
        ctx.lineWidth = 1.5 + smoothVol * 2
        ctx.stroke()
      }

      // Organic circular orb path
      const points = 96
      ctx.beginPath()
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2
        let waveOffset = 0
        if (state === 'speaking') {
          const b0 = smoothBands[0] * Math.sin(angle * 3 + phase * 2.2)
          const b1 = smoothBands[1] * Math.cos(angle * 5 - phase * 1.7)
          const b2 = smoothBands[2] * Math.sin(angle * 7 + phase * 2.6)
          waveOffset = (b0 * 6.5 + b1 * 4.5 + b2 * 3.0) * (0.45 + smoothVol * 0.9)
        } else if (state === 'listening' && smoothVol > 0.015) {
          waveOffset = Math.sin(angle * 4 + phase * 2) * (smoothVol * 4.5)
        }
        const pr = r + waveOffset
        const px = cx + Math.cos(angle) * pr
        const py = cy + Math.sin(angle) * pr
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()

      // BriefReady Deep Forest, Sage & Warm Gold palette
      const gradAngle = state === 'thinking' ? phase * 1.3 : phase * 0.45
      const gx1 = cx + Math.cos(gradAngle) * r * 0.55
      const gy1 = cy + Math.sin(gradAngle) * r * 0.55
      const gx2 = cx - Math.cos(gradAngle) * r * 0.65
      const gy2 = cy - Math.sin(gradAngle) * r * 0.65

      const orbGrad = ctx.createLinearGradient(gx1, gy1, gx2, gy2)
      if (state === 'error') {
        orbGrad.addColorStop(0, '#E8998D')
        orbGrad.addColorStop(0.48, '#A44A3F')
        orbGrad.addColorStop(1, '#102F27')
      } else if (state === 'speaking') {
        orbGrad.addColorStop(0, '#F2EBDD')
        orbGrad.addColorStop(0.35, '#D4AE6E')
        orbGrad.addColorStop(0.72, '#185844')
        orbGrad.addColorStop(1, '#102F27')
      } else if (state === 'thinking') {
        orbGrad.addColorStop(0, '#D4AE6E')
        orbGrad.addColorStop(0.45, '#3E695B')
        orbGrad.addColorStop(0.82, '#185844')
        orbGrad.addColorStop(1, '#102F27')
      } else {
        orbGrad.addColorStop(0, '#A8BCAE')
        orbGrad.addColorStop(0.38, '#1C5242')
        orbGrad.addColorStop(0.78, '#185844')
        orbGrad.addColorStop(1, '#102F27')
      }

      ctx.save()
      ctx.shadowColor =
        state === 'error'
          ? 'rgba(224, 122, 95, 0.42)'
          : state === 'speaking' || state === 'thinking'
            ? 'rgba(200, 162, 74, 0.48)'
            : 'rgba(24, 88, 68, 0.55)'
      ctx.shadowBlur = 24 + smoothVol * 18
      ctx.fillStyle = orbGrad
      ctx.fill()
      ctx.restore()

      // Soft inner specular highlight for depth
      ctx.save()
      ctx.clip()
      const innerGrad = ctx.createRadialGradient(
        cx - r * 0.28 + Math.cos(gradAngle) * 6,
        cy - r * 0.32 + Math.sin(gradAngle) * 6,
        r * 0.06,
        cx,
        cy,
        r * 1.05
      )
      innerGrad.addColorStop(0, 'rgba(242, 235, 221, 0.5)')
      innerGrad.addColorStop(0.38, 'rgba(212, 174, 110, 0.16)')
      innerGrad.addColorStop(1, 'rgba(10, 30, 24, 0.48)')
      ctx.fillStyle = innerGrad
      ctx.fillRect(0, 0, cssSize, cssSize)
      ctx.restore()

      // Subtle warm gold glass rim
      ctx.strokeStyle = 'rgba(212, 174, 110, 0.38)'
      ctx.lineWidth = 1.25
      ctx.stroke()

      ctx.restore()
      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [micAnalyserRef, remoteAnalyserRef])

  return (
    <div className="relative flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60">
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 rounded-full transition-[background] duration-500"
        style={{
          background:
            statusKey === 'error'
              ? 'radial-gradient(circle, rgba(224,122,95,0.38) 0%, rgba(164,74,63,0.18) 55%, transparent 75%)'
              : statusKey === 'speaking'
                ? 'radial-gradient(circle, rgba(212,174,110,0.48) 0%, rgba(24,88,68,0.24) 55%, transparent 75%)'
                : 'radial-gradient(circle, rgba(120,148,127,0.42) 0%, rgba(24,88,68,0.25) 55%, transparent 75%)',
          filter: 'blur(22px)',
        }}
      />
      <canvas
        ref={canvasRef}
        className="relative z-10 h-full w-full"
        aria-label={`Kyra voice orb: ${STATUS_META[statusKey]?.label || 'Ready'}`}
      />
    </div>
  )
}

export default function KyraVoiceModal({
  open,
  status,
  muted,
  captions,
  errorMessage,
  micAnalyserRef,
  remoteAnalyserRef,
  onToggleMute,
  onEnd,
  onRetry,
}) {
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const statusKey = normalizeStatus(status)
  const meta = STATUS_META[statusKey] || STATUS_META.ready

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onEnd?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onEnd])

  const { latestUser, latestAssistant } = useMemo(() => {
    const list = Array.isArray(captions) ? captions : []
    let userEntry = null
    let assistantEntry = null
    for (let i = list.length - 1; i >= 0; i--) {
      if (!userEntry && list[i].role === 'user') userEntry = list[i]
      if (!assistantEntry && list[i].role === 'assistant') assistantEntry = list[i]
      if (userEntry && assistantEntry) break
    }
    return { latestUser: userEntry, latestAssistant: assistantEntry }
  }, [captions])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="kyra-voice-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-label="Kyra voice conversation"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 50% 35%, rgba(24, 88, 68, 0.28), rgba(16, 47, 39, 0.62))'
              : 'radial-gradient(circle at 50% 35%, rgba(24, 88, 68, 0.42), rgba(7, 22, 18, 0.84))',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="glass-panel relative flex w-full max-w-md flex-col items-center overflow-hidden rounded-[32px] px-6 pb-7 pt-6 text-center sm:px-8 sm:pb-8 sm:pt-7"
            style={{
              background: isLight
                ? 'linear-gradient(160deg, rgba(246, 240, 228, 0.95) 0%, rgba(236, 229, 213, 0.97) 100%)'
                : 'linear-gradient(160deg, rgba(28, 82, 66, 0.92) 0%, rgba(20, 61, 50, 0.95) 55%, rgba(16, 47, 39, 0.97) 100%)',
              borderColor: 'var(--br-border-strong)',
              boxShadow: 'var(--br-shadow), var(--br-glow)',
            }}
          >
            {/* Subtle top ambient highlight matching website emerald & gold */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
              style={{
                background: 'linear-gradient(90deg, rgba(24, 88, 68, 0.45), rgba(200, 162, 74, 0.45))',
              }}
            />

            {/* Header */}
            <div className="relative z-10 flex w-full items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-lg font-bold tracking-tight text-text-main">
                  Kyra
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${meta.pillClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  {muted && statusKey === 'listening' ? 'Muted' : meta.label}
                </span>
              </div>

              <button
                type="button"
                onClick={onEnd}
                aria-label="Close voice assistant"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gold/25 bg-surface-elevated/60 text-text-muted transition-colors hover:border-gold/50 hover:text-text-main"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Center Voice-Reactive Orb */}
            <div className="relative z-10 my-3 flex items-center justify-center sm:my-4">
              <VoiceOrbCanvas
                statusKey={statusKey}
                muted={muted}
                micAnalyserRef={micAnalyserRef}
                remoteAnalyserRef={remoteAnalyserRef}
              />
            </div>

            {/* Conversation Transcripts & Status Messages */}
            <div className="relative z-10 w-full space-y-2.5 text-left">
              {statusKey === 'error' && errorMessage && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-text-main">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {statusKey !== 'error' && errorMessage && (
                <p className="rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-center text-xs text-gold">
                  {errorMessage}
                </p>
              )}

              <div className="min-h-[84px] space-y-2 rounded-2xl border border-gold/20 bg-bg/45 px-4 py-3 backdrop-blur-md">
                {latestUser ? (
                  <p className="text-xs leading-relaxed text-text-supporting">
                    <span className="mr-1.5 font-semibold text-emerald-accent">You:</span>
                    {latestUser.text}
                    {latestUser.partial && <span className="ml-1 opacity-60">…</span>}
                  </p>
                ) : (
                  <p className="text-xs text-text-muted">
                    {statusKey === 'connecting'
                      ? 'Establishing secure voice session…'
                      : muted
                        ? 'Microphone is muted. Unmute to speak with Kyra.'
                        : 'Speak naturally — Kyra is listening.'}
                  </p>
                )}

                {latestAssistant && (
                  <p className="border-t border-gold/15 pt-2 text-sm leading-relaxed text-text-main">
                    <span className="mr-1.5 text-xs font-semibold text-gold">Kyra:</span>
                    {latestAssistant.text}
                    {latestAssistant.partial && <span className="ml-1 opacity-60">…</span>}
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="relative z-10 mt-6 flex w-full items-center justify-center gap-3.5">
              {statusKey === 'error' && onRetry ? (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/15 px-5 py-3 text-xs font-semibold text-gold transition-all hover:bg-gold/25"
                >
                  <RotateCcw className="h-4 w-4" />
                  Try Again
                </button>
              ) : (
                <button
                  type="button"
                  aria-pressed={muted}
                  onClick={onToggleMute}
                  disabled={statusKey === 'connecting'}
                  className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-xs font-semibold transition-all disabled:opacity-45 ${
                    muted
                      ? 'border-gold/45 bg-gold/20 text-gold hover:bg-gold/30'
                      : 'border-emerald-primary/35 bg-surface-elevated/80 text-text-main hover:border-gold/45'
                  }`}
                >
                  {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {muted ? 'Unmute' : 'Mute'}
                </button>
              )}

              <button
                type="button"
                onClick={onEnd}
                className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-500/15 px-5 py-3 text-xs font-semibold text-rose-200 transition-all hover:bg-rose-500/25"
                style={isLight ? { color: '#9F1239' } : undefined}
              >
                <PhoneOff className="h-4 w-4" />
                End Conversation
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
