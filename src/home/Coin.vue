<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import * as THREE from 'three'

// A big gold coin with a game's picture and name on both faces. Stands upright,
// facing +z; the home scene spins it. About 2.4 across at scale 1.
const props = defineProps<{ name: string; picture: string }>()

const RADIUS = 1.2
const THICKNESS = 0.22

// The coin's face: gold, with a raised rim, the picture and the name
function makeFace() {
  const size = 512
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const mid = size / 2
  const grad = ctx.createRadialGradient(mid * 0.7, mid * 0.6, 20, mid, mid, mid)
  grad.addColorStop(0, '#fff3b0')
  grad.addColorStop(0.55, '#ffcc33')
  grad.addColorStop(1, '#c98a00')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  // Rim
  ctx.strokeStyle = '#b37400'
  ctx.lineWidth = 22
  ctx.beginPath()
  ctx.arc(mid, mid, mid - 30, 0, Math.PI * 2)
  ctx.stroke()
  // Picture and name
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '150px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
  ctx.fillText(props.picture, mid, mid - 60)
  ctx.font = 'bold 104px system-ui, sans-serif'
  ctx.fillStyle = '#7a4a00'
  ctx.fillText(props.name, mid, mid + 108)
  ctx.fillStyle = '#fff6cc'
  ctx.fillText(props.name, mid - 3, mid + 104)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
const face = makeFace()
const faceMaterial = new THREE.MeshLambertMaterial({ map: face, emissive: '#3a2a00' })
const faceGeometry = new THREE.CircleGeometry(RADIUS, 48)

onBeforeUnmount(() => {
  face.dispose()
  faceMaterial.dispose()
  faceGeometry.dispose()
})
</script>

<template>
  <TresGroup>
    <!-- Edge, with little ridges -->
    <TresMesh :rotation-x="Math.PI / 2">
      <TresCylinderGeometry :args="[RADIUS, RADIUS, THICKNESS, 48, 1, true]" />
      <TresMeshLambertMaterial color="#e0a800" emissive="#3a2a00" />
    </TresMesh>
    <!-- Front and back faces (the back is turned round so it reads the right way) -->
    <TresMesh :geometry="faceGeometry" :material="faceMaterial" :position="[0, 0, THICKNESS / 2]" />
    <TresMesh
      :geometry="faceGeometry"
      :material="faceMaterial"
      :position="[0, 0, -THICKNESS / 2]"
      :rotation-y="Math.PI"
    />
  </TresGroup>
</template>
