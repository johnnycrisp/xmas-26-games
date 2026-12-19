<script setup lang="ts">
import { shallowRef, onBeforeUnmount } from 'vue'
import { useLoop } from '@tresjs/core'
import * as THREE from 'three'
import {
  PALACE_CENTER,
  PATH_WIDTH,
  RIVER_WIDTH,
  S_FORK_STOP,
  S_BEAR,
  S_GOOSE,
  S_REINDEER,
  S_RIVER,
  S_SNOWMAN,
  S_START,
  besideRoute,
  branchCurves,
  SIGN_POS,
  SIGN_HEADING,
  characterSpot,
  forestBounds,
  headingAt,
  makeRibbon,
  makeRiverSparkles,
  makeTreeMeshes,
  makeTrees,
  pointAt,
  riverCurve,
  sEnd,
  sSanta,
  sChilly,
  trunk,
  type Branch,
  type StopId,
  type BubbleAnchor,
} from './world'
import WinterPalace from './models/WinterPalace.vue'
import Snowman from '../models/Snowman.vue'
import Reindeer from '../models/Reindeer.vue'
import Goose from './models/Goose.vue'
import ForkSign from './models/ForkSign.vue'
import Bear from './models/Bear.vue'
import FatherChristmas from './models/FatherChristmas.vue'
import Cardigan from './models/Cardigan.vue'
import Squirrel from './models/Squirrel.vue'
import Sheep from './models/Sheep.vue'
import { forestSfx } from './sounds'

// Lyra's picture: drop it in /public and set this to e.g. '/lyra.png'.
// While it's empty, Lyra is a simple low-poly figure.
const LYRA_SRC = ''

const WALK_SPEED = 5 // units per second
const RIDE_SPEED = 9 // units per second on the reindeer
const BACK_SPEED = 0.6 // walking back is a bit slower than forwards
const SEAT_HEIGHT = 0.95 // how high Lyra sits on the reindeer
const SEAT_BACK = 0.25 // and how far back from the middle of its body (well clear of its neck)
const CAMERA_BACK = 6 // how far back along the path the camera follows

const props = defineProps<{
  keys: { up: boolean; down: boolean }
  playing: boolean
  /** Plain object: the scene writes the speaker's head position (0–1 across and down the view) */
  bubble: BubbleAnchor
}>()
const emit = defineEmits<{
  win: [branch: Branch]
  progress: [fraction: number]
  stop: [id: StopId]
}>()

// Places along the route where Lyra stops and something happens
const STOPS: { id: StopId; s: number; branch?: Branch }[] = [
  { id: 'reindeer', s: S_REINDEER },
  { id: 'bear', s: S_BEAR },
  { id: 'fork', s: S_FORK_STOP },
  { id: 'snowman', s: S_SNOWMAN, branch: 'palace' },
  { id: 'goose', s: S_GOOSE, branch: 'river' },
  { id: 'chilly', s: sChilly('palace'), branch: 'palace' },
  { id: 'chilly', s: sChilly('river'), branch: 'river' },
  { id: 'santa', s: sSanta('palace'), branch: 'palace' },
  { id: 'santa', s: sSanta('river'), branch: 'river' },
]

// ---- Build the world once ----
const trees = makeTrees()
const { trunks, leaves, caps } = makeTreeMeshes(trees)
const sand = '#d8cbb3' // a snowy, trodden path
const paths = [
  makeRibbon(trunk, PATH_WIDTH, 0.02, sand),
  makeRibbon(branchCurves.palace, PATH_WIDTH, 0.02, sand),
  makeRibbon(branchCurves.river, PATH_WIDTH, 0.02, sand),
]
const river = makeRibbon(riverCurve, RIVER_WIDTH, 0.04, '#4fb3e8')
;(river.material as THREE.MeshLambertMaterial).emissive.set('#0b3550')
const sparkles = makeRiverSparkles()
const riverStart = riverCurve.getPointAt(0)

// Stepping stones across the river
const stones = [-3, -1.5, 0, 1.5, 3].map((d, i) => {
  const p = besideRoute(S_RIVER + d, 'river', i % 2 ? 0.4 : -0.4)
  return [p.x, 0.08, p.z] as [number, number, number]
})

// The signpost stands where the two branches split, facing Lyra (set in world.ts)
const signPos = SIGN_POS
const signHeading = SIGN_HEADING

// Where the characters wait (spots are set in world.ts, clear of trees)
const reindeerHome = characterSpot('reindeer').position
const reindeerHomeHeading = headingAt(S_REINDEER, null) // stands along the path, ready to ride
const snowmanPos = besideRoute(S_SNOWMAN + 2.5, 'palace', 2.8)
const snowmanHeading = headingAt(S_SNOWMAN, 'palace') - 0.4
const { position: bearPos, heading: bearHeading } = characterSpot('bear')
const asTriple = (v: THREE.Vector3) => [v.x, 0, v.z] as [number, number, number]
// The chilly animals: a squirrel on the palace route, a sheep on the river route
const squirrelSpot = characterSpot('squirrel')
const sheepSpot = characterSpot('sheep')
const santas = (['palace', 'river'] as const).map((b) => {
  const spot = characterSpot(b === 'palace' ? 'santaPalace' : 'santaRiver')
  return { key: b, position: asTriple(spot.position), heading: spot.heading }
})
const { position: gooseHome, heading: gooseHomeHeading } = characterSpot('goose')
const GOOSE_FAR_BANK = S_RIVER + RIVER_WIDTH / 2 + 3
const GOOSE_LEAD = 4 // how far ahead of Lyra the goose swims
const GOOSE_SIDE = 1.3
// Crossing the river, the camera swings out to the right and up, to see the goose
const RIVER_CAM = { side: 4, up: 1.6, from: S_GOOSE - 1, to: GOOSE_FAR_BANK + 1 }

const goals = (['palace', 'river'] as const).map((b) => {
  const p = pointAt(sEnd(b) + 0.5, b)
  return { key: b, position: [p.x, 0, p.z] as [number, number, number], heading: headingAt(sEnd(b), b) }
})

// Ground big enough for the whole forest
const bounds = forestBounds()
const ground = {
  size: [bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z] as [number, number],
  position: [(bounds.min.x + bounds.max.x) / 2, 0, (bounds.min.z + bounds.max.z) / 2] as [number, number, number],
}

const starMaterial = new THREE.MeshLambertMaterial({ color: '#ffe066', emissive: '#ffb703', flatShading: true })
const starGeometry = new THREE.OctahedronGeometry(0.6, 0)
const stars = goals.map(() => new THREE.Mesh(starGeometry, starMaterial))

let sprite: THREE.Sprite | null = null
if (LYRA_SRC) {
  const tex = new THREE.TextureLoader().load(LYRA_SRC)
  tex.colorSpace = THREE.SRGBColorSpace
  sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }))
  sprite.scale.set(1.6, 1.6, 1)
  sprite.position.y = 0.8
}

const bearModel = shallowRef<InstanceType<typeof Bear>>()
const cardiganEl = shallowRef<THREE.Group>()
let cardiganShowing = 0 // seconds left of the cardigan spinning above Lyra's head
const squirrelModel = shallowRef<InstanceType<typeof Squirrel>>()
const sheepModel = shallowRef<InstanceType<typeof Sheep>>()
// The cardigan flying over to the chilly animal: 0 → 1 along an arc, then they put it on
let cardiganFlight: { t: number; from: THREE.Vector3; to: THREE.Vector3; to_: Branch } | null = null
let lastStep = 0

// ---- Falling snow, in a box that follows Lyra ----
const SNOWFLAKES = 900
const SNOW_BOX = { w: 44, h: 18, d: 44 }
const snowPositions = new Float32Array(SNOWFLAKES * 3)
for (let i = 0; i < SNOWFLAKES; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * SNOW_BOX.w
  snowPositions[i * 3 + 1] = Math.random() * SNOW_BOX.h
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * SNOW_BOX.d
}
const snowGeo = new THREE.BufferGeometry()
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3))
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ color: '#ffffff', size: 0.14, transparent: true, opacity: 0.9 }),
)

const lyra = shallowRef<THREE.Group>()
const legs = shallowRef<THREE.Group>()
const reindeer = shallowRef<THREE.Group>()
const reindeerModel = shallowRef<InstanceType<typeof Reindeer>>()
const goose = shallowRef<THREE.Group>()
const palace = shallowRef<InstanceType<typeof WinterPalace>>()
const camera = shallowRef<THREE.PerspectiveCamera>()

// ---- Game state ----
let s = S_START // distance along the route
let branch: Branch | null = null // chosen at the fork
let riding = false
let gooseLeading = false
let won = false
const done = new Set<StopId>()
let walkCycle = 0
let seat = 0 // 0 = on the ground, 1 = on the reindeer (eases between the two)
let heading = headingAt(S_START, null)
let gooseS = 0
let gateOpen = 0 // eases towards gateTarget
let gateTarget = 0
const pos = new THREE.Vector3()
const camTarget = new THREE.Vector3()
let riverCam = 0 // 0 = normal camera, 1 = river-crossing camera (eases between)
let snapCamera = true // jump straight into place (first frame, and after a reset)
const lookTarget = new THREE.Vector3()
const tmp = new THREE.Vector3()
const head = new THREE.Vector3()

// The top of each character's head, so the speech bubble can sit just above it
function headOf(id: StopId, out: THREE.Vector3): boolean {
  const at = (p: { x: number; z: number }, height: number) => (out.set(p.x, height, p.z), true)
  switch (id) {
    case 'reindeer':
      return at(reindeerHome, 2.6)
    case 'bear':
      return at(bearPos, 3)
    case 'fork':
      return at(signPos, 2.8)
    case 'snowman':
      return at(snowmanPos, 2.8)
    case 'goose':
      return goose.value ? at(goose.value.position, 1.5) : false
    case 'chilly':
      return branch === 'river' ? at(sheepSpot.position, 2.2) : at(squirrelSpot.position, 2)
    case 'santa': {
      const f = santas.find((s) => s.key === branch)
      return f ? at({ x: f.position[0], z: f.position[2] }, 2.8) : false
    }
  }
}

function reset() {
  s = S_START
  branch = null
  riding = false
  gooseLeading = false
  won = false
  done.clear()
  seat = 0
  heading = headingAt(S_START, null)
  snapCamera = true
  riverCam = 0
  goose.value?.position.copy(gooseHome)
  gateOpen = gateTarget = 0
  palace.value?.pose(0)
  bearModel.value?.reset()
  cardiganShowing = 0
  cardiganFlight = null
  squirrelModel.value?.reset()
  sheepModel.value?.reset()
}

// Answers from the page
function answerReindeer(yes: boolean) {
  riding = yes
}
/** The bear hands over his present, and out pops a cardigan above Lyra's head */
function giveCardigan() {
  bearModel.value?.givePresent()
  cardiganShowing = 3.5
}
/** Lyra gives her cardigan to the chilly animal on this route: it flies over to them */
function shareCardigan() {
  if (!branch) return
  const spot = branch === 'palace' ? squirrelSpot : sheepSpot
  cardiganFlight = {
    t: 0,
    from: new THREE.Vector3(pos.x, seat * SEAT_HEIGHT + 1.6, pos.z),
    to: new THREE.Vector3(spot.position.x, 1.0, spot.position.z),
    to_: branch,
  }
}
/** The snowman's riddle is solved: swing open the palace's back gate */
function openGate() {
  gateTarget = 1
}
function chooseBranch(b: Branch) {
  branch = b
}
function continueOn(id: StopId) {
  // Saying goodbye to Father Christmas ends the walk
  if (id === 'santa' && branch && !won) {
    won = true
    emit('win', branch)
  }
  if (id === 'goose') {
    gooseLeading = true
    gooseS = S_GOOSE + 2
  }
}
defineExpose({ reset, answerReindeer, chooseBranch, continueOn, giveCardigan, shareCardigan, openGate })

// Turn smoothly, taking the short way round
function turnTowards(from: number, to: number, amount: number) {
  let d = to - from
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return from + d * amount
}

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta, elapsed }) => {
  const dt = Math.min(delta, 0.05)
  const k = props.keys
  let moving = 0

  if (props.playing && !won) {
    moving = (k.up ? 1 : 0) - (k.down ? BACK_SPEED : 0)
    s += moving * (riding ? RIDE_SPEED : WALK_SPEED) * dt
    // Can't go past the fork until a way is chosen
    s = Math.min(Math.max(s, S_START), branch ? sEnd(branch) : S_FORK_STOP)

    for (const stop of STOPS) {
      if (done.has(stop.id) || (stop.branch && stop.branch !== branch)) continue
      if (s >= stop.s) {
        s = stop.s
        moving = 0
        done.add(stop.id)
        emit('stop', stop.id)
        break
      }
    }

    if (branch && s >= sEnd(branch)) {
      won = true
      emit('win', branch)
    }
    emit('progress', (s - S_START) / (sEnd(branch ?? 'palace') - S_START))
  }

  pointAt(s, branch, pos)
  const ease = 1 - Math.exp(-dt * 8)
  heading = turnTowards(heading, headingAt(s, branch), ease)
  walkCycle += moving !== 0 ? dt * (riding ? 14 : 10) : 0
  // A crunchy footstep in the snow each stride (sleigh bells when riding the reindeer)
  const stepNow = Math.floor(walkCycle / Math.PI)
  if (stepNow !== lastStep) {
    lastStep = stepNow
    if (riding) forestSfx.jingle()
    else forestSfx.step()
  }
  seat += ((riding ? 1 : 0) - seat) * ease

  // Reindeer: waits by the path, or carries Lyra once she's on
  if (reindeer.value) {
    const r = reindeer.value
    if (riding) {
      // Walk over to Lyra as she climbs on, then stay right under her (never lagging
      // behind, or she'd end up sitting on its head)
      if (seat > 0.9) r.position.copy(pos)
      else r.position.lerp(pos, 1 - Math.exp(-dt * 10))
      r.position.y = Math.abs(Math.sin(walkCycle)) * 0.15
      r.rotation.y = heading
    } else {
      r.position.copy(reindeerHome)
      r.rotation.y = reindeerHomeHeading + Math.sin(elapsed * 0.8) * 0.15
    }
  }
  reindeerModel.value?.pose(walkCycle, riding && moving ? 1 : 0)

  // Palace gate swings open once the riddle is solved
  if (gateOpen !== gateTarget) {
    gateOpen = Math.min(gateTarget, gateOpen + delta * 0.8)
    palace.value?.pose(1 - (1 - gateOpen) ** 3)
  }

  // Goose: waits on the bank, then leads Lyra across the river
  if (goose.value) {
    const g = goose.value
    if (gooseLeading && branch === 'river') {
      gooseS = Math.min(Math.max(gooseS, s + GOOSE_LEAD), GOOSE_FAR_BANK)
      // Swims a little to Lyra's left, so she isn't hidden behind Lyra
      tmp.copy(besideRoute(gooseS, 'river', -GOOSE_SIDE))
      const swimming = Math.abs(gooseS - S_RIVER) < RIVER_WIDTH / 2
      tmp.y = swimming ? -0.15 + Math.sin(elapsed * 3) * 0.05 : 0
      g.position.lerp(tmp, 1 - Math.exp(-dt * 4))
      g.rotation.y = turnTowards(g.rotation.y, headingAt(gooseS, 'river'), ease)
    } else {
      g.position.copy(gooseHome)
      g.rotation.y = gooseHomeHeading + Math.sin(elapsed * 1.3) * 0.2
    }
  }

  // Lyra
  if (lyra.value) {
    const bob = Math.abs(Math.sin(walkCycle)) * (riding ? 0.15 : 0.12)
    // Sitting on the reindeer, she's a little back from its middle (its head is ahead, at -z)
    const back = seat * SEAT_BACK
    lyra.value.position.set(pos.x + Math.sin(heading) * back, seat * SEAT_HEIGHT + bob, pos.z + Math.cos(heading) * back)
    lyra.value.rotation.y = heading
  }
  if (legs.value) {
    const [l, r] = legs.value.children
    if (l && r) {
      const swing = riding ? 0 : Math.sin(walkCycle) * 0.6
      l.rotation.set(swing, 0, -0.6 * seat) // legs spread to sit astride
      r.rotation.set(-swing, 0, 0.6 * seat)
    }
  }

  // Goal stars spin and bob, river sparkles twinkle
  for (const star of stars) {
    star.rotation.y = elapsed * 1.5
    star.position.y = 3.2 + Math.sin(elapsed * 2) * 0.25
  }
  ;(sparkles.material as THREE.PointsMaterial).opacity = 0.55 + Math.sin(elapsed * 4) * 0.4

  // The cardigan spins above Lyra for a moment after she gets it,
  // or flies over in an arc to the chilly animal when she gives it away
  cardiganShowing -= dt
  if (cardiganEl.value) {
    const c = cardiganEl.value
    c.visible = cardiganShowing > 0 || cardiganFlight !== null
    c.rotation.y = elapsed * 3
    if (cardiganFlight) {
      cardiganFlight.t = Math.min(1, cardiganFlight.t + dt / 0.9)
      c.position.lerpVectors(cardiganFlight.from, cardiganFlight.to, cardiganFlight.t)
      c.position.y += Math.sin(cardiganFlight.t * Math.PI) * 1.5
      c.scale.setScalar(2 - cardiganFlight.t * 1.2)
      if (cardiganFlight.t >= 1) {
        if (cardiganFlight.to_ === 'palace') squirrelModel.value?.wearCardigan()
        else sheepModel.value?.wearCardigan()
        cardiganFlight = null
        forestSfx.cosy()
      }
    } else if (cardiganShowing > 0) {
      c.position.set(pos.x, seat * SEAT_HEIGHT + 2.6 + Math.sin(elapsed * 3) * 0.1, pos.z)
      c.scale.setScalar(Math.min(1, (3.5 - cardiganShowing) * 4) * 2)
    }
  }

  // Snow falls in a box around Lyra, wrapping round so it never runs out
  snow.position.set(pos.x, 0, pos.z)
  for (let i = 0; i < SNOWFLAKES; i++) {
    let y = snowPositions[i * 3 + 1]! - dt * 1.3
    if (y < 0) y += SNOW_BOX.h
    snowPositions[i * 3 + 1] = y
    snowPositions[i * 3]! += Math.sin(elapsed + i) * dt * 0.3
  }
  snowGeo.attributes.position!.needsUpdate = true

  // Camera follows a little above Lyra, back along the path she has walked (not
  // straight behind her), so on sharp bends it stays on the path and out of the trees
  if (camera.value) {
    const lift = seat * 1.2
    const back = s - CAMERA_BACK
    if (back >= 0) pointAt(back, branch, camTarget)
    else camTarget.set(pos.x + Math.sin(heading) * CAMERA_BACK, 0, pos.z + Math.cos(heading) * CAMERA_BACK)
    camTarget.y = 3.4 + lift
    lookTarget.set(pos.x - Math.sin(heading) * 4, 1 + lift, pos.z - Math.cos(heading) * 4)

    // Following the goose across the river: swing out to the side and look at her
    const crossing = gooseLeading && branch === 'river' && s > RIVER_CAM.from && s < RIVER_CAM.to
    riverCam += ((crossing ? 1 : 0) - riverCam) * (1 - Math.exp(-dt * 2.5))
    if (riverCam > 0.001 && goose.value) {
      camTarget.x += Math.cos(heading) * RIVER_CAM.side * riverCam
      camTarget.z -= Math.sin(heading) * RIVER_CAM.side * riverCam
      camTarget.y += RIVER_CAM.up * riverCam
      // Look between Lyra and the goose
      tmp.copy(goose.value.position).add(pos).multiplyScalar(0.5)
      tmp.y = 0.6
      lookTarget.lerp(tmp, riverCam)
    }
    if (snapCamera) camera.value.position.copy(camTarget)
    else camera.value.position.lerp(camTarget, 1 - Math.exp(-dt * 6))
    snapCamera = false
    camera.value.lookAt(lookTarget)

    // Tell the page where the speaker's head is on screen, for the speech bubble
    const b = props.bubble
    if (b.focus && headOf(b.focus, head)) {
      camera.value.updateMatrixWorld()
      head.project(camera.value)
      b.visible = head.z < 1 // not behind the camera
      b.x = (head.x + 1) / 2
      b.y = (1 - head.y) / 2
    } else b.visible = false
  }
})

onBeforeUnmount(() => {
  off()
  for (const m of [trunks, leaves, caps, river, sparkles, snow, ...paths]) {
    m.geometry.dispose()
    ;(m.material as THREE.Material).dispose()
  }
  starGeometry.dispose()
  starMaterial.dispose()
  sprite?.material.map?.dispose()
  sprite?.material.dispose()
})

const start = pointAt(S_START, null)
</script>

<template>
  <TresPerspectiveCamera
    ref="camera"
    :position="[start.x, 3.4, start.z + 6]"
    :fov="60"
    :near="0.1"
    :far="80"
  />

  <TresFog attach="fog" :args="['#dfe8ef', 16, 58]" />
  <TresHemisphereLight :args="['#ffffff', '#b8c8d6', 1.6]" />
  <TresDirectionalLight :position="[10, 20, 5]" :intensity="1.4" />

  <!-- Ground -->
  <TresMesh :rotation-x="-Math.PI / 2" :position="ground.position">
    <TresPlaneGeometry :args="ground.size" />
    <TresMeshLambertMaterial color="#eef3f7" />
  </TresMesh>

  <primitive v-for="(p, i) in paths" :key="i" :object="p" />
  <primitive :object="trunks" />
  <primitive :object="leaves" />
  <primitive :object="caps" />
  <primitive :object="snow" />

  <!-- The friendly neighbourhood bear, before the fork -->
  <Bear ref="bearModel" :position="[bearPos.x, 0, bearPos.z]" :rotation-y="bearHeading" />
  <TresGroup ref="cardiganEl" :visible="false">
    <Cardigan />
  </TresGroup>

  <!-- A chilly animal on each route, a little before Father Christmas -->
  <Squirrel
    ref="squirrelModel"
    :position="[squirrelSpot.position.x, 0, squirrelSpot.position.z]"
    :rotation-y="squirrelSpot.heading"
    :scale="1.4"
  />
  <Sheep
    ref="sheepModel"
    :position="[sheepSpot.position.x, 0, sheepSpot.position.z]"
    :rotation-y="sheepSpot.heading + 1.1"
    :scale="1.5"
  />

  <!-- Father Christmas waits near the end of each route -->
  <FatherChristmas
    v-for="f in santas"
    :key="f.key"
    :position="f.position"
    :rotation-y="f.heading"
  />

  <!-- Signpost at the fork -->
  <ForkSign :position="[signPos.x, 0, signPos.z]" :rotation-y="signHeading" />

  <!-- Winter palace with the snowman inside -->
  <WinterPalace
    ref="palace"
    :position="[PALACE_CENTER.x, 0, PALACE_CENTER.z]"
    :rotation-y="headingAt(S_SNOWMAN, 'palace')"
  />
  <Snowman :position="[snowmanPos.x, 0, snowmanPos.z]" :rotation-y="snowmanHeading" />

  <!-- Sparkly river, its pond, stepping stones and the goose -->
  <primitive :object="river" />
  <primitive :object="sparkles" />
  <TresMesh :rotation-x="-Math.PI / 2" :position="[riverStart.x, 0.04, riverStart.z]">
    <TresCircleGeometry :args="[RIVER_WIDTH / 2 + 0.5, 16]" />
    <TresMeshLambertMaterial color="#4fb3e8" emissive="#0b3550" />
  </TresMesh>
  <TresMesh v-for="(p, i) in stones" :key="i" :position="p">
    <TresCylinderGeometry :args="[0.6, 0.7, 0.2, 7]" />
    <TresMeshLambertMaterial color="#9a9a96" flat-shading />
  </TresMesh>
  <TresGroup ref="goose" :position="[gooseHome.x, 0, gooseHome.z]">
    <Goose />
  </TresGroup>

  <!-- Goals: an arch with a spinning star at the end of each branch -->
  <TresGroup v-for="(g, i) in goals" :key="g.key" :position="g.position" :rotation-y="g.heading">
    <TresMesh>
      <TresTorusGeometry :args="[2.4, 0.18, 6, 16, Math.PI]" />
      <TresMeshLambertMaterial color="#ffd166" emissive="#a07000" />
    </TresMesh>
    <primitive :object="stars[i]!" />
  </TresGroup>

  <!-- Reindeer (faces -z, like Lyra) -->
  <TresGroup ref="reindeer" :position="[reindeerHome.x, 0, reindeerHome.z]">
    <Reindeer ref="reindeerModel" />
  </TresGroup>

  <!-- Lyra -->
  <TresGroup ref="lyra">
    <primitive v-if="sprite" :object="sprite" />
    <template v-else>
      <TresMesh :position="[0, 0.85, 0]">
        <TresConeGeometry :args="[0.45, 1.0, 7]" />
        <TresMeshLambertMaterial color="#8e5cf7" flat-shading />
      </TresMesh>
      <TresMesh :position="[0, 1.55, 0]">
        <TresSphereGeometry :args="[0.32, 10, 8]" />
        <TresMeshLambertMaterial color="#ffd7b5" />
      </TresMesh>
      <!-- Hair -->
      <TresMesh :position="[0, 1.62, 0.08]">
        <TresSphereGeometry :args="[0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.8]" />
        <TresMeshLambertMaterial color="#f2c84b" />
      </TresMesh>
      <TresGroup ref="legs">
        <TresMesh :position="[-0.15, 0.35, 0]">
          <TresBoxGeometry :args="[0.14, 0.5, 0.14]" />
          <TresMeshLambertMaterial color="#3d348b" />
        </TresMesh>
        <TresMesh :position="[0.15, 0.35, 0]">
          <TresBoxGeometry :args="[0.14, 0.5, 0.14]" />
          <TresMeshLambertMaterial color="#3d348b" />
        </TresMesh>
      </TresGroup>
    </template>
  </TresGroup>
</template>
