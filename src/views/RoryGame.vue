<script setup lang="ts">
import { useExpandedBoard } from '../games/ui/useExpandedBoard'
import { useRouter } from 'vue-router'
import '../games/ui/board.css'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { TresCanvas } from '@tresjs/core'
import SlopeScene from '../games/slope/SlopeScene.vue'
import { sfx, stopRide } from '../games/slope/sounds'
import { isMuted, setMuted, unlock } from '../games/audio/engine'
import { playMusic, stopMusic } from '../games/audio/music'
import { upbeat } from '../games/audio/tracks/upbeat'
import { useCallouts } from '../games/ui/useCallouts'
import Callout from '../games/ui/Callout.vue'

type State = 'ready' | 'playing' | 'over'

const state = ref<State>('ready')
const metres = ref(0)
const bonus = ref(0)
const score = computed(() => metres.value + bonus.value)
const hit = ref<'marmot' | 'tree'>('marmot')
// "+100!" pop-ups; each has its own id so several can float up at once
const popups = ref<number[]>([])
let popupId = 0
const best = ref(Number(localStorage.getItem('rory-best-points') ?? 0))
const scene = ref<InstanceType<typeof SlopeScene>>()
const router = useRouter()

// Once the game starts, the board stretches to fill the window
const { expanded, expand } = useExpandedBoard()

// Back to the home page
function goHome() {
  router.push('/')
}
const muted = ref(isMuted())

// Voice-over callouts (spoken, and shown big at the top of the screen)
const { callout, shout, startCheers, stopCheers } = useCallouts()
// Every so often, a random cheer while Rory is riding
const CHEERS = ['Radical!', 'Trick Shot!', 'Tubular!', 'Go Rory!', 'Tail Grab!', 'Climate Change!', 'Cowabunga!', 'Dodge the marmottes!', 'Avoid the trees!']
const CHEER_GAP: [number, number] = [10, 20] // seconds between cheers (random in this range)

// Tips at the start of each run, after "Game On!": the first one at INTRO_START,
// then each one INTRO_PAUSE after the one before has been said
const INTRO_TIPS = ['Use the arrows to steer!', 'Dodge the marmottes!', 'Grab some air!']
const INTRO_START = 1100 // ms after starting
const INTRO_PAUSE = 1000 // ms between tips
let introTimer = 0
let introRun = 0 // bumped to cancel a run of tips that's still going
function stopIntro() {
  clearTimeout(introTimer)
  introRun++
}
function sayTip(i: number, run: number) {
  const tip = INTRO_TIPS[i]
  if (!tip || run !== introRun || state.value !== 'playing') return
  shout(tip, 4000, () => {
    introTimer = window.setTimeout(() => sayTip(i + 1, run), INTRO_PAUSE)
  })
}

function toggleMute() {
  muted.value = !muted.value
  setMuted(muted.value)
}

// Plain object (not reactive) so the 3D loop can read it every frame cheaply
const keys = { up: false, left: false, right: false }

function start() {
  expand() // the game stretches to fill the window
  unlock() // browsers only allow sound after a click or key press
  playMusic(upbeat) // keeps looping between runs; does nothing if already playing
  sfx.start()
  shout('Game On!', 1100)
  stopIntro()
  const run = introRun
  introTimer = window.setTimeout(() => sayTip(0, run), INTRO_START)
  startCheers(CHEERS, CHEER_GAP, () => state.value === 'playing')
  scene.value?.reset()
  metres.value = 0
  bonus.value = 0
  popups.value = []
  state.value = 'playing'
}

function onBonus(points: number) {
  bonus.value += points
  // Over a jump: shout one of the cheers (the +100 still pops up)
  shout(CHEERS[Math.floor(Math.random() * CHEERS.length)]!, 1200)
  const id = ++popupId
  popups.value.push(id)
  setTimeout(() => (popups.value = popups.value.filter((p) => p !== id)), 1200)
}

function onCrash(what: 'marmot' | 'tree') {
  hit.value = what
  state.value = 'over'
  stopCheers()
  stopIntro()
  shout('Game Over! Try Again!', 2600)
  if (score.value > best.value) {
    best.value = score.value
    localStorage.setItem('rory-best-points', String(best.value))
  }
}

const KEY_MAP: Record<string, keyof typeof keys> = {
  ArrowUp: 'up',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}

function onKeyDown(e: KeyboardEvent) {
  const dir = KEY_MAP[e.key]
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault()
  if (e.key.toLowerCase() === 'm') toggleMute()
  if (dir) keys[dir] = true
  else if ((e.key === ' ' || e.key === 'Enter') && state.value !== 'playing') start()
}

function onKeyUp(e: KeyboardEvent) {
  const dir = KEY_MAP[e.key]
  if (dir) keys[dir] = false
}

function press(dir: keyof typeof keys, down: boolean) {
  keys[dir] = down
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
})

onBeforeUnmount(() => {
  stopIntro()
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  stopRide()
  stopMusic()
})
</script>

<template>
  <section class="rory">
    <div class="board game-board" :class="{ expanded }">
      <TresCanvas clear-color="#7fb6e6" :dpr="[1, 1.5]" power-preference="high-performance">
        <SlopeScene
          ref="scene"
          :keys="keys"
          :playing="state === 'playing'"
          @distance="metres = $event"
          @crash="onCrash"
          @bonus="onBonus"
        />
      </TresCanvas>

      <div class="hud">
        <span>🏂 {{ score }}</span>
        <span class="right">
          Best: {{ best }}
          <button class="mute" :aria-label="muted ? 'Sound on' : 'Sound off'" @click="toggleMute">
            {{ muted ? '🔇' : '🔊' }}
          </button>
          <button class="exit-game" @click="goHome">Exit game</button>
        </span>
      </div>

      <div v-for="id in popups" :key="id" class="popup">+100!</div>

      <Callout :callout="callout" />

      <div class="game-controls">◀ ▶ carve · ▲ jump</div>

      <div v-if="state !== 'playing'" class="overlay">
        <h2 v-if="state === 'over'">{{ hit === 'tree' ? 'Thwack! A tree!' : 'Bonk! A marmotte!' }}</h2>
        <h2 v-else>Marmotte Mountain</h2>
        <p v-if="state === 'over'">{{ score }} points ({{ metres }} m + {{ bonus }} jump bonus)</p>
        <p v-else>Race down the mountain, dodge the marmots and trees, and hit the jumps for +100!</p>
        <div class="end-buttons">
          <button class="play" @click="start">{{ state === 'over' ? 'Go again' : 'Start Game' }}</button>
          <button v-if="state === 'over'" class="play home" @click="goHome">Go back</button>
        </div>
      </div>
    </div>

    <div class="pad">
      <button
        v-for="d in (['left', 'up', 'right'] as const)"
        :key="d"
        :class="['arrow', d]"
        :aria-label="d === 'up' ? 'jump' : d"
        @pointerdown.prevent="press(d, true)"
        @pointerup="press(d, false)"
        @pointerleave="press(d, false)"
        @pointercancel="press(d, false)"
      >
        {{ { up: '▲', left: '◀', right: '▶' }[d] }}
      </button>
    </div>

    <RouterLink to="/" class="back">← Back</RouterLink>
  </section>
</template>

<style scoped>
.rory {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 24px 16px;
}

.board {
  position: relative;
  width: 100%;
  max-width: 800px;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--shadow);
  touch-action: none;
}

.hud {
  position: absolute;
  top: 10px;
  left: 14px;
  right: 14px;
  display: flex;
  justify-content: space-between;
  font-size: 20px;
  font-weight: 700;
  color: #08060d;
  pointer-events: none;
}

.right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mute {
  pointer-events: auto;
  font-size: 20px;
  line-height: 1;
  padding: 4px 6px;
  border: none;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.6);
  cursor: pointer;
}

.popup {
  position: absolute;
  left: 50%;
  top: 38%;
  font-size: 44px;
  font-weight: 800;
  color: #ffb703;
  -webkit-text-stroke: 2px #8a4b00;
  pointer-events: none;
  animation: float-up 1.2s ease-out forwards;
}

@keyframes float-up {
  0% { transform: translate(-50%, 10px) scale(0.6); opacity: 0; }
  15% { transform: translate(-50%, 0) scale(1.15); opacity: 1; }
  100% { transform: translate(-50%, -70px) scale(1); opacity: 0; }
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: rgba(0, 0, 0, 0.4);
  color: #fff;
  text-align: center;
  padding: 16px;
}

.overlay h2 {
  color: #fff;
  font-size: 36px;
  margin-bottom: 4px;
}

.overlay p {
  margin: 0;
}

.hint {
  opacity: 0.8;
  margin-bottom: 12px !important;
}

.play {
  font-size: 20px;
  padding: 12px 28px;
  border-radius: 999px;
  border: none;
  background: var(--accent);
  color: #fff;
  cursor: pointer;
}

.pad {
  display: flex;
  gap: 6px;
}

.arrow {
  width: 64px;
  height: 56px;
  font-size: 22px;
  border-radius: 12px;
  border: 2px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--accent);
  touch-action: none;
  user-select: none;
  cursor: pointer;
}

.back {
  color: var(--accent);
}
</style>
