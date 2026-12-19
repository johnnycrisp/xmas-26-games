<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import type { Mesh, MeshLambertMaterial } from 'three'

// A big decorated Christmas tree: three tiers, snow on the tips, twinkling
// baubles and a gold star on top. About 7 tall at scale 1.
const lights = shallowRef<Mesh[]>([])

const TIERS = [
  { y: 1.6, r: 2.4, h: 3 },
  { y: 3.4, r: 1.85, h: 2.6 },
  { y: 5, r: 1.25, h: 2.2 },
]
const COLOURS = ['#ff3b3b', '#ffd23f', '#3bc4ff', '#ff7de9', '#ffffff']

// Baubles dotted round each tier (positions worked out once)
const baubles = TIERS.flatMap((t, ti) =>
  Array.from({ length: 7 - ti * 2 }, (_, i) => {
    const a = (i / (7 - ti * 2)) * Math.PI * 2 + ti * 0.6
    const r = t.r * 0.72
    return {
      position: [Math.sin(a) * r, t.y - t.h * 0.22, Math.cos(a) * r] as [number, number, number],
      colour: COLOURS[(i + ti) % COLOURS.length]!,
      phase: i * 1.3 + ti,
    }
  }),
)

// Twinkle: each bauble glows brighter and dimmer on its own rhythm
const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ elapsed }) => {
  lights.value.forEach((m, i) => {
    const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 2.5 + baubles[i]!.phase))
    ;(m.material as MeshLambertMaterial).emissiveIntensity = glow
  })
})
onBeforeUnmount(off)
</script>

<template>
  <TresGroup>
    <!-- Trunk -->
    <TresMesh :position="[0, 0.4, 0]">
      <TresCylinderGeometry :args="[0.35, 0.45, 0.8, 8]" />
      <TresMeshLambertMaterial color="#6b3e1f" />
    </TresMesh>
    <!-- Tiers of branches, each with a dusting of snow -->
    <template v-for="(t, i) in TIERS" :key="i">
      <TresMesh :position="[0, t.y + t.h / 2 - 0.4, 0]">
        <TresConeGeometry :args="[t.r, t.h, 9]" />
        <TresMeshLambertMaterial color="#1f7a3a" flat-shading />
      </TresMesh>
      <TresMesh :position="[0, t.y + t.h - 0.75, 0]">
        <TresConeGeometry :args="[t.r * 0.42, t.h * 0.3, 9]" />
        <TresMeshLambertMaterial color="#f4fbff" flat-shading />
      </TresMesh>
    </template>
    <!-- Twinkling baubles -->
    <TresMesh v-for="(b, i) in baubles" :key="'b' + i" ref="lights" :position="b.position">
      <TresSphereGeometry :args="[0.17, 10, 8]" />
      <TresMeshLambertMaterial :color="b.colour" :emissive="b.colour" />
    </TresMesh>
    <!-- Star on top -->
    <TresMesh :position="[0, 7.2, 0]" :rotation-z="Math.PI / 4">
      <TresOctahedronGeometry :args="[0.5, 0]" />
      <TresMeshLambertMaterial color="#ffd23f" emissive="#ffb703" />
    </TresMesh>
  </TresGroup>
</template>
