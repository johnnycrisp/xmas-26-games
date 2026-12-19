<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useLoop } from '@tresjs/core'
import * as THREE from 'three'
import ChristmasTree from './ChristmasTree.vue'
import Coin from './Coin.vue'
import Snowboarder from './Snowboarder.vue'
import Reindeer from '../games/models/Reindeer.vue'
import Chicken from '../games/farm/models/Chicken.vue'
import Snowman from '../games/models/Snowman.vue'
import Squirrel from '../games/forest/models/Squirrel.vue'
import Bear from '../games/forest/models/Bear.vue'
import Goose from '../games/forest/models/Goose.vue'
import { makeTitle3D } from './title3d'
import type { GameLink } from './games'
import { makeLabel, makePillGeometry } from './pill'

// The home page: a snowy night with three Christmas trees slowly circling at the
// back, a 3D "Merry Christmas!" title, a spinning gold coin for each game (click
// one to play), and a reindeer, a chicken and a snowboarder roaming about.

const props = defineProps<{ games: GameLink[] }>()
const emit = defineEmits<{ open: [to: string] }>()

// ---- Settings ----
const TREE_SPIN = 0.12 // radians per second the trees circle round
const TREE_RING = { x: 0, z: -9, radius: 6.5 }
const COIN_Y = 3.1
const COIN_GAP = 3.4 // between coin centres
const COIN_SPIN = 0.9 // radians per second
// The title pill rides in front of the camera, pinned in the top-left corner
const TITLE = { distance: 8, widthOfScreen: 0.38, maxScale: 0.55, margin: 0.18 }
const TITLE_SIZE = { width: 12.5, height: 3 } // the pill, before scaling
const LOOK_AT = new THREE.Vector3(0, 3.6, 0)
const FIT_WIDTH = 12.5 // keep at least this much of the scene in view across (for narrow screens)

const camera = shallowRef<THREE.PerspectiveCamera>()
const treeRing = shallowRef<THREE.Group>()
const coins = shallowRef<THREE.Group[]>([])
const reindeer = shallowRef<THREE.Group>()
const reindeerModel = shallowRef<InstanceType<typeof Reindeer>>()
const chicken = shallowRef<THREE.Group>()
const chickenModel = shallowRef<InstanceType<typeof Chicken>>()
const rider = shallowRef<THREE.Group>()
const snowman = shallowRef<THREE.Group>()
const goose = shallowRef<THREE.Group>()
const squirrelModel = shallowRef<InstanceType<typeof Squirrel>>()
onMounted(() => squirrelModel.value?.wearCardigan()) // nice and cosy on the home page
const riderBody = shallowRef<THREE.Group>()

// ---- 3D title, on a chunky green pill ----
const title = makeTitle3D('Merry Christmas!', { width: 10.5, depth: 0.55 })
const titlePillGeo = makePillGeometry(12.2, 2.7, 0.7)
const titlePillMat = new THREE.MeshLambertMaterial({ color: '#1f7a3a', emissive: '#0b2a14' })
const titlePill = new THREE.Mesh(titlePillGeo, titlePillMat)
titlePill.position.set(0, 0.05, -0.45) // just behind the letters
title.group.add(titlePill)
// A thin gold band round the pill
const titleRimGeo = makePillGeometry(12.5, 3, 0.5)
const titleRimMat = new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: '#4a3500' })
const titleRim = new THREE.Mesh(titleRimGeo, titleRimMat)
titleRim.position.set(0, 0.05, -0.6)
title.group.add(titleRim)

// ---- Footer: the credit on a white pill that bounces about along the bottom ----
// It rides along in front of the camera, so it always stays at the bottom of the screen.
const CREDIT = 'An Uncle Johnny and Auntie Kendall production'
const FOOTER = { distance: 6, height: 0.3, depth: 0.14, speed: 0.9, raise: 0.42 }
const creditLabel = makeLabel(CREDIT)
const footerWidth = FOOTER.height * 0.78 * creditLabel.aspect + FOOTER.height * 0.9
const footerGeo = makePillGeometry(footerWidth, FOOTER.height, FOOTER.depth)
const footerMat = new THREE.MeshLambertMaterial({ color: '#fffaf0', emissive: '#2a2a2a' })
const footerTextGeo = new THREE.PlaneGeometry(FOOTER.height * 0.78 * creditLabel.aspect, FOOTER.height * 0.78)
const footerTextMat = new THREE.MeshBasicMaterial({ map: creditLabel.texture, transparent: true })
const footer = new THREE.Group()
footer.add(new THREE.Mesh(footerGeo, footerMat))
const footerText = new THREE.Mesh(footerTextGeo, footerTextMat)
footerText.position.z = FOOTER.depth / 2 + 0.01
footer.add(footerText)
let footerX = 0
let footerDir = 1

// ---- Coins: an invisible, slightly bigger disc on each catches clicks and hovers ----
const hitGeometry = new THREE.CylinderGeometry(1.35, 1.35, 0.5, 24)
hitGeometry.rotateX(Math.PI / 2)
const hitMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
let hovered = -1
function hover(i: number) {
  hovered = i
  document.body.style.cursor = i >= 0 ? 'pointer' : ''
}
const coinX = (i: number) => (i - (props.games.length - 1) / 2) * COIN_GAP

// ---- Stars in the night sky (not affected by the fog) ----
const starGeo = new THREE.BufferGeometry()
const starPositions: number[] = []
for (let i = 0; i < 400; i++) {
  const a = Math.random() * Math.PI * 2
  const up = 0.15 + Math.random() * 0.85
  const r = 90
  starPositions.push(Math.cos(a) * r * Math.sqrt(1 - up * up), up * r, Math.sin(a) * r * Math.sqrt(1 - up * up) - 20)
}
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3))
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.5, fog: false }))

// ---- Falling snow ----
const SNOW = { count: 700, w: 44, h: 18, d: 26, z: -4 } // kept back from the camera, so no flakes loom up close
const snowPos = new Float32Array(SNOW.count * 3)
for (let i = 0; i < SNOW.count; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * SNOW.w
  snowPos[i * 3 + 1] = Math.random() * SNOW.h
  snowPos[i * 3 + 2] = SNOW.z + (Math.random() - 0.5) * SNOW.d
}
const snowGeo = new THREE.BufferGeometry()
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3))
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.1, transparent: true, opacity: 0.9 }))

// ---- Where the roaming characters go ----
// Reindeer: a slow, wide loop round the whole scene
const reindeerAt = (t: number) => ({ x: Math.sin(t * 0.16) * 8.5, z: -1.5 + Math.cos(t * 0.16) * 4.5 })
// Chicken: scurries back and forth along the front, with little zigzags
const chickenAt = (t: number) => ({ x: Math.sin(t * 0.3) * 4.5, z: 6 + Math.sin(t * 1.7) * 0.6 })
// Snowboarder: swooping figure-of-eights, with a hop now and then
const riderAt = (t: number) => ({ x: Math.sin(t * 0.32) * 8.5, z: 1.5 + Math.sin(t * 0.64) * 4.2 })
const RIDER_HOP_EVERY = 4 // seconds
// Goose: a little oval loop over on the right
const gooseAt = (t: number) => ({ x: 4.2 + Math.sin(t * 0.5) * 1.3, z: 4.4 + Math.cos(t * 0.5) * 0.9 })
// Where the others stand (they face the camera)
const SNOWMAN_AT: [number, number, number] = [-7, 0, -1]
const BEAR_AT: [number, number, number] = [7.2, 0, -1]
const SQUIRREL_AT: [number, number, number] = [-4.3, 0, 4.2]

const tmp = new THREE.Vector3()
function faceAlong(obj: THREE.Object3D, from: { x: number; z: number }, to: { x: number; z: number }) {
  // Models face -z; turn them to face the way they're going
  obj.rotation.y = Math.atan2(-(to.x - from.x), -(to.z - from.z))
}

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta, elapsed }) => {
  const dt = Math.min(delta, 0.05)
  const t = elapsed

  // Camera: pull back on narrow (portrait) screens so everything still fits
  const cam = camera.value
  if (cam) {
    const halfFov = THREE.MathUtils.degToRad(cam.fov / 2)
    const fitDistance = FIT_WIDTH / 2 / (Math.tan(halfFov) * cam.aspect)
    const dist = Math.max(15, fitDistance)
    cam.position.set(Math.sin(t * 0.1) * 0.6, 3.8, dist)
    cam.lookAt(LOOK_AT)

    // Title: pinned top-left, sized to a share of the screen width, swaying gently
    {
      const halfH = Math.tan(halfFov) * TITLE.distance
      const halfW = halfH * cam.aspect
      const scale = Math.min(TITLE.maxScale, (halfW * 2 * TITLE.widthOfScreen) / TITLE_SIZE.width)
      title.group.scale.setScalar(scale)
      title.group.position.set(
        -halfW + (TITLE_SIZE.width * scale) / 2 + TITLE.margin,
        halfH - (TITLE_SIZE.height * scale) / 2 - TITLE.margin + Math.sin(t * 1.1) * 0.03,
        -TITLE.distance,
      )
      title.group.rotation.y = Math.sin(t * 0.6) * 0.15
    }

    // Footer pill: bounces off the sides of the screen, hopping as it goes
    const halfH = Math.tan(halfFov) * FOOTER.distance
    const halfW = halfH * cam.aspect
    const fit = Math.min(1, (halfW * 2 * 0.92) / footerWidth) // shrink to fit narrow screens
    footer.scale.setScalar(fit)
    const room = Math.max(0, halfW - (footerWidth * fit) / 2 - 0.1)
    footerX += footerDir * FOOTER.speed * dt
    if (footerX > room) (footerX = room), (footerDir = -1)
    if (footerX < -room) (footerX = -room), (footerDir = 1)
    const hop = Math.abs(Math.sin(t * 3)) * 0.22
    footer.position.set(footerX, -halfH + FOOTER.raise * fit + hop, -FOOTER.distance)
    footer.rotation.z = -footerDir * 0.04 + Math.sin(t * 3) * 0.03
  }

  // Trees circle slowly round at the back
  if (treeRing.value) treeRing.value.rotation.y = t * TREE_SPIN

  // Snowman twirls round on the spot
  if (snowman.value) snowman.value.rotation.y = t * 0.8

  // Goose waddles round her little loop, bobbing as she goes
  if (goose.value) {
    const p = gooseAt(t)
    goose.value.position.set(p.x, Math.abs(Math.sin(t * 6)) * 0.05, p.z)
    faceAlong(goose.value, p, gooseAt(t + 0.05))
    goose.value.rotation.z = Math.sin(t * 6) * 0.08
  }

  // Coins spin gently (faster, and bigger, when the pointer is over them)
  coins.value.forEach((c, i) => {
    const speed = i === hovered ? COIN_SPIN * 3 : COIN_SPIN
    c.rotation.y += speed * dt
    c.position.y = COIN_Y + Math.sin(t * 1.4 + i * 1.3) * 0.12
    const target = i === hovered ? 1.15 : 1
    c.scale.setScalar(THREE.MathUtils.lerp(c.scale.x, target, 1 - Math.exp(-dt * 10)))
  })

  // Reindeer walks its loop
  if (reindeer.value) {
    const p = reindeerAt(t)
    reindeer.value.position.set(p.x, 0, p.z)
    faceAlong(reindeer.value, p, reindeerAt(t + 0.1))
    reindeerModel.value?.pose(t * 6, 1)
  }

  // Chicken: dashes about, stopping to peck now and then
  if (chicken.value) {
    const pecking = Math.sin(t * 0.9) > 0.75
    const p = chickenAt(t)
    chicken.value.position.set(p.x, 0, p.z)
    faceAlong(chicken.value, p, chickenAt(t + 0.05))
    chickenModel.value?.pose(pecking, pecking ? 0 : 1)
  }

  // Snowboarder: carves figure-of-eights, leaning into the turns, and hops
  if (rider.value) {
    const p = riderAt(t)
    const next = riderAt(t + 0.05)
    const hopT = (t % RIDER_HOP_EVERY) / 0.6
    const hop = hopT < 1 ? Math.sin(hopT * Math.PI) * 0.7 : 0
    rider.value.position.set(p.x, hop, p.z)
    faceAlong(rider.value, p, next)
    if (riderBody.value) {
      // Lean into the turn: how fast the direction is changing
      const after = riderAt(t + 0.1)
      tmp.set(next.x - p.x, 0, next.z - p.z).normalize()
      const turn = tmp.x * (after.z - next.z) - tmp.z * (after.x - next.x)
      riderBody.value.rotation.z = THREE.MathUtils.clamp(turn * 6, -0.5, 0.5)
    }
  }

  // Snow drifts down and loops round
  for (let i = 0; i < SNOW.count; i++) {
    let y = snowPos[i * 3 + 1]! - dt * 1.2
    if (y < 0) y += SNOW.h
    snowPos[i * 3 + 1] = y
    snowPos[i * 3] = snowPos[i * 3]! + Math.sin(t + i) * dt * 0.25
  }
  snowGeo.attributes.position!.needsUpdate = true
})

onBeforeUnmount(() => {
  off()
  document.body.style.cursor = ''
  title.dispose()
  titlePillGeo.dispose()
  titlePillMat.dispose()
  titleRimGeo.dispose()
  titleRimMat.dispose()
  footerGeo.dispose()
  footerMat.dispose()
  footerTextGeo.dispose()
  footerTextMat.dispose()
  creditLabel.texture.dispose()
  hitGeometry.dispose()
  hitMaterial.dispose()
  starGeo.dispose()
  snowGeo.dispose()
})
</script>

<template>
  <TresPerspectiveCamera ref="camera" :fov="45" :position="[0, 3.8, 15]">
    <!-- The title (top left) and footer pill ride along in front of the camera -->
    <primitive :object="title.group" />
    <primitive :object="footer" />
  </TresPerspectiveCamera>
  <TresFog attach="fog" :args="['#10284a', 22, 70]" />
  <TresHemisphereLight :args="['#d6e6ff', '#3a4a66', 1.3]" />
  <TresDirectionalLight :position="[6, 12, 10]" :intensity="1.5" />
  <TresPointLight :position="[0, 5, -6]" color="#ffcf7a" :intensity="40" :distance="22" />

  <primitive :object="stars" />
  <primitive :object="snow" />

  <!-- Snowy ground -->
  <TresMesh :rotation-x="-Math.PI / 2">
    <TresCircleGeometry :args="[70, 48]" />
    <TresMeshLambertMaterial color="#e6eff7" />
  </TresMesh>

  <!-- Three Christmas trees, circling slowly round at the back -->
  <TresGroup ref="treeRing" :position="[TREE_RING.x, 0, TREE_RING.z]">
    <ChristmasTree
      v-for="i in 3"
      :key="i"
      :position="[Math.sin((i * Math.PI * 2) / 3) * TREE_RING.radius, 0, Math.cos((i * Math.PI * 2) / 3) * TREE_RING.radius]"
      :scale="1.1"
    />
  </TresGroup>


  <!-- A coin for each game: click to play -->
  <TresGroup v-for="(g, i) in games" :key="g.to" ref="coins" :position="[coinX(i), COIN_Y, 2]">
    <Coin :name="g.name" :picture="g.picture" />
    <TresMesh
      :geometry="hitGeometry"
      :material="hitMaterial"
      @click="emit('open', g.to)"
      @pointerenter="hover(i)"
      @pointerleave="hover(-1)"
    />
  </TresGroup>

  <!-- Roaming characters -->
  <TresGroup ref="reindeer">
    <Reindeer ref="reindeerModel" />
  </TresGroup>
  <TresGroup ref="chicken">
    <Chicken ref="chickenModel" :show-ring="false" :scale="1" />
  </TresGroup>
  <TresGroup ref="snowman" :position="SNOWMAN_AT">
    <Snowman :scale="1.2" />
  </TresGroup>
  <Bear :position="BEAR_AT" :rotation-y="-0.4" />
  <Squirrel ref="squirrelModel" :position="SQUIRREL_AT" :rotation-y="0.3" :scale="1.15" />
  <TresGroup ref="goose">
    <Goose />
  </TresGroup>
  <TresGroup ref="rider">
    <TresGroup ref="riderBody">
      <Snowboarder />
    </TresGroup>
  </TresGroup>
</template>
