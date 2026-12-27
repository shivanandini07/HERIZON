import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import Mascot from './Mascot'
import { useTheme } from '../context/ThemeContext'

/**
 * Exact 3D Kyra matching the supplied BriefReady reference:
 * - Warm Ivory (#F4ECDD) rounded head & document-shaped torso
 * - Deep Screen Green (#1B4338) glossy visor with illuminated ivory eyes & smile
 * - Forest Green (#3E695B) top cap, ear pods, twin side antennae, chest checkmark,
 *   bottom-right curled page corner, and arms
 * - Gold (#C8A24A) center antenna orb & shoulder accents
 * - Supports progressive component-by-component assembly + golden particle gathering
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
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50)
    camera.position.set(0, -0.08, 6.2)

    // Studio lighting in exact BriefReady palette
    const ambient = new THREE.AmbientLight(0xf4ecdd, 1.15)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xf4ecdd, 1.35)
    keyLight.position.set(2.5, 4, 5)
    scene.add(keyLight)
    const goldRim = new THREE.PointLight(0xc8a24a, 2.0, 14)
    goldRim.position.set(-2.4, 2.2, 2.8)
    scene.add(goldRim)
    const forestFill = new THREE.PointLight(0x3e695b, 1.2, 12)
    forestFill.position.set(2.6, -1.6, 2.2)
    scene.add(forestFill)

    // Exact Palette Materials
    const matIvory = new THREE.MeshStandardMaterial({ color: 0xf4ecdd, roughness: 0.36, metalness: 0.04 })
    const matForest = new THREE.MeshStandardMaterial({ color: 0x3e695b, roughness: 0.38, metalness: 0.1 })
    const matVisor = new THREE.MeshStandardMaterial({ color: 0x1b4338, roughness: 0.18, metalness: 0.18 })
    const matGold = new THREE.MeshStandardMaterial({
      color: 0xc8a24a,
      emissive: 0xc8a24a,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.72,
    })
    const matEye = new THREE.MeshBasicMaterial({ color: 0xf4ecdd, transparent: true, opacity: assemble ? 0 : 1 })

    const kyraGroup = new THREE.Group()
    scene.add(kyraGroup)

    // --- HEAD GROUP ---
    const headGroup = new THREE.Group()
    headGroup.position.set(0, 0.72, 0)
    kyraGroup.add(headGroup)

    const headGeo = new THREE.SphereGeometry(1.02, 36, 28)
    headGeo.scale(1.18, 0.88, 0.86)
    const head = new THREE.Mesh(headGeo, matIvory)
    headGroup.add(head)

    // Glossy Deep Screen Green Visor (#1B4338)
    const visorShape = new THREE.Shape()
    const vw = 0.74
    const vh = 0.45
    const vr = 0.2
    visorShape.moveTo(-vw + vr, -vh)
    visorShape.lineTo(vw - vr, -vh)
    visorShape.quadraticCurveTo(vw, -vh, vw, -vh + vr)
    visorShape.lineTo(vw, vh - vr)
    visorShape.quadraticCurveTo(vw, vh, vw - vr, vh)
    visorShape.lineTo(-vw + vr, vh)
    visorShape.quadraticCurveTo(-vw, vh, -vw, vh - vr)
    visorShape.lineTo(-vw, -vh + vr)
    visorShape.quadraticCurveTo(-vw, -vh, -vw + vr, -vh)

    const visorGeo = new THREE.ExtrudeGeometry(visorShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4 })
    visorGeo.center()
    const visor = new THREE.Mesh(visorGeo, matVisor)
    visor.position.set(0, -0.02, 0.76)
    headGroup.add(visor)

    // Forest Green Top Cap (#3E695B)
    const capGeo = new THREE.SphereGeometry(0.54, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.4)
    capGeo.scale(1.15, 0.38, 0.88)
    const cap = new THREE.Mesh(capGeo, matForest)
    cap.position.set(0, 0.74, 0)
    headGroup.add(cap)

    // Side Ear Pods (#3E695B)
    const earGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.24, 20)
    earGeo.rotateZ(Math.PI / 2)
    const leftEar = new THREE.Mesh(earGeo, matForest)
    leftEar.position.set(-1.2, -0.02, 0)
    const rightEar = new THREE.Mesh(earGeo, matForest)
    rightEar.position.set(1.2, -0.02, 0)
    headGroup.add(leftEar, rightEar)

    // Center Antenna + Gold Orb (#C8A24A)
    const centerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 12), matForest)
    centerStem.position.set(0, 1.02, 0)
    const goldOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), matGold)
    goldOrb.position.set(0, 1.24, 0)
    headGroup.add(centerStem, goldOrb)

    // Twin Side Antennae (#3E695B)
    const sideStemGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.42, 12)
    const leftStem = new THREE.Mesh(sideStemGeo, matForest)
    leftStem.position.set(-1.2, 0.32, 0)
    const leftTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), matForest)
    leftTip.position.set(-1.2, 0.54, 0)

    const rightStem = new THREE.Mesh(sideStemGeo, matForest)
    rightStem.position.set(1.2, 0.32, 0)
    const rightTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), matForest)
    rightTip.position.set(1.2, 0.54, 0)
    headGroup.add(leftStem, leftTip, rightStem, rightTip)

    // Illuminated Happy Curved Eyes & Smile (#F4ECDD)
    const eyesGroup = new THREE.Group()
    eyesGroup.position.set(0, 0.06, 0.9)
    const archGeo = new THREE.TorusGeometry(0.13, 0.035, 10, 20, Math.PI)
    const leftEye = new THREE.Mesh(archGeo, matEye)
    leftEye.position.set(-0.34, 0, 0)
    const rightEye = new THREE.Mesh(archGeo, matEye)
    rightEye.position.set(0.34, 0, 0)
    eyesGroup.add(leftEye, rightEye)
    headGroup.add(eyesGroup)

    const smileGeo = new THREE.TorusGeometry(0.13, 0.032, 10, 20, Math.PI)
    const mouth = new THREE.Mesh(smileGeo, matEye)
    mouth.rotation.z = Math.PI
    mouth.position.set(0, -0.14, 0.9)
    headGroup.add(mouth)

    // --- DOCUMENT TORSO GROUP ---
    const torsoGroup = new THREE.Group()
    torsoGroup.position.set(0, -0.68, 0)
    kyraGroup.add(torsoGroup)

    // Rounded Ivory Document Body (#F4ECDD)
    const bodyShape = new THREE.Shape()
    const bw = 0.64
    const bh = 0.62
    const br = 0.22
    bodyShape.moveTo(-bw + br, -bh)
    bodyShape.lineTo(bw - br * 1.35, -bh)
    bodyShape.quadraticCurveTo(bw, -bh, bw, -bh + br * 1.35)
    bodyShape.lineTo(bw, bh - br)
    bodyShape.quadraticCurveTo(bw, bh, bw - br, bh)
    bodyShape.lineTo(-bw + br, bh)
    bodyShape.quadraticCurveTo(-bw, bh, -bw, bh - br)
    bodyShape.lineTo(-bw, -bh + br)
    bodyShape.quadraticCurveTo(-bw, -bh, -bw + br, -bh)

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 5 })
    bodyGeo.center()
    const body = new THREE.Mesh(bodyGeo, matIvory)
    torsoGroup.add(body)

    // Signature Raised Forest Green Checkmark (#3E695B) on chest
    const checkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0.02, 0.36),
      new THREE.Vector3(-0.04, -0.18, 0.36),
      new THREE.Vector3(0.32, 0.2, 0.36),
    ])
    const checkGeo = new THREE.TubeGeometry(checkCurve, 20, 0.068, 12, false)
    const checkmark = new THREE.Mesh(checkGeo, matForest)
    torsoGroup.add(checkmark)

    // Signature Curled Page Corner (#3E695B) at bottom-right
    const curlGeo = new THREE.ConeGeometry(0.24, 0.34, 16)
    curlGeo.rotateZ(Math.PI * 0.72)
    curlGeo.rotateX(0.35)
    const curlCorner = new THREE.Mesh(curlGeo, matForest)
    curlCorner.position.set(0.56, -0.52, 0.18)
    torsoGroup.add(curlCorner)

    // Arms (#3E695B) with Gold Shoulder Accents (#C8A24A)
    const armGeo = new THREE.CapsuleGeometry(0.16, 0.34, 8, 16)
    const shoulderGeo = new THREE.SphereGeometry(0.15, 16, 12)
    shoulderGeo.scale(0.9, 1.15, 0.8)

    const leftArmGroup = new THREE.Group()
    leftArmGroup.position.set(-0.88, 0.08, 0.05)
    leftArmGroup.rotation.z = 0.28
    const leftArm = new THREE.Mesh(armGeo, matForest)
    const leftShoulder = new THREE.Mesh(shoulderGeo, matGold)
    leftShoulder.position.set(-0.05, 0.15, 0.04)
    leftArmGroup.add(leftArm, leftShoulder)

    const rightArmGroup = new THREE.Group()
    rightArmGroup.position.set(0.88, 0.08, 0.05)
    rightArmGroup.rotation.z = -0.28
    const rightArm = new THREE.Mesh(armGeo, matForest)
    const rightShoulder = new THREE.Mesh(shoulderGeo, matGold)
    rightShoulder.position.set(0.05, 0.15, 0.04)
    rightArmGroup.add(rightArm, rightShoulder)

    torsoGroup.add(leftArmGroup, rightArmGroup)

    // Golden Particles for Assembly Silhouette (#C8A24A)
    const pCount = 64
    const pPos = new Float32Array(pCount * 3)
    const pTarget = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      const a = (i / pCount) * Math.PI * 2
      const r = 1.65 + (i % 4) * 0.22
      pTarget[i * 3] = Math.cos(a) * r
      pTarget[i * 3 + 1] = Math.sin(a * 2) * 0.55
      pTarget[i * 3 + 2] = Math.sin(a) * r * 0.65
      pPos[i * 3] = pTarget[i * 3] * (assemble ? 2.4 : 1)
      pPos[i * 3 + 1] = pTarget[i * 3 + 1] * (assemble ? 2.4 : 1)
      pPos[i * 3 + 2] = pTarget[i * 3 + 2] * (assemble ? 2.4 : 1)
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    const pMat = new THREE.PointsMaterial({ color: 0xc8a24a, size: 0.07, transparent: true, opacity: 0.85 })
    const particles = new THREE.Points(pGeo, pMat)
    kyraGroup.add(particles)

    // Progressive component assembly targets
    const assemblyParts = [
      { mesh: body, delay: 0.2 },
      { mesh: curlCorner, delay: 0.45 },
      { mesh: checkmark, delay: 0.65 },
      { mesh: leftArmGroup, delay: 0.8 },
      { mesh: rightArmGroup, delay: 0.9 },
      { mesh: head, delay: 1.05 },
      { mesh: visor, delay: 1.25 },
      { mesh: cap, delay: 1.4 },
      { mesh: leftEar, delay: 1.5 },
      { mesh: rightEar, delay: 1.55 },
      { mesh: goldOrb, delay: 1.75 },
    ]
    const basePartPos = assemblyParts.map((p) => p.mesh.position.clone())
    if (assemble) {
      assemblyParts.forEach((p, idx) => {
        p.mesh.position.y += (idx % 2 === 0 ? 1 : -1) * 1.9
        p.mesh.position.z -= 1.4
        p.mesh.scale.setScalar(0.01)
      })
      kyraGroup.rotation.y = -0.55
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
      targetRotY = dx * 0.36
      targetRotX = dy * 0.2
      eyeOffsetX = dx * 0.08
      eyeOffsetY = -dy * 0.06
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    let raf = 0
    const clock = new THREE.Clock()
    let nextBlink = 2.6

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      const st = stateRef.current
      const isBusy = st === 'thinking' || st === 'analysing' || st === 'processing'
      const isHappy = pokedRef.current || st === 'happy' || st === 'celebrating' || st === 'completion'
      const isError = st === 'error'
      const isConfused = st === 'confused'

      // Progressive Assembly + Particle Gathering + Eye Illumination
      if (assemble) {
        const pAttr = pGeo.attributes.position
        for (let i = 0; i < pCount * 3; i++) {
          pAttr.array[i] += (pTarget[i] - pAttr.array[i]) * 0.05
        }
        pAttr.needsUpdate = true

        assemblyParts.forEach((p, idx) => {
          if (t >= p.delay) {
            p.mesh.position.lerp(basePartPos[idx], 0.09)
            p.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1)
          }
        })

        // Eyes illuminate after assembly (~1.9s) and Kyra turns toward visitor
        if (t > 1.9) {
          matEye.opacity += (1 - matEye.opacity) * 0.08
          kyraGroup.rotation.y += (0 - kyraGroup.rotation.y) * 0.06
        }
      }

      // Natural breathing & celebratory bounce
      kyraGroup.position.y = pokedRef.current
        ? Math.abs(Math.sin(t * 9)) * 0.22
        : st === 'celebrating'
          ? Math.sin(t * 4.2) * 0.12
          : Math.sin(t * 1.6) * 0.07

      // Head tracking + contextual emotion tilt
      const goalY = isBusy ? Math.sin(t * 2.2) * 0.22 : targetRotY
      const goalX = isBusy ? Math.cos(t * 1.6) * 0.08 : targetRotX
      const goalZ = isConfused ? 0.14 : isError ? -0.1 : 0
      headGroup.rotation.y += (goalY - headGroup.rotation.y) * 0.1
      headGroup.rotation.x += (goalX - headGroup.rotation.x) * 0.1
      headGroup.rotation.z += (goalZ - headGroup.rotation.z) * 0.1

      // Wave gesture when happy / greeting
      rightArmGroup.rotation.z = isHappy
        ? -0.28 + Math.sin(t * 5.2) * 0.35
        : -0.28 + Math.sin(t * 1.6) * 0.06
      leftArmGroup.rotation.z = 0.28 - Math.sin(t * 1.6) * 0.06

      // Eye movement & natural blink
      eyesGroup.position.x += ((isBusy ? Math.sin(t * 4) * 0.06 : eyeOffsetX) - eyesGroup.position.x) * 0.18
      eyesGroup.position.y += (0.06 + eyeOffsetY - eyesGroup.position.y) * 0.18

      if (t > nextBlink) {
        const blinkPhase = t - nextBlink
        if (blinkPhase < 0.14) {
          const sy = Math.max(0.1, Math.abs(Math.cos((blinkPhase / 0.14) * Math.PI)))
          leftEye.scale.y = sy
          rightEye.scale.y = sy
        } else {
          leftEye.scale.y = 1
          rightEye.scale.y = 1
          nextBlink = t + 2.6 + Math.random() * 2.4
        }
      }

      mouth.scale.x = isHappy ? 1.2 : isBusy ? 0.72 : 1.0
      mouth.rotation.z = isError ? 0 : Math.PI
      matGold.emissiveIntensity = isBusy ? 0.65 + Math.sin(t * 6) * 0.35 : 0.35
      matEye.color.setHex(isError ? 0xc8a24a : 0xf4ecdd)

      particles.rotation.y = t * (isBusy ? 1.1 : 0.35)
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
      sideStemGeo.dispose()
      archGeo.dispose()
      smileGeo.dispose()
      bodyGeo.dispose()
      checkGeo.dispose()
      curlGeo.dispose()
      armGeo.dispose()
      shoulderGeo.dispose()
      pGeo.dispose()
      matIvory.dispose()
      matForest.dispose()
      matVisor.dispose()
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
        className="cursor-pointer drop-shadow-[0_14px_30px_rgba(27,67,56,0.4)]"
      />
    </div>
  )
}
