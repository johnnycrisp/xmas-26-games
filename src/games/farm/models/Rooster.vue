<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Group } from 'three'

// A proud rooster: chestnut body, golden neck, big red comb and a sweeping dark
// green tail. Faces -z. Struts about like the cow and crows now and then.
const head = shallowRef<Group>()
const legs = shallowRef<Group>()
const body = shallowRef<Group>()

let walking = false
let pecking = false
let crowing = false
let cycle = 0
function pose(isWalking: boolean, isPecking: boolean, isCrowing: boolean) {
  walking = isWalking
  pecking = isPecking
  crowing = isCrowing
}
defineExpose({ pose })

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta }) => {
  if (walking) cycle += delta * 9
  else if (pecking) cycle += delta * 7
  if (head.value) {
    // Crowing: head thrown back. Pecking: bob down. Strutting: a jerky head bob.
    const target = crowing ? -0.7 : pecking ? Math.max(0, Math.sin(cycle)) * 1.1 : walking ? Math.sin(cycle) * 0.2 : 0
    head.value.rotation.x += (target - head.value.rotation.x) * Math.min(1, delta * 10)
  }
  if (body.value) {
    // Puff the chest out to crow
    const lean = crowing ? -0.25 : 0
    body.value.rotation.x += (lean - body.value.rotation.x) * Math.min(1, delta * 8)
  }
  const [l, r] = legs.value?.children ?? []
  if (l && r) {
    l.rotation.x = walking ? Math.sin(cycle) * 0.6 : 0
    r.rotation.x = walking ? -Math.sin(cycle) * 0.6 : 0
  }
})
onBeforeUnmount(off)

const chestnut = '#a6401c'
const gold = '#e8a33a'
const tail = '#1f5a46'
const red = '#e01e37'
const orange = '#f4a020'
</script>

<template>
  <TresGroup :scale="1.6">
    <TresGroup ref="body" :position="[0, 0.3, 0]">
      <!-- Body -->
      <TresMesh :position="[0, 0.15, 0.02]" :scale="[0.8, 0.8, 1.05]">
        <TresSphereGeometry :args="[0.3, 10, 8]" />
        <TresMeshLambertMaterial :color="chestnut" />
      </TresMesh>
      <!-- Sweeping tail feathers -->
      <TresMesh
        v-for="(t, i) in [[-0.08, -0.6], [0, -0.85], [0.08, -0.6]]"
        :key="'t' + i"
        :position="[t[0], 0.4, 0.3]"
        :rotation-x="t[1]"
      >
        <TresConeGeometry :args="[0.08, 0.6, 5]" />
        <TresMeshLambertMaterial :color="tail" />
      </TresMesh>
      <!-- Wings -->
      <TresMesh v-for="x in [-0.22, 0.22]" :key="x" :position="[x, 0.15, 0.05]" :scale="[0.25, 0.55, 0.85]">
        <TresSphereGeometry :args="[0.3, 8, 6]" />
        <TresMeshLambertMaterial color="#7a2e12" />
      </TresMesh>
      <!-- Golden neck feathers and head (pivots at the neck) -->
      <TresGroup ref="head" :position="[0, 0.32, -0.18]">
        <TresMesh :position="[0, 0.06, 0]" :scale="[0.75, 1, 0.75]">
          <TresSphereGeometry :args="[0.17, 8, 6]" />
          <TresMeshLambertMaterial :color="gold" />
        </TresMesh>
        <TresMesh :position="[0, 0.22, -0.05]">
          <TresSphereGeometry :args="[0.14, 8, 6]" />
          <TresMeshLambertMaterial :color="gold" />
        </TresMesh>
        <!-- Big comb -->
        <TresMesh v-for="(z, i) in [-0.12, -0.04, 0.04, 0.11]" :key="'c' + i" :position="[0, 0.39 - Math.abs(i - 1.5) * 0.02, z]">
          <TresSphereGeometry :args="[0.06, 6, 4]" />
          <TresMeshLambertMaterial :color="red" />
        </TresMesh>
        <!-- Beak, wattles and eyes -->
        <TresMesh :position="[0, 0.2, -0.21]" :rotation-x="-Math.PI / 2">
          <TresConeGeometry :args="[0.045, 0.13, 5]" />
          <TresMeshLambertMaterial :color="orange" />
        </TresMesh>
        <TresMesh :position="[0, 0.08, -0.15]" :scale="[0.7, 1.3, 0.7]">
          <TresSphereGeometry :args="[0.05, 6, 4]" />
          <TresMeshLambertMaterial :color="red" />
        </TresMesh>
        <TresMesh v-for="x in [-0.09, 0.09]" :key="'e' + x" :position="[x, 0.25, -0.12]">
          <TresSphereGeometry :args="[0.022, 6, 4]" />
          <TresMeshBasicMaterial color="#111" />
        </TresMesh>
      </TresGroup>
    </TresGroup>
    <!-- Legs (pivot at the hip) -->
    <TresGroup ref="legs">
      <TresGroup v-for="x in [-0.09, 0.09]" :key="x" :position="[x, 0.3, 0]">
        <TresMesh :position="[0, -0.15, 0]">
          <TresBoxGeometry :args="[0.045, 0.3, 0.045]" />
          <TresMeshLambertMaterial color="#e6b23a" />
        </TresMesh>
      </TresGroup>
    </TresGroup>
  </TresGroup>
</template>
