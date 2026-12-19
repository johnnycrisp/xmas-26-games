<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'

// The snowman waves his right arm
const arm = shallowRef<Group>()
const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ elapsed }) => {
  if (arm.value) arm.value.rotation.z = -0.6 + Math.sin(elapsed * 5) * 0.45
})
onBeforeUnmount(off)

const snow = '#ffffff'
const coal = '#222222'
</script>

<template>
  <!-- Faces +z (towards Lyra as she walks in) -->
  <TresGroup>
    <TresMesh :position="[0, 0.7, 0]">
      <TresSphereGeometry :args="[0.8, 12, 10]" />
      <TresMeshLambertMaterial :color="snow" />
    </TresMesh>
    <TresMesh :position="[0, 1.75, 0]">
      <TresSphereGeometry :args="[0.6, 12, 10]" />
      <TresMeshLambertMaterial :color="snow" />
    </TresMesh>
    <TresMesh :position="[0, 2.6, 0]">
      <TresSphereGeometry :args="[0.42, 12, 10]" />
      <TresMeshLambertMaterial :color="snow" />
    </TresMesh>
    <!-- Eyes, carrot nose and buttons -->
    <TresMesh :position="[-0.15, 2.72, 0.37]">
      <TresSphereGeometry :args="[0.05, 6, 4]" />
      <TresMeshBasicMaterial :color="coal" />
    </TresMesh>
    <TresMesh :position="[0.15, 2.72, 0.37]">
      <TresSphereGeometry :args="[0.05, 6, 4]" />
      <TresMeshBasicMaterial :color="coal" />
    </TresMesh>
    <TresMesh :position="[0, 2.6, 0.55]" :rotation-x="Math.PI / 2">
      <TresConeGeometry :args="[0.07, 0.35, 6]" />
      <TresMeshLambertMaterial color="#f77f00" />
    </TresMesh>
    <TresMesh v-for="y in [1.55, 1.8, 2.05]" :key="y" :position="[0, y, 0.58]">
      <TresSphereGeometry :args="[0.05, 6, 4]" />
      <TresMeshBasicMaterial :color="coal" />
    </TresMesh>
    <!-- Scarf -->
    <TresMesh :position="[0, 2.25, 0]">
      <TresTorusGeometry :args="[0.42, 0.09, 6, 14]" />
      <TresMeshLambertMaterial color="#e63946" />
    </TresMesh>
    <!-- Top hat -->
    <TresMesh :position="[0, 2.98, 0]">
      <TresCylinderGeometry :args="[0.45, 0.45, 0.06, 12]" />
      <TresMeshLambertMaterial :color="coal" />
    </TresMesh>
    <TresMesh :position="[0, 3.25, 0]">
      <TresCylinderGeometry :args="[0.28, 0.28, 0.5, 12]" />
      <TresMeshLambertMaterial :color="coal" />
    </TresMesh>
    <!-- Stick arms (pivot at the shoulder) -->
    <TresGroup :position="[-0.5, 1.9, 0]">
      <TresMesh :rotation-z="1.1" :position="[-0.35, 0.2, 0]">
        <TresCylinderGeometry :args="[0.03, 0.04, 0.9, 4]" />
        <TresMeshLambertMaterial color="#5c3a1a" />
      </TresMesh>
    </TresGroup>
    <TresGroup ref="arm" :position="[0.5, 1.9, 0]">
      <TresMesh :position="[0, 0.45, 0]">
        <TresCylinderGeometry :args="[0.03, 0.04, 0.9, 4]" />
        <TresMeshLambertMaterial color="#5c3a1a" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
