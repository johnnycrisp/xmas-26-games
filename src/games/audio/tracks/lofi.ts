// Chilled, repetitive lo-fi: soft chords, bass, a lazy swung beat, a little bell
// melody and vinyl hiss. Used for Lyra's Forest Walk.
import type { Track } from '../music'

// Four bars, one chord each (MIDI notes): Fmaj7, Em7, Dm7, Cmaj7
const CHORDS = [
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [50, 53, 57, 60],
  [48, 52, 55, 59],
]
const BASS = [41, 40, 38, 36]
// Bell melody: for each bar, which 16th step plays which note
const MELODY: Record<number, number>[] = [
  { 0: 76, 6: 72, 10: 74 },
  { 0: 74, 6: 71, 10: 67 },
  { 0: 72, 4: 74, 8: 69, 12: 72 },
  { 0: 71, 8: 67, 14: 72 },
]

export const lofi: Track = {
  bpm: 76,
  bars: 4,
  volume: 0.32,
  swing: 0.18,
  cutoff: 2800,
  hiss: 0.03,
  step(bar, pos, t, kit, step) {
    if (pos === 0) for (const n of CHORDS[bar]!) kit.note('triangle', n, t, step * 17, 0.07, 900)
    if (pos === 0 || pos === 8 || pos === 11) kit.note('sine', BASS[bar]!, t, step * 3, 0.35, 400)
    const m = MELODY[bar]![pos]
    if (m) kit.note('sine', m, t, step * 5, 0.12, 3000)

    if (pos === 0 || pos === 7 || pos === 10) kit.drum('kick', t)
    if (pos === 4 || pos === 12) kit.drum('snare', t, 0.9)
    if (pos % 2 === 0) kit.drum('hat', t, 0.8)
  },
}
