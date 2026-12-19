// Farmyard sound effects, made on the fly with the Web Audio API (no audio files).
// They play through the shared engine, so the mute button covers them too.
import { audio, noise, tone } from '../audio/engine'

// A voice-like blip: a buzzy sawtooth through a band-pass "mouth" filter
function voiced(
  from: number,
  to: number,
  start: number,
  dur: number,
  vol: number,
  mouth: number,
  q = 4,
) {
  const a = audio()
  if (!a) return
  const t = a.ctx.currentTime + start
  const osc = a.ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  const filter = a.ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = mouth
  filter.Q.value = q
  const gain = a.ctx.createGain()
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(vol, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
  osc.connect(filter).connect(gain).connect(a.master)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

export const farmSfx = {
  /** "Buk buk bu-KAW!" — `pitch` around 1 varies it per chicken, `vol` for near/far */
  bukaw(pitch = 1, vol = 0.5) {
    const p = pitch * (0.92 + Math.random() * 0.16)
    voiced(520 * p, 430 * p, 0, 0.07, vol, 1300)
    voiced(500 * p, 420 * p, 0.13, 0.07, vol, 1300)
    voiced(560 * p, 460 * p, 0.25, 0.06, vol * 0.9, 1400)
    // The big "KAAAW"
    voiced(720 * p, 980 * p, 0.34, 0.14, vol * 1.1, 1700, 3)
    voiced(980 * p, 640 * p, 0.48, 0.22, vol * 1.1, 1500, 3)
  },
  /** A quiet little "buk-buk" for chickens pottering about */
  cluck(pitch = 1, vol = 0.25) {
    const p = pitch * (0.9 + Math.random() * 0.2)
    voiced(480 * p, 400 * p, 0, 0.06, vol, 1200)
    if (Math.random() < 0.6) voiced(470 * p, 390 * p, 0.11, 0.06, vol, 1200)
  },
  /** Caught! A happy pop and a surprised squawk */
  catch() {
    tone('sine', 500, 1300, 0.12, 0.3)
    tone('triangle', 1320, 1320, 0.1, 0.12, 0.08)
    voiced(900, 1300, 0.05, 0.12, 0.45, 1800, 3)
    voiced(1300, 800, 0.17, 0.2, 0.4, 1600, 3)
    noise('highpass', 3000, 7000, 0.25, 0.08) // a flutter of feathers
  },
  /**
   * A cow's "Mmm-OOOO-oo". Two slightly detuned buzzy voices go through filters
   * shaped like an "oo" mouth; the mouth opens from a closed "mmm", the pitch
   * rises then sags, with a gentle wobble near the end.
   */
  moo(vol = 0.6) {
    const a = audio()
    if (!a) return
    const ctx = a.ctx
    const t = ctx.currentTime
    const dur = 1.7

    const out = ctx.createGain()
    out.gain.setValueAtTime(0, t)
    out.gain.linearRampToValueAtTime(vol, t + 0.18)
    out.gain.setValueAtTime(vol, t + 1.25)
    out.gain.linearRampToValueAtTime(0, t + dur)

    // The mouth: closed ("mmm") → open ("ooo") → closing
    const mouth = ctx.createBiquadFilter()
    mouth.type = 'lowpass'
    mouth.frequency.setValueAtTime(260, t)
    mouth.frequency.linearRampToValueAtTime(1800, t + 0.28)
    mouth.frequency.linearRampToValueAtTime(1300, t + 1.2)
    mouth.frequency.linearRampToValueAtTime(450, t + dur)
    mouth.connect(out).connect(a.master)

    // "oo" vowel formants
    const f1 = ctx.createBiquadFilter()
    f1.type = 'bandpass'
    f1.frequency.value = 360
    f1.Q.value = 3
    const f2 = ctx.createBiquadFilter()
    f2.type = 'bandpass'
    f2.frequency.value = 820
    f2.Q.value = 5
    const f2Gain = ctx.createGain()
    f2Gain.gain.value = 0.45
    const body = ctx.createGain()
    body.gain.value = 2.2
    f1.connect(body).connect(mouth)
    f2.connect(f2Gain).connect(mouth)

    // Gentle wobble that comes in towards the end
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 5.5
    const lfoDepth = ctx.createGain()
    lfoDepth.gain.setValueAtTime(0, t)
    lfoDepth.gain.linearRampToValueAtTime(2.5, t + 1.0)
    lfo.connect(lfoDepth)

    for (const detune of [1, 1.006]) {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      const f = osc.frequency
      f.setValueAtTime(92 * detune, t)
      f.linearRampToValueAtTime(122 * detune, t + 0.3)
      f.linearRampToValueAtTime(110 * detune, t + 1.25)
      f.linearRampToValueAtTime(78 * detune, t + dur)
      lfoDepth.connect(f)
      osc.connect(f1)
      osc.connect(f2)
      osc.start(t)
      osc.stop(t + dur + 0.05)
    }
    lfo.start(t)
    lfo.stop(t + dur + 0.05)
    noise('lowpass', 500, 200, 0.5, 0.06 * vol) // a little breath at the start
  },
  /** "Cock-a-doodle-doooo!" */
  crow(vol = 0.55) {
    voiced(620, 700, 0, 0.12, vol, 1600, 3) // cock
    voiced(520, 500, 0.16, 0.08, vol * 0.8, 1400, 3) // a
    voiced(700, 760, 0.28, 0.12, vol, 1700, 3) // doo
    voiced(660, 640, 0.44, 0.1, vol * 0.9, 1600, 3) // dle
    // The long "doooooo", rising then falling with a quiver
    voiced(760, 940, 0.6, 0.35, vol * 1.1, 1800, 2.5)
    voiced(940, 560, 0.93, 0.55, vol * 1.05, 1600, 2.5)
  },
  /** A pony's whinny, then a snort */
  neigh(vol = 0.45) {
    const a = audio()
    if (!a) return
    const ctx = a.ctx
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(1150, t)
    osc.frequency.exponentialRampToValueAtTime(820, t + 0.35)
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.9)
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 17
    const depth = ctx.createGain()
    depth.gain.value = 110
    lfo.connect(depth).connect(osc.frequency)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1600
    filter.Q.value = 2
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(vol, t + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.95)
    osc.connect(filter).connect(gain).connect(a.master)
    osc.start(t)
    lfo.start(t)
    osc.stop(t + 1)
    lfo.stop(t + 1)
    setTimeout(() => noise('bandpass', 900, 300, 0.25, vol * 0.8), 1000)
  },
  start() {
    tone('triangle', 523, 523, 0.12, 0.25)
    tone('triangle', 659, 659, 0.12, 0.25, 0.1)
    tone('triangle', 784, 784, 0.25, 0.25, 0.2)
  },
  timeUp() {
    tone('triangle', 784, 784, 0.15, 0.25)
    tone('triangle', 659, 659, 0.15, 0.25, 0.15)
    tone('triangle', 523, 523, 0.4, 0.25, 0.3)
  },
}
