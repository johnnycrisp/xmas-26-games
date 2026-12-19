<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'
import Cardigan from './Cardigan.vue'

// A sheep who has just had her wool sheared off: thin, pale and shivering, with
// only a little tuft left on her head. Faces +z. Once she's given the cardigan
// she stops shivering and happily nods about.
const body = shallowRef<Group>()
const head = shallowRef<Group>()
const cardigan = shallowRef<Group>()

let warm = false
function wearCardigan() {
  warm = true
}
function reset() {
  warm = false
}
defineExpose({ wearCardigan, reset })

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ elapsed }) => {
  // Cold: a fast little shiver. Warm: still, with a happy nod.
  if (body.value) body.value.rotation.z = warm ? 0 : Math.sin(elapsed * 45) * 0.035
  if (head.value) {
    head.value.rotation.x = warm ? Math.sin(elapsed * 2.5) * 0.12 : 0.15
    head.value.rotation.y = warm ? Math.sin(elapsed * 1.2) * 0.2 : Math.sin(elapsed * 1.5) * 0.35
  }
  if (cardigan.value) cardigan.value.visible = warm
})
onBeforeUnmount(off)

const skin = '#f1e2d3' // freshly sheared
const face = '#3a2f2a'
</script>

<template>
  <TresGroup>
    <TresGroup ref="body">
      <!-- Slim, sheared body -->
      <TresMesh :position="[0, 0.78, 0]" :scale="[0.8, 0.75, 1.2]">
        <TresSphereGeometry :args="[0.4, 12, 10]" />
        <TresMeshLambertMaterial :color="skin" />
      </TresMesh>
      <!-- The cardigan, worn like a coat (hidden until she's given it) -->
      <TresGroup ref="cardigan" :position="[0, 0.8, 0.02]" :rotation-x="Math.PI / 2" :scale="[1.2, 1.25, 1.12]" :visible="false">
        <Cardigan :sleeves="false" />
      </TresGroup>
      <!-- A little woolly tail -->
      <TresMesh :position="[0, 0.85, -0.5]">
        <TresSphereGeometry :args="[0.09, 8, 6]" />
        <TresMeshLambertMaterial color="#ffffff" />
      </TresMesh>
      <!-- Legs -->
      <TresMesh
        v-for="([x, z], i) in [[-0.17, 0.28], [0.17, 0.28], [-0.17, -0.28], [0.17, -0.28]]"
        :key="i"
        :position="[x, 0.25, z]"
      >
        <TresCylinderGeometry :args="[0.05, 0.045, 0.5, 6]" />
        <TresMeshLambertMaterial :color="face" />
      </TresMesh>
      <!-- Head -->
      <TresGroup ref="head" :position="[0, 1.08, 0.45]">
        <TresMesh :position="[0, 0, 0.08]" :scale="[0.8, 0.85, 1.15]">
          <TresSphereGeometry :args="[0.18, 10, 8]" />
          <TresMeshLambertMaterial :color="face" />
        </TresMesh>
        <!-- The last tuft of wool on top -->
        <TresMesh
          v-for="([x, y, z], i) in [[0, 0.15, 0.02], [-0.07, 0.13, -0.02], [0.07, 0.13, -0.02]]"
          :key="'tuft' + i"
          :position="[x, y, z]"
        >
          <TresSphereGeometry :args="[0.07, 8, 6]" />
          <TresMeshLambertMaterial color="#ffffff" />
        </TresMesh>
        <!-- Floppy ears -->
        <TresMesh
          v-for="side in [-1, 1]"
          :key="'ear' + side"
          :position="[side * 0.17, 0.04, 0]"
          :rotation-z="side * -1.1"
          :scale="[0.5, 1, 0.3]"
        >
          <TresSphereGeometry :args="[0.11, 8, 6]" />
          <TresMeshLambertMaterial :color="face" />
        </TresMesh>
        <!-- Eyes -->
        <TresMesh v-for="x in [-0.075, 0.075]" :key="'eye' + x" :position="[x, 0.05, 0.2]">
          <TresSphereGeometry :args="[0.03, 6, 4]" />
          <TresMeshBasicMaterial color="#ffffff" />
        </TresMesh>
        <TresMesh v-for="x in [-0.075, 0.075]" :key="'pupil' + x" :position="[x, 0.05, 0.225]">
          <TresSphereGeometry :args="[0.015, 6, 4]" />
          <TresMeshBasicMaterial color="#111" />
        </TresMesh>
      </TresGroup>
    </TresGroup>
  </TresGroup>
</template>
