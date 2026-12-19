// Animals for the goose's sound-matching game. Each one has a picture (emoji) and
// a noise, spoken out loud ("Moooo!") so it's easy to recognise.
import { say, type VoiceOptions } from '../audio/voice'

export type Animal = { id: string; name: string; picture: string; sound: () => void }

// A clear, friendly voice for the animal noises (each animal tweaks pitch and speed)
const NOISE_VOICES = ['Samantha', 'Karen', 'Google US English', 'Microsoft Aria', 'Daniel']

function animal(id: string, name: string, picture: string, noise: string, pitch: number, rate: number): Animal {
  const voice: VoiceOptions = { voices: NOISE_VOICES, pitch, rate }
  return { id, name, picture, sound: () => say(noise, voice) }
}

export const ANIMALS: Animal[] = [
  animal('cow', 'Cow', '🐄', 'Moooooo!', 0.5, 0.6),
  animal('sheep', 'Sheep', '🐑', 'Baaa! Baaa!', 1.3, 0.8),
  animal('dog', 'Dog', '🐶', 'Woof! Woof!', 0.8, 1),
  animal('cat', 'Cat', '🐱', 'Meeow!', 1.5, 0.8),
  animal('pig', 'Pig', '🐷', 'Oink! Oink!', 1, 1.1),
  animal('duck', 'Duck', '🦆', 'Quack! Quack!', 1.2, 1.1),
  animal('rooster', 'Rooster', '🐓', 'Cock-a-doodle-doo!', 1.4, 1),
  animal('owl', 'Owl', '🦉', 'Twit twoo!', 0.9, 0.7),
  animal('horse', 'Horse', '🐴', 'Neigh!', 1.3, 0.9),
]

/** Pick `count` animals at random, in a random order */
export function pickAnimals(count: number, from = ANIMALS): Animal[] {
  return [...from].sort(() => Math.random() - 0.5).slice(0, count)
}
