// A tiny step sequencer for looping background tracks. Each track (in ./tracks)
// says what to play on each 16th-note step; this file handles the timing.
import { audio } from './engine'

export type Drum = 'kick' | 'snare' | 'clap' | 'hat' | 'openHat'

export type Kit = {
  /** Play a note. `midi` is a MIDI note number (60 = middle C). */
  note(type: OscillatorType, midi: number, t: number, dur: number, vol: number, cutoff: number): void
  drum(kind: Drum, t: number, vol?: number): void
}

export type Track = {
  bpm: number
  bars: number
  volume: number
  swing: number // 0 = straight, ~0.2 = lazy/swung
  cutoff: number // overall low-pass on the mix (lower = warmer, more lo-fi)
  hiss: number // vinyl hiss level (0 = none)
  /** Called for every 16th-note step. `pos` is 0–15 within the bar. */
  step(bar: number, pos: number, t: number, kit: Kit, stepLength: number): void
}

let current: Track | null = null
let bus: GainNode | null = null
let hiss: AudioBufferSourceNode | null = null
let timer = 0
let nextTime = 0
let stepIndex = 0

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const kit: Kit = {
  note(type, midi, t, dur, vol, cutoff) {
    const a = audio()
    if (!a || !bus) return
    const osc = a.ctx.createOscillator()
    const filter = a.ctx.createBiquadFilter()
    const gain = a.ctx.createGain()
    osc.type = type
    osc.frequency.value = freq(midi)
    filter.type = 'lowpass'
    filter.frequency.value = cutoff
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(vol, t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(filter).connect(gain).connect(bus)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  },
  drum(kind, t, vol = 1) {
    const a = audio()
    if (!a || !bus) return
    const gain = a.ctx.createGain()
    gain.connect(bus)
    if (kind === 'kick') {
      const osc = a.ctx.createOscillator()
      osc.frequency.setValueAtTime(130, t)
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.16)
      gain.gain.setValueAtTime(0.75 * vol, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
      osc.connect(gain)
      osc.start(t)
      osc.stop(t + 0.3)
      return
    }
    const settings = {
      snare: { type: 'bandpass', f: 1800, v: 0.28, d: 0.18 },
      clap: { type: 'bandpass', f: 1200, v: 0.35, d: 0.12 },
      hat: { type: 'highpass', f: 7000, v: 0.06, d: 0.04 },
      openHat: { type: 'highpass', f: 6000, v: 0.09, d: 0.22 },
    }[kind]
    const src = a.ctx.createBufferSource()
    src.buffer = a.noiseBuffer
    const filter = a.ctx.createBiquadFilter()
    filter.type = settings.type as BiquadFilterType
    filter.frequency.value = settings.f
    gain.gain.setValueAtTime(settings.v * vol, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + settings.d)
    src.connect(filter).connect(gain)
    src.start(t, Math.random() * 0.5) // random start so each hit sounds slightly different
    src.stop(t + settings.d + 0.02)
  },
}

// Schedule notes a little ahead of time so the beat stays steady
function schedule() {
  const a = audio()
  if (!a || !current) return
  const stepLength = 60 / current.bpm / 4
  while (nextTime < a.ctx.currentTime + 0.25) {
    const swing = stepIndex % 2 ? stepLength * current.swing : 0
    current.step(Math.floor(stepIndex / 16), stepIndex % 16, nextTime + swing, kit, stepLength)
    nextTime += stepLength
    stepIndex = (stepIndex + 1) % (16 * current.bars)
  }
}

/** Start looping a track. Does nothing if that track is already playing. */
export function playMusic(track: Track) {
  const a = audio()
  if (!a || current === track) return
  stopMusic()
  current = track

  bus = a.ctx.createGain()
  bus.gain.setValueAtTime(0, a.ctx.currentTime)
  bus.gain.linearRampToValueAtTime(track.volume, a.ctx.currentTime + 1.2) // fade in
  const tone = a.ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = track.cutoff
  bus.connect(tone).connect(a.master)

  if (track.hiss > 0) {
    hiss = a.ctx.createBufferSource()
    hiss.buffer = a.noiseBuffer
    hiss.loop = true
    const f = a.ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 5000
    const g = a.ctx.createGain()
    g.gain.value = track.hiss
    hiss.connect(f).connect(g).connect(bus)
    hiss.start()
  }

  stepIndex = 0
  nextTime = a.ctx.currentTime + 0.1
  schedule()
  timer = window.setInterval(schedule, 100)
}

export function stopMusic() {
  const a = audio()
  clearInterval(timer)
  timer = 0
  current = null
  if (a && bus) {
    const oldBus = bus
    const oldHiss = hiss
    oldBus.gain.setTargetAtTime(0, a.ctx.currentTime, 0.2) // fade out
    setTimeout(() => {
      oldHiss?.stop()
      oldBus.disconnect()
    }, 1000)
  }
  bus = null
  hiss = null
}
