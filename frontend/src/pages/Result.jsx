import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  GitCompare,
  HelpCircle,
  History as HistoryIcon,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Mic,
  RefreshCw,
  Save,
  Send,
  Share2,
  Square,
  Trash2,
} from 'lucide-react'
import ClientFeedbackPanel from '../components/ClientFeedbackPanel'
import CompletenessMeter, { resolveKyraStatus } from '../components/CompletenessMeter'
import { notifyKyra } from '../components/KyraCompanion'
import KyraVoiceModal from '../components/KyraVoiceModal'
import Mascot from '../components/Mascot'
import ShareReviewModal from '../components/ShareReviewModal'
import { calculateCompleteness } from '../lib/completeness'
import { api, downloadExport } from '../services/api'

const TABS = [
  { id: 'overview', label: 'Overview & Source' },
  { id: 'requirements', label: 'Requirements' },
  { id: 'clarifications', label: 'Clarifications' },
  { id: 'feedback', label: 'Client Feedback' },
  { id: 'chat', label: 'Kyra Assistant' },
  { id: 'brief', label: 'Structured Brief' },
  { id: 'history', label: 'Audit History' },
]

export default function Result() {
  const { id } = useParams()
  const [project, setProject] = useState(null)
  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem(`briefready-tab-${id}`) || 'requirements'
    } catch {
      return 'requirements'
    }
  })
  const [reqFilter, setReqFilter] = useState('All')
  const [answers, setAnswers] = useState({})
  const [newQuestion, setNewQuestion] = useState('')
  const [briefDoc, setBriefDoc] = useState('')
  const [conversations, setConversations] = useState(() => {
    try {
      const cached = sessionStorage.getItem(`briefready-chat-${id}`)
      return cached ? JSON.parse(cached) : []
    } catch {
      return []
    }
  })
  const [chatInput, setChatInput] = useState('')
  const [chatSending, setChatSending] = useState(false)
  const [voiceActive, setVoiceActive] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState('')
  const [voiceMuted, setVoiceMuted] = useState(false)
  const [voiceCaptions, setVoiceCaptions] = useState([])
  const [voiceMessage, setVoiceMessage] = useState('')
  const voiceMutedRef = useRef(false)
  const voiceUserTranscriptRef = useRef(new Map())
  const voiceAssistantTranscriptRef = useRef(new Map())
  const voiceTurnStartRef = useRef(null)
  const voiceFirstAudioLoggedRef = useRef(false)
  const voicePeerRef = useRef(null)
  const voiceDataChannelRef = useRef(null)
  const voiceRemoteAudioRef = useRef(null)
  const voiceStreamRef = useRef(null)
  const voiceIntentionalStopRef = useRef(false)
  const voiceServerErrorRef = useRef('')
  const voiceSessionLockRef = useRef(false)
  const voiceAudioCtxRef = useRef(null)
  const voiceMicSourceRef = useRef(null)
  const voiceMicAnalyserRef = useRef(null)
  const voiceRemoteSourceRef = useRef(null)
  const voiceRemoteAnalyserRef = useRef(null)
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [pendingDeleteReqId, setPendingDeleteReqId] = useState(null)
  const [shareOpen, setShareOpen] = useState(false)

  function hydrate(data) {
    setProject(data)
    setBriefDoc(data.brief?.markdown_content || '')
    if (Array.isArray(data.conversations)) {
      setConversations(data.conversations)
      try {
        sessionStorage.setItem(`briefready-chat-${data.id}`, JSON.stringify(data.conversations))
      } catch {
        // ignore storage quota errors
      }
    }
    const map = {}
    for (const q of data.clarification_questions || []) {
      map[q.id] = {
        question_id: q.id,
        status: q.status || 'unanswered',
        answer_text: q.answer_text || '',
        skip_reason: q.skip_reason || '',
      }
    }
    setAnswers(map)
  }

  const cleanupVoiceResources = () => {
    if (voiceDataChannelRef.current) {
      voiceDataChannelRef.current.onmessage = null
      voiceDataChannelRef.current.onclose = null
      try {
        if (voiceDataChannelRef.current.readyState === 'open') {
          voiceDataChannelRef.current.send(JSON.stringify({ event_type: 'interaction.disconnect' }))
        }
        voiceDataChannelRef.current.close()
      } catch {
        // The data channel may already be closed.
      }
      voiceDataChannelRef.current = null
    }
    if (voicePeerRef.current) {
      voicePeerRef.current.ontrack = null
      voicePeerRef.current.onconnectionstatechange = null
      voicePeerRef.current.oniceconnectionstatechange = null
      voicePeerRef.current.close()
      voicePeerRef.current = null
    }
    if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach((track) => track.stop())
      voiceStreamRef.current = null
    }
    if (voiceRemoteAudioRef.current) {
      voiceRemoteAudioRef.current.pause()
      voiceRemoteAudioRef.current.srcObject = null
      voiceRemoteAudioRef.current.remove()
      voiceRemoteAudioRef.current = null
    }
    try {
      voiceMicSourceRef.current?.disconnect()
    } catch {
      // ignore disconnect errors
    }
    try {
      voiceRemoteSourceRef.current?.disconnect()
    } catch {
      // ignore disconnect errors
    }
    voiceMicSourceRef.current = null
    voiceMicAnalyserRef.current = null
    voiceRemoteSourceRef.current = null
    voiceRemoteAnalyserRef.current = null
    if (voiceAudioCtxRef.current) {
      if (voiceAudioCtxRef.current.state !== 'closed') {
        voiceAudioCtxRef.current.close().catch(() => {})
      }
      voiceAudioCtxRef.current = null
    }
  }

  const stopVoice = (returnToTextChat = true) => {
    voiceSessionLockRef.current = false
    voiceIntentionalStopRef.current = true
    setVoiceActive(false)
    voiceMutedRef.current = false
    setVoiceMuted(false)
    cleanupVoiceResources()
    if (returnToTextChat) {
      setVoiceStatus('Ready')
      setVoiceMessage('')
    }
  }

  useEffect(() => () => stopVoice(true), [])

  const updateVoiceCaption = (role, text, partial, id) => {
    if (!text) return
    setVoiceCaptions((current) => {
      const key = `${role}:${id || 'live'}`
      const index = current.findIndex((entry) => entry.key === key)
      const next = [...current]
      const entry = { key, role, text, partial }
      if (index >= 0) next[index] = entry
      else next.push(entry)
      return next.slice(-6)
    })
  }

  const startVoice = async () => {
    if (voiceSessionLockRef.current) return
    voiceSessionLockRef.current = true
    voiceIntentionalStopRef.current = false
    setVoiceActive(true)
    setVoiceStatus('Connecting')
    setVoiceMessage('')
    setVoiceCaptions([])
    voiceMutedRef.current = false
    setVoiceMuted(false)
    voiceServerErrorRef.current = ''
    voiceUserTranscriptRef.current.clear()
    voiceAssistantTranscriptRef.current.clear()
    voiceTurnStartRef.current = null
    voiceFirstAudioLoggedRef.current = false

    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
    } catch (error) {
      voiceSessionLockRef.current = false
      setVoiceActive(true)
      setVoiceStatus('Error')
      setVoiceMessage(error?.name === 'NotAllowedError'
        ? 'Microphone access was not allowed. Enable microphone permission in your browser to talk with Kyra.'
        : 'Could not access the microphone. Check your audio device or continue using text chat.')
      return
    }

    if (voiceIntentionalStopRef.current) {
      stream.getTracks().forEach((track) => track.stop())
      voiceSessionLockRef.current = false
      return
    }

    voiceStreamRef.current = stream

    // Set up Web Audio API analyser for real-time microphone volume reactivity
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        const audioCtx = new AudioCtx()
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume().catch(() => {})
        }
        const micSource = audioCtx.createMediaStreamSource(stream)
        const micAnalyser = audioCtx.createAnalyser()
        micAnalyser.fftSize = 256
        micAnalyser.smoothingTimeConstant = 0.78
        micSource.connect(micAnalyser)
        voiceAudioCtxRef.current = audioCtx
        voiceMicSourceRef.current = micSource
        voiceMicAnalyserRef.current = micAnalyser
      }
    } catch {
      // Continue without analyser if Web Audio API is restricted
    }

    try {
      const projectContext = [
        `Project: ${project?.title || 'Untitled BriefReady project'}`,
        project?.analysis?.source_text ? `Source brief: ${String(project.analysis.source_text).slice(0, 6000)}` : '',
        project?.brief?.markdown_content ? `Structured brief: ${String(project.brief.markdown_content).slice(0, 6000)}` : '',
        Array.isArray(project?.requirements)
          ? `Requirements: ${project.requirements.slice(0, 40).map((r) => `${r.req_code || ''}: ${r.description || ''}`).join('\n')}`
          : '',
      ].filter(Boolean).join('\n\n')

      const credentialResponse = await api('/voice/gemini/session', 'POST', {
        project_context: projectContext,
      })
      if (voiceIntentionalStopRef.current) {
        cleanupVoiceResources()
        voiceSessionLockRef.current = false
        return
      }

      const { interactionId, authToken } = credentialResponse
      if (!interactionId || !authToken) {
        throw new Error('Gemini Live did not return an ephemeral interaction credential.')
      }

      const peer = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      })
      voicePeerRef.current = peer
      stream.getAudioTracks().forEach((track) => peer.addTrack(track, stream))

      const dataChannel = peer.createDataChannel('events')
      voiceDataChannelRef.current = dataChannel
      const outputTranscript = new Map()
      const inputTranscript = new Map()

      peer.ontrack = (event) => {
        console.info('[Kyra Voice] Gemini remote audio track received')
        const remoteStream = event.streams[0] || new MediaStream([event.track])
        const remoteAudio = document.createElement('audio')
        remoteAudio.autoplay = true
        remoteAudio.playsInline = true
        remoteAudio.muted = voiceMutedRef.current
        remoteAudio.srcObject = remoteStream
        voiceRemoteAudioRef.current = remoteAudio

        try {
          const audioCtx = voiceAudioCtxRef.current
          if (audioCtx && audioCtx.state !== 'closed') {
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
            const remoteSource = audioCtx.createMediaStreamSource(remoteStream)
            const remoteAnalyser = audioCtx.createAnalyser()
            remoteAnalyser.fftSize = 256
            remoteAnalyser.smoothingTimeConstant = 0.75
            remoteSource.connect(remoteAnalyser)
            voiceRemoteSourceRef.current = remoteSource
            voiceRemoteAnalyserRef.current = remoteAnalyser
          }
        } catch {
          // Ignore remote analyser errors
        }

        remoteAudio.play().catch((error) => {
          console.error('[Kyra Voice] Gemini remote audio autoplay failed', error)
          setVoiceMessage('Tap Mute/Unmute once to allow audio playback.')
        })
      }

      dataChannel.onopen = () => {
        console.info('[Kyra Voice] Gemini Live events channel open')
        setVoiceStatus('Listening')
        setVoiceMessage('')
      }

      dataChannel.onmessage = (message) => {
        let event
        try {
          event = JSON.parse(message.data)
        } catch (error) {
          console.error('[Kyra Voice] Invalid Gemini Live event JSON', error)
          return
        }

        const type = event.event_type || event.type
        if (type === 'input.transcript.start') {
          inputTranscript.set(event.transcript_id, [])
          setVoiceStatus('Listening')
        } else if (type === 'input.transcript.delta' && event.text) {
          const parts = inputTranscript.get(event.transcript_id) || []
          parts.push(event.text)
          inputTranscript.set(event.transcript_id, parts)
          updateVoiceCaption('user', parts.join(''), true, event.transcript_id)
        } else if (type === 'input.transcript.stop') {
          const text = (inputTranscript.get(event.transcript_id) || []).join('')
          if (text) updateVoiceCaption('user', text, false, event.transcript_id)
          inputTranscript.delete(event.transcript_id)
          setVoiceStatus('Thinking')
        } else if (type === 'output.transcript.start') {
          outputTranscript.set(event.transcript_id, [])
          setVoiceStatus('Speaking')
        } else if (
          type === 'output.transcript.delta'
          && event.transcription_type !== 'interim'
          && event.text
        ) {
          const parts = outputTranscript.get(event.transcript_id) || []
          parts.push(event.text)
          outputTranscript.set(event.transcript_id, parts)
          setVoiceStatus('Speaking')
          updateVoiceCaption('assistant', parts.join(''), true, event.transcript_id)
        } else if (type === 'output.transcript.stop') {
          const text = (outputTranscript.get(event.transcript_id) || []).join('')
          if (text) updateVoiceCaption('assistant', text, false, event.transcript_id)
          outputTranscript.delete(event.transcript_id)
        } else if (type === 'output.audio.stop') {
          setVoiceStatus('Ready')
        } else if (type === 'interaction.status_update') {
          const status = String(event.status || '').toLowerCase()
          if (status === 'idle') setVoiceStatus('Ready')
          else if (status === 'in_progress') setVoiceStatus('Thinking')
        } else if (type === 'error') {
          const message = event.error?.message || event.message || 'Gemini Live reported an error.'
          console.error('[Kyra Voice] Gemini Live error', event)
          voiceServerErrorRef.current = message
          setVoiceMessage(message)
          setVoiceStatus('Error')
        }
      }

      peer.onconnectionstatechange = () => {
        console.info('[Kyra Voice] Gemini WebRTC state', peer.connectionState)
        if (peer.connectionState === 'connected') setVoiceStatus('Listening')
        else if (peer.connectionState === 'failed') {
          setVoiceStatus('Error')
          setVoiceMessage('The Gemini Live connection failed.')
        } else if (peer.connectionState === 'disconnected' && !voiceIntentionalStopRef.current) {
          setVoiceStatus('Error')
          setVoiceMessage('The Gemini Live connection was disconnected.')
        }
      }

      peer.oniceconnectionstatechange = () => {
        console.info('[Kyra Voice] Gemini ICE state', peer.iceConnectionState)
      }

      const offer = await peer.createOffer()
      await peer.setLocalDescription(offer)
      if (!peer.localDescription?.sdp) throw new Error('WebRTC SDP offer was not created.')

      const sdpResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/interactions/${interactionId}:webrtc?auth_token=${encodeURIComponent(authToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ offer_sdp: peer.localDescription.sdp }),
        }
      )
      const sdpResult = await sdpResponse.json().catch(() => ({}))
      if (!sdpResponse.ok) {
        const sdpMsg = sdpResult?.error?.message || sdpResult?.message
        throw new Error(sdpMsg ? `Gemini Live WebRTC failed (HTTP ${sdpResponse.status}): ${sdpMsg}` : `Gemini Live SDP negotiation failed (HTTP ${sdpResponse.status}).`)
      }
      const answerSdp = sdpResult.answer_sdp || sdpResult.answerSdp || sdpResult.sdp
      if (!answerSdp) throw new Error('Gemini Live did not return an SDP answer.')
      if (voiceIntentionalStopRef.current) {
        cleanupVoiceResources()
        voiceSessionLockRef.current = false
        return
      }
      await peer.setRemoteDescription({ type: 'answer', sdp: answerSdp })
      console.info('[Kyra Voice] Gemini Live WebRTC negotiation completed')
    } catch (error) {
      console.error('[Kyra Voice] Failed to start Gemini Live voice', error)
      cleanupVoiceResources()
      voiceSessionLockRef.current = false
      if (!voiceIntentionalStopRef.current) {
        const rawMsg = String(error?.message || '')
        const friendlyMsg = rawMsg === 'Not Found'
          ? 'Voice session endpoint (/api/voice/gemini/session) returned 404 Not Found. Verify the Python backend is deployed with the voice route.'
          : rawMsg || 'Could not start Gemini Live voice.'
        setVoiceActive(true)
        setVoiceStatus('Error')
        setVoiceMessage(friendlyMsg)
      }
    }
  }

  const toggleVoiceMute = () => {
    setVoiceMuted((current) => {
      const next = !current
      voiceMutedRef.current = next
      if (voiceStreamRef.current) {
        voiceStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next
        })
      }
      if (voiceRemoteAudioRef.current) {
        voiceRemoteAudioRef.current.muted = next
        if (!next) {
          voiceRemoteAudioRef.current.play().catch(() => {})
        }
      }
      return next
    })
  }

  useEffect(() => {
    try {
      sessionStorage.setItem(`briefready-tab-${id}`, tab)
    } catch {
      // ignore
    }
  }, [id, tab])

  useEffect(() => {
    setProject(null)
    let active = true
    api(`/projects/${id}/conversations?limit=100`)
      .then((msgs) => {
        if (!active) return
        setConversations(msgs)
        try {
          sessionStorage.setItem(`briefready-chat-${id}`, JSON.stringify(msgs))
        } catch {
          // ignore
        }
      })
      .catch(() => {})

    api(`/projects/${id}`)
      .then((data) => {
        if (active) hydrate(data)
      })
      .catch((e) => {
        if (!active) return
        setError('')
        hydrate({
          id,
          title: 'Untitled BriefReady Project',
          domain: 'Web Development',
          status: 'draft',
          brief: { markdown_content: '' },
          analysis: { source_text: '', contradictions: [] },
          requirements: [],
          clarification_questions: [],
          conversations: [],
        })
        setNotice(`Project API unavailable: ${e.message}. Voice chat remains available.`)
      })

    return () => {
      active = false
    }
  }, [id])

  async function runAction(label, fn) {
    setBusy(label)
    setError('')
    setNotice('')
    try {
      await fn()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  const reqs = project?.requirements || []
  const openQuestionsCount = (project?.clarification_questions || []).filter(
    (q) => (answers[q.id]?.status ?? q.status) === 'unanswered'
  ).length
  const hasContradictionsFlag = (project?.analysis?.contradictions || []).length > 0
  const liveCompleteness = project
    ? calculateCompleteness(
        reqs,
        (project.clarification_questions || []).map((q) => ({
          ...q,
          status: answers[q.id]?.status ?? q.status,
          answer_text: answers[q.id]?.answer_text ?? q.answer_text,
        }))
      )
    : null

  useEffect(() => {
    if (!project) return
    if (busy) {
      notifyKyra({ state: 'analysing', title: 'Kyra Working', tip: busy })
    } else if (error) {
      notifyKyra({ state: 'error', title: 'Needs Attention', tip: error })
    } else if (hasContradictionsFlag) {
      notifyKyra({ state: 'confused', title: 'Contradiction Found', tip: 'Conflicting client instructions detected in Overview & Source.' })
    } else if (liveCompleteness && liveCompleteness.percentage === 100 && liveCompleteness.total > 0) {
      notifyKyra({ state: 'celebrating', title: 'Brief Complete!', tip: '100% of requirements are confirmed and ready to export.' })
    } else if (openQuestionsCount > 0) {
      notifyKyra({ state: 'guiding', title: 'Clarifications Open', tip: `${openQuestionsCount} question(s) left to reach 100% completeness.` })
    }
  }, [project, busy, error, hasContradictionsFlag, liveCompleteness?.percentage, liveCompleteness?.total, openQuestionsCount])

  if (!project) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-8">
        <div className="glass-panel mb-4 rounded-3xl p-5 md:p-6">
          <div className="flex items-center gap-4">
            <Mascot size={70} state={error ? 'error' : 'analysing'} />
            <div>
              <h1 className="font-display text-2xl font-bold text-text-main md:text-3xl">Project Workspace</h1>
              <p className="mt-0.5 text-xs font-semibold text-emerald-accent">
                {error || 'Loading your project analysis...'}
              </p>
            </div>
          </div>
          <CompletenessMeter
            percentage={0}
            total={0}
            isProcessing={!error}
            activeStatus="Understanding"
            statusDetail={error ? '' : 'Loading project completeness from backend...'}
            className="mt-4"
          />
        </div>
        {error && (
          <p role="alert" className="text-center font-semibold text-gold">
            {error}
          </p>
        )}
        <KyraVoiceModal
        open={voiceActive}
        status={voiceStatus}
        muted={voiceMuted}
        captions={voiceCaptions}
        errorMessage={voiceMessage}
        micAnalyserRef={voiceMicAnalyserRef}
        remoteAnalyserRef={voiceRemoteAnalyserRef}
        onToggleMute={toggleVoiceMute}
        onEnd={() => stopVoice(true)}
        onRetry={() => {
          stopVoice(true)
          setTimeout(() => startVoice(), 60)
        }}
      />
    </main>
    )
  }

  const confirmedCount = reqs.filter((r) => r.classification === 'Confirmed').length
  const unclearCount = reqs.filter((r) => r.classification === 'Unclear').length
  const missingCount = reqs.filter((r) => r.classification === 'Missing').length
  const liveQuestions = (project.clarification_questions || []).map((q) => {
    const draft = answers[q.id]
    if (!draft) return q
    return {
      ...q,
      status: draft.status ?? q.status,
      answer_text: draft.answer_text ?? q.answer_text,
    }
  })
  const openQuestions = liveQuestions.filter((q) => q.status === 'unanswered')
  const hasContradictions = (project.analysis?.contradictions || []).length > 0

  const filteredReqs = reqFilter === 'All' ? reqs : reqs.filter((r) => r.classification === reqFilter)
  const completeness = calculateCompleteness(reqs, liveQuestions)
  const isProcessing = Boolean(busy)
  const activeKyraStatus = busy ? resolveKyraStatus(busy) : null

  const mascotState = busy
    ? 'analysing'
    : error
      ? 'error'
      : hasContradictions
        ? 'confused'
        : openQuestions.length > 0
          ? 'guiding'
          : 'celebrating'

  const mascotMsg = busy
    ? busy
    : hasContradictions
      ? 'I spotted conflicting instructions — check Overview & Source to resolve them.'
      : openQuestions.length > 0
        ? `I have ${openQuestions.length} clarification question(s) before we finalise this brief.`
        : 'Your brief is ready! Let’s review and export it together.'

  return (
    <main className="mx-auto max-w-7xl px-5 py-8">
      {/* Header + Top-Level Live Completeness Meter */}
      <div className="glass-panel mb-6 rounded-3xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Mascot size={70} state={mascotState} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-primary/15 px-3 py-0.5 text-xs font-bold text-emerald-accent">
                  {project.domain}
                </span>
                <span className="rounded-full bg-gold/20 px-3 py-0.5 text-xs font-bold uppercase text-gold">
                  {project.status}
                </span>
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-text-main md:text-3xl">{project.title}</h1>
              <p className="mt-0.5 text-xs font-semibold text-emerald-accent">{mascotMsg}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/55 bg-surface px-4 py-2 text-xs font-bold text-gold hover:bg-gold/15"
            >
              <Share2 className="h-3.5 w-3.5" /> Share for Client Review
            </button>
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() =>
                runAction('Re-analyzing requirements...', async () => {
                  const updated = await api(`/projects/${project.id}/reanalyze`, 'POST')
                  hydrate(updated)
                  setNotice('Requirements re-analyzed.')
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-primary/40 bg-surface px-4 py-2 text-xs font-bold text-emerald-accent hover:bg-surface-elevated disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Re-analyze
            </button>
            <Link
              to="/app"
              className="rounded-full bg-emerald-primary px-4 py-2 text-xs font-bold text-bg hover:bg-emerald-accent"
            >
              New Analysis
            </Link>
          </div>
        </div>

        <CompletenessMeter
          percentage={completeness.percentage}
          confirmed={completeness.confirmed}
          unclear={completeness.unclear}
          missing={completeness.missing}
          total={completeness.total}
          openQuestions={completeness.openQuestions}
          answeredQuestions={completeness.answeredQuestions}
          isProcessing={isProcessing}
          activeStatus={activeKyraStatus}
          statusDetail={busy}
          className="mt-4"
        />
      </div>

      {/* Summary Metrics */}
      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="card-editorial rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-emerald-accent">Confirmed</p>
          <p className="mt-1 font-display text-2xl font-bold text-text-main">{confirmedCount}</p>
        </div>
        <div className="card-editorial rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-gold">Unclear</p>
          <p className="mt-1 font-display text-2xl font-bold text-text-main">{unclearCount}</p>
        </div>
        <div className="card-editorial rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-emerald-soft">Missing</p>
          <p className="mt-1 font-display text-2xl font-bold text-text-main">{missingCount}</p>
        </div>
        <div className="card-editorial rounded-2xl p-4">
          <p className="text-xs font-bold uppercase text-text-muted">Open Questions</p>
          <p className="mt-1 font-display text-2xl font-bold text-text-main">{openQuestions.length}</p>
        </div>
      </div>

      {/* Missing Details & Improvement Suggestions */}
      <section className="card-editorial mb-6 rounded-2xl p-5" aria-label="Completeness Details">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase text-emerald-soft">Missing Details</p>
            {completeness.missingDetails.length === 0 ? (
              <p className="mt-1 text-xs text-text-muted">No missing decisions remaining.</p>
            ) : (
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-text-main">
                {completeness.missingDetails.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-gold">Improvement Suggestions</p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-text-muted">
              {completeness.suggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {busy && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-primary/35 bg-emerald-primary/15 p-3.5 text-sm font-semibold text-emerald-accent">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{busy}</span>
        </div>
      )}
      {notice && (
        <div className="mb-5 rounded-2xl border border-emerald-primary/35 bg-surface p-3.5 text-sm font-semibold text-emerald-accent">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="mb-5 rounded-2xl border border-gold bg-gold/15 p-3.5 text-sm font-semibold text-text-main">
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-emerald-primary/20 pb-3">
        {TABS.map((t) => {
          const active = tab === t.id
          const pendingSuggestions =
            t.id === 'feedback'
              ? (project.feedback_suggestions || []).filter((s) => s.status === 'pending').length
              : 0
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                active ? 'text-bg' : 'bg-surface/70 text-text-muted hover:text-text-main'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="result-tab-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="absolute inset-0 rounded-full bg-emerald-primary shadow-xs"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {t.label}
                {pendingSuggestions > 0 && (
                  <span className="rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold text-ink">
                    {pendingSuggestions}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: Overview & Source */}
      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="card-editorial rounded-2xl p-6">
              <h2 className="font-display text-xl font-bold text-text-main">Project Summary</h2>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                {project.analysis?.project_summary || 'No summary generated.'}
              </p>

              {project.analysis?.detected_objectives?.length > 0 && (
                <>
                  <h3 className="mt-5 font-display text-base font-bold text-emerald-accent">Detected Objectives</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text-main">
                    {project.analysis.detected_objectives.map((obj, i) => (
                      <li key={i}>{obj}</li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            {project.analysis?.contradictions?.length > 0 && (
              <section className="rounded-2xl border border-gold/50 bg-gold/10 p-6">
                <div className="flex items-center gap-2 font-display text-xl font-bold text-text-main">
                  <GitCompare className="h-5 w-5 text-gold" />
                  Contradictions Detected
                </div>
                <div className="mt-4 space-y-3">
                  {project.analysis.contradictions.map((c, i) => (
                    <div key={i} className="rounded-xl bg-surface/90 p-4 text-sm">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-lg border border-emerald-primary/25 p-2.5">
                          <span className="text-xs font-bold text-emerald-accent">Statement A</span>
                          <p className="mt-1 font-medium text-text-main">{c.statement_a}</p>
                        </div>
                        <div className="rounded-lg border border-gold/40 p-2.5">
                          <span className="text-xs font-bold text-gold">Statement B</span>
                          <p className="mt-1 font-medium text-text-main">{c.statement_b}</p>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-text-muted">{c.explanation}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {project.analysis?.ambiguities?.length > 0 && (
              <section className="card-editorial rounded-2xl p-6">
                <h2 className="font-display text-xl font-bold text-text-main">Detected Ambiguities</h2>
                <div className="mt-3 space-y-2.5">
                  {project.analysis.ambiguities.map((a, i) => (
                    <div key={i} className="rounded-xl border border-emerald-primary/20 bg-bg-secondary p-3.5 text-sm">
                      <span className="font-mono font-bold text-emerald-accent">“{a.term}”</span>
                      <p className="mt-1 text-text-muted">{a.reason}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <section className="card-editorial rounded-2xl p-6">
              <h2 className="font-display text-xl font-bold text-text-main">Original Client Input</h2>
              <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-emerald-primary/20 bg-bg-secondary p-4 font-sans text-sm leading-relaxed text-text-main">
                {project.analysis?.source_text || 'No input recorded.'}
              </pre>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Requirements Classification Engine */}
      {tab === 'requirements' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Confirmed', 'Unclear', 'Missing'].map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setReqFilter(cls)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  reqFilter === cls
                    ? 'bg-emerald-primary text-bg'
                    : 'border border-emerald-primary/25 bg-surface text-text-muted hover:text-text-main'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
            {filteredReqs.map((r, idx) => {
              const isConfirmed = r.classification === 'Confirmed'
              const isUnclear = r.classification === 'Unclear'
              const Icon = isConfirmed ? CheckCircle2 : isUnclear ? AlertTriangle : HelpCircle
              const badgeColor = isConfirmed
                ? 'bg-emerald-primary/15 text-emerald-accent'
                : isUnclear
                  ? 'bg-gold/20 text-gold'
                  : 'bg-surface-elevated text-emerald-soft'

              return (
                <motion.article
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 14, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.035, 0.28), ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -3 }}
                  className="card-editorial flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeColor}`}>
                        <Icon className="h-3.5 w-3.5" />
                        {r.classification}
                      </span>
                      <span className="font-mono text-xs text-text-muted">{r.req_code}</span>
                    </div>

                    <h3 className="mt-3 font-display text-base font-bold text-text-main">{r.description}</h3>

                    {r.evidence && (
                      <blockquote className="mt-2 rounded-lg border-l-4 border-emerald-primary bg-bg-secondary px-3 py-2 text-xs italic text-emerald-accent">
                        “{r.evidence}”
                      </blockquote>
                    )}

                    <p className="mt-2 text-xs leading-relaxed text-text-muted">{r.explanation}</p>
                    {r.notes && (
                      <p className="mt-2 rounded-lg bg-emerald-primary/10 px-2.5 py-1.5 text-xs text-emerald-accent">
                        Note: {r.notes}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-primary/15 pt-3 text-xs">
                    <select
                      aria-label={`Change classification for ${r.req_code}`}
                      value={r.classification}
                      onChange={(e) =>
                        runAction('Updating requirement...', async () => {
                          const updated = await api(`/projects/${project.id}/requirements/${r.id}`, 'PATCH', {
                            classification: e.target.value,
                          })
                          hydrate(updated)
                        })
                      }
                      className="br-input rounded-lg px-2 py-1 text-xs font-semibold"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Unclear">Unclear</option>
                      <option value="Missing">Missing</option>
                    </select>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction('Updating status...', async () => {
                            const nextStatus = r.resolution_status === 'resolved' ? 'reopened' : 'resolved'
                            const updated = await api(`/projects/${project.id}/requirements/${r.id}`, 'PATCH', {
                              resolution_status: nextStatus,
                            })
                            hydrate(updated)
                          })
                        }
                        className="font-semibold text-emerald-accent underline"
                      >
                        {r.resolution_status === 'resolved' ? 'Reopen' : 'Mark resolved'}
                      </button>
                      {pendingDeleteReqId === r.id ? (
                        <span className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPendingDeleteReqId(null)
                              runAction('Removing requirement...', async () => {
                                const updated = await api(`/projects/${project.id}/requirements/${r.id}`, 'DELETE')
                                hydrate(updated)
                              })
                            }}
                            className="font-bold text-gold underline"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteReqId(null)}
                            className="text-text-muted hover:text-text-main"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${r.req_code}`}
                          onClick={() => setPendingDeleteReqId(r.id)}
                          className="text-text-muted hover:text-text-main"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              )
            })}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* TAB 3: Clarification Engine */}
      {tab === 'clarifications' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text-muted">
              Answer client questions below, then click <strong>Submit & Refine Brief</strong> to dynamically re-analyze.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const text = (project.clarification_questions || [])
                    .map((q) => `${q.q_code}: ${q.question_text}`)
                    .join('\n')
                  navigator.clipboard.writeText(text)
                  setNotice('Questions copied to clipboard.')
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-primary/35 bg-surface px-4 py-2 text-xs font-bold text-emerald-accent hover:bg-surface-elevated"
              >
                <ClipboardCopy className="h-3.5 w-3.5" /> Copy Questions
              </button>
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() =>
                  runAction('Refining requirements & updating brief...', async () => {
                    const payload = Object.values(answers)
                    const updated = await api(`/projects/${project.id}/answers`, 'POST', {
                      answers: payload,
                      reanalyze: true,
                    })
                    hydrate(updated)
                    setNotice('Brief refined from client answers!')
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-primary px-5 py-2 text-xs font-bold text-bg hover:bg-emerald-accent disabled:opacity-40"
              >
                Submit & Refine Brief
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {(project.clarification_questions || []).map((q) => {
              const entry = answers[q.id] || { question_id: q.id, status: q.status, answer_text: '', skip_reason: '' }
              return (
                <div key={q.id} className="card-editorial rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-accent">{q.q_code}</span>
                      <span className="rounded-full bg-bg-secondary px-2.5 py-0.5 text-xs font-semibold text-text-main">
                        {q.category}
                      </span>
                      <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-bold uppercase text-gold">
                        {q.priority}
                      </span>
                    </div>
                    <select
                      aria-label={`Status for ${q.q_code}`}
                      value={entry.status}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: { ...entry, status: e.target.value },
                        }))
                      }
                      className="br-input rounded-lg px-2.5 py-1 text-xs font-semibold"
                    >
                      <option value="unanswered">Unanswered</option>
                      <option value="answered">Answered</option>
                      <option value="undecided">Undecided</option>
                      <option value="skipped">Skipped</option>
                    </select>
                  </div>

                  <p className="mt-2 font-display text-base font-bold text-text-main">{q.question_text}</p>
                  {q.reason && <p className="mt-1 text-xs text-text-muted">Why this matters: {q.reason}</p>}

                  {q.choices?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {q.choices.map((choice) => (
                        <button
                          key={choice}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: { ...entry, status: 'answered', answer_text: choice },
                            }))
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                            entry.answer_text === choice
                              ? 'border-emerald-primary bg-emerald-primary text-bg'
                              : 'border-emerald-primary/25 bg-bg-secondary text-text-main hover:border-emerald-accent'
                          }`}
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={entry.answer_text}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: {
                          ...entry,
                          status: e.target.value.trim() ? 'answered' : entry.status,
                          answer_text: e.target.value,
                        },
                      }))
                    }
                    placeholder="Enter client's answer..."
                    className="br-input mt-3 w-full rounded-xl p-3 text-sm"
                  />
                </div>
              )
            })}
          </div>

          <div className="card-editorial flex flex-wrap items-center gap-3 rounded-2xl p-4">
            <input
              type="text"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Add a custom clarification question..."
              className="br-input min-w-[240px] flex-1 rounded-xl px-3.5 py-2 text-sm"
            />
            <button
              type="button"
              disabled={!newQuestion.trim() || Boolean(busy)}
              onClick={() =>
                runAction('Adding question...', async () => {
                  const updated = await api(`/projects/${project.id}/clarifications`, 'POST', {
                    question_text: newQuestion.trim(),
                  })
                  setNewQuestion('')
                  hydrate(updated)
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-primary px-4 py-2 text-xs font-bold text-bg hover:bg-emerald-accent disabled:opacity-40"
            >
              <MessageSquarePlus className="h-4 w-4" /> Add Question
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: Persistent Kyra Assistant Conversation */}
      {tab === 'chat' && (
        <div className="card-editorial space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 border-b border-gold/20 pb-3">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="h-5 w-5 text-gold" />
              <div>
                <h2 className="font-display text-xl font-bold text-text-main">Kyra Project Conversation</h2>
                <p className="text-xs text-text-muted">
                  Persisted per project — ask Kyra about unclear requirements, risks, or next steps.
                </p>
              </div>
            </div>
            {conversations[0]?.conversation_id && (
              <span className="font-mono text-[11px] text-text-muted">
                ID: {conversations[0].conversation_id.slice(0, 8)}
              </span>
            )}
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {conversations.length === 0 ? (
              <div className="rounded-xl border border-gold/20 bg-bg-secondary/60 p-5 text-center text-sm text-text-muted">
                No conversation messages yet. Ask Kyra anything about this project below!
              </div>
            ) : (
              conversations.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col rounded-2xl p-3.5 text-sm ${
                    m.role === 'user'
                      ? 'ml-auto max-w-[82%] bg-emerald-primary text-bg'
                      : 'mr-auto max-w-[86%] border border-gold/25 bg-bg-secondary text-text-main'
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-3 text-[11px] opacity-75">
                    <span className="font-bold uppercase">{m.role === 'user' ? 'You' : 'Kyra'}</span>
                    <span>{new Date(m.created_at).toLocaleTimeString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const msg = chatInput.trim()
              if (!msg || chatSending) return
              setChatSending(true)
              setError('')
              try {
                const updated = await api(`/projects/${project.id}/conversations`, 'POST', {
                  message: msg,
                  conversation_id: conversations[0]?.conversation_id || null,
                })
                setConversations(updated)
                try {
                  sessionStorage.setItem(`briefready-chat-${project.id}`, JSON.stringify(updated))
                } catch {
                  // ignore
                }
                setChatInput('')
              } catch (err) {
                setError(err.message)
              } finally {
                setChatSending(false)
              }
            }}
            className="flex flex-wrap gap-2.5 pt-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask Kyra about missing details, scope, or clarification strategy..."
              className="br-input min-w-[240px] flex-1 rounded-full px-4 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={voiceActive ? () => stopVoice(true) : startVoice}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold ${
                voiceActive
                  ? 'border border-gold/40 bg-gold/10 text-gold'
                  : 'border border-emerald-primary/35 bg-surface-elevated/70 text-text-main'
              }`}
            >
              {voiceActive ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-3.5 w-3.5" />}
              {voiceActive ? 'Stop' : 'Voice'}
            </button>
            <button
              type="submit"
              disabled={!chatInput.trim() || chatSending}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-primary px-5 py-2.5 text-xs font-bold text-bg transition-all hover:opacity-90 disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              {chatSending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: Structured Brief & Export */}
      {tab === 'brief' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-accent" />
              <h2 className="font-display text-xl font-bold text-text-main">
                Project Brief (v{project.brief?.version_number || 1})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(busy) || !briefDoc.trim()}
                onClick={() =>
                  runAction('Saving new brief version...', async () => {
                    const updated = await api(`/projects/${project.id}/brief`, 'PUT', {
                      markdown_content: briefDoc,
                      change_summary: 'Edited brief in workspace',
                    })
                    hydrate(updated)
                    setNotice('Saved new brief version.')
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-primary px-4 py-2 text-xs font-bold text-bg hover:bg-emerald-accent disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5" /> Save Version
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(briefDoc)
                  setNotice('Brief copied to clipboard.')
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-primary/35 bg-surface px-3.5 py-2 text-xs font-bold text-emerald-accent hover:bg-surface-elevated"
              >
                <ClipboardCopy className="h-3.5 w-3.5" /> Copy
              </button>

              {['pdf', 'docx', 'md', 'json'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={async () => {
                    setError('')
                    try {
                      await downloadExport(project.id, fmt)
                      setNotice(`Exported ${fmt.toUpperCase()}.`)
                    } catch (e) {
                      setError(e.message)
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-primary/30 bg-surface px-3.5 py-2 text-xs font-bold uppercase text-text-main hover:border-emerald-accent"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-accent" />
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <textarea
            aria-label="Editable project brief"
            rows={22}
            value={briefDoc}
            onChange={(e) => setBriefDoc(e.target.value)}
            className="br-input w-full rounded-2xl p-5 font-mono text-sm leading-relaxed"
          />

          {project.brief_versions?.length > 1 && (
            <div className="card-editorial rounded-2xl p-4">
              <p className="text-xs font-bold uppercase text-text-muted">Previous Versions</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {project.brief_versions.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setBriefDoc(v.markdown_content)}
                    className="rounded-full border border-emerald-primary/25 bg-bg-secondary px-3 py-1 text-xs font-semibold text-text-main hover:border-emerald-accent"
                  >
                    v{v.version_number} — {v.change_summary}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: Client Feedback */}
      {tab === 'feedback' && (
        <ClientFeedbackPanel
          project={project}
          busy={busy}
          onOpenShare={() => setShareOpen(true)}
          onRevokeLink={(linkId) =>
            runAction('Revoking review link...', async () => {
              const updated = await api(`/projects/${project.id}/review-links/${linkId}/revoke`, 'POST')
              hydrate(updated)
              setNotice('Review link revoked.')
            })
          }
          onDecision={(suggestionId, decision) =>
            runAction(decision === 'accepted' ? 'Applying approved change...' : 'Recording rejection...', async () => {
              const updated = await api(
                `/projects/${project.id}/feedback-suggestions/${suggestionId}/decision`,
                'POST',
                { decision }
              )
              hydrate(updated)
              setNotice(decision === 'accepted' ? 'Change accepted and brief updated.' : 'Suggestion rejected.')
            })
          }
        />
      )}

      {/* TAB 5: Audit History */}
      {tab === 'history' && (
        <div className="space-y-6">
          {(project.brief_versions || []).length > 0 && (
            <div className="card-editorial rounded-2xl p-6">
              <p className="font-display text-xl font-bold text-text-main">Brief Revision History</p>
              <div className="mt-4 divide-y divide-emerald-primary/15">
                {[...(project.brief_versions || [])].reverse().map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <span className="font-mono text-xs font-bold text-emerald-accent">v{v.version_number}</span>
                      <span className="ml-2 font-semibold text-text-main">{v.change_summary}</span>
                    </div>
                    <span className="text-xs text-text-muted">{new Date(v.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card-editorial rounded-2xl p-6">
            <div className="flex items-center gap-2 font-display text-xl font-bold text-text-main">
              <HistoryIcon className="h-5 w-5 text-emerald-accent" />
              Change & Audit History
            </div>
            <div className="mt-4 divide-y divide-emerald-primary/15">
              {(project.history || []).map((h) => (
                <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <span className="font-mono text-xs font-bold text-emerald-accent">{h.action}</span>
                    <span className="ml-2 text-xs text-text-muted">by {h.actor}</span>
                    {h.details?.req_code && (
                      <span className="ml-2 text-xs font-semibold text-text-main">({h.details.req_code})</span>
                    )}
                  </div>
                  <span className="text-xs text-text-muted">{new Date(h.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <ShareReviewModal
        project={project}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onProjectUpdated={hydrate}
      />

      <KyraVoiceModal
        open={voiceActive}
        status={voiceStatus}
        muted={voiceMuted}
        captions={voiceCaptions}
        errorMessage={voiceMessage}
        micAnalyserRef={voiceMicAnalyserRef}
        remoteAnalyserRef={voiceRemoteAnalyserRef}
        onToggleMute={toggleVoiceMute}
        onEnd={() => stopVoice(true)}
        onRetry={() => {
          stopVoice(true)
          setTimeout(() => startVoice(), 60)
        }}
      />
    </main>
  )
}
