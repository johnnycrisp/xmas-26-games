<script setup lang="ts">
// A cosy red Christmas cardigan: open at the front, with a white stripe, gold
// buttons and (optionally) sleeves. Faces +z. About 0.4 tall at scale 1.
withDefaults(defineProps<{ sleeves?: boolean }>(), { sleeves: true })

const red = '#c1272d'
const white = '#f6f1e7'
const GAP = 0.28 // half the opening at the front (radians)
const DOUBLE_SIDE = 2 // THREE.DoubleSide, so you can see the inside through the opening
</script>

<template>
  <TresGroup>
    <!-- Body: a tube with an opening down the front -->
    <TresMesh>
      <TresCylinderGeometry :args="[0.26, 0.3, 0.42, 14, 1, true, GAP, Math.PI * 2 - GAP * 2]" />
      <TresMeshLambertMaterial :color="red" :side="DOUBLE_SIDE" />
    </TresMesh>
    <!-- Christmas-jumper stripe and a ribbed hem -->
    <TresMesh :position="[0, 0.06, 0]">
      <TresCylinderGeometry :args="[0.285, 0.29, 0.07, 14, 1, true, GAP, Math.PI * 2 - GAP * 2]" />
      <TresMeshLambertMaterial :color="white" :side="DOUBLE_SIDE" />
    </TresMesh>
    <TresMesh :position="[0, -0.19, 0]">
      <TresCylinderGeometry :args="[0.31, 0.31, 0.05, 14, 1, true, GAP, Math.PI * 2 - GAP * 2]" />
      <TresMeshLambertMaterial color="#8f1b20" :side="DOUBLE_SIDE" />
    </TresMesh>
    <!-- Gold buttons down one side of the opening -->
    <TresMesh v-for="y in [0.12, 0, -0.12]" :key="y" :position="[0.08, y, 0.275]">
      <TresSphereGeometry :args="[0.03, 6, 4]" />
      <TresMeshLambertMaterial color="#ffd166" emissive="#5a3d00" />
    </TresMesh>
    <!-- Sleeves -->
    <template v-if="sleeves">
      <TresMesh
        v-for="side in [-1, 1]"
        :key="side"
        :position="[side * 0.36, 0.06, 0]"
        :rotation-z="side * 1.0"
      >
        <TresCylinderGeometry :args="[0.07, 0.085, 0.32, 8]" />
        <TresMeshLambertMaterial :color="red" />
      </TresMesh>
    </template>
  </TresGroup>
</template>
