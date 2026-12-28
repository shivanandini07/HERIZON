import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const LETTERS = ['B', 'r', 'i', 'e', 'f', 'R', 'e', 'a', 'd', 'y']

/**
 * Dimensional 3D "BriefReady" wordmark in Instrument Serif.
 * Zero particles, subtle champagne-gold bevel reflections, responsive sizing,
 * and restrained lighting for desktop, laptop, and mobile.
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
    const width = Math.min(820, Math.max(290, window.innerWidth - 32))
    const height = isMobile ? 96 : 148
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height)
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 50)
    camera.position.set(0, 0, isMobile ? 6.6 : 5.4)

    const ambient = new THREE.AmbientLight(0xf4ecdd, 0.88)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xf4ecdd, 1.45)
    keyLight.position.set(2.2, 3.6, 4.6)
    scene.add(keyLight)

    const sweepLight = isMobile ? null : new THREE.PointLight(0xd9b664, 4.8, 14)
    if (sweepLight) {
      sweepLight.position.set(-4.0, 0.6, 3.0)
      scene.add(sweepLight)
    }

    const wordGroup = new THREE.Group()
    scene.add(wordGroup)

    const disposables = []
    const slices = isMobile ? 4 : 7

    LETTERS.forEach((ch, index) => {
      const c = document.createElement('canvas')
      c.width = 256
      c.height = 320
      const ctx = c.getContext('2d')

      const draw = () => {
        ctx.clearRect(0, 0, c.width, c.height)
        const grad = ctx.createLinearGradient(28, 24, 228, 296)
        grad.addColorStop(0, '#B08A4F')
        grad.addColorStop(0.35, '#F4ECDD')
        grad.addColorStop(0.65, '#D9B664')
        grad.addColorStop(1, '#9E793B')
        ctx.fillStyle = grad
        ctx.font = '400 220px "Instrument Serif", Georgia, serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(ch, c.width / 2, c.height / 2 + 8)
      }
      draw()

      const tex = new THREE.CanvasTexture(c)
      tex.anisotropy = isMobile ? 2 : 4
      document.fonts?.ready.then(() => {
        draw()
        tex.needsUpdate = true
      })

      const geo = new THREE.PlaneGeometry(0.64, 0.82)
      const frontMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.12,
        roughness: 0.2,
        metalness: 0.86,
        emissive: 0xc8a24a,
        emissiveIntensity: 0.2,
      })
      const bevelMat = new THREE.MeshStandardMaterial({
        map: tex,
        color: 0x9e793b,
        transparent: true,
        alphaTest: 0.15,
        roughness: 0.34,
        metalness: 0.9,
      })

      const lg = new THREE.Group()
      for (let s = 0; s < slices; s++) {
        const m = new THREE.Mesh(geo, s === slices - 1 ? frontMat : bevelMat)
        m.position.z = (s - (slices - 1)) * 0.02
        lg.add(m)
      }

      const spacing = 0.52
      const startX = -((LETTERS.length - 1) * spacing) / 2
      lg.position.set(startX + index * spacing, 0, 0)

      disposables.push(geo, tex, frontMat, bevelMat)
      wordGroup.add(lg)
    })

    let raf = 0
    const clock = new THREE.Clock()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      if (sweepLight) {
        sweepLight.position.x = -3.8 + ((t * 1.1) % 7.6)
      }
      wordGroup.rotation.y = Math.sin(t * 0.38) * 0.035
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
      aria-label="BriefReady"
      className={`flex items-center justify-center ${className}`}
    />
  )
}
