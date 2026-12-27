import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import Mascot from './Mascot'
import { useTheme } from '../context/ThemeContext'

/**
 * Experimental 3D Kyra character built with Three.js.
 * Preserves Kyra's exact BriefReady identity:
 * - Warm ivory (#F2EBDD) rounded head & face
 * - Deep forest (#102F27) visor screen
 * - Glowing ivory eyes with natural blinking & cursor tracking
 * - Sage (#78947F) side ear pods, top cap, and twin side antennae with emerald (#185844) tips
 * - Center antenna with glowing Gold (#B08A4F) orb
 * - Orbital particle halo & assembly animation support
 */
export default function Kyra3D({
  state = 'idle',
  size = 160,
  trackCursor = true,
  assemble = false,
  className = '',
  message = '',
  onClick,
}) {
  const mountRef = useRef(null)
  const { animationsPaused } = useTheme()
  const [webglFailed, setWebglFailed] = useState(false)
  const [poked, setPoked] = useState(false)
  const stateRef = useRef(state)
  const pokedRef = useRef(false)
  stateRef.current = state
  pokedRef.current = poked

  useEffect(() => {
    const el = mountRef.current
    if (!el || animationsPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      setWebglFailed(true)
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(size, size)
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50)
    camera.position.set(0, 0.15, 5.1)

    // Lighting matching BriefReady's warm ivory + emerald + gold studio aesthetic
    const ambient = new THREE.AmbientLight(0xf2ebdd, 1.15)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xf2ebdd, 1.35)
    keyLight.position.set(3, 4, 5)
    scene.add(keyLight)
    const rimLight = new THREE.PointLight(0xb08a4f, 1.8, 12)
    rimLight.position.set(-2.6, 1.8, 2.5)
    scene.add(rimLight)
    const emeraldFill = new THREE.PointLight(0x185844, 1.4, 12)
    emeraldFill.position.set(2.5, -1.8, 2.0)
    scene.add(emeraldFill)

    // Materials using exact brand palette
    const matIvory = new THREE.MeshStandardMaterial({ color: 0xf2ebdd, roughness: 0.35, metalness: 0.08 })
    const matForest = new THREE.MeshStandardMaterial({ color: 0x102f27, roughness: 0.25, metalness: 0.25 })
    const matSage = new THREE.MeshStandardMaterial({ color: 0x78947f, roughness: 0.4, metalness: 0.15 })
    const matEmerald = new THREE.MeshStandardMaterial({
      color: 0x185844,
      emissive: 0x185844,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
    const matGold = new THREE.MeshStandardMaterial({
      color: 0xb08a4f,
      emissive: 0xb08a4f,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.4,
    })
    const matEye = new THREE.MeshBasicMaterial({ color: 0xf2ebdd })

    const kyraGroup = new THREE.Group()
    scene.add(kyraGroup)

    const headGroup = new THREE.Group()
    kyraGroup.add(headGroup)

    // 1. Rounded Head
    const headGeo = new THREE.SphereGeometry(1.05, 36, 28)
    headGeo.scale(1.14, 0.92, 0.88)
    const head = new THREE.Mesh(headGeo, matIvory)
    headGroup.add(head)

    // 2. Dark Forest Visor Screen
    const visorGeo = new THREE.BoxGeometry(1.48, 0.92, 0.32)
    const visor = new THREE.Mesh(visorGeo, matForest)
    visor.position.set(0, -0.02, 0.76)
    headGroup.add(visor)

    // 3. Sage Top Cap
    const capGeo = new THREE.SphereGeometry(0.55, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.42)
    capGeo.scale(1.1, 0.45, 0.9)
    const cap = new THREE.Mesh(capGeo, matSage)
    cap.position.set(0, 0.84, 0)
    headGroup.add(cap)

    // 4. Side Ear Pods
    const earGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 20)
    earGeo.rotateZ(Math.PI / 2)
    const leftEar = new THREE.Mesh(earGeo, matSage)
    leftEar.position.set(-1.18, -0.02, 0)
    const rightEar = new THREE.Mesh(earGeo, matSage)
    rightEar.position.set(1.18, -0.02, 0)
    headGroup.add(leftEar, rightEar)

    // 5. Center Antenna + Gold Orb
    const stemGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12)
    const centerStem = new THREE.Mesh(stemGeo, matSage)
    centerStem.position.set(0, 1.15, 0)
    const goldOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), matGold)
    goldOrb.position.set(0, 1.4, 0)
    headGroup.add(centerStem, goldOrb)

    // 6. Twin Side Antennae + Emerald Tips
    const sideStemGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.38, 12)
    const leftStem = new THREE.Mesh(sideStemGeo, matSage)
    leftStem.position.set(-0.96, 0.65, 0)
    leftStem.rotation.z = 0.28
    const leftTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), matEmerald)
    leftTip.position.set(-1.02, 0.86, 0)

    const rightStem = new THREE.Mesh(sideStemGeo, matSage)
    rightStem.position.set(0.96, 0.65, 0)
    rightStem.rotation.z = -0.28
    const rightTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), matEmerald)
    rightTip.position.set(1.02, 0.86, 0)
    headGroup.add(leftStem, leftTip, rightStem, rightTip)

    // 7. Expressive Eyes
    const eyesGroup = new THREE.Group()
    eyesGroup.position.set(0, 0.08, 0.94)
    const eyeGeo = new THREE.SphereGeometry(0.135, 16, 16)
    eyeGeo.scale(1, 1.12, 0.5)
    const leftEye = new THREE.Mesh(eyeGeo, matEye)
    leftEye.position.set(-0.34, 0, 0)
    const rightEye = new THREE.Mesh(eyeGeo, matEye)
    rightEye.position.set(0.34, 0, 0)
    eyesGroup.add(leftEye, rightEye)
    headGroup.add(eyesGroup)

    // 8. Expressive Mouth Bar / Smile
    const mouthGeo = new THREE.CapsuleGeometry(0.04, 0.34, 6, 12)
    mouthGeo.rotateZ(Math.PI / 2)
    const mouth = new THREE.Mesh(mouthGeo, matGold)
    mouth.position.set(0, -0.24, 0.94)
    headGroup.add(mouth)

    // 9. Floating Torus Collar & Dimensional Body
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 12, 32), matGold)
    collar.rotation.x = Math.PI / 2
    collar.position.set(0, -1.08, 0)
    kyraGroup.add(collar)

    const bodyGeo = new THREE.CylinderGeometry(0.44, 0.58, 0.65, 24)
    const body = new THREE.Mesh(bodyGeo, matIvory)
    body.position.set(0, -1.44, 0)
    kyraGroup.add(body)

    const coreChest = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), matEmerald)
    coreChest.position.set(0, -1.4, 0.44)
    kyraGroup.add(coreChest)

    // 10. Orbital Particle Halo
    const pCount = 36
    const pPos = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      const a = (i / pCount) * Math.PI * 2
      const r = 1.65 + (i % 3) * 0.18
      pPos[i * 3] = Math.cos(a) * r
      pPos[i * 3 + 1] = Math.sin(a * 2) * 0.35
      pPos[i * 3 + 2] = Math.sin(a) * r
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    const pMat = new THREE.PointsMaterial({ color: 0xb08a4f, size: 0.065, transparent: true, opacity: 0.78 })
    const halo = new THREE.Points(pGeo, pMat)
    kyraGroup.add(halo)

    // Store initial assembly offsets if assemble=true
    const parts = [head, visor, cap, leftEar, rightEar, goldOrb, collar, body]
    const basePositions = parts.map((m) => m.position.clone())
    if (assemble) {
      parts.forEach((m, i) => {
        m.position.y += (i % 2 === 0 ? 1 : -1) * 1.8
        m.position.x += Math.sin(i * 1.9) * 1.2
      })
    }

    let targetRotX = 0
    let targetRotY = 0
    let eyeOffsetX = 0
    let eyeOffsetY = 0

    const onMove = (e) => {
      if (!trackCursor) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 280))
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 280))
      targetRotY = dx * 0.38
      targetRotX = dy * 0.22
      eyeOffsetX = dx * 0.08
      eyeOffsetY = -dy * 0.06
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    let raf = 0
    const clock = new THREE.Clock()
    let nextBlink = 2.4

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      const st = stateRef.current
      const isBusy = st === 'thinking' || st === 'analysing' || st === 'processing'
      const isHappy = pokedRef.current || st === 'happy' || st === 'celebrating' || st === 'completion'
      const isError = st === 'error'
      const isConfused = st === 'confused'

      // Smooth assembly settle
      if (assemble) {
        const settle = Math.min(1, t / 1.8)
        parts.forEach((m, i) => {
          m.position.lerp(basePositions[i], 0.06 + settle * 0.06)
        })
      }

      // Natural breathing & celebratory bounce
      kyraGroup.position.y = pokedRef.current
        ? Math.abs(Math.sin(t * 10)) * 0.25
        : st === 'celebrating'
          ? Math.sin(t * 4.5) * 0.14
          : Math.sin(t * 1.8) * 0.08

      // Head tracking + contextual emotion tilt
      const goalY = isBusy ? Math.sin(t * 2.2) * 0.22 : targetRotY
      const goalX = isBusy ? Math.cos(t * 1.6) * 0.08 : targetRotX
      const goalZ = isConfused ? 0.16 : isError ? -0.1 : 0
      headGroup.rotation.y += (goalY - headGroup.rotation.y) * 0.1
      headGroup.rotation.x += (goalX - headGroup.rotation.x) * 0.1
      headGroup.rotation.z += (goalZ - headGroup.rotation.z) * 0.1

      // Eye movement & natural blink
      eyesGroup.position.x += ((isBusy ? Math.sin(t * 4) * 0.06 : eyeOffsetX) - eyesGroup.position.x) * 0.18
      eyesGroup.position.y += (0.08 + eyeOffsetY - eyesGroup.position.y) * 0.18

      if (t > nextBlink) {
        const blinkPhase = t - nextBlink
        if (blinkPhase < 0.14) {
          const sy = Math.max(0.1, Math.abs(Math.cos((blinkPhase / 0.14) * Math.PI)))
          leftEye.scale.y = sy
          rightEye.scale.y = sy
        } else {
          leftEye.scale.y = 1
          rightEye.scale.y = 1
          nextBlink = t + 2.5 + Math.random() * 2.5
        }
      }

      // Expressive mouth & glow
      mouth.scale.x = isHappy ? 1.25 : isBusy ? 0.75 : 1.0
      mouth.rotation.z = isError ? 0.15 : isConfused ? -0.15 : 0
      matGold.emissiveIntensity = isBusy ? 0.7 + Math.sin(t * 6) * 0.45 : isError ? 1.1 : 0.6
      matEye.color.setHex(isError ? 0xb08a4f : 0xf2ebdd)

      // Orbital halo rotation
      halo.rotation.y = t * (isBusy ? 1.4 : 0.45)
      halo.rotation.x = Math.sin(t * 0.6) * 0.2

      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      headGeo.dispose()
      visorGeo.dispose()
      capGeo.dispose()
      earGeo.dispose()
      stemGeo.dispose()
      sideStemGeo.dispose()
      eyeGeo.dispose()
      mouthGeo.dispose()
      bodyGeo.dispose()
      pGeo.dispose()
      matIvory.dispose()
      matForest.dispose()
      matSage.dispose()
      matEmerald.dispose()
      matGold.dispose()
      matEye.dispose()
      pMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement)
    }
  }, [size, trackCursor, assemble, animationsPaused])

  const handleClick = () => {
    setPoked(true)
    setTimeout(() => setPoked(false), 950)
    onClick?.()
  }

  if (animationsPaused || webglFailed) {
    return <Mascot state={state} size={size * 0.75} trackCursor={trackCursor} message={message} className={className} />
  }

  return (
    <div
      data-cursor="mascot"
      onClick={handleClick}
      className={`relative inline-flex flex-col items-center select-none ${className}`}
    >
      {message && (
        <div className="glass-panel mb-2 max-w-xs rounded-2xl px-3.5 py-2 text-center text-xs font-semibold leading-snug text-text-main">
          {message}
        </div>
      )}
      <div
        ref={mountRef}
        role="img"
        aria-label={`Kyra 3D AI companion (${state})`}
        style={{ width: size, height: size }}
        className="cursor-pointer drop-shadow-[0_12px_28px_rgba(24,88,68,0.35)]"
      />
    </div>
  )
}
