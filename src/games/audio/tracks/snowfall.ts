// A calm, wintry loop for Lyra's Forest Walk: soft chords, a slow bass, a twinkly
// music-box arpeggio and a little bell melody. No drums and no swing, so it floats.
import type { Track } from '../music'

// Eight bars, one chord each (MIDI notes): Fmaj7, Em7, Dm7, Cmaj7, Fmaj7, G7, Em7, Am7
const CHORDS = [
  [53, 57, 60, 64],
  [52, 55, 59, 62],
  [50, 53, 57, 60],
  [48, 52, 55, 59],
  [53, 57, 60, 64],
  [55, 59, 62, 65],
  [52, 55, 59, 62],
  [57, 60, 64, 67],
]
const BASS = [41, 40, 38, 36, 41, 43, 40, 45]
// Music box: which chord note (0–3) to play on each 8th note, an octave or two up
const ARP = [0, 1, 2, 3, 2, 1, 2, 3]
// Bell melody: for each bar, which 16th step plays which note
const MELODY: Record<number, number>[] = [
  { 0: 76, 8: 72 },
  { 0: 74, 8: 71 },
  { 0: 72, 6: 74, 8: 69 },
  { 0: 71, 8: 67 },
  { 0: 76, 4: 77, 8: 79 },
  { 0: 77, 8: 74 },
  { 0: 76, 8: 71 },
  { 0: 72, 12: 76 },
]

export const snowfall: Track = {
  bpm: 72,
  bars: 8,
  volume: 0.34,
  swing: 0,
  cutoff: 3400,
  hiss: 0.012,
  step(bar, pos, t, kit, step) {
    const chord = CHORDS[bar]!
    // Soft pad: the whole chord, held for the bar
    if (pos === 0) for (const n of chord) kit.note('triangle', n, t, step * 17, 0.055, 800)
    // Slow bass on beats 1 and 3
    if (pos === 0 || pos === 8) kit.note('sine', BASS[bar]!, t, step * 8, 0.28, 350)
    // Music-box arpeggio on every 8th note
    if (pos % 2 === 0) {
      const i = ARP[pos / 2]!
      kit.note('sine', chord[i]! + (i === 3 ? 12 : 24), t, step * 4, 0.05, 5000)
    }
    // Bell melody
    const m = MELODY[bar]![pos]
    if (m) kit.note('sine', m + 12, t, step * 7, 0.085, 4000)
  },
}
