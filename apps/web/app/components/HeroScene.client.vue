<script setup lang="ts">
const canvasRef = ref<HTMLCanvasElement | null>(null)
const webglUnavailable = ref(false)

let disposeScene: (() => void) | null = null

onMounted(async () => {
  const canvas = canvasRef.value
  if (!canvas) return

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Check WebGL availability safely before loading Three.js
  let testGl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  try {
    testGl =
      canvas.getContext('webgl2', { alpha: true }) || canvas.getContext('webgl', { alpha: true })
  } catch {
    testGl = null
  }
  if (!testGl) {
    webglUnavailable.value = true
    return
  }

  let THREE: typeof import('three')
  try {
    THREE = await import('three')
  } catch {
    webglUnavailable.value = true
    return
  }

  let renderer: InstanceType<typeof THREE.WebGLRenderer>
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: testGl as WebGLRenderingContext,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power'
    })
  } catch {
    webglUnavailable.value = true
    return
  }

  const scene = new THREE.Scene()
  const parent = canvas.parentElement
  const width = parent ? parent.clientWidth : window.innerWidth
  const height = parent ? parent.clientHeight : window.innerHeight

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
  camera.position.z = 7

  // Cap DPR lower on constrained devices to reduce GPU fill cost
  const isLowPower =
    typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1.25 : 1.75))
  renderer.setSize(width, height, false)

  const rig = new THREE.Group()
  scene.add(rig)

  const outerGeo = new THREE.IcosahedronGeometry(2.35, 1)
  const outerEdges = new THREE.EdgesGeometry(outerGeo)
  const outerMat = new THREE.LineBasicMaterial({
    color: 0xf5f5f4,
    transparent: true,
    opacity: 0.08
  })
  const outerMesh = new THREE.LineSegments(outerEdges, outerMat)
  rig.add(outerMesh)

  const innerGeo = new THREE.OctahedronGeometry(1.15, 0)
  const innerEdges = new THREE.EdgesGeometry(innerGeo)
  const innerMat = new THREE.LineBasicMaterial({
    color: 0xff1e27,
    transparent: true,
    opacity: 0.28
  })
  const innerMesh = new THREE.LineSegments(innerEdges, innerMat)
  rig.add(innerMesh)

  const nodeCount = isLowPower ? 36 : 64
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

  let targetX = 0
  let targetY = 0
  let isVisible = true
  let isTabVisible = !document.hidden
  let rafId = 0

  function startLoop() {
    if (prefersReduced || rafId || !isVisible || !isTabVisible) return
    rafId = window.requestAnimationFrame(tick)
  }

  function stopLoop() {
    if (!rafId) return
    window.cancelAnimationFrame(rafId)
    rafId = 0
  }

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
    renderer.render(scene, camera)
  }

  function onVisibilityChange() {
    isTabVisible = !document.hidden
    if (isTabVisible) startLoop()
    else stopLoop()
  }

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting)
      if (isVisible) startLoop()
      else stopLoop()
    },
    { threshold: 0.05 }
  )
  observer.observe(canvas)

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)

  renderer.render(scene, camera)

  function tick() {
    rafId = 0
    if (!isVisible || !isTabVisible) return

    outerMesh.rotation.y += 0.0016
    outerMesh.rotation.x += 0.0007
    innerMesh.rotation.y -= 0.0032
    innerMesh.rotation.z += 0.0014
    points.rotation.y += 0.0009

    rig.rotation.y += (targetX - rig.rotation.y) * 0.04
    rig.rotation.x += (targetY - rig.rotation.x) * 0.04

    renderer.render(scene, camera)
    rafId = window.requestAnimationFrame(tick)
  }

  startLoop()

  disposeScene = () => {
    stopLoop()
    observer.disconnect()
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('resize', onResize)
    document.removeEventListener('visibilitychange', onVisibilityChange)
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
    v-if="!webglUnavailable"
    ref="canvasRef"
    aria-hidden="true"
    class="pointer-events-none absolute inset-0 h-full w-full"
  />
</template>
