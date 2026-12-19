<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

// The games need a big screen (and a keyboard), so below the lg breakpoint we show
// a friendly message instead. Nothing 3D is loaded or run on small screens.
const WIDE_ENOUGH = '(min-width: 1240px)'
const query = window.matchMedia(WIDE_ENOUGH)
const wide = ref(query.matches)
const update = (e: MediaQueryListEvent) => (wide.value = e.matches)
query.addEventListener('change', update)
onBeforeUnmount(() => query.removeEventListener('change', update))
</script>

<template>
  <RouterView v-if="wide" />
  <main v-else class="too-narrow">
    <p class="icon" aria-hidden="true">🎄</p>
    <h1>Please open me on a wider screen!</h1>
  </main>
</template>

<style scoped>
.too-narrow {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  background: #10284a;
  color: #fff;
  text-align: center;
}

.icon {
  margin: 0;
  font-size: 64px;
  line-height: 1;
}

h1 {
  margin: 0;
  max-width: 14em;
  color: #fff;
  font-size: clamp(24px, 6vw, 40px);
  line-height: 1.2;
}
</style>
