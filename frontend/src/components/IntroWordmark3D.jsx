import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const LETTERS = ['B', 'r', 'i', 'e', 'f', 'R', 'e', 'a', 'd', 'y']

/**
 * Oversized, dominant 3D "BriefReady" wordmark in Instrument Serif.
 * Uses alpha-masked multi-depth 3D letter slabs (no rectangular box edges),
 * progressive per-letter camera/Z formation, and a champagne-gold light sweep.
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

    const width = Math.min(960, Math.max(310, window.innerWidth - 24))
    const height = window.innerWidth < 640 ? 128 : 196
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height)
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 60)
    camera.position.set(0, 0.04, 7.6)

    const ambient = new THREE.AmbientLight(0xf4ecdd, 0.85)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xf4ecdd, 1.55)
    keyLight.position.set(2.4, 3.8, 4.8)
    scene.add(keyLight)
    const sweepLight = new THREE.PointLight(0xd9b664, 6.2, 16)
    sweepLight.position.set(-4.6, 0.8, 3.2)
    scene.add(sweepLight)
    const backRim = new THREE.PointLight(0xc8a24a, 2.6, 12)
    backRim.position.set(0, -1.0, -2.5)
    scene.add(backRim)

    const wordGroup = new THREE.Group()
    scene.add(wordGroup)

    const disposables = []
    const letterGroups = []

    const createLetter = (ch, index) => {
      const c = document.createElement('canvas')
      c.width = 256
      c.height = 320
      const ctx = c.getContext('2d')

      const draw = () => {
        ctx.clearRect(0, 0, c.width, c.height)
        const grad = ctx.createLinearGradient(28, 24, 228, 296)
        grad.addColorStop(0, '#B08A4F')
        grad.addColorStop(0.32, '#F4ECDD')
        grad.addColorStop(0.62, '#D9B664')
        grad.addColorStop(1, '#9E793B')
        ctx.fillStyle = grad
        ctx.font = '400 220px "Instrument Serif", Georgia, serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(ch, c.width / 2, c.height / 2 + 8)
      }
      draw()

      const tex = new THREE.CanvasTexture(c)
      tex.anisotropy = 4
      document.fonts?.ready.then(() => {
        draw()
        tex.needsUpdate = true
      })

      const geo = new THREE.PlaneGeometry(0.64, 0.82)
      const frontMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.12,
        roughness: 0.18,
        metalness: 0.88,
        emissive: 0xc8a24a,
        emissiveIntensity: 0.22,
      })
      const bevelMat = new THREE.MeshStandardMaterial({
        map: tex,
        color: 0x9e793b,
        transparent: true,
        alphaTest: 0.15,
        roughness: 0.32,
        metalness: 0.92,
      })

      const lg = new THREE.Group()
      // 8 extruded glyph depth slices for genuine beveled 3D silhouette
      for (let s = 0; s < 8; s++) {
        const m = new THREE.Mesh(geo, s === 7 ? frontMat : bevelMat)
        m.position.z = (s - 7) * 0.022
        lg.add(m)
      }

      const spacing = 0.54
      const startX = -((LETTERS.length - 1) * spacing) / 2
      lg.position.set(startX + index * spacing, 0, -1.4)
      lg.scale.set(0.6, 0.6, 0.1)
      lg.rotation.y = 0.42

      disposables.push(geo, tex, frontMat, bevelMat)
      wordGroup.add(lg)
      letterGroups.push({ group: lg, delay: 3.1 + index * 0.14 })
    }

    LETTERS.forEach(createLetter)

    // Subtle atmospheric depth particles
    const pCount = 32
    const pPos = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 7.0
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 1.8
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 2.0
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    const pMat = new THREE.PointsMaterial({ color: 0xd9b664, size: 0.04, transparent: true, opacity: 0.55 })
    const particles = new THREE.Points(pGeo, pMat)
    scene.add(particles)

    let raf = 0
    const clock = new THREE.Clock()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()

      // Smooth Fave-inspired camera dolly-in toward the dominant wordmark
      camera.position.z += (5.35 - camera.position.z) * 0.025

      letterGroups.forEach(({ group, delay }) => {
        if (t >= delay) {
          group.position.z += (0 - group.position.z) * 0.065
          group.scale.x += (1 - group.scale.x) * 0.07
          group.scale.y += (1 - group.scale.y) * 0.07
          group.scale.z += (1 - group.scale.z) * 0.055
          group.rotation.y += (0 - group.rotation.y) * 0.065
        }
      })

      sweepLight.position.x = -4.2 + ((t * 1.15) % 8.4)
      wordGroup.rotation.y = Math.sin(t * 0.4) * 0.045
      particles.rotation.y = t * 0.04

      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      disposables.forEach((d) => d.dispose())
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
