<script setup lang="ts">
import { useExpandedBoard } from '../games/ui/useExpandedBoard'
import { useRouter } from 'vue-router'
import '../games/ui/board.css'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { TresCanvas } from '@tresjs/core'
import FarmScene from '../games/farm/FarmScene.vue'
import { farmSfx } from '../games/farm/sounds'
import { isMuted, setMuted, unlock } from '../games/audio/engine'
import { playMusic, stopMusic } from '../games/audio/music'
import { upbeat } from '../games/audio/tracks/upbeat'
import { useCallouts } from '../games/ui/useCallouts'
import Callout from '../games/ui/Callout.vue'

const ROUND_SECONDS = 150 // how long a round lasts (2½ minutes)
// Said at random every so often during a round. "Ride the pony!" only while
// Edie's on foot; "Giddy up!" and "Hi ho Silver!" once she's riding.
const CHEERS = [
  'Go Edie!',
  'Catch the chickens!',
  'Merry Christmas!',
  'Eggs, Eggs, Eggs!',
  'Cock a doodle doo!',
  'Ho ho ho!',
  'So many chickens!',
  'Rural living!',
  'Chickens make me strong!',
]
const riding = ref(false)
const cheers = () => [
  ...CHEERS,
  ...(riding.value ? ['Giddy up!', 'Hi ho Silver!'] : ['Ride the pony!']),
]
const CHEER_GAP: [number, number] = [8, 15] // seconds between random cheers

type State = 'ready' | 'playing' | 'over'

const state = ref<State>('ready')
const caught = ref(0)
const timeLeft = ref(ROUND_SECONDS)
const best = ref(Number(localStorage.getItem('edie-best-3d') ?? 0))
const scene = ref<InstanceType<typeof FarmScene>>()
const router = useRouter()

// Once the game starts, the board stretches to fill the window
const { expanded, expand } = useExpandedBoard()

// Back to the home page
function goHome() {
  router.push('/')
}
const muted = ref(isMuted())
const { callout, shout, startCheers, stopCheers } = useCallouts()

// "+1" pop-ups; each has its own id so several can float up at once
const popups = ref<number[]>([])
let popupId = 0

// Plain object (not reactive) so the 3D loop can read it every frame cheaply
const keys = { up: false, down: false, left: false, right: false }

let timer = 0
function start() {
  expand() // the game stretches to fill the window
  unlock() // browsers only allow sound after a click or key press
  playMusic(upbeat) // keeps looping between rounds; does nothing if already playing
  farmSfx.start()
  scene.value?.reset()
  caught.value = 0
  timeLeft.value = ROUND_SECONDS
  popups.value = []
  state.value = 'playing'
  shout('Catch the chickens!', 2000)
  riding.value = false
  startCheers(cheers, CHEER_GAP, () => state.value === 'playing')

  clearInterval(timer)
  timer = window.setInterval(() => {
    timeLeft.value = Math.max(0, timeLeft.value - 0.1)
    if (timeLeft.value === 0) endRound()
  }, 100)
}

function endRound() {
  clearInterval(timer)
  stopCheers()
  state.value = 'over'
  farmSfx.timeUp()
  shout("Time's up!", 2200)
  if (caught.value > best.value) {
    best.value = caught.value
    localStorage.setItem('edie-best-3d', String(best.value))
  }
}

function onCaught(total: number) {
  caught.value = total
  const id = ++popupId
  popups.value.push(id)
  setTimeout(() => (popups.value = popups.value.filter((p) => p !== id)), 900)
}

function onRidePony() {
  riding.value = true
  shout('Giddy up!', 1500)
}

function toggleMute() {
  muted.value = !muted.value
  setMuted(muted.value)
}

const KEY_MAP: Record<string, keyof typeof keys> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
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
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  clearInterval(timer)
  stopMusic()
})
</script>

<template>
  <section class="edie">
    <div class="board game-board" :class="{ expanded }">
      <TresCanvas clear-color="#dde7f0" :dpr="[1, 1.5]" power-preference="high-performance">
        <FarmScene ref="scene" :keys="keys" :playing="state === 'playing'" @caught="onCaught" @mounted="onRidePony" />
      </TresCanvas>

      <div class="hud">
        <span>🐔 {{ caught }}</span>
        <span>⏱ {{ Math.floor(Math.ceil(timeLeft) / 60) }}:{{ String(Math.ceil(timeLeft) % 60).padStart(2, '0') }}</span>
        <span class="right">
          Best: {{ best }}
          <button class="mute" :aria-label="muted ? 'Sound on' : 'Sound off'" @click="toggleMute">
            {{ muted ? '🔇' : '🔊' }}
          </button>
          <button class="exit-game" @click="goHome">Exit game</button>
        </span>
      </div>

      <div v-for="id in popups" :key="id" class="popup">+1</div>
      <Callout :callout="callout" />

      <div class="game-controls">Arrow keys to run · try the ramp up to the coop</div>

      <div v-if="state !== 'playing'" class="overlay">
        <h2>{{ state === 'over' ? `You caught ${caught}!` : 'Chicken Catcher' }}</h2>
        <p>Run around the snowy paddock and catch the chickens. Hop on the pony to go faster!</p>
        <div class="end-buttons">
          <button class="play" @click="start">{{ state === 'over' ? 'Play again' : 'Start Game' }}</button>
          <button v-if="state === 'over'" class="play home" @click="goHome">Go back</button>
        </div>
      </div>
    </div>

    <div class="pad">
      <button
        v-for="d in (['up', 'left', 'down', 'right'] as const)"
        :key="d"
        :class="['arrow', d]"
        :aria-label="d"
        @pointerdown.prevent="press(d, true)"
        @pointerup="press(d, false)"
        @pointerleave="press(d, false)"
        @pointercancel="press(d, false)"
      >
        {{ { up: '▲', down: '▼', left: '◀', right: '▶' }[d] }}
      </button>
    </div>

    <RouterLink to="/" class="back">← Back</RouterLink>
  </section>
</template>

<style scoped>
.edie {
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
  align-items: center;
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
  top: 40%;
  font-size: 44px;
  font-weight: 800;
  color: #ffd23f;
  -webkit-text-stroke: 2px #8a4b00;
  pointer-events: none;
  animation: float-up 0.9s ease-out forwards;
}

@keyframes float-up {
  0% { transform: translate(-50%, 10px) scale(0.6); opacity: 0; }
  15% { transform: translate(-50%, 0) scale(1.15); opacity: 1; }
  100% { transform: translate(-50%, -60px) scale(1); opacity: 0; }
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
  display: grid;
  grid-template-areas:
    '. up .'
    'left down right';
  gap: 6px;
}

.arrow {
  width: 56px;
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
.arrow.up { grid-area: up; }
.arrow.down { grid-area: down; }
.arrow.left { grid-area: left; }
.arrow.right { grid-area: right; }

.back {
  color: var(--accent);
}
</style>
