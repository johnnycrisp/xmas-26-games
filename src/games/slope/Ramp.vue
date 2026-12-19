<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { RAMP_HEIGHT, RAMP_LENGTH, RAMP_WIDTH, makeRampGeometry } from './ramp'

const geometry = makeRampGeometry()
onBeforeUnmount(() => geometry.dispose())
</script>

<template>
  <TresGroup>
    <TresMesh :geometry="geometry">
      <TresMeshLambertMaterial color="#d6ecff" flat-shading />
    </TresMesh>
    <!-- Red lip along the top edge -->
    <TresMesh :position="[0, RAMP_HEIGHT, -RAMP_LENGTH / 2]">
      <TresBoxGeometry :args="[RAMP_WIDTH, 0.08, 0.12]" />
      <TresMeshLambertMaterial color="#e63946" />
    </TresMesh>
    <!-- Little flags either side -->
    <TresGroup v-for="side in [-1, 1]" :key="side" :position="[side * (RAMP_WIDTH / 2 + 0.3), 0, -RAMP_LENGTH / 2]">
      <TresMesh :position="[0, 0.8, 0]">
        <TresCylinderGeometry :args="[0.03, 0.03, 1.6, 4]" />
        <TresMeshLambertMaterial color="#333" />
      </TresMesh>
      <TresMesh :position="[side * 0.22, 1.45, 0]">
        <TresBoxGeometry :args="[0.4, 0.28, 0.03]" />
        <TresMeshLambertMaterial :color="side < 0 ? '#ffb703' : '#2a9d8f'" />
      </TresMesh>
    </TresGroup>
  </TresGroup>
</template>
