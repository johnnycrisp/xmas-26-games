// Voice-over callouts: say a phrase out loud and show it big at the top of the
// screen, plus optional random cheers every so often. Shared by the games.
import { onBeforeUnmount, ref } from 'vue'
import { say, stopVoice, type VoiceOptions } from '../audio/voice'

/** `voice`: who shouts the callouts (the default announcer voice if left out) */
export function useCallouts(voice: VoiceOptions = {}) {
  const callout = ref<{ id: number; text: string } | null>(null)
  let id = 0
  let hideTimer = 0
  let cheerTimer = 0

  /** Say `text` and show it for `hold` ms. `then` runs once it's been said. */
  function shout(text: string, hold = 1600, then?: () => void) {
    say(text, voice, then)
    callout.value = { id: ++id, text }
    clearTimeout(hideTimer)
    hideTimer = window.setTimeout(() => (callout.value = null), hold)
  }

  /**
   * Every `gap` seconds (random in the range), shout one of `cheers` while `active()` is true.
   * `cheers` can be a function, to change the list as the game goes on.
   */
  function startCheers(cheers: string[] | (() => string[]), gap: [number, number], active: () => boolean) {
    clearTimeout(cheerTimer)
    const wait = (gap[0] + Math.random() * (gap[1] - gap[0])) * 1000
    cheerTimer = window.setTimeout(() => {
      if (!active()) return
      const list = typeof cheers === 'function' ? cheers() : cheers
      if (!callout.value) shout(list[Math.floor(Math.random() * list.length)]!)
      startCheers(cheers, gap, active)
    }, wait)
  }

  function stopCheers() {
    clearTimeout(cheerTimer)
  }

  onBeforeUnmount(() => {
    stopVoice()
    clearTimeout(hideTimer)
    clearTimeout(cheerTimer)
  })

  return { callout, shout, startCheers, stopCheers }
}
