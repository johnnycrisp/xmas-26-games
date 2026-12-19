// Bright, bouncy, repetitive chiptune-pop: four-on-the-floor kick, claps, offbeat
// hats, a bouncing octave bass, chord stabs and a catchy lead. Used for Rory's game.
import type { Track } from '../music'

// C – G – Am – F (MIDI notes)
const CHORDS = [
  [60, 64, 67],
  [59, 62, 67],
  [57, 60, 64],
  [57, 60, 65],
]
const BASS = [36, 43, 45, 41]
// Lead riff: for each bar, which 16th step plays which note
const LEAD: Record<number, number>[] = [
  { 0: 72, 3: 76, 6: 79, 8: 76, 10: 79, 12: 84, 14: 79 },
  { 0: 74, 3: 79, 6: 83, 8: 79, 10: 74, 12: 79 },
  { 0: 76, 3: 72, 6: 76, 8: 81, 10: 79, 12: 76, 14: 72 },
  { 0: 77, 3: 76, 6: 74, 8: 72, 10: 74, 12: 76, 14: 79 },
]

export const upbeat: Track = {
  bpm: 132,
  bars: 4,
  volume: 0.3,
  swing: 0,
  cutoff: 9000,
  hiss: 0,
  step(bar, pos, t, kit, step) {
    // Drums
    if (pos % 4 === 0) kit.drum('kick', t)
    if (pos === 4 || pos === 12) kit.drum('clap', t)
    if (pos % 4 === 2) kit.drum('openHat', t, 0.9)
    else kit.drum('hat', t, 0.7)

    // Bouncing octave bass on 8th notes
    if (pos % 2 === 0) {
      const octave = pos % 4 === 2 ? 12 : 0
      kit.note('sawtooth', BASS[bar]! + octave, t, step * 1.6, 0.22, 900)
    }

    // Offbeat chord stabs
    if (pos % 4 === 2) {
      for (const n of CHORDS[bar]!) kit.note('square', n, t, step * 1.4, 0.035, 2600)
    }

    // Lead riff
    const m = LEAD[bar]![pos]
    if (m) kit.note('square', m, t, step * 1.8, 0.07, 4000)
  },
}
