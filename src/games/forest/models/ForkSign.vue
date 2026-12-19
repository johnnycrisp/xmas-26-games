<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { makeTextTexture } from '../world'

// Two boards on a post, facing +z (towards Lyra as she arrives)
const left = makeTextTexture('◀  Very Nice Winter Palace', '#8b5a2b', '#fff6e0')
const right = makeTextTexture('Sparkly River of Dreams  ▶', '#8b5a2b', '#fff6e0')

onBeforeUnmount(() => {
  left.dispose()
  right.dispose()
})
</script>

<template>
  <TresGroup>
    <TresMesh :position="[0, 1.5, 0]">
      <TresCylinderGeometry :args="[0.1, 0.12, 3, 6]" />
      <TresMeshLambertMaterial color="#5c3a1a" />
    </TresMesh>
    <!-- Upper board points left, lower board points right -->
    <TresMesh :position="[-0.6, 2.55, 0.12]" :rotation-y="0.12">
      <TresPlaneGeometry :args="[3.2, 0.7]" />
      <TresMeshBasicMaterial :map="left" />
    </TresMesh>
    <TresMesh :position="[0.6, 1.75, 0.12]" :rotation-y="-0.12">
      <TresPlaneGeometry :args="[3.2, 0.7]" />
      <TresMeshBasicMaterial :map="right" />
    </TresMesh>
  </TresGroup>
</template>
