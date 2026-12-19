<script setup lang="ts">
import { shallowRef } from 'vue'
import type { Group } from 'three'

// A low-poly reindeer with a red nose, facing -z. Shared by Lyra's and Edie's games.
const legs = shallowRef<Group>()

/** Swing the legs: `cycle` is how far through the stride, `moving` 0 = still, 1 = walking */
function pose(cycle: number, moving: number) {
  legs.value?.children.forEach((leg, i) => {
    leg.rotation.x = Math.sin(cycle + (i % 2) * Math.PI) * 0.7 * moving
  })
}
defineExpose({ pose })

const fur = '#8b5a2b'
const darkFur = '#5c3a1a'
const antler = '#e8d8b0'
</script>

<template>
  <TresGroup>
    <!-- Body -->
    <TresMesh :position="[0, 1.05, 0]">
      <TresBoxGeometry :args="[0.7, 0.6, 1.6]" />
      <TresMeshLambertMaterial :color="fur" flat-shading />
    </TresMesh>
    <!-- Neck and head -->
    <TresMesh :position="[0, 1.5, -0.75]" :rotation-x="0.5">
      <TresBoxGeometry :args="[0.3, 0.7, 0.3]" />
      <TresMeshLambertMaterial :color="fur" />
    </TresMesh>
    <TresMesh :position="[0, 1.85, -0.95]">
      <TresBoxGeometry :args="[0.36, 0.34, 0.6]" />
      <TresMeshLambertMaterial :color="fur" />
    </TresMesh>
    <!-- Red nose -->
    <TresMesh :position="[0, 1.84, -1.27]">
      <TresSphereGeometry :args="[0.09, 8, 6]" />
      <TresMeshLambertMaterial color="#ff2b2b" emissive="#aa0000" />
    </TresMesh>
    <!-- Eyes -->
    <TresMesh :position="[-0.19, 1.93, -1.05]">
      <TresSphereGeometry :args="[0.04, 6, 4]" />
      <TresMeshBasicMaterial color="#111" />
    </TresMesh>
    <TresMesh :position="[0.19, 1.93, -1.05]">
      <TresSphereGeometry :args="[0.04, 6, 4]" />
      <TresMeshBasicMaterial color="#111" />
    </TresMesh>
    <!-- Antlers -->
    <TresGroup v-for="side in [-1, 1]" :key="side" :position="[side * 0.12, 2.0, -0.85]">
      <TresMesh :position="[side * 0.12, 0.25, 0]" :rotation-z="-side * 0.5">
        <TresCylinderGeometry :args="[0.03, 0.04, 0.55, 4]" />
        <TresMeshLambertMaterial :color="antler" />
      </TresMesh>
      <TresMesh :position="[side * 0.3, 0.5, 0.05]" :rotation-z="-side * 1.1">
        <TresCylinderGeometry :args="[0.025, 0.03, 0.35, 4]" />
        <TresMeshLambertMaterial :color="antler" />
      </TresMesh>
      <TresMesh :position="[side * 0.17, 0.52, -0.05]" :rotation-z="side * 0.2">
        <TresCylinderGeometry :args="[0.025, 0.03, 0.3, 4]" />
        <TresMeshLambertMaterial :color="antler" />
      </TresMesh>
    </TresGroup>
    <!-- Tail -->
    <TresMesh :position="[0, 1.2, 0.85]">
      <TresSphereGeometry :args="[0.1, 6, 4]" />
      <TresMeshLambertMaterial color="#f2efe6" />
    </TresMesh>
    <!-- Legs -->
    <TresGroup ref="legs">
      <TresMesh
        v-for="([x, z], i) in [[-0.25, -0.6], [0.25, -0.6], [-0.25, 0.6], [0.25, 0.6]]"
        :key="i"
        :position="[x, 0.4, z]"
      >
        <TresBoxGeometry :args="[0.14, 0.8, 0.14]" />
        <TresMeshLambertMaterial :color="darkFur" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
