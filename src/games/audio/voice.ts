// Voice-over using the browser's built-in text-to-speech (no audio files needed).
// Which voices exist depends on the device, so each character lists the voices it
// would like, best first, and we use the first one that's available.
import { isMuted } from './engine'

export type VoiceOptions = {
  pitch?: number // 1 = normal; lower is deeper
  rate?: number // 1 = normal speed
  /** Voice names to try, best first (e.g. 'Grandpa', 'Daniel'). Falls back to the default voice. */
  voices?: string[]
}

// The game announcer: a lively, clear English voice
const DEFAULT_VOICES = ['Samantha', 'Google US English', 'Karen', 'Microsoft Aria', 'Alex']

let available: SpeechSynthesisVoice[] = []
function loadVoices() {
  available = window.speechSynthesis?.getVoices() ?? []
}
if ('speechSynthesis' in window) {
  loadVoices()
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
}

function findVoice(names: string[]) {
  for (const name of names) {
    // Prefer an English version if a name exists in several languages
    const match =
      available.find((v) => v.name.startsWith(name) && v.lang.startsWith('en')) ??
      available.find((v) => v.name.startsWith(name))
    if (match) return match
  }
  return null
}

let current: SpeechSynthesisUtterance | null = null

/**
 * Speak a line. `then` (optional) runs once the line has finished; it's skipped if
 * another line interrupts this one. With sound off it runs straight away.
 */
export function say(
  text: string,
  { pitch = 1.15, rate = 1.05, voices = [] }: VoiceOptions = {},
  then?: () => void,
) {
  if (isMuted() || !('speechSynthesis' in window)) {
    current = null
    if (then) setTimeout(then, 400)
    return
  }
  if (!available.length) loadVoices()
  const u = new SpeechSynthesisUtterance(text)
  current = u // set first, so the line we're cancelling knows it was interrupted
  window.speechSynthesis.cancel() // don't let lines queue up behind each other
  const voice =
    findVoice(voices) ?? findVoice(DEFAULT_VOICES) ?? available.find((v) => v.lang.startsWith('en')) ?? null
  if (voice) u.voice = voice
  u.pitch = pitch
  u.rate = rate
  u.volume = 1
  if (then) {
    let done = false
    const finish = () => {
      if (done || current !== u) return
      done = true
      then()
    }
    u.onend = finish
    // Some browsers occasionally never fire "end", so don't wait forever
    setTimeout(finish, (text.length * 85) / rate + 1500)
  }
  window.speechSynthesis.speak(u)
}

export function stopVoice() {
  current = null
  window.speechSynthesis?.cancel()
}

// ---- Character voices (shared, so the same character sounds the same everywhere) ----
// macOS has fun character voices like Grandpa, Rocko and Junior; Windows and Chrome
// have their own. If none are found, the default voice is used with the pitch/rate.
export const VOICES = {
  fatherChristmas: {
    voices: ['Grandpa', 'Daniel', 'Google UK English Male', 'Microsoft Ryan', 'Microsoft George', 'Arthur', 'Reed'],
    pitch: 0.85,
    rate: 0.85,
  },
  bear: {
    voices: ['Rocko', 'Ralph', 'Fred', 'Google UK English Male', 'Microsoft Guy', 'Microsoft David', 'Reed'],
    pitch: 0.75,
    rate: 0.9,
  },
  squirrel: {
    voices: ['Junior', 'Flo', 'Sandy', 'Kathy', 'Microsoft Ana', 'Google US English', 'Samantha'],
    pitch: 1.6,
    rate: 1.15,
  },
  snowman: {
    voices: ['Eddy', 'Fred', 'Google UK English Male', 'Microsoft Mark', 'Microsoft David', 'Daniel'],
    pitch: 1.15,
    rate: 0.95,
  },
  goose: {
    voices: ['Grandma', 'Moira', 'Google UK English Female', 'Microsoft Hazel', 'Microsoft Susan', 'Karen'],
    pitch: 1,
    rate: 1,
  },
  sheep: {
    voices: ['Sandy', 'Flo', 'Kathy', 'Google US English', 'Microsoft Zira', 'Samantha'],
    pitch: 1.25,
    rate: 0.95,
  },
  reindeer: {
    voices: ['Reed', 'Eddy', 'Google UK English Male', 'Microsoft Ryan', 'Microsoft Mark', 'Daniel'],
    pitch: 1.05,
    rate: 1,
  },
} satisfies Record<string, VoiceOptions>
