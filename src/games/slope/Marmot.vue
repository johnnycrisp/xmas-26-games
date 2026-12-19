<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'
import { hopHeight } from './hop'

// A chubby marmot hopping up and down on its burrow, facing +z (towards Rory)
const props = defineProps<{ phase: number }>()

const body = shallowRef<Group>()
const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ elapsed }) => {
  if (!body.value) return
  const h = hopHeight(elapsed, props.phase)
  body.value.position.y = h
  // Squash a little when sitting, stretch when in the air
  body.value.scale.set(1 + (h ? -0.05 : 0.06), 1 + (h ? 0.08 : -0.08), 1)
})
onBeforeUnmount(off)
const fur = '#8a6440'
const belly = '#c9a77c'
const dark = '#3b2a1a'
</script>

<template>
  <TresGroup>
    <!-- Burrow mound -->
    <TresMesh :position="[0, 0.02, 0]" :scale="[1, 0.25, 1]">
      <TresSphereGeometry :args="[0.75, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]" />
      <TresMeshLambertMaterial color="#d9cbb8" />
    </TresMesh>
    <TresGroup ref="body">
      <!-- Body -->
      <TresMesh :position="[0, 0.62, 0]" :scale="[0.85, 1.15, 0.8]">
        <TresSphereGeometry :args="[0.42, 10, 8]" />
        <TresMeshLambertMaterial :color="fur" />
      </TresMesh>
      <TresMesh :position="[0, 0.58, 0.22]" :scale="[0.6, 0.9, 0.4]">
        <TresSphereGeometry :args="[0.38, 8, 6]" />
        <TresMeshLambertMaterial :color="belly" />
      </TresMesh>
      <!-- Head -->
      <TresMesh :position="[0, 1.17, 0.02]">
        <TresSphereGeometry :args="[0.27, 10, 8]" />
        <TresMeshLambertMaterial :color="fur" />
      </TresMesh>
      <TresMesh :position="[0, 1.1, 0.22]" :scale="[1, 0.8, 0.9]">
        <TresSphereGeometry :args="[0.13, 8, 6]" />
        <TresMeshLambertMaterial :color="belly" />
      </TresMesh>
      <TresMesh :position="[0, 1.15, 0.33]">
        <TresSphereGeometry :args="[0.04, 6, 4]" />
        <TresMeshBasicMaterial :color="dark" />
      </TresMesh>
      <!-- Buck teeth -->
      <TresMesh :position="[0, 1.03, 0.31]">
        <TresBoxGeometry :args="[0.07, 0.06, 0.02]" />
        <TresMeshBasicMaterial color="#fffaf0" />
      </TresMesh>
      <!-- Eyes and ears -->
      <TresMesh v-for="x in [-0.11, 0.11]" :key="'e' + x" :position="[x, 1.25, 0.22]">
        <TresSphereGeometry :args="[0.035, 6, 4]" />
        <TresMeshBasicMaterial :color="dark" />
      </TresMesh>
      <TresMesh v-for="x in [-0.18, 0.18]" :key="'r' + x" :position="[x, 1.38, -0.02]">
        <TresSphereGeometry :args="[0.07, 6, 4]" />
        <TresMeshLambertMaterial :color="dark" />
      </TresMesh>
      <!-- Little paws held up -->
      <TresMesh v-for="x in [-0.14, 0.14]" :key="'p' + x" :position="[x, 0.8, 0.3]">
        <TresSphereGeometry :args="[0.07, 6, 4]" />
        <TresMeshLambertMaterial :color="dark" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
