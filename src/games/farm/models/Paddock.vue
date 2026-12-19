<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { BUSHES, COOP, PADDOCK_RADIUS, TREES } from '../layout'

// Fence posts all round the paddock, drawn as one instanced mesh
const POSTS = 48
const postGeo = new THREE.BoxGeometry(0.18, 1.3, 0.18).translate(0, 0.65, 0)
const postMat = new THREE.MeshLambertMaterial({ color: '#8a5a32' })
const posts = new THREE.InstancedMesh(postGeo, postMat, POSTS)
const m = new THREE.Matrix4()
for (let i = 0; i < POSTS; i++) {
  const a = (i / POSTS) * Math.PI * 2
  m.makeRotationY(-a).setPosition(Math.cos(a) * PADDOCK_RADIUS, 0, Math.sin(a) * PADDOCK_RADIUS)
  posts.setMatrixAt(i, m)
}
onBeforeUnmount(() => {
  postGeo.dispose()
  postMat.dispose()
  gableGeo.dispose()
})

// Coop measurements
const C = COOP
const deckZ = C.z + C.depth / 2 + C.deckDepth / 2
const deckFront = C.z + C.depth / 2 + C.deckDepth
const rampAngle = Math.atan2(C.deckHeight, C.rampLength)
const rampLen = Math.hypot(C.deckHeight, C.rampLength)
const roofSlope = 0.55
const roofHalf = C.width / 2 / Math.cos(roofSlope) + 0.25
const gableShape = new THREE.Shape()
gableShape.moveTo(-C.width / 2, 0)
gableShape.lineTo(C.width / 2, 0)
gableShape.lineTo(0, Math.tan(roofSlope) * (C.width / 2))
gableShape.closePath()
const gableGeo = new THREE.ShapeGeometry(gableShape)

const snowPatches: [number, number, number][] = [
  [3, 3, 1.1],
  [-5, 1, 0.8],
  [5, -3, 0.9],
  [-2, -5, 0.7],
  [10, -4, 1.3],
  [-10, -2, 1.2],
  [0, 11, 1.0],
  [-6, 9, 0.7],
]
const wood = '#b5562f'
const trim = '#fff4e0'
const leafy = ['#3f8f3a', '#4ca146', '#367d33']
</script>

<template>
  <TresGroup>
    <!-- Snow everywhere outside; inside the fence it's mostly trampled grass -->
    <TresMesh :rotation-x="-Math.PI / 2" :position="[0, 0, 0]">
      <TresPlaneGeometry :args="[160, 160]" />
      <TresMeshLambertMaterial color="#f6f9fc" />
    </TresMesh>
    <TresMesh :rotation-x="-Math.PI / 2" :position="[0, 0.01, 0]">
      <TresCircleGeometry :args="[PADDOCK_RADIUS, 48]" />
      <TresMeshLambertMaterial color="#93b86f" />
    </TresMesh>
    <!-- A few patches of snow that haven't melted yet -->
    <TresMesh
      v-for="([x, z, r], i) in snowPatches"
      :key="'g' + i"
      :rotation-x="-Math.PI / 2"
      :position="[x, 0.02, z]"
    >
      <TresCircleGeometry :args="[r, 9]" />
      <TresMeshLambertMaterial color="#eef3f8" />
    </TresMesh>

    <!-- Fence: posts and two round rails -->
    <primitive :object="posts" />
    <TresMesh v-for="y in [0.5, 1.0]" :key="y" :rotation-x="Math.PI / 2" :position="[0, y, 0]">
      <TresTorusGeometry :args="[PADDOCK_RADIUS, 0.06, 4, 72]" />
      <TresMeshLambertMaterial color="#a8703f" />
    </TresMesh>
    <TresMesh :rotation-x="Math.PI / 2" :position="[0, 1.07, 0]">
      <TresTorusGeometry :args="[PADDOCK_RADIUS, 0.05, 3, 72]" />
      <TresMeshLambertMaterial color="#ffffff" />
    </TresMesh>

    <!-- Leafy trees -->
    <TresGroup v-for="([x, z], i) in TREES" :key="'t' + i" :position="[x, 0, z]">
      <TresMesh :position="[0, 1.2, 0]">
        <TresCylinderGeometry :args="[0.35, 0.5, 2.4, 6]" />
        <TresMeshLambertMaterial color="#6b4423" flat-shading />
      </TresMesh>
      <TresMesh :position="[0, 3.4, 0]">
        <TresIcosahedronGeometry :args="[1.9, 0]" />
        <TresMeshLambertMaterial :color="leafy[0]" flat-shading />
      </TresMesh>
      <TresMesh :position="[0.9, 2.8, 0.5]">
        <TresIcosahedronGeometry :args="[1.2, 0]" />
        <TresMeshLambertMaterial :color="leafy[1]" flat-shading />
      </TresMesh>
      <TresMesh :position="[-0.8, 2.9, -0.4]">
        <TresIcosahedronGeometry :args="[1.1, 0]" />
        <TresMeshLambertMaterial :color="leafy[2]" flat-shading />
      </TresMesh>
      <!-- Snow sitting on top -->
      <TresMesh :position="[0, 4.55, 0]" :scale="[1, 0.45, 1]">
        <TresIcosahedronGeometry :args="[1.35, 0]" />
        <TresMeshLambertMaterial color="#ffffff" flat-shading />
      </TresMesh>
      <TresMesh :position="[0.9, 3.55, 0.5]" :scale="[1, 0.45, 1]">
        <TresIcosahedronGeometry :args="[0.8, 0]" />
        <TresMeshLambertMaterial color="#ffffff" flat-shading />
      </TresMesh>
    </TresGroup>

    <!-- Bushes -->
    <TresGroup v-for="([x, z, r], i) in BUSHES" :key="'b' + i" :position="[x, 0, z]">
      <TresMesh :position="[0, r * 0.6, 0]">
        <TresIcosahedronGeometry :args="[r, 0]" />
        <TresMeshLambertMaterial color="#2f7a34" flat-shading />
      </TresMesh>
      <TresMesh :position="[r * 0.6, r * 0.45, r * 0.3]">
        <TresIcosahedronGeometry :args="[r * 0.65, 0]" />
        <TresMeshLambertMaterial color="#3d8f3f" flat-shading />
      </TresMesh>
      <TresMesh :position="[-r * 0.5, r * 0.4, -r * 0.3]">
        <TresIcosahedronGeometry :args="[r * 0.6, 0]" />
        <TresMeshLambertMaterial color="#357f37" flat-shading />
      </TresMesh>
      <TresMesh :position="[0, r * 1.3, 0]" :scale="[1, 0.4, 1]">
        <TresIcosahedronGeometry :args="[r * 0.75, 0]" />
        <TresMeshLambertMaterial color="#ffffff" flat-shading />
      </TresMesh>
    </TresGroup>

    <!-- Chicken coop -->
    <TresGroup :position="[C.x, 0, 0]">
      <!-- Hen house -->
      <TresMesh :position="[0, C.height / 2, C.z]">
        <TresBoxGeometry :args="[C.width, C.height, C.depth]" />
        <TresMeshLambertMaterial :color="wood" />
      </TresMesh>
      <!-- Gable roof -->
      <TresMesh
        v-for="side in [-1, 1]"
        :key="'roof' + side"
        :position="[side * (C.width / 4), C.height + Math.tan(roofSlope) * (C.width / 4), C.z]"
        :rotation-z="-side * roofSlope"
      >
        <TresBoxGeometry :args="[roofHalf, 0.14, C.depth + 0.5]" />
        <TresMeshLambertMaterial color="#5b3a29" />
      </TresMesh>
      <TresMesh
        v-for="side in [-1, 1]"
        :key="'snow' + side"
        :position="[side * (C.width / 4), C.height + Math.tan(roofSlope) * (C.width / 4) + 0.12, C.z]"
        :rotation-z="-side * roofSlope"
      >
        <TresBoxGeometry :args="[roofHalf * 0.95, 0.12, C.depth + 0.4]" />
        <TresMeshLambertMaterial color="#ffffff" />
      </TresMesh>
      <!-- Triangular gable ends under the roof -->
      <TresMesh
        v-for="zSide in [-1, 1]"
        :key="'gable' + zSide"
        :geometry="gableGeo"
        :position="[0, C.height, C.z + zSide * (C.depth / 2 - 0.01)]"
      >
        <TresMeshLambertMaterial :color="wood" :side="THREE.DoubleSide" />
      </TresMesh>
      <!-- Door (at deck height), round window and white trim -->
      <TresMesh :position="[0, C.deckHeight + 0.55, C.z + C.depth / 2 + 0.01]">
        <TresPlaneGeometry :args="[0.8, 1.1]" />
        <TresMeshLambertMaterial color="#2b1a12" />
      </TresMesh>
      <TresMesh :position="[1.05, C.height - 0.6, C.z + C.depth / 2 + 0.01]">
        <TresCircleGeometry :args="[0.28, 12]" />
        <TresMeshLambertMaterial color="#ffe8a3" emissive="#6b5200" />
      </TresMesh>
      <TresMesh :position="[0, 0.06, C.z + C.depth / 2 + 0.02]">
        <TresBoxGeometry :args="[C.width + 0.04, 0.12, 0.04]" />
        <TresMeshLambertMaterial :color="trim" />
      </TresMesh>

      <!-- Deck on legs -->
      <TresMesh :position="[0, C.deckHeight - 0.06, deckZ]">
        <TresBoxGeometry :args="[C.deckWidth, 0.12, C.deckDepth]" />
        <TresMeshLambertMaterial color="#c99a63" />
      </TresMesh>
      <TresMesh
        v-for="([lx, lz], i) in [[-1, -1], [1, -1], [-1, 1], [1, 1]]"
        :key="'leg' + i"
        :position="[lx * (C.deckWidth / 2 - 0.1), C.deckHeight / 2, deckZ + lz * (C.deckDepth / 2 - 0.1)]"
      >
        <TresBoxGeometry :args="[0.14, C.deckHeight, 0.14]" />
        <TresMeshLambertMaterial color="#8a5a32" />
      </TresMesh>

      <!-- Ramp with little slats for grip -->
      <TresGroup :position="[0, C.deckHeight / 2, deckFront + C.rampLength / 2]" :rotation-x="rampAngle">
        <TresMesh>
          <TresBoxGeometry :args="[C.rampWidth, 0.1, rampLen]" />
          <TresMeshLambertMaterial color="#c99a63" />
        </TresMesh>
        <TresMesh v-for="i in 5" :key="'slat' + i" :position="[0, 0.07, -rampLen / 2 + (i * rampLen) / 6]">
          <TresBoxGeometry :args="[C.rampWidth, 0.05, 0.08]" />
          <TresMeshLambertMaterial color="#8a5a32" />
        </TresMesh>
      </TresGroup>
    </TresGroup>
  </TresGroup>
</template>
