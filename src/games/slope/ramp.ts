import * as THREE from 'three'

export const RAMP_WIDTH = 2.8
export const RAMP_LENGTH = 3.2
export const RAMP_HEIGHT = 0.95

// A wedge: low edge at +z (where Rory rides on), high lip at -z
export function makeRampGeometry() {
  const L = RAMP_LENGTH
  const shape = new THREE.Shape()
  shape.moveTo(-L / 2, 0)
  shape.lineTo(L / 2, 0)
  shape.lineTo(L / 2, RAMP_HEIGHT)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, { depth: RAMP_WIDTH, bevelEnabled: false })
  geo.translate(0, 0, -RAMP_WIDTH / 2)
  geo.rotateY(Math.PI / 2)
  return geo
}

// Height of the ramp surface for a rider at `u` along it (+L/2 = entry, -L/2 = lip)
export function rampHeightAt(u: number) {
  return RAMP_HEIGHT * Math.min(Math.max((RAMP_LENGTH / 2 - u) / RAMP_LENGTH, 0), 1)
}
