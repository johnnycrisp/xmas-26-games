<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'

// A little chestnut pony with a white blaze and a red saddle, facing -z.
// The top of the saddle is about 1.1 up, where Edie sits.

const head = shallowRef<Group>()
const legs = shallowRef<Group>()
const tail = shallowRef<Group>()

let speed = 0 // 0 = still, 1 = walking, 2 = trotting with Edie on
let grazing = false
let cycle = 0
function pose(moveSpeed: number, isGrazing: boolean) {
  speed = moveSpeed
  grazing = isGrazing
}
defineExpose({ pose })

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta, elapsed }) => {
  cycle += delta * (4 + speed * 4) * (speed > 0 ? 1 : 0)
  if (head.value) {
    const target = grazing ? 0.85 : speed > 1 ? Math.sin(cycle) * 0.12 : Math.sin(elapsed * 0.8) * 0.06
    head.value.rotation.x += (target - head.value.rotation.x) * Math.min(1, delta * 4)
  }
  legs.value?.children.forEach((leg, i) => {
    const phase = i === 0 || i === 3 ? 0 : Math.PI // diagonal pairs together
    leg.rotation.x = speed > 0 ? Math.sin(cycle + phase) * 0.5 : 0
  })
  if (tail.value) tail.value.rotation.z = Math.sin(elapsed * 2.6) * 0.35
})
onBeforeUnmount(off)

const coat = '#a0522d'
const mane = '#3b2414'
const hoof = '#2a1a10'
</script>

<template>
  <TresGroup>
    <!-- Body and saddle -->
    <TresMesh :position="[0, 0.82, 0]">
      <TresBoxGeometry :args="[0.62, 0.5, 1.3]" />
      <TresMeshLambertMaterial :color="coat" flat-shading />
    </TresMesh>
    <TresMesh :position="[0, 1.08, 0.05]">
      <TresBoxGeometry :args="[0.66, 0.06, 0.55]" />
      <TresMeshLambertMaterial color="#d62839" />
    </TresMesh>
    <TresMesh v-for="x in [-0.34, 0.34]" :key="'s' + x" :position="[x, 0.85, 0.05]">
      <TresBoxGeometry :args="[0.03, 0.4, 0.45]" />
      <TresMeshLambertMaterial color="#d62839" />
    </TresMesh>

    <!-- Neck, head, blaze, ears and mane (pivots at the shoulders) -->
    <TresGroup ref="head" :position="[0, 1.0, -0.55]">
      <TresMesh :position="[0, 0.25, -0.1]" :rotation-x="-0.5">
        <TresBoxGeometry :args="[0.3, 0.6, 0.32]" />
        <TresMeshLambertMaterial :color="coat" />
      </TresMesh>
      <TresMesh :position="[0, 0.52, -0.38]">
        <TresBoxGeometry :args="[0.3, 0.3, 0.58]" />
        <TresMeshLambertMaterial :color="coat" />
      </TresMesh>
      <TresMesh :position="[0, 0.6, -0.672]">
        <TresBoxGeometry :args="[0.1, 0.16, 0.02]" />
        <TresMeshLambertMaterial color="#ffffff" />
      </TresMesh>
      <TresMesh v-for="x in [-0.16, 0.16]" :key="'eye' + x" :position="[x, 0.6, -0.5]">
        <TresSphereGeometry :args="[0.035, 6, 4]" />
        <TresMeshBasicMaterial color="#111" />
      </TresMesh>
      <TresMesh v-for="x in [-0.09, 0.09]" :key="'ear' + x" :position="[x, 0.74, -0.2]">
        <TresConeGeometry :args="[0.05, 0.16, 4]" />
        <TresMeshLambertMaterial :color="coat" />
      </TresMesh>
      <TresMesh :position="[0, 0.45, 0.02]" :rotation-x="-0.5">
        <TresBoxGeometry :args="[0.08, 0.65, 0.2]" />
        <TresMeshLambertMaterial :color="mane" />
      </TresMesh>
    </TresGroup>

    <!-- Legs (pivot at the top) -->
    <TresGroup ref="legs">
      <TresGroup
        v-for="([x, z], i) in [[-0.2, -0.5], [0.2, -0.5], [-0.2, 0.5], [0.2, 0.5]]"
        :key="'l' + i"
        :position="[x, 0.62, z]"
      >
        <TresMesh :position="[0, -0.29, 0]">
          <TresBoxGeometry :args="[0.14, 0.58, 0.14]" />
          <TresMeshLambertMaterial :color="coat" />
        </TresMesh>
        <TresMesh :position="[0, -0.57, 0]">
          <TresBoxGeometry :args="[0.16, 0.08, 0.16]" />
          <TresMeshLambertMaterial :color="hoof" />
        </TresMesh>
      </TresGroup>
    </TresGroup>

    <!-- Swishy tail -->
    <TresGroup ref="tail" :position="[0, 1.0, 0.66]">
      <TresMesh :position="[0, -0.3, 0.08]" :rotation-x="0.3">
        <TresBoxGeometry :args="[0.12, 0.6, 0.12]" />
        <TresMeshLambertMaterial :color="mane" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
