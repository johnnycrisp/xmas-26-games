// "Big screen" mode for the games: once you press Start Game, the board stretches
// to fill the browser window (with a little gap and rounded corners) instead of
// using the browser's real full screen, so there's no "Press Esc to exit" message.
import { onBeforeUnmount, ref, watch } from 'vue'

export function useExpandedBoard() {
  const expanded = ref(false)
  // Stop the page behind from scrolling while the game fills the window
  watch(expanded, (on) => {
    document.documentElement.style.overflow = on ? 'hidden' : ''
  })
  onBeforeUnmount(() => {
    document.documentElement.style.overflow = ''
  })
  return {
    expanded,
    expand: () => (expanded.value = true),
  }
}
