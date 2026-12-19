<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'

// Father Christmas: red suit, white fur trim, black belt, big white beard,
// waving with one hand, a sack of presents beside him. Faces +z.
const arm = shallowRef<Group>()
const body = shallowRef<Group>()

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ elapsed }) => {
  if (arm.value) arm.value.rotation.z = -0.5 + Math.sin(elapsed * 3.5) * 0.35
  if (body.value) body.value.rotation.z = Math.sin(elapsed * 1.7) * 0.04 // a jolly little sway
})
onBeforeUnmount(off)

const red = '#c1121f'
const white = '#fbfbf7'
const skin = '#f5c6a5'
</script>

<template>
  <TresGroup>
    <TresGroup ref="body">
      <!-- Boots and legs -->
      <TresMesh v-for="x in [-0.22, 0.22]" :key="'boot' + x" :position="[x, 0.12, 0.08]">
        <TresBoxGeometry :args="[0.28, 0.24, 0.42]" />
        <TresMeshLambertMaterial color="#1b1b1b" />
      </TresMesh>
      <TresMesh v-for="x in [-0.22, 0.22]" :key="'leg' + x" :position="[x, 0.5, 0]">
        <TresCylinderGeometry :args="[0.16, 0.17, 0.55, 8]" />
        <TresMeshLambertMaterial :color="red" />
      </TresMesh>
      <!-- Round red coat with white trim and a belt -->
      <TresMesh :position="[0, 1.25, 0]" :scale="[1, 1.05, 0.9]">
        <TresSphereGeometry :args="[0.62, 12, 10]" />
        <TresMeshLambertMaterial :color="red" />
      </TresMesh>
      <TresMesh :position="[0, 0.78, 0]" :rotation-x="Math.PI / 2">
        <TresTorusGeometry :args="[0.47, 0.09, 6, 16]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <TresMesh :position="[0, 1.15, 0]" :rotation-x="Math.PI / 2" :scale="[1.03, 0.95, 1]">
        <TresTorusGeometry :args="[0.6, 0.07, 6, 18]" />
        <TresMeshLambertMaterial color="#1b1b1b" />
      </TresMesh>
      <TresMesh :position="[0, 1.15, 0.6]">
        <TresBoxGeometry :args="[0.24, 0.18, 0.05]" />
        <TresMeshLambertMaterial color="#ffd166" emissive="#5a4000" />
      </TresMesh>
      <TresMesh :position="[0, 1.4, 0.56]">
        <TresBoxGeometry :args="[0.12, 0.6, 0.05]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <!-- Face, rosy nose, eyes and a big white beard -->
      <TresMesh :position="[0, 2.15, 0]">
        <TresSphereGeometry :args="[0.36, 12, 10]" />
        <TresMeshLambertMaterial :color="skin" />
      </TresMesh>
      <TresMesh :position="[0, 2.12, 0.35]">
        <TresSphereGeometry :args="[0.07, 8, 6]" />
        <TresMeshLambertMaterial color="#e8857a" />
      </TresMesh>
      <TresMesh v-for="x in [-0.13, 0.13]" :key="'eye' + x" :position="[x, 2.25, 0.3]">
        <TresSphereGeometry :args="[0.04, 6, 4]" />
        <TresMeshBasicMaterial color="#111" />
      </TresMesh>
      <TresMesh :position="[0, 1.85, 0.18]" :rotation-x="Math.PI">
        <TresConeGeometry :args="[0.4, 0.75, 10]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <TresMesh :position="[0, 2.02, 0.32]" :scale="[1.6, 0.5, 0.6]">
        <TresSphereGeometry :args="[0.12, 8, 6]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <!-- Floppy red hat with white trim and bobble -->
      <TresMesh :position="[0, 2.42, 0]" :rotation-x="Math.PI / 2">
        <TresTorusGeometry :args="[0.33, 0.08, 6, 14]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <TresMesh :position="[0.08, 2.75, -0.05]" :rotation-z="-0.35">
        <TresConeGeometry :args="[0.33, 0.75, 10]" />
        <TresMeshLambertMaterial :color="red" />
      </TresMesh>
      <TresMesh :position="[0.25, 3.07, -0.08]">
        <TresSphereGeometry :args="[0.1, 8, 6]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <!-- Left arm down, mitten on his tummy -->
      <TresMesh :position="[-0.62, 1.3, 0.1]" :rotation-z="-0.4">
        <TresCylinderGeometry :args="[0.13, 0.15, 0.7, 8]" />
        <TresMeshLambertMaterial :color="red" />
      </TresMesh>
      <!-- Right arm waving (pivots at the shoulder) -->
      <TresGroup ref="arm" :position="[0.55, 1.65, 0]">
        <TresMesh :position="[0, 0.33, 0]">
          <TresCylinderGeometry :args="[0.13, 0.15, 0.66, 8]" />
          <TresMeshLambertMaterial :color="red" />
        </TresMesh>
        <TresMesh :position="[0, 0.7, 0]">
          <TresSphereGeometry :args="[0.14, 8, 6]" />
          <TresMeshLambertMaterial color="#1b1b1b" />
        </TresMesh>
      </TresGroup>
    </TresGroup>
    <!-- Sack of presents -->
    <TresGroup :position="[-1.1, 0, -0.1]">
      <TresMesh :position="[0, 0.5, 0]" :scale="[1, 1.1, 1]">
        <TresSphereGeometry :args="[0.5, 10, 8]" />
        <TresMeshLambertMaterial color="#8a5a32" />
      </TresMesh>
      <TresMesh :position="[0.05, 1.08, 0.02]" :rotation-z="0.3">
        <TresBoxGeometry :args="[0.3, 0.3, 0.3]" />
        <TresMeshLambertMaterial color="#2a9d8f" />
      </TresMesh>
      <TresMesh :position="[-0.18, 1.0, 0.1]" :rotation-z="-0.4">
        <TresBoxGeometry :args="[0.24, 0.24, 0.24]" />
        <TresMeshLambertMaterial color="#ffd166" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
