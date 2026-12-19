<script setup lang="ts">
import { useExpandedBoard } from '../games/ui/useExpandedBoard'
import { useRouter } from 'vue-router'
import '../games/ui/board.css'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { TresCanvas } from '@tresjs/core'
import ForestScene from '../games/forest/ForestScene.vue'
import type { BubbleAnchor, Branch, StopId } from '../games/forest/world'
import { isMuted, setMuted, unlock } from '../games/audio/engine'
import { playMusic, stopMusic } from '../games/audio/music'
import { snowfall } from '../games/audio/tracks/snowfall'
import { VOICES, say, stopVoice, type VoiceOptions } from '../games/audio/voice'
import { forestSfx, startWind, stopWind } from '../games/forest/sounds'
import { ANIMALS, pickAnimals, type Animal } from '../games/forest/animals'

type State = 'ready' | 'playing' | 'stopped' | 'won'

const state = ref<State>('ready')
const stop = ref<StopId | null>(null) // which character or sign Lyra has stopped at
const finishedBy = ref<Branch | null>(null)
const progress = ref(0)
const seconds = ref(0)
const best = ref<number | null>(Number(localStorage.getItem('lyra-best')) || null)
const scene = ref<InstanceType<typeof ForestScene>>()
const board = ref<HTMLElement>()
const router = useRouter()

// Once the game starts, the board stretches to fill the window
const { expanded, expand } = useExpandedBoard()

// Back to the home page
function goHome() {
  router.push('/')
}
const muted = ref(isMuted())

// ---- What the characters say (spoken out loud, and shown in the speech box) ----
const BEAR_QUESTION = "Hi, I'm your friendly Neighbourhood Bear! I hope you are having a nice day?"
const BEAR_REPLY = {
  yes: "Oh, I'm so glad! Here's a present for you.",
  no: "Oh no! Here's a present to cheer you up.",
}
// A chilly animal on each route asks for the bear's cardigan
const CHILLY: Record<Branch, {
  name: string
  emoji: string
  voice: VoiceOptions
  question: string
  yes: string
  no: string
  noCardigan: string
  santa: string // what Father Christmas says if Lyra gave them the cardigan
}> = {
  palace: {
    name: 'Chilly Squirrel',
    emoji: '🐿️',
    voice: VOICES.squirrel,
    question: "Oh hello! I'm ever so cold, even with my big bushy tail. Could you spare that cosy cardigan for a little squirrel?",
    yes: "Oh thank you, thank you! It's so warm and snuggly! I feel as cosy as can be!",
    no: "Oh... okay. I'll curl up in my tail instead.",
    noCardigan: "Hello! Isn't it chilly today? Have a lovely walk!",
    santa: 'And thank you for giving your cardigan to the chilly squirrel. He looks so cosy now. That was very kind of you!',
  },
  river: {
    name: 'Shivering Sheep',
    emoji: '🐑',
    voice: VOICES.sheep,
    question: "Baa! Hello there! The farmer has just cut off all my wool, and I'm sooo cold! Could I please have your cardigan?",
    yes: "Baa-utiful! Thank you! Now I'm all warm and woolly again!",
    no: "Baa... never mind. I'll wait for my wool to grow back.",
    noCardigan: "Baa! Hello! Mind the snow, it's cold today!",
    santa: "And thank you for giving your cardigan to the shivering sheep. She's as warm as toast now. That was very kind of you!",
  },
}
const SANTA_HELLO = 'Ho ho ho! Hello Lyra! Merry Christmas!'
const SANTA_KEPT = "What a lovely cardigan you have. Wrap up warm, it's a frosty night!"

// ---- The reindeer offers Lyra a ride ----
const REINDEER_QUESTION = "Hello Lyra! I'm one of Father Christmas's reindeer. Would you like a ride on my back?"
const REINDEER_REPLY = {
  yes: 'Hold on tight! Off we go!',
  no: "Okay! Have a lovely walk, and I'll see you at Christmas!",
}

// ---- The snowman's riddle: get it right and he opens the palace's back gate ----
const SNOWMAN_HELLO = "Well hello there, Lyra, and a merry Christmas! Welcome to the Very Nice Winter Palace. I'm the keeper of the gate. Answer my riddle and I'll let you through!"
// The classic St Ives riddle: only the person telling it was going TO St Ives;
// everyone they met was coming the other way
const RIDDLE =
  'As I was going to St Ives, I met a man with seven wives. Each wife had seven sacks, each sack had seven cats, each cat had seven kits. Kits, cats, sacks and wives: how many were going to St Ives?'
const RIDDLE_ANSWERS = [
  { text: '1', right: true },
  { text: 'Seven', right: false },
  { text: '521', right: false },
  { text: '2,800', right: false },
]
const SNOWMAN_WRONG = "Hmm, not quite! Try again"
const SNOWMAN_RIGHT = "Yes! Just one! Only I was going to St Ives. The gate is open, off you go!"
const riddleChoices = ref([...RIDDLE_ANSWERS])
const riddleWrong = ref<string[]>([]) // answers already tried
const snowmanPhase = ref<'ask' | 'solved'>('ask')
const snowmanLine = ref('')
const riddleShown = ref(false) // false while he's still saying hello
const riddleAsked = ref(false) // true once he's finished telling the riddle (answers appear)

function pickRiddleAnswer(i: number) {
  const a = riddleChoices.value[i]
  if (stop.value !== 'snowman' || snowmanPhase.value !== 'ask' || !riddleAsked.value || !a) return
  if (riddleWrong.value.includes(a.text)) return
  if (a.right) {
    snowmanPhase.value = 'solved'
    snowmanLine.value = SNOWMAN_RIGHT
    forestSfx.right()
    scene.value?.openGate()
  } else {
    riddleWrong.value.push(a.text)
    snowmanLine.value = SNOWMAN_WRONG
    forestSfx.wrong()
  }
  speak(snowmanLine.value, VOICES.snowman)
}

// ---- The goose's game: match each animal sound to its picture ----
const GOOSE_ROUNDS = 3
const GOOSE_HELLO = "Honk! The river's too deep to cross on your own. I'll show you the way, if you can help me with my animal sounds. Listen carefully, then click the animal that made the noise!"
const GOOSE_DONE = 'Honk honk! You got them all! Follow me, I know where the stepping stones are!'
const gooseRound = ref(0) // 0, 1, 2 … GOOSE_ROUNDS = finished
const gooseTargets = ref<Animal[]>([])
const gooseChoices = ref<Animal[]>([])
const gooseWrong = ref<string[]>([])
const gooseLine = ref('')
const gooseListening = ref(false) // true once the round's sound has played
const gooseTarget = computed(() => gooseTargets.value[gooseRound.value])
let gooseTimer = 0

function startGooseRound() {
  const target = gooseTarget.value
  if (!target) return
  const others = pickAnimals(2, ANIMALS.filter((a) => a.id !== target.id))
  gooseChoices.value = pickAnimals(3, [target, ...others])
  gooseWrong.value = []
  gooseListening.value = false
  playGooseSound()
}

function playGooseSound() {
  stopVoice()
  gooseTarget.value?.sound()
  gooseListening.value = true
}

function pickAnimal(a: Animal) {
  if (stop.value !== 'goose' || !gooseListening.value || gooseRound.value >= GOOSE_ROUNDS) return
  if (gooseWrong.value.includes(a.id)) return
  if (a.id === gooseTarget.value?.id) {
    forestSfx.right()
    gooseListening.value = false
    gooseRound.value++
    if (gooseRound.value >= GOOSE_ROUNDS) {
      gooseLine.value = GOOSE_DONE
      forestSfx.honk()
      speak(GOOSE_DONE, VOICES.goose)
    } else {
      gooseLine.value = `Honk! Yes, that was the ${a.name.toLowerCase()}! Here's the next one...`
      say(gooseLine.value, VOICES.goose, () => (gooseTimer = window.setTimeout(startGooseRound, 300)))
    }
  } else {
    forestSfx.wrong()
    gooseWrong.value.push(a.id)
    gooseLine.value = `Not the ${a.name.toLowerCase()}! Listen again...`
    say(gooseLine.value, VOICES.goose, () => (gooseTimer = window.setTimeout(playGooseSound, 200)))
  }
}

// The bear: first he asks, then (after Yes or No) he gives Lyra a cardigan
const bearPhase = ref<'ask' | 'gift'>('ask')
const bearReply = ref('')
const hasCardigan = ref(false)
// Which way Lyra went at the fork (decides which chilly animal she meets)
const route = ref<Branch>('palace')
const chilly = computed(() => CHILLY[route.value])
// The chilly animal: asks for the cardigan, then thanks Lyra (or not)
const chillyPhase = ref<'ask' | 'answered'>('ask')
const chillyReply = ref('')
const gaveCardigan = ref(false)
const santaHello = computed(() =>
  gaveCardigan.value ? `${SANTA_HELLO} ${chilly.value.santa}` : `${SANTA_HELLO} ${SANTA_KEPT}`,
)

function toggleMute() {
  muted.value = !muted.value
  setMuted(muted.value)
}

// ---- Buttons appear only once the character has finished speaking ----
const lineDone = ref(true)
/** Say a line; the answer buttons appear when it's finished (`then` runs too) */
function speak(text: string, voice: VoiceOptions, then?: () => void) {
  lineDone.value = false
  say(text, voice, () => {
    lineDone.value = true
    then?.()
  })
}

// Plain object (not reactive) so the 3D loop can read it every frame cheaply
const keys = { up: false, down: false }

// ---- Speech bubbles float above the head of whoever is speaking ----
// The 3D scene writes where their head is on screen into `bubble`; every frame we
// move the speech box (.question) to sit just above it, with its tail pointing down.
const bubble: BubbleAnchor = { focus: null, x: 0.5, y: 0.5, visible: false }
const BUBBLE_GAP = 16 // space between the tail and the head
const BUBBLE_MARGIN = 8 // keep the box this far inside the edges
const BUBBLE_TOP = 40 // and below the timer and progress bar
let bubbleFrame = 0
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))

function placeBubble() {
  bubbleFrame = requestAnimationFrame(placeBubble)
  bubble.focus = stop.value
  const box = board.value
  const el = box?.querySelector<HTMLElement>('.question')
  if (!box || !el) return
  const W = box.clientWidth
  const H = box.clientHeight
  const w = el.offsetWidth
  const h = el.offsetHeight
  if (!bubble.visible) {
    // Can't see the speaker: just sit at the top in the middle
    el.style.left = `${(W - w) / 2}px`
    el.style.top = `${BUBBLE_TOP}px`
    el.classList.remove('pointing')
    return
  }
  const hx = bubble.x * W
  const hy = bubble.y * H
  const left = clamp(hx - w / 2, BUBBLE_MARGIN, W - w - BUBBLE_MARGIN)
  const top = clamp(hy - h - BUBBLE_GAP, BUBBLE_TOP, H - h - BUBBLE_MARGIN)
  el.style.left = `${left}px`
  el.style.top = `${top}px`
  // Show the tail only if the box really is above the head (not squashed against the top)
  el.classList.toggle('pointing', top + h + BUBBLE_GAP <= hy + 2)
  el.style.setProperty('--tail-x', `${clamp(hx - left, 24, w - 24)}px`)
}

const BRANCH_NAMES: Record<Branch, string> = {
  palace: 'Very Nice Winter Palace',
  river: 'Sparkly River of Dreams',
}

let timer = 0
function runTimer() {
  clearInterval(timer)
  timer = window.setInterval(() => (seconds.value += 0.1), 100)
}

function start() {
  expand() // the game stretches to fill the window
  unlock() // browsers only allow sound after a click or key press
  playMusic(snowfall) // keeps looping between walks; does nothing if already playing
  startWind() // soft winter wind under the music
  hasCardigan.value = false
  gaveCardigan.value = false
  bearPhase.value = 'ask'
  chillyPhase.value = 'ask'
  snowmanPhase.value = 'ask'
  riddleWrong.value = []
  gooseRound.value = 0
  clearTimeout(gooseTimer)
  scene.value?.reset()
  progress.value = 0
  seconds.value = 0
  stop.value = null
  state.value = 'playing'
  runTimer()
}

// Lyra has stopped at something: pause and show the question or speech
function onStop(id: StopId) {
  clearInterval(timer)
  keys.up = keys.down = false
  stop.value = id
  state.value = 'stopped'
  lineDone.value = true
  if (id === 'reindeer') speak(REINDEER_QUESTION, VOICES.reindeer)
  if (id === 'bear') speak(BEAR_QUESTION, VOICES.bear)
  if (id === 'snowman') {
    riddleChoices.value = [...RIDDLE_ANSWERS].sort(() => Math.random() - 0.5)
    snowmanLine.value = ''
    riddleShown.value = false
    riddleAsked.value = false
    // Say hello, then show the riddle as he starts telling it, then the answers once he's done
    say(SNOWMAN_HELLO, VOICES.snowman, () => {
      if (stop.value !== 'snowman') return
      riddleShown.value = true
      say(RIDDLE, VOICES.snowman, () => {
        if (stop.value === 'snowman') riddleAsked.value = true
      })
    })
  }
  if (id === 'goose') {
    gooseTargets.value = pickAnimals(GOOSE_ROUNDS)
    gooseRound.value = 0
    gooseChoices.value = []
    gooseListening.value = false
    gooseLine.value = GOOSE_HELLO
    forestSfx.honk()
    say(GOOSE_HELLO, VOICES.goose, () => (gooseTimer = window.setTimeout(startGooseRound, 300)))
  }
  if (id === 'chilly') {
    // No cardigan to give? Then they just say hello and Lyra carries on
    if (!hasCardigan.value) chillyPhase.value = 'answered'
    chillyReply.value = chilly.value.noCardigan
    speak(hasCardigan.value ? chilly.value.question : chillyReply.value, chilly.value.voice)
  }
  if (id === 'santa') {
    forestSfx.santa()
    lineDone.value = false
    setTimeout(() => speak(santaHello.value, VOICES.fatherChristmas), 600)
  }
}

function answerBear(yes: boolean) {
  if (!lineDone.value) return // wait until they've finished speaking
  if (stop.value !== 'bear' || bearPhase.value !== 'ask') return
  bearReply.value = yes ? BEAR_REPLY.yes : BEAR_REPLY.no
  bearPhase.value = 'gift'
  speak(bearReply.value + " It's a cosy cardigan, to keep you warm!", VOICES.bear)
  forestSfx.present()
  // Open the present: out comes the cardigan
  setTimeout(() => {
    scene.value?.giveCardigan()
    forestSfx.sparkle()
    hasCardigan.value = true
  }, 700)
}

function answerChilly(give: boolean) {
  if (!lineDone.value) return // wait until they've finished speaking
  if (stop.value !== 'chilly' || chillyPhase.value !== 'ask') return
  chillyPhase.value = 'answered'
  chillyReply.value = give ? chilly.value.yes : chilly.value.no
  if (give) {
    scene.value?.shareCardigan()
    hasCardigan.value = false
    gaveCardigan.value = true
  }
  speak(chillyReply.value, chilly.value.voice)
}

function resume() {
  stop.value = null
  state.value = 'playing'
  runTimer()
}

function answerReindeer(yes: boolean) {
  if (!lineDone.value) return // wait until they've finished speaking
  if (stop.value !== 'reindeer') return
  say(yes ? REINDEER_REPLY.yes : REINDEER_REPLY.no, VOICES.reindeer)
  if (yes) forestSfx.jingle()
  scene.value?.answerReindeer(yes)
  resume()
}

function chooseBranch(b: Branch) {
  if (stop.value !== 'fork') return
  scene.value?.chooseBranch(b)
  route.value = b
  resume()
}

function carryOn() {
  if (!lineDone.value) return // wait until they've finished speaking
  const id = stop.value
  if (id === 'bear' && bearPhase.value !== 'gift') return
  if (id === 'chilly' && chillyPhase.value !== 'answered') return
  if (id === 'snowman' && snowmanPhase.value !== 'solved') return
  if (id === 'goose' && gooseRound.value < GOOSE_ROUNDS) return
  clearTimeout(gooseTimer)
  if (id !== 'snowman' && id !== 'goose' && id !== 'bear' && id !== 'chilly' && id !== 'santa') return
  stopVoice()
  scene.value?.continueOn(id) // for Father Christmas, this ends the walk (see onWin)
  if (id === 'santa') return
  resume()
}

function onWin(branch: Branch) {
  clearInterval(timer)
  stop.value = null
  forestSfx.sparkle()
  finishedBy.value = branch
  state.value = 'won'
  progress.value = 1
  if (best.value === null || seconds.value < best.value) {
    best.value = Math.round(seconds.value * 10) / 10
    localStorage.setItem('lyra-best', String(best.value))
  }
}

const KEY_MAP: Record<string, keyof typeof keys> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
}

function onKeyDown(e: KeyboardEvent) {
  const dir = KEY_MAP[e.key]
  const key = e.key.toLowerCase()
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault()
  if (key === 'm') toggleMute()

  if (state.value === 'stopped') {
    if (stop.value === 'reindeer' && (key === 'y' || key === 'n')) answerReindeer(key === 'y')
    if (stop.value === 'bear' && (key === 'y' || key === 'n')) answerBear(key === 'y')
    if (stop.value === 'chilly' && (key === 'y' || key === 'n')) answerChilly(key === 'y')
    if (stop.value === 'goose' && ['1', '2', '3'].includes(key)) {
      const a = gooseChoices.value[Number(key) - 1]
      if (a) pickAnimal(a)
    }
    if (stop.value === 'goose' && key === 'r' && gooseListening.value) playGooseSound()
    if (stop.value === 'fork' && e.key === 'ArrowLeft') chooseBranch('palace')
    if (stop.value === 'fork' && e.key === 'ArrowRight') chooseBranch('river')
    if (e.key === ' ' || e.key === 'Enter') carryOn()
    return
  }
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
  placeBubble()
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(bubbleFrame)
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  clearInterval(timer)
  clearTimeout(gooseTimer)
  stopMusic()
  stopWind()
  stopVoice()
})
</script>

<template>
  <section class="lyra">
    <div ref="board" class="board game-board" :class="{ expanded }">
      <TresCanvas clear-color="#dfe8ef" :dpr="[1, 1.5]" power-preference="high-performance">
        <ForestScene
          ref="scene"
          :keys="keys"
          :playing="state === 'playing'"
          :bubble="bubble"
          @win="onWin"
          @stop="onStop"
          @progress="progress = $event"
        />
      </TresCanvas>

      <div class="game-controls">▲ walk forwards · ▼ walk back</div>
      <button class="exit-game" @click="goHome">Exit game</button>

      <div class="hud">
        <span>⏱ {{ seconds.toFixed(1) }}s</span>
        <div class="bar"><div class="fill" :style="{ width: progress * 100 + '%' }" /></div>
        <span>Best: {{ best !== null ? best.toFixed(1) + 's' : '–' }}</span>
        <span v-if="hasCardigan" class="key" title="The bear's cosy cardigan">🧥</span>
        <button class="mute" :aria-label="muted ? 'Sound on' : 'Sound off'" @click="toggleMute">
          {{ muted ? '🔇' : '🔊' }}
        </button>
      </div>

      <div v-if="stop === 'reindeer'" class="question">
        <p class="speaker">🦌 Reindeer</p>
        <p class="speech">“{{ REINDEER_QUESTION }}”</p>
        <div v-if="lineDone" class="answers">
          <button class="play" @click="answerReindeer(true)">Y — yes please!</button>
          <button class="play no" @click="answerReindeer(false)">N — no thanks</button>
        </div>
      </div>

      <div v-else-if="stop === 'bear' && bearPhase === 'ask'" class="question">
        <p class="speaker">🐻 Friendly Neighbourhood Bear</p>
        <p class="speech">“{{ BEAR_QUESTION }}”</p>
        <div v-if="lineDone" class="answers">
          <button class="play" @click="answerBear(true)">Y — yes!</button>
          <button class="play no" @click="answerBear(false)">N — no</button>
        </div>
      </div>

      <div v-else-if="stop === 'bear'" class="question">
        <p class="speaker">🐻 Friendly Neighbourhood Bear</p>
        <p class="speech">“{{ bearReply }}”</p>
        <p class="gift" :class="{ open: hasCardigan }">{{ hasCardigan ? '🧥 A cosy cardigan!' : '🎁' }}</p>
        <div v-if="lineDone" class="answers">
          <button class="play" :disabled="!hasCardigan" @click="carryOn">Thank you, Bear! (Space)</button>
        </div>
      </div>

      <div v-else-if="stop === 'chilly' && chillyPhase === 'ask'" class="question">
        <p class="speaker">{{ chilly.emoji }} {{ chilly.name }}</p>
        <p class="speech">“{{ chilly.question }}”</p>
        <div v-if="lineDone" class="answers">
          <button class="play" @click="answerChilly(true)">Y — give the cardigan</button>
          <button class="play no" @click="answerChilly(false)">N — keep it</button>
        </div>
      </div>

      <div v-else-if="stop === 'chilly'" class="question">
        <p class="speaker">{{ chilly.emoji }} {{ chilly.name }}</p>
        <p class="speech">“{{ chillyReply }}”</p>
        <div v-if="lineDone" class="answers">
          <button class="play" @click="carryOn">Carry on (Space)</button>
        </div>
      </div>

      <div v-else-if="stop === 'santa'" class="question">
        <p class="speaker">🎅 Father Christmas</p>
        <p class="speech">“{{ santaHello }}”</p>
        <div v-if="lineDone" class="answers">
          <button class="play" @click="carryOn">Merry Christmas! (Space)</button>
        </div>
      </div>

      <div v-else-if="stop === 'fork'" class="question wide">
        <p>🪧 Which way will you go?</p>
        <div class="answers">
          <button class="play" @click="chooseBranch('palace')">◀ {{ BRANCH_NAMES.palace }}</button>
          <button class="play" @click="chooseBranch('river')">{{ BRANCH_NAMES.river }} ▶</button>
        </div>
      </div>

      <div v-else-if="stop === 'snowman'" class="question">
        <p class="speaker">⛄ Snowman, keeper of the gate</p>
        <template v-if="snowmanPhase === 'ask'">
          <!-- He says hello first; the riddle appears once he starts telling it -->
          <p v-if="!riddleShown" class="speech">“{{ SNOWMAN_HELLO }}”</p>
          <template v-else>
            <p class="speech">
              <span v-if="snowmanLine">“{{ snowmanLine }}”<br /></span>
              “{{ RIDDLE }}”
            </p>
            <div v-if="riddleAsked" class="choices">
              <button
                v-for="(a, i) in riddleChoices"
                :key="a.text"
                class="choice"
                :disabled="riddleWrong.includes(a.text)"
                @click="pickRiddleAnswer(i)"
              >
                {{ a.text }}
              </button>
            </div>
          </template>
        </template>
        <template v-else>
          <p class="speech">“{{ snowmanLine }}”</p>
          <div v-if="lineDone" class="answers">
            <button class="play" @click="carryOn">Through the gate (Space)</button>
          </div>
        </template>
      </div>

      <div v-else-if="stop === 'goose'" class="question">
        <p class="speaker">
          🪿 Goose
          <span v-if="gooseRound < GOOSE_ROUNDS" class="rounds">
            <span v-for="n in GOOSE_ROUNDS" :key="n" :class="{ got: n <= gooseRound }">●</span>
          </span>
        </p>
        <p class="speech">“{{ gooseLine }}”</p>
        <template v-if="gooseRound < GOOSE_ROUNDS && gooseChoices.length">
          <div class="choices">
            <button
              v-for="(a, i) in gooseChoices"
              :key="a.id"
              class="choice"
              :disabled="!gooseListening || gooseWrong.includes(a.id)"
              :aria-label="a.name"
              @click="pickAnimal(a)"
            >
              <span class="pic big">{{ a.picture }}</span>
              <span>{{ i + 1 }}</span>
            </button>
          </div>
          <button class="hear" :disabled="!gooseListening" @click="playGooseSound">
            🔊 Hear it again (R)
          </button>
        </template>
        <div v-else-if="gooseRound >= GOOSE_ROUNDS && lineDone" class="answers">
          <button class="play" @click="carryOn">Follow the goose (Space)</button>
        </div>
      </div>

      <div v-else-if="state !== 'playing'" class="overlay">
        <h2>{{ state === 'won' ? 'Merry Christmas, Lyra! 🎄' : 'A Winter Forest Walk' }}</h2>
        <p v-if="state === 'won' && finishedBy">
          You walked the {{ BRANCH_NAMES[finishedBy] }} and met Father Christmas in
          {{ seconds.toFixed(1) }}s.
        </p>
        <p v-else>Follow the winding, snowy path through the trees to find Father Christmas.</p>
        <div class="end-buttons">
          <button class="play" @click="start">{{ state === 'won' ? 'Walk again' : 'Start Game' }}</button>
          <button v-if="state === 'won'" class="play home" @click="goHome">Go back</button>
        </div>
      </div>
    </div>

    <div class="pad">
      <button
        v-for="d in (['up', 'down'] as const)"
        :key="d"
        :class="['arrow', d]"
        :aria-label="d"
        @pointerdown.prevent="press(d, true)"
        @pointerup="press(d, false)"
        @pointerleave="press(d, false)"
        @pointercancel="press(d, false)"
      >
        {{ { up: '▲', down: '▼' }[d] }}
      </button>
    </div>

    <RouterLink to="/" class="back">← Back</RouterLink>
  </section>
</template>

<style scoped>
.lyra {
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
  left: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 700;
  color: #08060d;
  pointer-events: none;
}

.mute {
  pointer-events: auto;
  font-size: 18px;
  line-height: 1;
  padding: 4px 6px;
  border: none;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.6);
  cursor: pointer;
}

.bar {
  flex: 1;
  height: 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.6);
  overflow: hidden;
}

.fill {
  height: 100%;
  background: #ffb703;
  transition: width 0.2s linear;
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: rgba(0, 0, 0, 0.45);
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
    'up'
    'down';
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

.question {
  /* Placed above the speaker's head every frame (see placeBubble) */
  position: absolute;
  left: 0;
  top: 8px;
  width: min(90%, 420px);
  padding: 14px 18px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.94);
  color: #08060d;
  text-align: center;
  box-shadow: var(--shadow);
}

.question.wide {
  width: min(94%, 560px);
}

.question.wide .answers {
  flex-wrap: nowrap;
}

.question.pointing::after {
  /* The speech bubble's tail, pointing down at the speaker */
  content: '';
  position: absolute;
  left: var(--tail-x, 50%);
  bottom: -14px;
  transform: translateX(-50%);
  border: 8px solid transparent;
  border-top: 14px solid rgba(255, 255, 255, 0.94);
  border-bottom: 0;
}

.question p {
  margin: 0 0 10px;
  font-size: 20px;
  font-weight: 700;
}

.question .speaker {
  margin-bottom: 4px;
  font-size: 16px;
  opacity: 0.7;
}

.question .speech {
  font-size: 17px;
  font-weight: 500;
  line-height: 1.4;
}

.gift {
  font-size: 40px !important;
  margin: 2px 0 10px !important;
  animation: wobble 0.5s ease-in-out infinite alternate;
}

.gift.open {
  font-size: 26px !important;
  font-weight: 800 !important;
  color: #b8860b;
  animation: pop 0.4s cubic-bezier(0.2, 1.6, 0.4, 1) both;
}

@keyframes wobble {
  from { transform: rotate(-8deg); }
  to { transform: rotate(8deg); }
}

@keyframes pop {
  from { transform: scale(0.3); }
  to { transform: scale(1); }
}

.key {
  font-size: 20px;
  filter: drop-shadow(0 0 4px #ffd166);
}

.choices {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-bottom: 8px;
}

.choice {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  min-width: 96px;
  padding: 8px 10px;
  border-radius: 14px;
  border: 2px solid var(--accent-border);
  background: var(--accent-bg);
  color: #08060d;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: transform 0.1s;
}

.choice:hover:not(:disabled) {
  transform: scale(1.06);
}

.choice:disabled {
  opacity: 0.3;
  cursor: default;
}

.choice .pic {
  font-size: 32px;
  line-height: 1.1;
}

.choice .pic.big {
  font-size: 46px;
}

.hear {
  border: none;
  background: none;
  color: var(--accent);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}

.hear:disabled {
  opacity: 0.4;
}

.rounds {
  margin-left: 8px;
  letter-spacing: 2px;
  color: #c9c3d1;
}

.rounds .got {
  color: #ffb703;
}

.play:disabled {
  opacity: 0.5;
  cursor: default;
}

.answers {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}

.answers .play {
  font-size: 17px;
  padding: 10px 20px;
}

.play.no {
  background: #6b6375;
}

.back {
  color: var(--accent);
}
</style>
