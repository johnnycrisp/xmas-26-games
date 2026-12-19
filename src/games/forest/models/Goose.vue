<script setup lang="ts">
// A white goose, facing -z (the same way as Lyra)
const white = '#fbfbf7'
const orange = '#f4a020'
</script>

<template>
  <TresGroup>
    <!-- Body -->
    <TresMesh :position="[0, 0.55, 0]" :scale="[0.75, 0.6, 1.1]">
      <TresSphereGeometry :args="[0.5, 10, 8]" />
      <TresMeshLambertMaterial :color="white" />
    </TresMesh>
    <!-- Tail -->
    <TresMesh :position="[0, 0.75, 0.55]" :rotation-x="-0.9">
      <TresConeGeometry :args="[0.18, 0.35, 5]" />
      <TresMeshLambertMaterial :color="white" />
    </TresMesh>
    <!-- Long neck and head -->
    <TresMesh :position="[0, 1.05, -0.4]" :rotation-x="-0.25">
      <TresCylinderGeometry :args="[0.08, 0.12, 0.8, 6]" />
      <TresMeshLambertMaterial :color="white" />
    </TresMesh>
    <TresMesh :position="[0, 1.45, -0.5]">
      <TresSphereGeometry :args="[0.16, 8, 6]" />
      <TresMeshLambertMaterial :color="white" />
    </TresMesh>
    <TresMesh :position="[0, 1.42, -0.73]" :rotation-x="-Math.PI / 2">
      <TresConeGeometry :args="[0.07, 0.22, 6]" />
      <TresMeshLambertMaterial :color="orange" />
    </TresMesh>
    <TresMesh v-for="x in [-0.1, 0.1]" :key="x" :position="[x, 1.5, -0.6]">
      <TresSphereGeometry :args="[0.03, 6, 4]" />
      <TresMeshBasicMaterial color="#111" />
    </TresMesh>
    <!-- Wings -->
    <TresMesh v-for="x in [-0.36, 0.36]" :key="x" :position="[x, 0.62, 0.05]" :scale="[0.2, 0.45, 0.8]">
      <TresSphereGeometry :args="[0.5, 8, 6]" />
      <TresMeshLambertMaterial color="#ecece4" />
    </TresMesh>
    <!-- Feet -->
    <TresMesh v-for="x in [-0.14, 0.14]" :key="x" :position="[x, 0.12, -0.05]">
      <TresBoxGeometry :args="[0.06, 0.24, 0.06]" />
      <TresMeshLambertMaterial :color="orange" />
    </TresMesh>
  </TresGroup>
</template>
