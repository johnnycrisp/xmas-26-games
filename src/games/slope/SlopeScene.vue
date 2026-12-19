<script setup lang="ts">
import { shallowRef, onBeforeUnmount } from 'vue'
import { useLoop } from '@tresjs/core'
import * as THREE from 'three'
import Marmot from './Marmot.vue'
import Ramp from './Ramp.vue'
import { hopHeight } from './hop'
import { setRide, sfx, stopRide } from './sounds'
import { RAMP_LENGTH, RAMP_WIDTH, rampHeightAt } from './ramp'

// ---- Settings: tweak these to change how the run feels ----
// Speed and marmots build up steadily the longer Rory survives
const START_SPEED = 14 // units per second down the hill
const SPEED_GAIN = 0.25 // extra speed per second survived
const MAX_SPEED = 38
const STEER_SPEED = 11 // how fast Rory carves sideways
const PISTE_HALF_WIDTH = 7 // how far left/right Rory can go
const JUMP_POWER = 7.5
const GRAVITY = 22
const SLOPE_TILT = -0.35 // how steep the mountain is
const SPAWN_Z = -85 // how far ahead new things appear
const CAMERA_BACK = 9 // how far behind Rory the camera sits
const CAMERA_HEIGHT = 3.8 // how far above the snow the camera sits
const CAMERA_PITCH = 0.42 // how far the camera looks down (radians, about 24°)

const MARMOT_GAP: [number, number] = [1.0, 0.32] // seconds between marmots: at the start, at the fastest
const MARMOT_GAP_SHRINK = 0.012 // the gap gets this much shorter every second
const TREE_GAP: [number, number] = [2.5, 5] // seconds between trees on the piste (random in this range)
const RAMP_GAP: [number, number] = [4, 8] // seconds between jumps (random in this range)
const RAMP_BONUS = 100

// Gentle bends in the piste: how far it sways left/right as you go
const bend = (d: number) => Math.sin(d * 0.011) * 7 + Math.sin(d * 0.027 + 1) * 2.5

// Rory's picture: drop it in /public and set this to e.g. '/rory.png'.
// While it's empty, Rory is a simple low-poly snowboarder.
const RORY_SRC = ''

const props = defineProps<{
  keys: { up: boolean; left: boolean; right: boolean }
  playing: boolean
}>()
const emit = defineEmits<{ distance: [metres: number]; crash: [hit: 'marmot' | 'tree']; bonus: [points: number] }>()

// ---- Snow that scrolls towards the camera ----
function makeSnowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f7fbff'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = `rgba(150,175,205,${0.08 + Math.random() * 0.18})`
    ctx.beginPath()
    ctx.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 3 + Math.random() * 8, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(GROUND_REPEAT[0], GROUND_REPEAT[1])
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
// The snow surface: long enough that you can see it running far down below you
const GROUND_WIDTH = 220
const GROUND_LENGTH = 420
const GROUND_REPEAT = [34, 38] as const
const snowTex = makeSnowTexture()
const TILE_LENGTH = GROUND_LENGTH / GROUND_REPEAT[1]
const TILE_WIDTH = GROUND_WIDTH / GROUND_REPEAT[0]

// ---- Trees: the forest beside the piste, plus a few on it to steer round ----
const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.2, 5).translate(0, 0.6, 0)
const leafGeo = new THREE.ConeGeometry(1.3, 3.6, 6).translate(0, 2.9, 0)
const trunkMat = new THREE.MeshLambertMaterial({ color: '#6b4423' })
const leafMat = new THREE.MeshLambertMaterial({ flatShading: true })
const treeColors = ['#2f6b3a', '#3c7d45', '#d8e8ee', '#2a5e33']

function makeTreeMeshes(count: number) {
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count)
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, count)
  const c = new THREE.Color()
  for (let i = 0; i < count; i++) leaves.setColorAt(i, c.set(treeColors[i % treeColors.length]!))
  return { trunks, leaves }
}

const FOREST_COUNT = 180
const FOREST_DEPTH = 170 // how far down the slope the forest is drawn
const forest = makeTreeMeshes(FOREST_COUNT)
const forestData = Array.from({ length: FOREST_COUNT }, (_, i) => ({
  x: (i % 2 ? 1 : -1) * (PISTE_HALF_WIDTH + 2.5 + Math.random() * 16),
  z: 12 - Math.random() * FOREST_DEPTH,
  scale: 0.8 + Math.random() * 0.8,
}))

// ---- Things on the piste: a fixed pool of each kind that gets reused ----
type Kind = 'marmot' | 'ramp' | 'tree'
type Thing = { kind: Kind; active: boolean; passed: boolean; x: number; z: number; phase: number }
const pool = (kind: Kind, n: number): Thing[] =>
  Array.from({ length: n }, () => ({ kind, active: false, passed: false, x: 0, z: 0, phase: Math.random() * 10 }))
const marmots = pool('marmot', 16)
const ramps = pool('ramp', 4)
const pisteTrees = pool('tree', 8)
const things = [...marmots, ...ramps, ...pisteTrees]
const pisteTreeMeshes = makeTreeMeshes(pisteTrees.length)

const marmotEls = shallowRef<THREE.Group[]>([])
const rampEls = shallowRef<THREE.Group[]>([])

let sprite: THREE.Sprite | null = null
if (RORY_SRC) {
  const tex = new THREE.TextureLoader().load(RORY_SRC)
  tex.colorSpace = THREE.SRGBColorSpace
  sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }))
  sprite.scale.set(1.6, 1.6, 1)
  sprite.position.y = 1
}

const rory = shallowRef<THREE.Group>()
const camera = shallowRef<THREE.PerspectiveCamera>()

// ---- Game state ----
let x = 0 // across the piste (0 = middle)
let vx = 0
let y = 0 // height above the snow
let vy = 0
let elapsed = 0
let distance = 0
let crashed = false
let tumble = 0
let onRamp: Thing | null = null
let rampAir = false // in the air after a ramp (bonus on landing)
const timers = { marmot: 0, ramp: 0, tree: 0 }
const camPos = new THREE.Vector3(0, 7, 9)
const v = new THREE.Vector3()
const m4 = new THREE.Matrix4()
// Trees, marmots and Rory stand straight up (against gravity), not at right angles
// to the slope. This is what makes the slope look steep.
const UPRIGHT = -SLOPE_TILT
const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), UPRIGHT)
const sc = new THREE.Vector3()
const hidden = new THREE.Matrix4().makeScale(0, 0, 0)

function reset() {
  x = vx = y = vy = 0
  elapsed = 0
  distance = 0
  crashed = false
  tumble = 0
  onRamp = null
  rampAir = false
  timers.marmot = 2
  timers.ramp = 3
  timers.tree = rand(TREE_GAP)
  for (const t of things) t.active = false
}
defineExpose({ reset })

const rand = ([a, b]: [number, number]) => a + Math.random() * (b - a)

// How far sideways the piste has drifted at `z` (relative to where Rory is)
const offsetAt = (z: number) => bend(distance - z) - bend(distance)

// Put something new on the piste, away from anything else nearby
function spawn(list: Thing[], margin: number) {
  const slot = list.find((t) => !t.active)
  if (!slot) return false
  const z = SPAWN_Z - Math.random() * 6
  for (let tries = 0; tries < 12; tries++) {
    const x = (Math.random() * 2 - 1) * (PISTE_HALF_WIDTH - margin)
    const clash = things.some((o) => o.active && Math.abs(o.z - z) < 7 && Math.abs(o.x - x) < 3.2)
    if (!clash) {
      Object.assign(slot, { active: true, passed: false, x, z })
      return true
    }
  }
  return false
}

function spawnThings(dt: number) {
  timers.marmot -= dt
  timers.ramp -= dt
  timers.tree -= dt
  if (timers.marmot <= 0) {
    spawn(marmots, 0.5)
    const gap = Math.max(MARMOT_GAP[1], MARMOT_GAP[0] - elapsed * MARMOT_GAP_SHRINK)
    timers.marmot = gap * (0.7 + Math.random() * 0.6)
  }
  if (timers.ramp <= 0) {
    spawn(ramps, RAMP_WIDTH / 2)
    timers.ramp = rand(RAMP_GAP)
  }
  if (timers.tree <= 0) {
    spawn(pisteTrees, 1)
    timers.tree = rand(TREE_GAP)
  }
}

function crash(hit: 'marmot' | 'tree') {
  if (crashed) return
  crashed = true
  stopRide()
  if (hit === 'tree') sfx.treeThwack()
  else sfx.marmotBonk()
  emit('crash', hit)
}

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta, elapsed: time }) => {
  const dt = Math.min(delta, 0.05)
  const k = props.keys
  const running = props.playing && !crashed
  const speed = running ? Math.min(START_SPEED + elapsed * SPEED_GAIN, MAX_SPEED) : crashed ? 0 : 6
  const step = speed * dt

  if (running) {
    elapsed += dt
    emit('distance', Math.floor(distance))

    // Carve left and right (eased so it feels like a board)
    const steer = (k.right ? 1 : 0) - (k.left ? 1 : 0)
    vx += (steer * STEER_SPEED - vx) * (1 - Math.exp(-dt * 7))
    x = Math.min(Math.max(x + vx * dt, -PISTE_HALF_WIDTH), PISTE_HALF_WIDTH)

    if (k.up && y === 0 && !onRamp) {
      vy = JUMP_POWER
      sfx.jump()
    }
    spawnThings(dt)
  } else {
    vx *= 0.9
  }
  distance += step

  // Move everything on the piste towards Rory
  for (const t of things) {
    if (!t.active) continue
    t.z += step
    if (t.z > 14) t.active = false
  }

  // Riding up a ramp: follow its surface, then launch off the lip
  const wasOnRamp = onRamp
  onRamp = null
  if (running) {
    for (const r of ramps) {
      if (!r.active || Math.abs(r.x - x) > RAMP_WIDTH / 2) continue
      const u = -r.z // Rory's position along the ramp
      if (Math.abs(u) <= RAMP_LENGTH / 2) {
        const h = rampHeightAt(u)
        if (y <= h + 0.15) {
          y = h
          vy = 0
          onRamp = r
        }
      }
    }
    if (wasOnRamp && !onRamp && y > 0.3) {
      vy = 6 + speed * 0.18 // big air, more when going faster
      rampAir = true
      sfx.launch()
    }
  }

  if (!onRamp) {
    const wasAirborne = y > 0
    vy -= GRAVITY * dt
    y = Math.max(0, y + vy * dt)
    if (y === 0) {
      vy = 0
      if (wasAirborne && running) sfx.land()
      if (rampAir && running) {
        sfx.bonus()
        emit('bonus', RAMP_BONUS)
      }
      rampAir = false
    }
  }

  // Bumping into things
  if (running) {
    for (const m of marmots) {
      if (m.active && Math.abs(m.x - x) < 0.75 && Math.abs(m.z) < 0.6 && y < hopHeight(time, m.phase) + 0.75) crash('marmot')
    }
    for (const t of pisteTrees) {
      if (t.active && Math.abs(t.x - x) < 0.7 && Math.abs(t.z) < 0.55 && y < 3) crash('tree')
    }
    // A marmot squeaks when Rory zips close past it
    for (const m of marmots) {
      if (m.active && !m.passed && m.z > 0.7) {
        m.passed = true
        if (!crashed && Math.abs(m.x - x) < 2.5) sfx.squeak()
      }
    }
    if (!crashed) setRide(speed, Math.min(Math.abs(vx) / STEER_SPEED, 1), y > 0)
  }

  // ---- Draw ----
  snowTex.offset.y += step / TILE_LENGTH
  snowTex.offset.x = bend(distance) / TILE_WIDTH // slide the snow sideways as the piste bends

  forestData.forEach((t, i) => {
    t.z += step
    if (t.z > 12) t.z -= FOREST_DEPTH
    m4.compose(v.set(t.x + offsetAt(t.z), 0, t.z), q, sc.setScalar(t.scale))
    forest.trunks.setMatrixAt(i, m4)
    forest.leaves.setMatrixAt(i, m4)
  })
  pisteTrees.forEach((t, i) => {
    if (t.active) m4.compose(v.set(t.x + offsetAt(t.z), 0, t.z), q, sc.setScalar(1.1))
    const mat = t.active ? m4 : hidden
    pisteTreeMeshes.trunks.setMatrixAt(i, mat)
    pisteTreeMeshes.leaves.setMatrixAt(i, mat)
  })
  for (const mesh of [forest.trunks, forest.leaves, pisteTreeMeshes.trunks, pisteTreeMeshes.leaves]) {
    mesh.instanceMatrix.needsUpdate = true
  }

  marmots.forEach((m, i) => {
    const el = marmotEls.value[i]
    if (!el) return
    el.visible = m.active
    el.position.set(m.x + offsetAt(m.z), 0, m.z)
    el.rotation.set(UPRIGHT, Math.sin(time * 2 + m.phase) * 0.5, 0) // upright, looking around nervously
  })
  ramps.forEach((r, i) => {
    const el = rampEls.value[i]
    if (!el) return
    el.visible = r.active
    el.position.set(r.x + offsetAt(r.z), 0, r.z)
  })

  // Rory follows the bend of the piste, leans into turns, and tumbles after a crash
  const ahead = offsetAt(-1) // which way the piste is heading
  if (rory.value) {
    tumble = crashed ? Math.min(tumble + dt * 6, Math.PI / 2) : 0
    rory.value.position.set(x, y, 0)
    const airSpin = rampAir ? -vy * 0.04 : 0 // nose up in the air
    rory.value.rotation.set(
      crashed ? tumble : airSpin,
      -Math.atan(ahead) - vx * 0.03,
      crashed ? -tumble * 0.6 : -vx * 0.035,
    )
  }

  // Camera: behind and above Rory. It's aimed at a fixed angle in the real world
  // (not tilted with the slope), so the steeper the slope, the more it drops away.
  if (camera.value) {
    const snowHeightBehind = -CAMERA_BACK * Math.sin(SLOPE_TILT) // the snow behind Rory is higher up
    const camY = snowHeightBehind + CAMERA_HEIGHT + y * 0.4
    camPos.lerp(v.set(x * 0.6 + offsetAt(CAMERA_BACK), camY, CAMERA_BACK), 1 - Math.exp(-dt * 5))
    camera.value.position.copy(camPos)
    const lookDist = 30
    camera.value.lookAt(
      x * 0.7 + offsetAt(-lookDist + CAMERA_BACK),
      camPos.y - Math.tan(CAMERA_PITCH) * lookDist,
      CAMERA_BACK - lookDist,
    )
  }
})

onBeforeUnmount(() => {
  off()
  snowTex.dispose()
  trunkGeo.dispose()
  leafGeo.dispose()
  trunkMat.dispose()
  leafMat.dispose()
  sprite?.material.map?.dispose()
  sprite?.material.dispose()
})

const jacket = '#e63946'
const trousers = '#1d3557'
// Far below the slope there's a hazy valley, with mountains on the other side whose
// peaks are about level with Rory's eyes. Seeing the valley between the edge of the
// slope and the mountains is what makes it feel like he's high up, riding down.
const VALLEY_Y = -230
// [x, z, height above the valley, radius]
const mountains: [number, number, number, number][] = [
  [-900, -1750, 300, 300],
  [-420, -1900, 350, 330],
  [80, -1800, 320, 260],
  [560, -1950, 360, 340],
  [1050, -1780, 300, 280],
]
</script>

<template>
  <TresPerspectiveCamera ref="camera" :position="[0, 6, 9]" :fov="62" :near="0.1" :far="4000" />

  <TresFog attach="fog" :args="['#e3f0fa', 30, 170]" />
  <TresHemisphereLight :args="['#ffffff', '#9fb8d0', 1.7]" />
  <TresDirectionalLight :position="[-8, 15, 10]" :intensity="1.2" />

  <!-- The valley far below, and the mountains across it (no fog, so they stay visible) -->
  <TresMesh :rotation-x="-Math.PI / 2" :position="[0, VALLEY_Y, -1500]">
    <TresPlaneGeometry :args="[5000, 4000]" />
    <TresMeshBasicMaterial color="#6f8fb2" :fog="false" />
  </TresMesh>
  <TresGroup v-for="([mx, mz, h, r], i) in mountains" :key="i" :position="[mx, VALLEY_Y, mz]">
    <TresMesh :position="[0, h / 2, 0]">
      <TresConeGeometry :args="[r, h, 7]" />
      <TresMeshBasicMaterial color="#9db7d2" :fog="false" />
    </TresMesh>
    <TresMesh :position="[0, h - h * 0.125, 0]">
      <TresConeGeometry :args="[r * 0.25, h * 0.25, 7]" />
      <TresMeshBasicMaterial color="#f4f8fc" :fog="false" />
    </TresMesh>
  </TresGroup>

  <!-- Everything on the slope is tilted so it runs downhill -->
  <TresGroup :rotation-x="SLOPE_TILT">
    <TresMesh :rotation-x="-Math.PI / 2" :position="[0, 0, -GROUND_LENGTH / 2 + 25]">
      <TresPlaneGeometry :args="[GROUND_WIDTH, GROUND_LENGTH]" />
      <TresMeshLambertMaterial :map="snowTex" />
    </TresMesh>

    <primitive :object="forest.trunks" />
    <primitive :object="forest.leaves" />
    <primitive :object="pisteTreeMeshes.trunks" />
    <primitive :object="pisteTreeMeshes.leaves" />

    <TresGroup v-for="(m, i) in marmots" :key="'m' + i" ref="marmotEls" :visible="false">
      <Marmot :phase="m.phase" />
    </TresGroup>
    <TresGroup v-for="i in ramps.length" :key="'r' + i" ref="rampEls" :visible="false">
      <Ramp />
    </TresGroup>

    <!-- Rory on a snowboard (faces -z, down the hill) -->
    <TresGroup ref="rory">
      <!-- Board -->
      <TresMesh :position="[0, 0.06, 0]">
        <TresBoxGeometry :args="[0.42, 0.06, 1.7]" />
        <TresMeshLambertMaterial color="#ffb703" />
      </TresMesh>
      <!-- Rory's body stands upright; only the board lies flat on the slope -->
      <TresGroup :rotation-x="UPRIGHT">
        <primitive v-if="sprite" :object="sprite" />
        <template v-else>
          <!-- Legs, bent a little -->
          <TresMesh v-for="z in [-0.3, 0.3]" :key="z" :position="[0, 0.45, z]" :rotation-x="z * 0.6">
            <TresBoxGeometry :args="[0.2, 0.7, 0.2]" />
            <TresMeshLambertMaterial :color="trousers" />
          </TresMesh>
          <!-- Jacket -->
          <TresMesh :position="[0, 1.12, 0]">
            <TresBoxGeometry :args="[0.5, 0.7, 0.42]" />
            <TresMeshLambertMaterial :color="jacket" flat-shading />
          </TresMesh>
          <!-- Arms out for balance -->
          <TresMesh :position="[0, 1.25, 0]" :rotation-x="0.1">
            <TresBoxGeometry :args="[1.4, 0.16, 0.16]" />
            <TresMeshLambertMaterial :color="jacket" />
          </TresMesh>
          <!-- Head, goggles, beanie and bobble -->
          <TresMesh :position="[0, 1.68, 0]">
            <TresSphereGeometry :args="[0.25, 10, 8]" />
            <TresMeshLambertMaterial color="#ffd7b5" />
          </TresMesh>
          <TresMesh :position="[0, 1.7, -0.2]">
            <TresBoxGeometry :args="[0.4, 0.1, 0.1]" />
            <TresMeshLambertMaterial color="#4cc9f0" emissive="#0a4a60" />
          </TresMesh>
          <TresMesh :position="[0, 1.8, 0]">
            <TresSphereGeometry :args="[0.27, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]" />
            <TresMeshLambertMaterial color="#2a9d8f" />
          </TresMesh>
          <TresMesh :position="[0, 2.1, 0]">
            <TresSphereGeometry :args="[0.09, 8, 6]" />
            <TresMeshLambertMaterial color="#ffffff" />
          </TresMesh>
        </template>
      </TresGroup>
    </TresGroup>
  </TresGroup>
</template>
