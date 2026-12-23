import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useTheme } from '../context/ThemeContext'

const RIBBON_VERT = `
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec2 vUv;
uniform float uTime;

void main() {
  vUv = uv;
  vec3 pos = position;
  pos += normal * (sin(position.x * 2.5 + uTime * 0.9) * 0.045 + cos(position.y * 3.0 - uTime * 0.7) * 0.045);
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPos.xyz);
  gl_Position = projectionMatrix * mvPos;
}
`

const RIBBON_FRAG = `
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec2 vUv;
uniform float uTime;
uniform float uDark;

void main() {
  float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.4);
  float shimmer = 0.5 + 0.5 * sin(vUv.x * 12.0 - uTime * 0.8);

  vec3 forest = vec3(0.094, 0.345, 0.267); // #185844
  vec3 sage   = vec3(0.471, 0.580, 0.498); // #78947F
  vec3 gold   = vec3(0.690, 0.541, 0.310); // #B08A4F
  vec3 ivory  = vec3(0.949, 0.922, 0.867); // #F2EBDD

  vec3 core = mix(forest, sage, shimmer * 0.55);
  vec3 rim  = mix(gold, ivory, uDark * 0.35);
  vec3 col  = mix(core, rim, fresnel * 0.85);

  float alpha = mix(0.22, 0.58, fresnel);
  gl_FragColor = vec4(col, alpha);
}
`

export default function CinematicStage3D({ scrollProgressRef }) {
  const containerRef = useRef(null)
  const { animationsPaused, theme } = useTheme()
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    const el = containerRef.current
    if (!el || animationsPaused) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.35)
    renderer.setPixelRatio(dpr)
    renderer.setSize(window.innerWidth, window.innerHeight)
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100)
    camera.position.set(0, 0, 7.2)

    const stageGroup = new THREE.Group()
    scene.add(stageGroup)

    // Organic flowing torus-knot sculpture (no hexagons, no generic grids)
    const knotGeo = new THREE.TorusKnotGeometry(1.75, 0.36, 140, 24, 2, 3)
    const uniforms = {
      uTime: { value: 0 },
      uDark: { value: themeRef.current === 'dark' ? 1.0 : 0.0 },
    }
    const knotMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
    })
    const sculpture = new THREE.Mesh(knotGeo, knotMat)
    sculpture.position.set(0, 0.1, -1.2)
    stageGroup.add(sculpture)

    // Subtle warm depth starlight dust (90 points, iGPU-friendly)
    const count = 90
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1
    }
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const dustMat = new THREE.PointsMaterial({
      color: 0xb08a4f,
      size: 0.045,
      transparent: true,
      opacity: 0.42,
    })
    const dust = new THREE.Points(dustGeo, dustMat)
    stageGroup.add(dust)

    let mouseX = 0
    let mouseY = 0
    const onMove = (e) => {
      mouseX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 0.45
      mouseY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 0.35
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const onResize = () => {
      camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1)
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', onResize)

    let raf = 0
    const clock = new THREE.Clock()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const t = clock.getElapsedTime()
      const scroll = scrollProgressRef?.current ?? 0

      uniforms.uTime.value = t
      uniforms.uDark.value += ((themeRef.current === 'dark' ? 1.0 : 0.0) - uniforms.uDark.value) * 0.08

      // Scroll-controlled camera dolly, orbit & sculpture choreography
      const targetCamZ = 7.2 - scroll * 2.2
      const targetCamY = -scroll * 0.9
      const targetCamX = Math.sin(scroll * Math.PI * 1.5) * 0.85

      camera.position.z += (targetCamZ - camera.position.z) * 0.06
      camera.position.y += (targetCamY - camera.position.y) * 0.06
      camera.position.x += (targetCamX + mouseX * 0.6 - camera.position.x) * 0.05
      camera.lookAt(0, -scroll * 0.3, -1)

      sculpture.rotation.y = t * 0.14 + scroll * Math.PI * 1.6
      sculpture.rotation.x = Math.sin(t * 0.2) * 0.2 + scroll * 0.8 + mouseY * 0.4
      dust.rotation.y = t * 0.03 + scroll * 0.5

      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', onResize)
      knotGeo.dispose()
      knotMat.dispose()
      dustGeo.dispose()
      dustMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement)
      }
    }
  }, [animationsPaused, scrollProgressRef])

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    />
  )
}
