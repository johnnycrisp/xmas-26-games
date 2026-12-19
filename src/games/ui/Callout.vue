<script setup lang="ts">
// The big tilted text that pops up at the top of the screen with each voice-over
defineProps<{ callout: { id: number; text: string } | null }>()
</script>

<template>
  <div v-if="callout" :key="callout.id" class="callout">{{ callout.text }}</div>
</template>

<style scoped>
.callout {
  position: absolute;
  top: 44px;
  left: 50%;
  z-index: 2;
  white-space: nowrap;
  font-size: 42px;
  font-weight: 900;
  font-style: italic;
  letter-spacing: 0.5px;
  color: #fff;
  -webkit-text-stroke: 2px #1d3557;
  text-shadow: 0 4px 0 #e63946;
  pointer-events: none;
  animation: callout-pop 0.35s cubic-bezier(0.2, 1.6, 0.4, 1) both;
}

@keyframes callout-pop {
  from {
    transform: translateX(-50%) scale(0.3) rotate(-8deg);
    opacity: 0;
  }
  to {
    transform: translateX(-50%) scale(1) rotate(-3deg);
    opacity: 1;
  }
}

@media (max-width: 600px) {
  .callout {
    font-size: 28px;
  }
}
</style>
