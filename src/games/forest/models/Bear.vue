<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'

// A friendly brown bear in a red scarf, standing up, waving, and holding a present.
// Faces +z (towards Lyra as she walks up).
const arm = shallowRef<Group>()
const present = shallowRef<Group>()

let hasPresent = true
function givePresent() {
  hasPresent = false
}
function reset() {
  hasPresent = true
}
defineExpose({ givePresent, reset })

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ elapsed }) => {
  if (arm.value) arm.value.rotation.z = -0.5 + Math.sin(elapsed * 4) * 0.35 // a big friendly wave
  if (present.value) present.value.visible = hasPresent
})
onBeforeUnmount(off)

const fur = '#7b4a26'
const light = '#c8946a'
const dark = '#2a1a10'
</script>

<template>
  <TresGroup>
    <!-- Legs and feet -->
    <TresMesh v-for="x in [-0.32, 0.32]" :key="'leg' + x" :position="[x, 0.35, 0]">
      <TresCylinderGeometry :args="[0.22, 0.26, 0.7, 8]" />
      <TresMeshLambertMaterial :color="fur" />
    </TresMesh>
    <!-- Round body and pale tummy -->
    <TresMesh :position="[0, 1.15, 0]" :scale="[1, 1.15, 0.85]">
      <TresSphereGeometry :args="[0.65, 12, 10]" />
      <TresMeshLambertMaterial :color="fur" />
    </TresMesh>
    <TresMesh :position="[0, 1.05, 0.38]" :scale="[0.75, 0.95, 0.5]">
      <TresSphereGeometry :args="[0.5, 10, 8]" />
      <TresMeshLambertMaterial :color="light" />
    </TresMesh>
    <!-- Red scarf -->
    <TresMesh :position="[0, 1.78, 0]" :rotation-x="Math.PI / 2">
      <TresTorusGeometry :args="[0.38, 0.1, 6, 14]" />
      <TresMeshLambertMaterial color="#d62839" />
    </TresMesh>
    <TresMesh :position="[0.22, 1.5, 0.4]" :rotation-z="0.2">
      <TresBoxGeometry :args="[0.16, 0.45, 0.06]" />
      <TresMeshLambertMaterial color="#d62839" />
    </TresMesh>
    <!-- Head, ears, snout, nose, eyes and a smile -->
    <TresMesh :position="[0, 2.2, 0]">
      <TresSphereGeometry :args="[0.45, 12, 10]" />
      <TresMeshLambertMaterial :color="fur" />
    </TresMesh>
    <TresMesh v-for="x in [-0.33, 0.33]" :key="'ear' + x" :position="[x, 2.55, -0.02]">
      <TresSphereGeometry :args="[0.15, 8, 6]" />
      <TresMeshLambertMaterial :color="fur" />
    </TresMesh>
    <TresMesh v-for="x in [-0.33, 0.33]" :key="'earIn' + x" :position="[x, 2.55, 0.08]">
      <TresSphereGeometry :args="[0.08, 6, 4]" />
      <TresMeshLambertMaterial :color="light" />
    </TresMesh>
    <TresMesh :position="[0, 2.1, 0.38]" :scale="[1, 0.8, 0.8]">
      <TresSphereGeometry :args="[0.2, 10, 8]" />
      <TresMeshLambertMaterial :color="light" />
    </TresMesh>
    <TresMesh :position="[0, 2.18, 0.55]">
      <TresSphereGeometry :args="[0.07, 8, 6]" />
      <TresMeshBasicMaterial :color="dark" />
    </TresMesh>
    <TresMesh v-for="x in [-0.16, 0.16]" :key="'eye' + x" :position="[x, 2.35, 0.38]">
      <TresSphereGeometry :args="[0.05, 6, 4]" />
      <TresMeshBasicMaterial :color="dark" />
    </TresMesh>
    <TresMesh :position="[0, 2.02, 0.5]" :rotation-x="Math.PI / 2.2">
      <TresTorusGeometry :args="[0.08, 0.015, 4, 10, Math.PI]" />
      <TresMeshBasicMaterial :color="dark" />
    </TresMesh>
    <!-- Left arm holding a present in front of his tummy -->
    <TresMesh :position="[-0.55, 1.3, 0.3]" :rotation-z="-0.6" :rotation-x="-0.8">
      <TresCylinderGeometry :args="[0.14, 0.16, 0.7, 8]" />
      <TresMeshLambertMaterial :color="fur" />
    </TresMesh>
    <TresGroup ref="present" :position="[-0.15, 1.1, 0.7]">
      <TresMesh>
        <TresBoxGeometry :args="[0.5, 0.45, 0.45]" />
        <TresMeshLambertMaterial color="#2a9d8f" />
      </TresMesh>
      <TresMesh>
        <TresBoxGeometry :args="[0.1, 0.47, 0.47]" />
        <TresMeshLambertMaterial color="#ffd166" emissive="#5a4000" />
      </TresMesh>
      <TresMesh>
        <TresBoxGeometry :args="[0.52, 0.47, 0.1]" />
        <TresMeshLambertMaterial color="#ffd166" emissive="#5a4000" />
      </TresMesh>
      <TresMesh v-for="s in [-1, 1]" :key="'bow' + s" :position="[s * 0.1, 0.28, 0]" :rotation-z="s * 0.6">
        <TresTorusGeometry :args="[0.08, 0.025, 4, 10]" />
        <TresMeshLambertMaterial color="#ffd166" emissive="#5a4000" />
      </TresMesh>
    </TresGroup>
    <!-- Right arm waving (pivots at the shoulder) -->
    <TresGroup ref="arm" :position="[0.55, 1.6, 0]">
      <TresMesh :position="[0, 0.35, 0]">
        <TresCylinderGeometry :args="[0.14, 0.16, 0.7, 8]" />
        <TresMeshLambertMaterial :color="fur" />
      </TresMesh>
      <TresMesh :position="[0, 0.72, 0]">
        <TresSphereGeometry :args="[0.17, 8, 6]" />
        <TresMeshLambertMaterial :color="light" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
