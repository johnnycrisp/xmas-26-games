<script setup lang="ts">
// A little snowboarder: red jacket, bobble hat, arms out for balance, on a
// bright board. Faces -z (the way they ride). About 1.6 tall.
</script>

<template>
  <TresGroup>
    <!-- Board -->
    <TresMesh :position="[0, 0.06, 0]" :scale="[1, 1, 1]">
      <TresBoxGeometry :args="[0.45, 0.08, 1.5]" />
      <TresMeshLambertMaterial color="#ffb703" />
    </TresMesh>
    <TresMesh :position="[0, 0.11, 0]">
      <TresBoxGeometry :args="[0.47, 0.02, 0.5]" />
      <TresMeshLambertMaterial color="#e63946" />
    </TresMesh>
    <!-- Legs, knees bent -->
    <TresMesh v-for="z in [-0.25, 0.25]" :key="z" :position="[0, 0.45, z]" :rotation-x="z > 0 ? -0.3 : 0.3">
      <TresBoxGeometry :args="[0.2, 0.65, 0.2]" />
      <TresMeshLambertMaterial color="#1d3557" />
    </TresMesh>
    <!-- Jacket -->
    <TresMesh :position="[0, 1.0, 0]">
      <TresBoxGeometry :args="[0.42, 0.6, 0.5]" />
      <TresMeshLambertMaterial color="#e63946" />
    </TresMesh>
    <!-- Arms out for balance -->
    <TresMesh v-for="side in [-1, 1]" :key="side" :position="[side * 0.42, 1.12, 0]" :rotation-z="side * -1.1">
      <TresBoxGeometry :args="[0.14, 0.55, 0.14]" />
      <TresMeshLambertMaterial color="#e63946" />
    </TresMesh>
    <!-- Head, goggles and bobble hat -->
    <TresMesh :position="[0, 1.48, 0]">
      <TresSphereGeometry :args="[0.2, 10, 8]" />
      <TresMeshLambertMaterial color="#ffd7b5" />
    </TresMesh>
    <TresMesh :position="[0, 1.5, -0.17]">
      <TresBoxGeometry :args="[0.3, 0.09, 0.06]" />
      <TresMeshLambertMaterial color="#3bc4ff" emissive="#0b3550" />
    </TresMesh>
    <TresMesh :position="[0, 1.6, 0]">
      <TresSphereGeometry :args="[0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]" />
      <TresMeshLambertMaterial color="#2a9d8f" />
    </TresMesh>
    <TresMesh :position="[0, 1.84, 0]">
      <TresSphereGeometry :args="[0.08, 8, 6]" />
      <TresMeshLambertMaterial color="#ffffff" />
    </TresMesh>
  </TresGroup>
</template>
