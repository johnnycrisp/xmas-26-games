// Rory's sound effects, made on the fly with the Web Audio API (no audio files needed).
// They play through the shared engine, so the mute button covers them too.
import { audio, noise, tone } from '../audio/engine'

let rideGain: GainNode | null = null
let rideFilter: BiquadFilterNode | null = null

// The constant "shhhh" of the board on the snow (created the first time it's needed)
function ride() {
  const a = audio()
  if (!a) return null
  if (!rideGain) {
    const src = a.ctx.createBufferSource()
    src.buffer = a.noiseBuffer
    src.loop = true
    rideFilter = a.ctx.createBiquadFilter()
    rideFilter.type = 'bandpass'
    rideFilter.frequency.value = 900
    rideFilter.Q.value = 0.7
    rideGain = a.ctx.createGain()
    rideGain.gain.value = 0
    src.connect(rideFilter).connect(rideGain).connect(a.master)
    src.start()
  }
  return { ctx: a.ctx, gain: rideGain, filter: rideFilter! }
}

// Called every frame: louder and brighter when fast or carving, silent in the air
export function setRide(speed: number, carving: number, airborne: boolean) {
  const r = ride()
  if (!r) return
  const t = r.ctx.currentTime
  const level = airborne || speed === 0 ? 0 : 0.05 + Math.min(speed / 40, 1) * 0.12 + carving * 0.1
  r.gain.gain.setTargetAtTime(level, t, 0.08)
  r.filter.frequency.setTargetAtTime(600 + speed * 25 + carving * 900, t, 0.1)
}

export function stopRide() {
  const a = audio()
  if (a && rideGain) rideGain.gain.setTargetAtTime(0, a.ctx.currentTime, 0.1)
}

// ---- The sound effects ----
export const sfx = {
  start() {
    tone('triangle', 523, 523, 0.12, 0.25)
    tone('triangle', 659, 659, 0.12, 0.25, 0.1)
    tone('triangle', 784, 784, 0.25, 0.25, 0.2)
  },
  jump() {
    tone('sine', 300, 700, 0.18, 0.25)
    noise('highpass', 1500, 4000, 0.2, 0.15)
  },
  launch() {
    // Big whoosh off a ramp
    noise('bandpass', 500, 3500, 0.5, 0.35)
    tone('sine', 250, 900, 0.35, 0.2)
  },
  land() {
    noise('lowpass', 900, 120, 0.25, 0.5)
    tone('sine', 120, 60, 0.15, 0.3)
  },
  bonus() {
    // Bright little "ding-ding-ding!"
    ;[880, 1109, 1319, 1760].forEach((f, i) => tone('square', f, f, 0.14, 0.08, i * 0.07))
  },
  squeak() {
    // A marmot whistles as Rory zips past
    tone('sine', 1800, 2600, 0.08, 0.12)
    tone('sine', 2200, 1500, 0.1, 0.1, 0.09)
  },
  marmotBonk() {
    tone('square', 400, 90, 0.35, 0.25)
    tone('sine', 1600, 2400, 0.12, 0.15, 0.05)
    noise('lowpass', 1200, 150, 0.3, 0.4)
  },
  treeThwack() {
    noise('lowpass', 2500, 100, 0.4, 0.6)
    tone('triangle', 160, 50, 0.4, 0.35)
    // Snow falling off the branches
    setTimeout(() => noise('highpass', 3000, 6000, 0.6, 0.12), 150)
  },
}
