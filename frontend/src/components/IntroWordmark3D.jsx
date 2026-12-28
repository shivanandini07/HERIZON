import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const LETTERS = ['B', 'r', 'i', 'e', 'f', 'R', 'e', 'a', 'd', 'y']

/**
 * Genuine 3D per-letter "BriefReady" wordmark in Instrument Serif.
 * Each letter is built as an individual 3D extruded block with metallic bevels,
 * progressive Z-depth formation, and a restrained champagne-gold light sweep.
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

    const width = Math.min(720, Math.max(300, window.innerWidth - 36))
    const height = 148
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height)
    el.innerHTML = ''
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 50)
    camera.position.set(0, 0.04, 5.8)

    // Restrained studio lighting for realistic champagne-gold reflections
    const ambient = new THREE.AmbientLight(0xf4ecdd, 0.75)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xf4ecdd, 1.4)
    keyLight.position.set(2.2, 3.5, 4.5)
    scene.add(keyLight)
    const sweepLight = new THREE.PointLight(0xd9b664, 5.5, 14)
    sweepLight.position.set(-4.2, 0.8, 3.0)
    scene.add(sweepLight)
    const backRim = new THREE.PointLight(0xc8a24a, 2.4, 12)
    backRim.position.set(0, -1.2, -2.2)
    scene.add(backRim)

    const wordGroup = new THREE.Group()
    scene.add(wordGroup)

    const disposables = []
    const letterMeshes = []

    const createLetterMesh = (ch, index) => {
      const c = document.createElement('canvas')
      c.width = 192
      c.height = 256
      const ctx = c.getContext('2d')

      const draw = () => {
        ctx.clearRect(0, 0, c.width, c.height)
        const grad = ctx.createLinearGradient(24, 24, 168, 232)
        grad.addColorStop(0, '#B08A4F')
        grad.addColorStop(0.35, '#F4ECDD')
        grad.addColorStop(0.65, '#D9B664')
        grad.addColorStop(1, '#9E793B')
        ctx.fillStyle = grad
        ctx.font = '400 168px "Instrument Serif", Georgia, serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(ch, c.width / 2, c.height / 2 + 6)
      }
      draw()

      const tex = new THREE.CanvasTexture(c)
      tex.anisotropy = 4
      document.fonts?.ready.then(() => {
        draw()
        tex.needsUpdate = true
      })

      // Extruded bevel profile per letter for real 3D side edges & depth
      const shape = new THREE.Shape()
      const hw = 0.25
      const hh = 0.36
      shape.moveTo(-hw, -hh)
      shape.lineTo(hw, -hh)
      shape.lineTo(hw, hh)
      shape.lineTo(-hw, hh)
      shape.closePath()

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 3,
      })
      geo.center()

      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        roughness: 0.2,
        metalness: 0.86,
        emissive: 0xc8a24a,
        emissiveIntensity: 0.18,
      })
      const sideMat = new THREE.MeshStandardMaterial({
        color: 0xb08a4f,
        transparent: true,
        opacity: 0.22,
        roughness: 0.32,
        metalness: 0.9,
      })

      const mesh = new THREE.Mesh(geo, [faceMat, sideMat])
      const spacing = 0.48
      const startX = -((LETTERS.length - 1) * spacing) / 2
      mesh.position.set(startX + index * spacing, 0, -0.9)
      mesh.scale.set(0.75, 0.75, 0.08)
      mesh.rotation.y = 0.35

      disposables.push(geo, tex, faceMat, sideMat)
      wordGroup.add(mesh)
      letterMeshes.push({ mesh, targetX: startX + index * spacing, delay: 0.15 + index * 0.085 })
    }

    LETTERS.forEach(createLetterMesh)

    // Restrained atmospheric depth particles
    const pCount = 36
    const pPos = new Float32Array(pCount * 3)
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 6.2
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 1.6
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 1.8
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
    const pMat = new THREE.PointsMaterial({ color: 0xd9b664, size: 0.04, transparent: true, opacity: 0.6 })
    const particles = new THREE.Points(pGeo, pMat)
    scene.add(particles)

    let raf = 0
    const clock = new THREE.Clock()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()

      // Progressive per-letter 3D extrusion formation
      letterMeshes.forEach(({ mesh, delay }) => {
        if (t >= delay) {
          mesh.position.z += (0 - mesh.position.z) * 0.07
          mesh.scale.x += (1 - mesh.scale.x) * 0.08
          mesh.scale.y += (1 - mesh.scale.y) * 0.08
          mesh.scale.z += (1 - mesh.scale.z) * 0.06
          mesh.rotation.y += (0 - mesh.rotation.y) * 0.07
        }
      })

      // Restrained champagne-gold light sweep across the dimensional wordmark
      sweepLight.position.x = -3.8 + ((t * 1.35) % 7.6)
      wordGroup.rotation.y = Math.sin(t * 0.45) * 0.05
      particles.rotation.y = t * 0.05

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
