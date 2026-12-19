<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import * as THREE from 'three'

// Chicken picture: drop it in /public and set this to e.g. '/chicken.png'.
// While it's empty, the chicken is a low-poly hen.
const CHICKEN_SRC = ''

/** `showRing`: the glowing ring round her feet (on in Edie's game, so chickens are easy to spot) */
withDefaults(defineProps<{ showRing?: boolean }>(), { showRing: true })

const head = shallowRef<THREE.Group>()
const legs = shallowRef<THREE.Group>()
const ring = shallowRef<THREE.Mesh>()

// The scene tells us what the chicken is doing; we animate it here
let pecking = false
let walk = 0 // 0 = standing, 1 = running flat out
let cycle = Math.random() * 10
function pose(isPecking: boolean, walkAmount: number) {
  pecking = isPecking
  walk = walkAmount
}
defineExpose({ pose })

let sprite: THREE.Sprite | null = null
if (CHICKEN_SRC) {
  const tex = new THREE.TextureLoader().load(CHICKEN_SRC)
  tex.colorSpace = THREE.SRGBColorSpace
  sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }))
  sprite.scale.set(0.9, 0.9, 1)
  sprite.position.y = 0.45
}

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta, elapsed }) => {
  cycle += delta * (6 + walk * 10)
  if (head.value) {
    // Peck the ground, or bob along while walking
    head.value.rotation.x = pecking ? Math.max(0, Math.sin(cycle * 1.5)) * 1.1 : Math.sin(cycle) * 0.15 * walk
  }
  if (legs.value) {
    const [l, r] = legs.value.children
    if (l && r) {
      l.rotation.x = Math.sin(cycle) * 0.7 * walk
      r.rotation.x = -Math.sin(cycle) * 0.7 * walk
    }
  }
  if (ring.value) {
    // The ring gently pulses so chickens are easy to spot
    const s = 1 + Math.sin(elapsed * 4) * 0.08
    ring.value.scale.set(s, s, s)
  }
})
onBeforeUnmount(() => {
  off()
  sprite?.material.map?.dispose()
  sprite?.material.dispose()
})

const feathers = '#b5622a' // brown hens show up well on the snow
const orange = '#f4a020'
const red = '#e63946'
</script>

<template>
  <!-- Faces -z -->
  <TresGroup>
    <!-- Glowing ring on the ground (doesn't turn with the chicken) -->
    <TresMesh ref="ring" :visible="showRing" :rotation-x="-Math.PI / 2" :position="[0, 0.03, 0]">
      <TresRingGeometry :args="[0.55, 0.72, 24]" />
      <TresMeshBasicMaterial color="#ffd23f" :transparent="true" :opacity="0.85" />
    </TresMesh>

    <primitive v-if="sprite" :object="sprite" />
    <template v-else>
      <!-- Body and tail -->
      <TresMesh :position="[0, 0.42, 0.02]" :scale="[0.8, 0.75, 1]">
        <TresSphereGeometry :args="[0.3, 10, 8]" />
        <TresMeshLambertMaterial :color="feathers" />
      </TresMesh>
      <TresMesh :position="[0, 0.56, 0.28]" :rotation-x="-0.7">
        <TresConeGeometry :args="[0.14, 0.3, 5]" />
        <TresMeshLambertMaterial :color="feathers" />
      </TresMesh>
      <!-- Wings -->
      <TresMesh v-for="x in [-0.22, 0.22]" :key="x" :position="[x, 0.44, 0.04]" :scale="[0.25, 0.55, 0.8]">
        <TresSphereGeometry :args="[0.3, 8, 6]" />
        <TresMeshLambertMaterial color="#8f4a1e" />
      </TresMesh>
      <!-- Head (pivots at the neck for pecking) -->
      <TresGroup ref="head" :position="[0, 0.6, -0.18]">
        <TresMesh :position="[0, 0.12, -0.04]">
          <TresSphereGeometry :args="[0.14, 8, 6]" />
          <TresMeshLambertMaterial :color="feathers" />
        </TresMesh>
        <TresMesh v-for="(z, i) in [-0.1, -0.03, 0.04]" :key="i" :position="[0, 0.28 - i * 0.01, z]">
          <TresSphereGeometry :args="[0.045, 6, 4]" />
          <TresMeshLambertMaterial :color="red" />
        </TresMesh>
        <TresMesh :position="[0, 0.1, -0.2]" :rotation-x="-Math.PI / 2">
          <TresConeGeometry :args="[0.045, 0.12, 5]" />
          <TresMeshLambertMaterial :color="orange" />
        </TresMesh>
        <TresMesh :position="[0, 0.02, -0.15]">
          <TresSphereGeometry :args="[0.04, 6, 4]" />
          <TresMeshLambertMaterial :color="red" />
        </TresMesh>
        <TresMesh v-for="x in [-0.09, 0.09]" :key="x" :position="[x, 0.15, -0.12]">
          <TresSphereGeometry :args="[0.022, 6, 4]" />
          <TresMeshBasicMaterial color="#111" />
        </TresMesh>
      </TresGroup>
      <!-- Legs (pivot at the hip) -->
      <TresGroup ref="legs">
        <TresGroup v-for="x in [-0.09, 0.09]" :key="x" :position="[x, 0.24, 0]">
          <TresMesh :position="[0, -0.12, 0]">
            <TresBoxGeometry :args="[0.04, 0.24, 0.04]" />
            <TresMeshLambertMaterial :color="orange" />
          </TresMesh>
        </TresGroup>
      </TresGroup>
    </template>
  </TresGroup>
</template>
