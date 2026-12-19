// A jaunty, bouncy Christmas romp for the home page: an oom-pah bass, sleigh
// bells on every beat, a skipping glockenspiel tune and a little swing.
import type { Track } from '../music'

// F – B♭ – C7 – F, then F – Dm – G7 – C7 (MIDI notes)
const CHORDS = [
  [53, 57, 60],
  [58, 62, 65],
  [55, 58, 64],
  [53, 57, 60],
  [53, 57, 60],
  [50, 53, 57],
  [55, 59, 65],
  [55, 58, 64],
]
const BASS = [41, 46, 36, 41, 41, 38, 43, 36]
// Tune: for each bar, which 16th step plays which note (a skipping, sing-song melody)
const TUNE: Record<number, number>[] = [
  { 0: 72, 2: 74, 4: 76, 6: 77, 8: 79, 12: 77 },
  { 0: 74, 4: 77, 6: 74, 8: 70, 12: 74 },
  { 0: 72, 2: 70, 4: 67, 6: 70, 8: 72, 10: 76, 12: 79 },
  { 0: 77, 4: 76, 8: 77 },
  { 0: 81, 2: 79, 4: 77, 6: 79, 8: 81, 12: 77 },
  { 0: 74, 2: 77, 4: 81, 8: 79, 12: 77 },
  { 0: 79, 2: 77, 4: 74, 6: 71, 8: 74, 12: 79 },
  { 0: 76, 4: 72, 8: 74, 10: 76, 12: 79, 14: 76 },
]

export const jaunty: Track = {
  bpm: 148,
  bars: 8,
  volume: 0.28,
  swing: 0.14,
  cutoff: 8000,
  hiss: 0,
  step(bar, pos, t, kit, step) {
    // Oom-pah: bass note on the beat, a short chord on the off-beat
    if (pos === 0 || pos === 8) kit.note('triangle', BASS[bar]!, t, step * 2.5, 0.3, 700)
    if (pos === 4 || pos === 12) {
      for (const n of CHORDS[bar]!) kit.note('square', n, t, step * 1.2, 0.03, 2200)
    }
    // Sleigh bells: a shake on every 8th, a bigger one on the off-beats
    if (pos % 2 === 0) kit.drum(pos % 8 === 4 ? 'openHat' : 'hat', t, pos % 4 === 0 ? 0.9 : 0.6)
    // A soft thump on beats 1 and 3
    if (pos === 0 || pos === 8) kit.drum('kick', t, 0.55)

    // Glockenspiel tune, an octave up, with a bright little echo
    const m = TUNE[bar]![pos]
    if (m) {
      kit.note('sine', m + 12, t, step * 3, 0.12, 6000)
      kit.note('triangle', m, t, step * 2, 0.05, 3000)
    }
  },
}
