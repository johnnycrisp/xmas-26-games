<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'

// A friendly black-and-white cow, facing -z
const head = shallowRef<Group>()
const legs = shallowRef<Group>()
const tail = shallowRef<Group>()

let walking = false
let grazing = false
let cycle = 0
function pose(isWalking: boolean, isGrazing: boolean) {
  walking = isWalking
  grazing = isGrazing
}
defineExpose({ pose })

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta, elapsed }) => {
  if (walking) cycle += delta * 4
  if (head.value) {
    const target = grazing ? 0.9 : Math.sin(elapsed * 0.7) * 0.08
    head.value.rotation.x += (target - head.value.rotation.x) * Math.min(1, delta * 3)
  }
  if (legs.value) {
    legs.value.children.forEach((leg, i) => {
      // Diagonal legs move together, like a real walk
      const phase = i === 0 || i === 3 ? 0 : Math.PI
      leg.rotation.x = walking ? Math.sin(cycle + phase) * 0.35 : 0
    })
  }
  if (tail.value) tail.value.rotation.z = Math.sin(elapsed * 2.2) * 0.4
})
onBeforeUnmount(off)

const white = '#f7f5ef'
const black = '#2a2a2a'
const pink = '#f4a6b4'
</script>

<template>
  <TresGroup>
    <!-- Body with patches -->
    <TresMesh :position="[0, 1.25, 0]">
      <TresBoxGeometry :args="[1.1, 0.95, 2.1]" />
      <TresMeshLambertMaterial :color="white" />
    </TresMesh>
    <TresMesh :position="[0.56, 1.35, 0.3]">
      <TresBoxGeometry :args="[0.02, 0.55, 0.8]" />
      <TresMeshLambertMaterial :color="black" />
    </TresMesh>
    <TresMesh :position="[-0.56, 1.2, -0.4]">
      <TresBoxGeometry :args="[0.02, 0.6, 0.7]" />
      <TresMeshLambertMaterial :color="black" />
    </TresMesh>
    <TresMesh :position="[0.15, 1.73, -0.2]">
      <TresBoxGeometry :args="[0.6, 0.02, 0.7]" />
      <TresMeshLambertMaterial :color="black" />
    </TresMesh>
    <TresMesh :position="[-0.2, 1.73, 0.6]">
      <TresBoxGeometry :args="[0.45, 0.02, 0.5]" />
      <TresMeshLambertMaterial :color="black" />
    </TresMesh>
    <!-- Udder -->
    <TresMesh :position="[0, 0.72, 0.5]">
      <TresSphereGeometry :args="[0.2, 8, 6]" />
      <TresMeshLambertMaterial :color="pink" />
    </TresMesh>

    <!-- Head (pivots at the neck so she can graze) -->
    <TresGroup ref="head" :position="[0, 1.5, -1.05]">
      <TresMesh :position="[0, 0.05, -0.35]">
        <TresBoxGeometry :args="[0.6, 0.6, 0.7]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <TresMesh :position="[0, -0.12, -0.72]">
        <TresBoxGeometry :args="[0.5, 0.3, 0.12]" />
        <TresMeshLambertMaterial :color="pink" />
      </TresMesh>
      <TresMesh v-for="x in [-0.12, 0.12]" :key="'n' + x" :position="[x, -0.1, -0.79]">
        <TresBoxGeometry :args="[0.06, 0.08, 0.02]" />
        <TresMeshBasicMaterial :color="black" />
      </TresMesh>
      <TresMesh v-for="x in [-0.18, 0.18]" :key="'e' + x" :position="[x, 0.2, -0.71]">
        <TresSphereGeometry :args="[0.05, 6, 4]" />
        <TresMeshBasicMaterial color="#111" />
      </TresMesh>
      <!-- Horns and ears -->
      <TresMesh v-for="s in [-1, 1]" :key="'h' + s" :position="[s * 0.24, 0.42, -0.25]" :rotation-z="-s * 0.5">
        <TresConeGeometry :args="[0.05, 0.25, 5]" />
        <TresMeshLambertMaterial color="#efe2bf" />
      </TresMesh>
      <TresMesh v-for="s in [-1, 1]" :key="'ear' + s" :position="[s * 0.42, 0.22, -0.2]">
        <TresBoxGeometry :args="[0.25, 0.1, 0.15]" />
        <TresMeshLambertMaterial :color="black" />
      </TresMesh>
    </TresGroup>

    <!-- Legs (pivot at the top) -->
    <TresGroup ref="legs">
      <TresGroup
        v-for="([x, z], i) in [[-0.38, -0.8], [0.38, -0.8], [-0.38, 0.8], [0.38, 0.8]]"
        :key="'l' + i"
        :position="[x, 0.85, z]"
      >
        <TresMesh :position="[0, -0.42, 0]">
          <TresBoxGeometry :args="[0.2, 0.85, 0.2]" />
          <TresMeshLambertMaterial :color="white" />
        </TresMesh>
        <TresMesh :position="[0, -0.8, 0]">
          <TresBoxGeometry :args="[0.22, 0.12, 0.22]" />
          <TresMeshLambertMaterial :color="black" />
        </TresMesh>
      </TresGroup>
    </TresGroup>

    <!-- Swishing tail -->
    <TresGroup ref="tail" :position="[0, 1.6, 1.06]">
      <TresMesh :position="[0, -0.4, 0.02]">
        <TresCylinderGeometry :args="[0.03, 0.03, 0.8, 4]" />
        <TresMeshLambertMaterial :color="white" />
      </TresMesh>
      <TresMesh :position="[0, -0.85, 0.02]">
        <TresSphereGeometry :args="[0.08, 6, 4]" />
        <TresMeshLambertMaterial :color="black" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
