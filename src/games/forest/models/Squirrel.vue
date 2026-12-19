<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'
import Cardigan from './Cardigan.vue'

// A little red squirrel on a tree stump, with a big bushy tail. Faces +z.
// Shivers with cold (peering about hopefully) until given the cardigan, then
// snuggles into it, happily swaying.
const body = shallowRef<Group>()
const head = shallowRef<Group>()
const tail = shallowRef<Group>()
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
  // Cold: a fast little shiver. Warm: a slow, contented sway.
  if (body.value) body.value.rotation.z = warm ? Math.sin(elapsed * 2) * 0.08 : Math.sin(elapsed * 45) * 0.04
  if (head.value) {
    head.value.rotation.x = warm ? -0.15 : 0
    head.value.rotation.y = warm ? 0 : Math.sin(elapsed * 1.6) * 0.5
  }
  if (tail.value) tail.value.rotation.x = Math.sin(elapsed * (warm ? 2 : 7)) * 0.12
  if (cardigan.value) cardigan.value.visible = warm
})
onBeforeUnmount(off)

const fur = '#c8531c'
const cream = '#f3d9b5'
</script>

<template>
  <TresGroup>
    <!-- Tree stump -->
    <TresMesh :position="[0, 0.25, 0]">
      <TresCylinderGeometry :args="[0.45, 0.55, 0.5, 9]" />
      <TresMeshLambertMaterial color="#7a4f2a" flat-shading />
    </TresMesh>
    <TresMesh :position="[0, 0.51, 0]">
      <TresCylinderGeometry :args="[0.42, 0.42, 0.03, 9]" />
      <TresMeshLambertMaterial color="#d6b48a" />
    </TresMesh>
    <TresMesh :position="[0.05, 0.54, 0.05]" :scale="[1.2, 0.2, 1.2]">
      <TresSphereGeometry :args="[0.3, 8, 6]" />
      <TresMeshLambertMaterial color="#ffffff" />
    </TresMesh>

    <TresGroup ref="body" :position="[0, 0.52, 0]">
      <!-- Body sitting up, with a cream tummy -->
      <TresMesh :position="[0, 0.28, 0]" :scale="[0.85, 1.15, 0.85]">
        <TresSphereGeometry :args="[0.22, 10, 8]" />
        <TresMeshLambertMaterial :color="fur" />
      </TresMesh>
      <TresMesh :position="[0, 0.25, 0.12]" :scale="[0.6, 0.9, 0.5]">
        <TresSphereGeometry :args="[0.2, 8, 6]" />
        <TresMeshLambertMaterial :color="cream" />
      </TresMesh>
      <!-- Big bushy tail curling up behind -->
      <TresGroup ref="tail" :position="[0, 0.12, -0.2]">
        <TresMesh
          v-for="(p, i) in [[0, 0.05, -0.08, 0.17], [0, 0.3, -0.2, 0.2], [0, 0.55, -0.18, 0.2], [0, 0.72, -0.02, 0.16]]"
          :key="i"
          :position="[p[0], p[1], p[2]]"
        >
          <TresSphereGeometry :args="[p[3], 8, 6]" />
          <TresMeshLambertMaterial :color="fur" />
        </TresMesh>
      </TresGroup>
      <!-- Head with tufted ears, big eyes and a little nose -->
      <TresGroup ref="head" :position="[0, 0.55, 0.02]">
        <TresMesh :position="[0, 0.06, 0]">
          <TresSphereGeometry :args="[0.15, 10, 8]" />
          <TresMeshLambertMaterial :color="fur" />
        </TresMesh>
        <TresMesh :position="[0, 0.02, 0.12]" :scale="[1, 0.8, 0.9]">
          <TresSphereGeometry :args="[0.07, 8, 6]" />
          <TresMeshLambertMaterial :color="cream" />
        </TresMesh>
        <TresMesh :position="[0, 0.04, 0.18]">
          <TresSphereGeometry :args="[0.02, 6, 4]" />
          <TresMeshBasicMaterial color="#2a1a10" />
        </TresMesh>
        <TresMesh v-for="x in [-0.07, 0.07]" :key="'eye' + x" :position="[x, 0.1, 0.12]">
          <TresSphereGeometry :args="[0.03, 6, 4]" />
          <TresMeshBasicMaterial color="#111" />
        </TresMesh>
        <TresMesh v-for="x in [-0.08, 0.08]" :key="'ear' + x" :position="[x, 0.22, -0.02]">
          <TresConeGeometry :args="[0.04, 0.13, 5]" />
          <TresMeshLambertMaterial :color="fur" />
        </TresMesh>
      </TresGroup>
      <!-- The cardigan (hidden until he's given it) -->
      <TresGroup ref="cardigan" :position="[0, 0.27, 0]" :scale="0.78" :visible="false">
        <Cardigan />
      </TresGroup>
      <!-- Little paws held up -->
      <TresMesh v-for="x in [-0.07, 0.07]" :key="'paw' + x" :position="[x, 0.4, 0.18]">
        <TresSphereGeometry :args="[0.04, 6, 4]" />
        <TresMeshLambertMaterial :color="fur" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
