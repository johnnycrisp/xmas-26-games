// Winter forest sounds for Lyra's game, made with the Web Audio API (no audio files).
// They play through the shared engine, so the mute button covers them too.
import { audio, noise, tone } from '../audio/engine'

let wind: { src: AudioBufferSourceNode; gain: GainNode; timer: number } | null = null

/** Start a soft, gusting winter wind that plays under the music */
export function startWind() {
  const a = audio()
  if (!a || wind) return
  const src = a.ctx.createBufferSource()
  src.buffer = a.noiseBuffer
  src.loop = true
  const filter = a.ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 500
  filter.Q.value = 0.8
  const gain = a.ctx.createGain()
  gain.gain.value = 0
  src.connect(filter).connect(gain).connect(a.master)
  src.start()
  // Every couple of seconds, drift to a new gust strength and pitch
  const gust = () => {
    const t = a.ctx.currentTime
    gain.gain.setTargetAtTime(0.03 + Math.random() * 0.05, t, 1.2)
    filter.frequency.setTargetAtTime(300 + Math.random() * 600, t, 1.5)
  }
  gust()
  wind = { src, gain, timer: window.setInterval(gust, 2500) }
}

export function stopWind() {
  const a = audio()
  if (!a || !wind) return
  clearInterval(wind.timer)
  wind.gain.gain.setTargetAtTime(0, a.ctx.currentTime, 0.3)
  const src = wind.src
  setTimeout(() => src.stop(), 1500)
  wind = null
}

export const forestSfx = {
  /** One crunchy footstep in the snow */
  step() {
    noise('lowpass', 1400 + Math.random() * 500, 300, 0.11, 0.12)
  },
  /** Sleigh-bell jingle (for riding the reindeer) */
  jingle() {
    for (let i = 0; i < 3; i++) {
      const f = 2600 + Math.random() * 900
      tone('triangle', f, f * 0.98, 0.18, 0.05, i * 0.035)
    }
  },
  /** The bear hands over a present: a little rising "ta-da" */
  present() {
    ;[523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.2, 0.18, i * 0.09))
  },
  /** Opening the present to find the cardigan: twinkly sparkle */
  sparkle() {
    ;[1319, 1568, 1760, 2093, 2637].forEach((f, i) => tone('sine', f, f, 0.35, 0.12, i * 0.06))
    noise('highpass', 5000, 9000, 0.6, 0.05)
  },
  /** Snuggling into the cardigan: a soft woolly swish and a warm, happy chime */
  cosy() {
    noise('lowpass', 600, 1800, 0.35, 0.1)
    ;[523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, 0.5, 0.1, 0.15 + i * 0.1))
  },
  /** Sleigh bells and a chime for meeting Father Christmas */
  santa() {
    for (let i = 0; i < 8; i++) {
      const f = 2400 + Math.random() * 1200
      tone('triangle', f, f * 0.98, 0.2, 0.05, i * 0.08)
    }
    ;[784, 988, 1175].forEach((f, i) => tone('sine', f, f, 0.5, 0.12, 0.3 + i * 0.12))
  },
  /** The goose: "Honk!" */
  honk() {
    tone('sawtooth', 520, 430, 0.18, 0.12)
    tone('square', 260, 215, 0.18, 0.05)
  },
  /** A right answer: bright two-note chime */
  right() {
    ;[880, 1319].forEach((f, i) => tone('sine', f, f, 0.3, 0.16, i * 0.1))
  },
  /** A wrong answer: a soft, friendly "boop-boop" (not a harsh buzzer) */
  wrong() {
    tone('triangle', 330, 300, 0.14, 0.15)
    tone('triangle', 260, 240, 0.2, 0.15, 0.16)
  },
}
