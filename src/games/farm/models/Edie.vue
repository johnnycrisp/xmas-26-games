<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import * as THREE from 'three'

// Edie's picture: drop it in /public and set this to e.g. '/edie.png'.
// While it's empty, Edie is a simple low-poly figure.
const EDIE_SRC = ''

const legs = shallowRef<THREE.Group>()
const body = shallowRef<THREE.Group>()

let walking = 0
let seated = false
let cycle = 0
/** `walkAmount` 0 = still, 1 = running. `isSeated` = riding the pony (legs astride, no running) */
function pose(walkAmount: number, isSeated = false) {
  walking = isSeated ? 0 : walkAmount
  seated = isSeated
}
defineExpose({ pose })

let sprite: THREE.Sprite | null = null
if (EDIE_SRC) {
  const tex = new THREE.TextureLoader().load(EDIE_SRC)
  tex.colorSpace = THREE.SRGBColorSpace
  sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }))
  sprite.scale.set(1.7, 1.7, 1)
  sprite.position.y = 0.85
}

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta }) => {
  cycle += delta * 11 * walking
  if (legs.value) {
    const [l, r] = legs.value.children
    if (l && r) {
      l.rotation.set(Math.sin(cycle) * 0.7 * walking, 0, seated ? -0.7 : 0)
      r.rotation.set(-Math.sin(cycle) * 0.7 * walking, 0, seated ? 0.7 : 0)
    }
  }
  if (body.value) body.value.position.y = Math.abs(Math.sin(cycle)) * 0.08 * walking
})
onBeforeUnmount(() => {
  off()
  sprite?.material.map?.dispose()
  sprite?.material.dispose()
})

const hair = '#c8823a'
</script>

<template>
  <!-- Faces -z -->
  <TresGroup>
    <primitive v-if="sprite" :object="sprite" />
    <template v-else>
      <TresGroup ref="body">
        <!-- Dress -->
        <TresMesh :position="[0, 0.85, 0]">
          <TresConeGeometry :args="[0.48, 0.95, 8]" />
          <TresMeshLambertMaterial color="#ff6fb5" flat-shading />
        </TresMesh>
        <!-- Arms -->
        <TresMesh :position="[0, 1.12, 0]">
          <TresBoxGeometry :args="[0.9, 0.12, 0.12]" />
          <TresMeshLambertMaterial color="#ffd7b5" />
        </TresMesh>
        <!-- Head, hair and pigtails -->
        <TresMesh :position="[0, 1.55, 0]">
          <TresSphereGeometry :args="[0.32, 10, 8]" />
          <TresMeshLambertMaterial color="#ffd7b5" />
        </TresMesh>
        <TresMesh :position="[0, 1.63, 0.07]">
          <TresSphereGeometry :args="[0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.8]" />
          <TresMeshLambertMaterial :color="hair" />
        </TresMesh>
        <!-- Woolly hat with a bobble -->
        <TresMesh :position="[0, 1.72, 0.02]">
          <TresSphereGeometry :args="[0.35, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2.4]" />
          <TresMeshLambertMaterial color="#2a9d8f" />
        </TresMesh>
        <TresMesh :position="[0, 2.06, 0.02]">
          <TresSphereGeometry :args="[0.1, 8, 6]" />
          <TresMeshLambertMaterial color="#ffffff" />
        </TresMesh>
        <TresMesh v-for="x in [-0.36, 0.36]" :key="x" :position="[x, 1.45, 0.08]">
          <TresSphereGeometry :args="[0.13, 8, 6]" />
          <TresMeshLambertMaterial :color="hair" />
        </TresMesh>
        <TresMesh v-for="x in [-0.33, 0.33]" :key="'bow' + x" :position="[x, 1.58, 0.08]">
          <TresBoxGeometry :args="[0.14, 0.08, 0.08]" />
          <TresMeshLambertMaterial color="#ffd23f" />
        </TresMesh>
        <!-- Eyes (on the front, -z) -->
        <TresMesh v-for="x in [-0.11, 0.11]" :key="'eye' + x" :position="[x, 1.58, -0.29]">
          <TresSphereGeometry :args="[0.04, 6, 4]" />
          <TresMeshBasicMaterial color="#111" />
        </TresMesh>
      </TresGroup>
      <!-- Legs (pivot at the hip) -->
      <TresGroup ref="legs">
        <TresGroup v-for="x in [-0.14, 0.14]" :key="x" :position="[x, 0.42, 0]">
          <TresMesh :position="[0, -0.2, 0]">
            <TresBoxGeometry :args="[0.13, 0.42, 0.13]" />
            <TresMeshLambertMaterial color="#ffd7b5" />
          </TresMesh>
          <TresMesh :position="[0, -0.38, -0.03]">
            <TresBoxGeometry :args="[0.16, 0.08, 0.22]" />
            <TresMeshLambertMaterial color="#e63946" />
          </TresMesh>
        </TresGroup>
      </TresGroup>
    </template>
  </TresGroup>
</template>
