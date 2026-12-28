import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const WORDMARK_LETTERS = ['B', 'R', 'I', 'E', 'F', 'R', 'E', 'A', 'D', 'Y']
const TAGLINE_WORDS = ['From', 'Unclear', 'to', 'Unstoppable.']

/**
 * Dimensional 3D "BRIEFREADY" wordmark (5.5-7.5s) and 3D "From Unclear to Unstoppable."
 * tagline (7.5-9.5s) rendered in Three.js with beveled depth slices, champagne-gold
 * metallic reflections, sequential letter/word depth reveals, and travelling light sweep.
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

    const isMobile = window.innerWidth < 640
    const width = Math.min(820, Math.max(300, window.innerWidth - 28))
    const height = isMobile ? 136 : 184
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height)
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 60)
    camera.position.set(0, 0, isMobile ? 6.8 : 5.4)

    const ambient = new THREE.AmbientLight(0xf4ecdd, 0.85)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xf4ecdd, 1.5)
    keyLight.position.set(2.2, 3.6, 4.6)
    scene.add(keyLight)

    const sweepLight = new THREE.PointLight(0xd9b664, 6.2, 16)
    sweepLight.position.set(-4.6, 0.5, 3.2)
    scene.add(sweepLight)

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)

    const disposables = []
    const animatedItems = []
    const slices = isMobile ? 5 : 8

    const makeExtrudedCanvasMesh = (text, opts) => {
      const c = document.createElement('canvas')
      c.width = opts.cw
      c.height = opts.ch
      const ctx = c.getContext('2d')

      const draw = () => {
        ctx.clearRect(0, 0, c.width, c.height)
        const grad = ctx.createLinearGradient(0, 10, c.width, c.height - 10)
        grad.addColorStop(0, '#B08A4F')
        grad.addColorStop(0.35, '#F4ECDD')
        grad.addColorStop(0.68, '#D9B664')
        grad.addColorStop(1, '#9E793B')
        ctx.fillStyle = grad
        ctx.font = opts.font
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(text, c.width / 2, c.height / 2 + 4)
      }
      draw()

      const tex = new THREE.CanvasTexture(c)
      tex.anisotropy = isMobile ? 2 : 4
      document.fonts?.ready.then(() => {
        draw()
        tex.needsUpdate = true
      })

      const geo = new THREE.PlaneGeometry(opts.pw, opts.ph)
      const frontMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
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
        opacity: 0,
        alphaTest: 0.15,
        roughness: 0.34,
        metalness: 0.92,
      })

      const group = new THREE.Group()
      for (let s = 0; s < slices; s++) {
        const m = new THREE.Mesh(geo, s === slices - 1 ? frontMat : bevelMat)
        m.position.z = (s - (slices - 1)) * opts.depthStep
        group.add(m)
      }

      group.position.set(opts.x, opts.y, -1.2)
      group.scale.set(0.7, 0.7, 0.15)
      group.rotation.y = 0.32
      disposables.push(geo, tex, frontMat, bevelMat)
      rootGroup.add(group)
      animatedItems.push({ group, frontMat, bevelMat, delay: opts.delay })
    }

    // 1. BRIEFREADY — 10 individual 3D letters (5.5s - 7.5s)
    const letterSpacing = 0.46
    const letterStartX = -((WORDMARK_LETTERS.length - 1) * letterSpacing) / 2
    WORDMARK_LETTERS.forEach((ch, idx) => {
      makeExtrudedCanvasMesh(ch, {
        cw: 192,
        ch: 240,
        pw: 0.48,
        ph: 0.62,
        depthStep: 0.022,
        font: '600 154px "Instrument Serif", Georgia, serif',
        x: letterStartX + idx * letterSpacing,
        y: 0.34,
        delay: 5.5 + idx * 0.16,
      })
    })

    // 2. From Unclear to Unstoppable. — 4 individual 3D words (7.5s - 9.5s)
    const wordPositions = [-1.42, -0.52, 0.28, 1.24]
    const wordWidths = [0.76, 1.05, 0.44, 1.56]
    TAGLINE_WORDS.forEach((word, idx) => {
      makeExtrudedCanvasMesh(word, {
        cw: 360,
        ch: 112,
        pw: wordWidths[idx],
        ph: 0.32,
        depthStep: 0.015,
        font: '600 66px "Manrope", system-ui, sans-serif',
        x: wordPositions[idx],
        y: -0.36,
        delay: 7.5 + idx * 0.42,
      })
    })

    let raf = 0
    const clock = new THREE.Clock()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()

      animatedItems.forEach(({ group, frontMat, bevelMat, delay }) => {
        if (t >= delay) {
          group.position.z += (0 - group.position.z) * 0.08
          group.scale.x += (1 - group.scale.x) * 0.08
          group.scale.y += (1 - group.scale.y) * 0.08
          group.scale.z += (1 - group.scale.z) * 0.06
          group.rotation.y += (0 - group.rotation.y) * 0.075
          frontMat.opacity += (1 - frontMat.opacity) * 0.1
          bevelMat.opacity += (0.85 - bevelMat.opacity) * 0.1
        }
      })

      // Travelling golden shine across wordmark (after 7.0s) and tagline (after 9.0s)
      sweepLight.position.x = -4.2 + ((t * 1.45) % 8.4)
      rootGroup.rotation.y = Math.sin(t * 0.4) * 0.03
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <div
      ref={mountRef}
      aria-label="BRIEFREADY — From Unclear to Unstoppable."
      className={`flex items-center justify-center ${className}`}
    />
  )
}
