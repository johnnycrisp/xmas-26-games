<script setup lang="ts">
// An icy walled courtyard. The path runs through it along -z, via a front and back gate.
import { shallowRef } from 'vue'
import type * as THREE from 'three'
import { PALACE_HALF as H } from '../world'

const WALL_H = 6.2
const GATE_H = 5.2 // tall enough for Lyra on the reindeer (and the camera) to pass under
const GATE_W = 5
const T = 1 // wall thickness
const ice = '#e6f2ff'
const roof = '#6fa8dc'
const side = (H * 2 - GATE_W) / 2 // length of the wall either side of a gate

// The back gate has two icy doors, hinged at the sides, that swing outwards
const leftDoor = shallowRef<THREE.Group>()
const rightDoor = shallowRef<THREE.Group>()
/** 0 = shut, 1 = wide open. Called every frame, so no Vue reactivity here. */
function pose(open: number) {
  const a = open * Math.PI * 0.55
  if (leftDoor.value) leftDoor.value.rotation.y = a
  if (rightDoor.value) rightDoor.value.rotation.y = -a
}
defineExpose({ pose })
</script>

<template>
  <TresGroup>
    <!-- Snowy courtyard floor -->
    <TresMesh :rotation-x="-Math.PI / 2" :position="[0, 0.01, 0]">
      <TresCircleGeometry :args="[H + 3, 20]" />
      <TresMeshLambertMaterial color="#f4f9fc" />
    </TresMesh>

    <!-- Front and back walls, each with a gate -->
    <TresGroup v-for="z in [H, -H]" :key="z" :position="[0, 0, z]">
      <TresMesh :position="[-(GATE_W / 2 + side / 2), WALL_H / 2, 0]">
        <TresBoxGeometry :args="[side, WALL_H, T]" />
        <TresMeshLambertMaterial :color="ice" emissive="#1a2a3a" />
      </TresMesh>
      <TresMesh :position="[GATE_W / 2 + side / 2, WALL_H / 2, 0]">
        <TresBoxGeometry :args="[side, WALL_H, T]" />
        <TresMeshLambertMaterial :color="ice" emissive="#1a2a3a" />
      </TresMesh>
      <!-- Lintel over the gate -->
      <TresMesh :position="[0, (GATE_H + WALL_H) / 2, 0]">
        <TresBoxGeometry :args="[GATE_W, WALL_H - GATE_H, T]" />
        <TresMeshLambertMaterial :color="ice" emissive="#1a2a3a" />
      </TresMesh>
      <!-- Gate towers with pointy roofs -->
      <TresGroup v-for="x in [-GATE_W / 2 - 0.6, GATE_W / 2 + 0.6]" :key="x" :position="[x, 0, 0]">
        <TresMesh :position="[0, 3.8, 0]">
          <TresCylinderGeometry :args="[0.8, 0.9, 7.6, 8]" />
          <TresMeshLambertMaterial :color="ice" emissive="#1a2a3a" />
        </TresMesh>
        <TresMesh :position="[0, 8.6, 0]">
          <TresConeGeometry :args="[1.1, 2, 8]" />
          <TresMeshLambertMaterial :color="roof" />
        </TresMesh>
      </TresGroup>
    </TresGroup>

    <!-- Back gate doors (the snowman opens them when you solve his riddle) -->
    <TresGroup ref="leftDoor" :position="[-GATE_W / 2, 0, -H]">
      <TresMesh :position="[GATE_W / 4, GATE_H / 2, 0]">
        <TresBoxGeometry :args="[GATE_W / 2 - 0.05, GATE_H - 0.1, 0.3]" />
        <TresMeshLambertMaterial color="#a9d6f5" emissive="#123047" />
      </TresMesh>
      <TresMesh :position="[GATE_W / 2 - 0.35, GATE_H / 2, -0.2]">
        <TresSphereGeometry :args="[0.15, 8, 6]" />
        <TresMeshLambertMaterial color="#ffd166" emissive="#4a3500" />
      </TresMesh>
    </TresGroup>
    <TresGroup ref="rightDoor" :position="[GATE_W / 2, 0, -H]">
      <TresMesh :position="[-GATE_W / 4, GATE_H / 2, 0]">
        <TresBoxGeometry :args="[GATE_W / 2 - 0.05, GATE_H - 0.1, 0.3]" />
        <TresMeshLambertMaterial color="#a9d6f5" emissive="#123047" />
      </TresMesh>
      <TresMesh :position="[-GATE_W / 2 + 0.35, GATE_H / 2, -0.2]">
        <TresSphereGeometry :args="[0.15, 8, 6]" />
        <TresMeshLambertMaterial color="#ffd166" emissive="#4a3500" />
      </TresMesh>
    </TresGroup>

    <!-- Side walls -->
    <TresMesh v-for="x in [H, -H]" :key="x" :position="[x, WALL_H / 2, 0]">
      <TresBoxGeometry :args="[T, WALL_H, H * 2]" />
      <TresMeshLambertMaterial :color="ice" emissive="#1a2a3a" />
    </TresMesh>

    <!-- Big corner towers -->
    <TresGroup
      v-for="([x, z], i) in [[-H, -H], [H, -H], [-H, H], [H, H]]"
      :key="i"
      :position="[x, 0, z]"
    >
      <TresMesh :position="[0, 4.5, 0]">
        <TresCylinderGeometry :args="[1.4, 1.6, 9, 8]" />
        <TresMeshLambertMaterial :color="ice" emissive="#1a2a3a" />
      </TresMesh>
      <TresMesh :position="[0, 10.5, 0]">
        <TresConeGeometry :args="[1.9, 3, 8]" />
        <TresMeshLambertMaterial :color="roof" />
      </TresMesh>
      <!-- Little flag -->
      <TresMesh :position="[0.35, 12.4, 0]">
        <TresBoxGeometry :args="[0.7, 0.4, 0.05]" />
        <TresMeshLambertMaterial color="#e63946" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
