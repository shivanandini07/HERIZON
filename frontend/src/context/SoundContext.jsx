import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const SoundContext = createContext({
  enabled: false,
  volume: 0.35,
  toggleSound: () => {},
  setVolume: () => {},
  playChime: () => {},
  playTransition: () => {},
})

export function SoundProvider({ children }) {
  const [enabled, setEnabled] = useState(false)
  const [volume, setVolumeState] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem('briefready-sound-volume'))
      return Number.isFinite(saved) ? Math.max(0, Math.min(1, saved)) : 0.35
    } catch {
      return 0.35
    }
  })

  const ctxRef = useRef(null)
  const masterGainRef = useRef(null)
  const ambientNodesRef = useRef([])

  const ensureContext = useCallback(() => {
    if (typeof window === 'undefined') return null
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return null
      const ctx = new AudioCtx()
      const master = ctx.createGain()
      master.gain.value = enabled ? volume : 0
      master.connect(ctx.destination)
      ctxRef.current = ctx
      masterGainRef.current = master
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {})
    }
    return ctxRef.current
  }, [enabled, volume])

  const startAmbient = useCallback(() => {
    const ctx = ensureContext()
    if (!ctx || !masterGainRef.current || ambientNodesRef.current.length > 0) return

    const padGain = ctx.createGain()
    padGain.gain.value = 0.14
    padGain.connect(masterGainRef.current)

    // Warm forest-emerald harmonic chord (D2, A2, E3, F#3)
    const freqs = [73.42, 110.0, 164.81, 185.0]
    const nodes = []

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420
    filter.connect(padGain)

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator()
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.value = f
      const g = ctx.createGain()
      g.gain.value = idx === 0 ? 0.4 : 0.18
      osc.connect(g)
      g.connect(filter)
      osc.start()
      nodes.push(osc, g)
    })

    // Slow LFO breathing on the filter cutoff
    const lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 0.08
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 160
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()
    nodes.push(lfo, lfoGain, filter, padGain)

    ambientNodesRef.current = nodes
  }, [ensureContext])

  const stopAmbient = useCallback(() => {
    ambientNodesRef.current.forEach((n) => {
      try {
        if (typeof n.stop === 'function') n.stop()
        if (typeof n.disconnect === 'function') n.disconnect()
      } catch {
        // ignore
      }
    })
    ambientNodesRef.current = []
  }, [])

  useEffect(() => {
    if (masterGainRef.current && ctxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(enabled ? volume : 0, ctxRef.current.currentTime, 0.08)
    }
    if (enabled) {
      startAmbient()
    } else {
      stopAmbient()
    }
  }, [enabled, volume, startAmbient, stopAmbient])

  useEffect(() => () => stopAmbient(), [stopAmbient])

  const toggleSound = useCallback(() => {
    setEnabled((prev) => !prev)
  }, [])

  const setVolume = useCallback((v) => {
    const clamped = Math.max(0, Math.min(1, Number(v) || 0))
    setVolumeState(clamped)
    try {
      localStorage.setItem('briefready-sound-volume', String(clamped))
    } catch {
      // ignore
    }
  }, [])

  const playChime = useCallback(
    (freq = 587.33, duration = 0.22) => {
      if (!enabled) return
      const ctx = ensureContext()
      if (!ctx || !masterGainRef.current) return
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now)
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + duration)
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      osc.connect(gain)
      gain.connect(masterGainRef.current)
      osc.start(now)
      osc.stop(now + duration + 0.02)
    },
    [enabled, ensureContext]
  )

  const playTransition = useCallback(() => {
    playChime(440, 0.28)
  }, [playChime])

  return (
    <SoundContext.Provider value={{ enabled, volume, toggleSound, setVolume, playChime, playTransition }}>
      {children}
    </SoundContext.Provider>
  )
}

export function useSound() {
  return useContext(SoundContext)
}
