<script setup lang="ts">
import { TresCanvas } from '@tresjs/core'
import { useRouter } from 'vue-router'
import HomeScene from '../home/HomeScene.vue'
import { GAMES } from '../home/games'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { audio, isMuted, setMuted, unlock } from '../games/audio/engine'
import { playMusic } from '../games/audio/music'
import { jaunty } from '../games/audio/tracks/jaunty'

// The home page: a 3D Christmas scene fills the screen. Click a spinning coin to
// play that game. (The links are also here as ordinary links for keyboards and
// screen readers: press Tab to reach them.)
const router = useRouter()

// ---- Jaunty background music ----
// Browsers only allow sound after a click or key press, so it starts on the first
// one (or straight away if sound is already allowed, e.g. coming back from a game).
// It carries on into a game's start screen until Start Game is pressed.
const muted = ref(isMuted())
function startMusic() {
  unlock()
  playMusic(jaunty)
}
function toggleMute() {
  muted.value = !muted.value
  setMuted(muted.value)
  startMusic()
}
onMounted(() => {
  if (audio()) startMusic()
  window.addEventListener('pointerdown', startMusic, { once: true })
  window.addEventListener('keydown', startMusic, { once: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', startMusic)
  window.removeEventListener('keydown', startMusic)
  // The music keeps playing on each game's start screen; the game switches to its
  // own track when you press Start Game
})
</script>

<template>
  <section class="home">
    <div class="scene">
      <TresCanvas clear-color="#10284a" :dpr="[1, 1.5]" power-preference="high-performance">
        <HomeScene :games="GAMES" @open="router.push($event)" />
      </TresCanvas>
    </div>

    <h1 class="visually-hidden">Merry Christmas!</h1>
    <nav class="links" aria-label="Games">
      <RouterLink v-for="g in GAMES" :key="g.to" :to="g.to" class="link">
        {{ g.picture }} {{ g.label }}
      </RouterLink>
    </nav>

    <button class="mute" :aria-label="muted ? 'Sound on' : 'Sound off'" @click.stop="toggleMute">
      {{ muted ? '🔇' : '🔊' }}
    </button>

    <footer class="credit">
      <p class="tip">Click a coin to play!</p>
      <!-- The credit is shown on the bouncing 3D pill; this copy is for screen readers -->
      <p class="visually-hidden">An Uncle Johnny and Auntie Kendall production</p>
    </footer>
  </section>
</template>

<style scoped>
.home {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #10284a;
}

.scene {
  position: absolute;
  inset: 0;
}

.credit {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 10px;
  text-align: center;
  color: #fff;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.6);
  pointer-events: none;
}

.credit p {
  margin: 0;
}

.mute {
  position: absolute;
  top: 12px;
  right: 12px;
  font-size: 22px;
  line-height: 1;
  padding: 6px 8px;
  border: none;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.75);
  cursor: pointer;
}

.credit .tip {
  font-size: 18px;
  font-weight: 700;
}

/* Ordinary links for keyboard users: hidden until tabbed to */
.links {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.link {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.link:focus-visible {
  position: static;
  width: auto;
  height: auto;
  clip-path: none;
  padding: 8px 14px;
  border-radius: 999px;
  background: #ffd23f;
  color: #1d1d1d;
  font-weight: 700;
  text-decoration: none;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
