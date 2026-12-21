<script setup lang="ts">
const canvasRef = ref<HTMLCanvasElement | null>(null)

let disposeScene: (() => void) | null = null

onMounted(async () => {
  const canvas = canvasRef.value
  if (!canvas) return

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const THREE = await import('three')

  const scene = new THREE.Scene()
  const parent = canvas.parentElement
  const width = parent ? parent.clientWidth : window.innerWidth
  const height = parent ? parent.clientHeight : window.innerHeight

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
  camera.position.z = 7

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power'
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(width, height, false)

  // Group for subtle pointer parallax
  const rig = new THREE.Group()
  scene.add(rig)

  // Outer wireframe icosahedron (subtle bone-white)
  const outerGeo = new THREE.IcosahedronGeometry(2.35, 1)
  const outerEdges = new THREE.EdgesGeometry(outerGeo)
  const outerMat = new THREE.LineBasicMaterial({
    color: 0xf5f5f4,
    transparent: true,
    opacity: 0.08
  })
  const outerMesh = new THREE.LineSegments(outerEdges, outerMat)
  rig.add(outerMesh)

  // Inner sharp octahedron core (Signal Crimson #FF1E27)
  const innerGeo = new THREE.OctahedronGeometry(1.15, 0)
  const innerEdges = new THREE.EdgesGeometry(innerGeo)
  const innerMat = new THREE.LineBasicMaterial({
    color: 0xff1e27,
    transparent: true,
    opacity: 0.28
  })
  const innerMesh = new THREE.LineSegments(innerEdges, innerMat)
  rig.add(innerMesh)

  // Orbiting tactical node cloud (sparse, crisp)
  const nodeCount = 64
  const positions = new Float32Array(nodeCount * 3)
  for (let i = 0; i < nodeCount; i++) {
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const r = 2.9 + Math.random() * 1.4
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
    positions[i * 3 + 2] = r * Math.cos(phi)
  }
  const pointsGeo = new THREE.BufferGeometry()
  pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const pointsMat = new THREE.PointsMaterial({
    color: 0xff1e27,
    size: 0.045,
    transparent: true,
    opacity: 0.45
  })
  const points = new THREE.Points(pointsGeo, pointsMat)
  rig.add(points)

  // Pointer target with gentle damping
  let targetX = 0
  let targetY = 0
  let isVisible = true
  let rafId = 0

  function onPointerMove(e: PointerEvent) {
    targetX = (e.clientX / window.innerWidth - 0.5) * 0.45
    targetY = (e.clientY / window.innerHeight - 0.5) * 0.35
  }

  function onResize() {
    if (!canvas || !canvas.parentElement) return
    const w = canvas.parentElement.clientWidth
    const h = canvas.parentElement.clientHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
  }

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting)
    },
    { threshold: 0.05 }
  )
  observer.observe(canvas)

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })

  // Always render at least one static frame (also serves reduced-motion users)
  renderer.render(scene, camera)

  function tick() {
    if (isVisible) {
      outerMesh.rotation.y += 0.0016
      outerMesh.rotation.x += 0.0007
      innerMesh.rotation.y -= 0.0032
      innerMesh.rotation.z += 0.0014
      points.rotation.y += 0.0009

      // Damped mouse response
      rig.rotation.y += (targetX - rig.rotation.y) * 0.04
      rig.rotation.x += (targetY - rig.rotation.x) * 0.04

      renderer.render(scene, camera)
    }
    rafId = window.requestAnimationFrame(tick)
  }

  if (!prefersReduced) {
    rafId = window.requestAnimationFrame(tick)
  }

  disposeScene = () => {
    window.cancelAnimationFrame(rafId)
    observer.disconnect()
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('resize', onResize)
    outerGeo.dispose()
    outerEdges.dispose()
    outerMat.dispose()
    innerGeo.dispose()
    innerEdges.dispose()
    innerMat.dispose()
    pointsGeo.dispose()
    pointsMat.dispose()
    renderer.dispose()
  }
})

onBeforeUnmount(() => {
  disposeScene?.()
})
</script>

<template>
  <canvas
    ref="canvasRef"
    aria-hidden="true"
    class="pointer-events-none absolute inset-0 h-full w-full"
  />
</template>
