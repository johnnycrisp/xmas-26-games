// How high a marmot is off the ground at a given time. Shared by the marmot
// model (to animate it) and the scene (to check whether Rory hits it).
// Each marmot sits still for a moment, then does a little hop.
export function hopHeight(time: number, phase: number) {
  return Math.max(0, Math.sin(time * 3.2 + phase)) * 0.9
}
