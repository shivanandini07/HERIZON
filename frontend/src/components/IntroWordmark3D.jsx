import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * Dimensional 3D "BriefReady" wordmark in Instrument Serif with layered depth,
 * subtle bevels, realistic champagne-gold reflections, and flowing light particles.
 */
export default function IntroWordmark3D({ className = '' }) {
  const mountRef = useRef(null)

  useEffect(() => {
    const el = mountRef.current
    if (!el) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    } catch {
      return
    }

    const width = Math.min(680, Math.max(300, window.innerWidth - 40))
    const height = 140
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height)
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50)
    camera.position.set(0, 0, 5.2)

    const ambient = new THREE.AmbientLight(0xf4ecdd, 0.9)
    scene.add(ambient)
    const sweepLight = new THREE.PointLight(0xd9b664, 4.2, 16)
    sweepLight.position.set(-3.5, 1.4, 3.2)
    scene.add(sweepLight)
    const rimLight = new THREE.DirectionalLight(0xc8a24a, 1.8)
    rimLight.position.set(2, 3, 4)
    scene.add(rimLight)

    // Render crisp Instrument Serif wordmark to high-DPI canvas for 3D extruded layers
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 280
    const ctx = canvas.getContext('2d')
    const drawWordmark = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const grad = ctx.createLinearGradient(120, 40, 1160, 240)
      grad.addColorStop(0, '#B08A4F')
      grad.addColorStop(0.38, '#F4ECDD')
      grad.addColorStop(0.58, '#D9B664')
      grad.addColorStop(1, '#C8A24A')
      ctx.fillStyle = grad
      ctx.font = '400 156px "Instrument Serif", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('BriefReady', canvas.width / 2, canvas.height / 2 + 6)
    }
    drawWordmark()
    document.fonts?.ready.then(() => {
      drawWordmark()
      tex.needsUpdate = true
    })

    const tex = new THREE.CanvasTexture(canvas)
    tex.anisotropy = 4

    const wordGroup = new THREE.Group()
    scene.add(wordGroup)

    // Extruded multi-layer 3D depth & bevels
    const planeGeo = new THREE.PlaneGeometry(5.2, 1.14)
    const frontMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.22,
      metalness: 0.82,
      emissive: 0xc8a24a,
      emissiveIntensity: 0.22,
    })
    const bevelMat = new THREE.MeshStandardMaterial({
      map: tex,
      color: 0x8d6c2d,
      transparent: true,
      opacity: 0.65,
      roughness: 0.35,
      metalness: 0.9,
    })

    for (let layer = 0; layer < 6; layer++) {
      const m = new THREE.Mesh(planeGeo, layer === 5 ? frontMat : bevelMat)
      m.position.z = (layer - 5) * 0.022
      wordGroup.add(m)
    }

    // Subtle champagne-gold depth particles flowing into the wordmark
    const pCount = 42
    const pPos = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 5.8
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 1.5
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 1.2
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    const pMat = new THREE.PointsMaterial({ color: 0xd9b664, size: 0.045, transparent: true, opacity: 0.72 })
    const particles = new THREE.Points(pGeo, pMat)
    scene.add(particles)

    let raf = 0
    const clock = new THREE.Clock()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      sweepLight.position.x = Math.sin(t * 0.9) * 3.4
      wordGroup.rotation.y = Math.sin(t * 0.55) * 0.07
      wordGroup.rotation.x = Math.cos(t * 0.45) * 0.03
      particles.rotation.y = t * 0.08
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      planeGeo.dispose()
      frontMat.dispose()
      bevelMat.dispose()
      tex.dispose()
      pGeo.dispose()
      pMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={mountRef}
      aria-label="BriefReady"
      className={`flex items-center justify-center ${className}`}
    />
  )
}
