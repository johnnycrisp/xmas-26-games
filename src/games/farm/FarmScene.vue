<script setup lang="ts">
import { shallowRef, onBeforeUnmount } from 'vue'
import { useLoop } from '@tresjs/core'
import * as THREE from 'three'
import Paddock from './models/Paddock.vue'
import Chicken from './models/Chicken.vue'
import Cow from './models/Cow.vue'
import Pony from './models/Pony.vue'
import Rooster from './models/Rooster.vue'
import Edie from './models/Edie.vue'
import Snowman from '../models/Snowman.vue'
import Reindeer from '../models/Reindeer.vue'
import { SNOWMAN, heightAt, move, pushFromCircle, randomSpot } from './layout'
import { farmSfx } from './sounds'

// ---- Settings: tweak these to change how the game feels ----
const EDIE_SPEED = 5.5 // units per second on foot
const RIDING_SPEED = 8 // units per second on the pony
const CHICKEN_SPEED: [number, number] = [1.6, 4.2] // at the start, and at the fastest
const SPEED_PER_CATCH = 0.1 // chickens get a little quicker with every catch
const FLEE_RADIUS: [number, number] = [2.5, 4.5] // how close Edie gets before chickens run away
const FLEE_HARDEST_AT = 25 // catches until chickens are at their most skittish
const START_CHICKENS = 2
const SPAWN_GAP = 5 // a new chicken wanders in every few seconds, as well as after each catch
const EXTRA_CHICKEN_EVERY = 3 // every Nth catch, two chickens appear instead of one
const MAX_CHICKENS = 14
const CATCH_DISTANCE = 1.0
const COW_SPEED = 0.9
const PONY_SPEED = 1.2
const ROOSTER_SPEED = 1.0
const CROW_GAP: [number, number] = [12, 20] // seconds between cock-a-doodle-doos
const MOUNT_DISTANCE = 1.6 // how close Edie needs to get to the pony to hop on
const PONY_SEAT = 0.75 // how high Edie sits when riding
const MOO_GAP: [number, number] = [10, 18] // seconds between moos
const PONY_TALK_GAP: [number, number] = [12, 20] // seconds between the pony's little chats
const CLUCK_GAP: [number, number] = [1.2, 3] // seconds between random clucks
const CHICKEN_SCALE = 1.4 // chickens drawn a bit big so they're easy to spot

const props = defineProps<{
  keys: { up: boolean; down: boolean; left: boolean; right: boolean }
  playing: boolean
}>()
const emit = defineEmits<{ caught: [total: number]; mounted: [] }>()

const rand = ([a, b]: [number, number]) => a + Math.random() * (b - a)
const lerp = ([a, b]: [number, number], t: number) => a + (b - a) * Math.min(Math.max(t, 0), 1)

function turnTowards(from: number, to: number, amount: number) {
  let d = to - from
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return from + d * Math.min(amount, 1)
}

// ---- Edie ----
const edie = { x: 0, z: 5, y: 0, heading: 0, riding: false }
const edieEl = shallowRef<THREE.Group>()
const edieModel = shallowRef<InstanceType<typeof Edie>>()

// ---- Chickens: a fixed pool that gets reused ----
type Hen = {
  active: boolean
  x: number
  z: number
  y: number
  heading: number
  speed: number
  pecking: boolean
  timer: number
  pitch: number
}
const hens: Hen[] = Array.from({ length: MAX_CHICKENS }, () => ({
  active: false,
  x: 0,
  z: 0,
  y: 0,
  heading: 0,
  speed: 0,
  pecking: false,
  timer: 0,
  pitch: 0.85 + Math.random() * 0.35, // each chicken has its own voice
}))
const henEls = shallowRef<THREE.Group[]>([])
const henModels = shallowRef<InstanceType<typeof Chicken>[]>([])
let caught = 0
let spawnTimer = SPAWN_GAP

function spawnHen() {
  const hen = hens.find((h) => !h.active)
  if (!hen) return
  const spot = randomSpot(edie, 6)
  Object.assign(hen, { active: true, x: spot.x, z: spot.z, y: 0, pecking: true, timer: rand([0.5, 1.5]) })
  hen.heading = Math.random() * Math.PI * 2
  farmSfx.bukaw(hen.pitch, 0.3)
}

// ---- Animals that amble about: the cow and the pony ----
type Wanderer = {
  x: number
  z: number
  heading: number
  target: { x: number; z: number }
  rest: number
  grazing: boolean
  walking: boolean
}
const makeWanderer = (x: number, z: number, heading: number): Wanderer => ({
  x,
  z,
  heading,
  target: randomSpot(),
  rest: rand([1, 3]),
  grazing: true,
  walking: false,
})
const cow = makeWanderer(6, 7, 2)
const pony = makeWanderer(-4, 2, -1)
const rooster = makeWanderer(3, -3, 0.5)
let cowBumpCooldown = 0
let crowing = 0 // seconds left of the rooster's current crow

/** Walk to a random spot, stop and graze for a while, then pick somewhere new */
function wander(a: Wanderer, speed: number, radius: number, dt: number) {
  a.walking = false
  if (a.rest > 0) {
    a.rest -= dt
    if (a.rest <= 0) {
      a.target = randomSpot()
      a.grazing = false
    }
    return
  }
  const dx = a.target.x - a.x
  const dz = a.target.z - a.z
  if (Math.hypot(dx, dz) < 0.6) {
    a.rest = rand([3, 7])
    a.grazing = true
    return
  }
  a.heading = turnTowards(a.heading, Math.atan2(-dx, -dz), dt * 1.2)
  const ok = move(a, -Math.sin(a.heading) * speed * dt, -Math.cos(a.heading) * speed * dt, radius)
  if (!ok) a.target = randomSpot()
  a.walking = true
}

const cowEl = shallowRef<THREE.Group>()
const cowModel = shallowRef<InstanceType<typeof Cow>>()
const ponyEl = shallowRef<THREE.Group>()
const ponyModel = shallowRef<InstanceType<typeof Pony>>()
const roosterEl = shallowRef<THREE.Group>()
const roosterModel = shallowRef<InstanceType<typeof Rooster>>()
let mooTimer = rand(MOO_GAP)
let crowTimer = rand([4, 8])
let cluckTimer = rand(CLUCK_GAP)

// The cow is long, so she bumps things with two circles: front half and back half
function pushFromCow(p: { x: number; z: number }, r: number) {
  const fx = -Math.sin(cow.heading) * 0.6
  const fz = -Math.cos(cow.heading) * 0.6
  const bx = p.x
  const bz = p.z
  pushFromCircle(p, cow.x + fx, cow.z + fz, 0.75 + r)
  pushFromCircle(p, cow.x - fx, cow.z - fz, 0.75 + r)
  return p.x !== bx || p.z !== bz
}

// ---- Speech bubbles ("Moo!" over the cow, "Cock-a-doodle-doo!" over the rooster, the pony's chat) ----
function makeBubble(text: string, height: number, size = 1.375) {
  const c = document.createElement('canvas')
  c.height = 160
  c.width = Math.max(256, text.length * 34 + 60)
  const ctx = c.getContext('2d')!
  const w = c.width
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#1d3557'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.roundRect(8, 8, w - 16, 110, 40)
  ctx.moveTo(w / 2 - 18, 116)
  ctx.lineTo(w / 2, 152)
  ctx.lineTo(w / 2 + 22, 116)
  ctx.fill()
  ctx.stroke()
  ctx.fillRect(w / 2 - 16, 104, 36, 14) // hide the line where the tail joins the bubble
  ctx.fillStyle = '#1d3557'
  ctx.font = 'bold 60px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, w / 2, 66)
  const texture = new THREE.CanvasTexture(c)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }))
  sprite.renderOrder = 10
  sprite.position.set(0, height, 0)
  sprite.visible = false
  // `size` is how many world units tall it is
  const aspect = c.width / c.height
  let showing = 0
  let shownFor = 0
  return {
    sprite,
    /** Show for `seconds`, then fade */
    show(seconds = 1.8) {
      showing = shownFor = seconds
    },
    hide() {
      showing = 0
    },
    update(dt: number) {
      showing -= dt
      sprite.visible = showing > 0
      if (showing > 0) {
        const pop = Math.min(1, (shownFor - showing) * 6) // little pop in, then fade out
        sprite.scale.set(size * aspect * pop, size * pop, 1)
        sprite.material.opacity = Math.min(1, showing * 3)
      }
    },
    dispose() {
      texture.dispose()
      sprite.material.dispose()
    },
  }
}
const mooBubble = makeBubble('Moo!', 3.4)
const crowBubble = makeBubble('Cock-a-doodle-doo!', 2.6)
// The pony: "I'm a type of horse", then a second later "Get on me!" (if Edie isn't already)
const ponyHello = makeBubble("I'm a type of horse", 2.6, 1.1)
const ponyGetOn = makeBubble('Get on me!', 2.6, 1.1)
let ponyTalkTimer = 3 // first chat soon after the start
let ponyGetOnIn = 0 // counts down to "Get on me!"

function moo(vol: number) {
  farmSfx.moo(vol)
  mooBubble.show()
}
function crow(vol: number) {
  farmSfx.crow(vol)
  crowBubble.show()
  crowing = 1.4
}

// ---- Falling snow ----
const SNOWFLAKES = 700
const snowPositions = new Float32Array(SNOWFLAKES * 3)
for (let i = 0; i < SNOWFLAKES; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 50
  snowPositions[i * 3 + 1] = Math.random() * 18
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 50
}
const snowGeo = new THREE.BufferGeometry()
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3))
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ color: '#ffffff', size: 0.16, transparent: true, opacity: 0.9 }),
)

// ---- Visitors outside the fence ----
// (placed at the sides, where the camera can see them)
const reindeerOutside = [
  { x: 17, z: -3.5, heading: -2.4, phase: 0 },
  { x: 17.8, z: 1.5, heading: 3.0, phase: 2 },
  { x: 16, z: 6.5, heading: 2.2, phase: 1 },
  { x: -16.8, z: -8, heading: 2.0, phase: 4 },
  { x: -17.5, z: -2.5, heading: 1.2, phase: 3 },
  { x: 11, z: -15, heading: -2.8, phase: 5 },
]
const reindeerEls = shallowRef<THREE.Group[]>([])

const camera = shallowRef<THREE.PerspectiveCamera>()
const camPos = new THREE.Vector3(0, 17, 18)
const tmp = new THREE.Vector3()

function reset() {
  Object.assign(edie, { x: 0, z: 5, y: 0, heading: 0, riding: false })
  Object.assign(pony, makeWanderer(-4, 2, -1))
  ponyTalkTimer = 3
  ponyGetOnIn = 0
  for (const h of hens) h.active = false
  caught = 0
  spawnTimer = SPAWN_GAP
  for (let i = 0; i < START_CHICKENS; i++) spawnHen()
}
defineExpose({ reset })

function updateEdie(dt: number) {
  const k = props.keys
  let dx = (k.right ? 1 : 0) - (k.left ? 1 : 0)
  let dz = (k.down ? 1 : 0) - (k.up ? 1 : 0)
  const len = Math.hypot(dx, dz)
  const radius = edie.riding ? 0.7 : 0.4
  if (props.playing && len) {
    dx /= len
    dz /= len
    const speed = edie.riding ? RIDING_SPEED : EDIE_SPEED
    move(edie, dx * speed * dt, dz * speed * dt, radius)
    edie.heading = turnTowards(edie.heading, Math.atan2(-dx, -dz), dt * 12)
    pushFromCircle(edie, rooster.x, rooster.z, 0.45 + radius)
    if (pushFromCow(edie, radius) && cowBumpCooldown <= 0) {
      moo(0.7) // "Excuse me!"
      cowBumpCooldown = 4
    }
  }

  // Hop on the pony
  if (props.playing && !edie.riding && Math.hypot(edie.x - pony.x, edie.z - pony.z) < MOUNT_DISTANCE) {
    edie.riding = true
    farmSfx.neigh()
    emit('mounted')
  }

  edie.y += (heightAt(edie.x, edie.z) - edie.y) * Math.min(1, dt * 15)
  const moving = props.playing && len > 0
  edieModel.value?.pose(moving ? 1 : 0, edie.riding)
  if (edieEl.value) {
    edieEl.value.position.set(edie.x, edie.y + (edie.riding ? PONY_SEAT : 0), edie.z)
    edieEl.value.rotation.y = edie.heading
  }
  return moving
}

function updateAnimals(dt: number, edieMoving: boolean) {
  cowBumpCooldown -= dt
  wander(cow, COW_SPEED, 1.0, dt)
  cowModel.value?.pose(cow.walking, cow.grazing)
  cowEl.value?.position.set(cow.x, 0, cow.z)
  if (cowEl.value) cowEl.value.rotation.y = cow.heading

  if (edie.riding) {
    // The pony carries Edie wherever she goes
    pony.x = edie.x
    pony.z = edie.z
    pony.heading = edie.heading
    ponyModel.value?.pose(edieMoving ? 2 : 0, false)
  } else {
    wander(pony, PONY_SPEED, 0.7, dt)
    pushFromCow(pony, 0.7)
    ponyModel.value?.pose(pony.walking ? 1 : 0, pony.grazing)
  }
  if (ponyEl.value) {
    ponyEl.value.position.set(pony.x, edie.riding ? edie.y : heightAt(pony.x, pony.z), pony.z)
    ponyEl.value.rotation.y = pony.heading
  }

  mooTimer -= dt
  if (mooTimer <= 0) {
    mooTimer = rand(MOO_GAP)
    moo(0.55 * Math.max(0.35, 1 - Math.hypot(cow.x - edie.x, cow.z - edie.z) / 25))
  }
  mooBubble.update(dt)

  // The rooster struts about like the cow, stopping to peck, and crows now and then
  crowing -= dt
  if (crowing <= 0) {
    wander(rooster, ROOSTER_SPEED, 0.4, dt)
    pushFromCow(rooster, 0.4)
  }
  roosterModel.value?.pose(rooster.walking && crowing <= 0, rooster.grazing && crowing <= 0, crowing > 0)
  if (roosterEl.value) {
    roosterEl.value.position.set(rooster.x, heightAt(rooster.x, rooster.z), rooster.z)
    roosterEl.value.rotation.y = rooster.heading
  }
  crowTimer -= dt
  if (crowTimer <= 0) {
    crowTimer = rand(CROW_GAP)
    crow(0.55 * Math.max(0.4, 1 - Math.hypot(rooster.x - edie.x, rooster.z - edie.z) / 25))
  }
  crowBubble.update(dt)

  // The pony's chat, only while she's not being ridden
  if (edie.riding) {
    ponyGetOnIn = 0
    ponyHello.hide()
    ponyGetOn.hide()
  } else {
    ponyTalkTimer -= dt
    if (ponyTalkTimer <= 0) {
      ponyTalkTimer = rand(PONY_TALK_GAP)
      ponyHello.show(1.2)
      ponyGetOnIn = 1
    }
    if (ponyGetOnIn > 0) {
      ponyGetOnIn -= dt
      if (ponyGetOnIn <= 0) {
        ponyHello.hide()
        ponyGetOn.show(2.2)
      }
    }
  }
  ponyHello.update(dt)
  ponyGetOn.update(dt)
}

function updateHens(dt: number) {
  const fleeRadius = lerp(FLEE_RADIUS, caught / FLEE_HARDEST_AT)
  const baseSpeed = Math.min(CHICKEN_SPEED[0] + caught * SPEED_PER_CATCH, CHICKEN_SPEED[1])

  if (props.playing) {
    spawnTimer -= dt
    if (spawnTimer <= 0) {
      spawnTimer = SPAWN_GAP
      spawnHen()
    }
  }

  hens.forEach((h, i) => {
    const el = henEls.value[i]
    if (el) el.visible = h.active
    if (!h.active) return

    const away = Math.hypot(h.x - edie.x, h.z - edie.z)
    if (props.playing && away < fleeRadius) {
      // Run away from Edie (with a bit of panic in the direction)
      h.pecking = false
      h.heading = turnTowards(h.heading, Math.atan2(-(h.x - edie.x), -(h.z - edie.z)) + Math.PI, dt * 8)
      h.heading += (Math.random() - 0.5) * dt * 6
      h.speed = baseSpeed * 1.3
      h.timer = 0.6
    } else {
      // Potter about: peck for a bit, then wander somewhere
      h.timer -= dt
      if (h.timer <= 0) {
        h.pecking = Math.random() < 0.4
        h.timer = h.pecking ? rand([1, 2.5]) : rand([1, 3])
        h.speed = h.pecking ? 0 : baseSpeed * 0.6
        if (!h.pecking) h.heading = Math.random() * Math.PI * 2
      }
    }

    if (h.speed > 0) {
      const ok = move(h, -Math.sin(h.heading) * h.speed * dt, -Math.cos(h.heading) * h.speed * dt, 0.35)
      pushFromCow(h, 0.35)
      if (!edie.riding) pushFromCircle(h, pony.x, pony.z, 1.0)
      if (!ok) h.heading += Math.PI * (0.5 + Math.random()) // bumped into something: turn away
    }
    h.y += (heightAt(h.x, h.z) - h.y) * Math.min(1, dt * 15)

    // Caught!
    if (props.playing && away < CATCH_DISTANCE + (edie.riding ? 0.3 : 0) && Math.abs(h.y - edie.y) < 0.7) {
      h.active = false
      caught++
      farmSfx.catch()
      emit('caught', caught)
      spawnHen()
      if (caught % EXTRA_CHICKEN_EVERY === 0) setTimeout(spawnHen, 400)
    }

    henModels.value[i]?.pose(h.pecking, h.speed > 0 ? Math.min(h.speed / 3, 1) : 0)
    if (el) {
      el.position.set(h.x, h.y, h.z)
      el.rotation.y = h.heading
    }
  })

  // Now and then a chicken clucks (louder the closer it is to Edie)
  cluckTimer -= dt
  if (cluckTimer <= 0) {
    cluckTimer = rand(CLUCK_GAP)
    const active = hens.filter((h) => h.active)
    const h = active[Math.floor(Math.random() * active.length)]
    if (h) {
      const near = Math.max(0.25, 1 - Math.hypot(h.x - edie.x, h.z - edie.z) / 20)
      if (Math.random() < 0.3) farmSfx.bukaw(h.pitch, 0.35 * near)
      else farmSfx.cluck(h.pitch, 0.3 * near)
    }
  }
}

const { onBeforeRender } = useLoop()
const { off } = onBeforeRender(({ delta, elapsed }) => {
  const dt = Math.min(delta, 0.05)
  const edieMoving = updateEdie(dt)
  updateAnimals(dt, edieMoving)
  updateHens(dt)

  // Snow drifts down and round again
  for (let i = 0; i < SNOWFLAKES; i++) {
    let y = snowPositions[i * 3 + 1]! - dt * 1.4
    if (y < 0) y += 18
    snowPositions[i * 3 + 1] = y
    snowPositions[i * 3]! += Math.sin(elapsed + i) * dt * 0.3
  }
  snowGeo.attributes.position!.needsUpdate = true

  // The reindeer outside nod and look about
  reindeerEls.value.forEach((el, i) => {
    const r = reindeerOutside[i]
    if (r) el.rotation.y = r.heading + Math.sin(elapsed * 0.5 + r.phase) * 0.3
  })

  // Camera: up high behind Edie, drifting with her so the whole paddock stays in view
  if (camera.value) {
    camPos.lerp(tmp.set(edie.x * 0.5, 17, edie.z * 0.5 + 15), 1 - Math.exp(-dt * 3))
    camera.value.position.copy(camPos)
    camera.value.lookAt(edie.x * 0.6, 0, edie.z * 0.6)
  }
})

onBeforeUnmount(() => {
  off()
  mooBubble.dispose()
  crowBubble.dispose()
  ponyHello.dispose()
  ponyGetOn.dispose()
  snowGeo.dispose()
  snow.material.dispose()
})

// Start with a couple of chickens pecking about, so the paddock isn't empty on the title screen
for (let i = 0; i < START_CHICKENS; i++) spawnHen()
</script>

<template>
  <TresPerspectiveCamera ref="camera" :position="[0, 17, 18]" :fov="52" :near="0.1" :far="200" />

  <TresFog attach="fog" :args="['#dde7f0', 35, 85]" />
  <TresHemisphereLight :args="['#ffffff', '#c7d6e4', 1.5]" />
  <TresDirectionalLight :position="[8, 20, 10]" :intensity="1.2" />

  <Paddock />
  <primitive :object="snow" />

  <!-- A snowman inside the ring, and reindeer outside the fence -->
  <Snowman :position="[SNOWMAN.x, 0, SNOWMAN.z]" :rotation-y="0.4" :scale="SNOWMAN.scale" />
  <TresGroup
    v-for="(r, i) in reindeerOutside"
    :key="'r' + i"
    ref="reindeerEls"
    :position="[r.x, 0, r.z]"
    :rotation-y="r.heading"
  >
    <Reindeer />
  </TresGroup>

  <TresGroup ref="cowEl" :position="[cow.x, 0, cow.z]">
    <Cow ref="cowModel" />
    <primitive :object="mooBubble.sprite" />
  </TresGroup>

  <TresGroup ref="roosterEl" :position="[rooster.x, 0, rooster.z]">
    <Rooster ref="roosterModel" />
    <primitive :object="crowBubble.sprite" />
  </TresGroup>

  <TresGroup ref="ponyEl" :position="[pony.x, 0, pony.z]">
    <Pony ref="ponyModel" />
    <primitive :object="ponyHello.sprite" />
    <primitive :object="ponyGetOn.sprite" />
  </TresGroup>

  <TresGroup v-for="i in MAX_CHICKENS" :key="i" ref="henEls" :visible="false">
    <Chicken ref="henModels" :scale="CHICKEN_SCALE" />
  </TresGroup>

  <TresGroup ref="edieEl">
    <Edie ref="edieModel" />
  </TresGroup>
</template>
