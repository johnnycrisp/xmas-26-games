// Where everything is in Edie's paddock, plus the helpers for walking around it
// (bumping into things, walking up the coop ramp). The 3D models and the game
// logic both read from here, so they always line up.

export const PADDOCK_RADIUS = 14

export const TREES: [number, number][] = [
  [6.5, -7],
  [-9, 4.5],
]
export const TREE_RADIUS = 0.55 // trunk

export const BUSHES: [number, number, number][] = [
  // x, z, radius
  [8.5, 3.5, 1.0],
  [-3, 9, 0.9],
  [2.5, -10.5, 1.1],
]

// The snowman, inside the ring at the front left
export const SNOWMAN = { x: -8.5, z: 8.5, radius: 1.1, scale: 1.4 }

// The coop: a hen house with a raised deck in front of its door, and a ramp up to the deck.
// It faces +z (towards the camera).
export const COOP = {
  x: -6.5,
  z: -6,
  width: 3.4, // along x
  depth: 2.4, // along z
  height: 2.4, // walls (the roof sits on top)
  deckHeight: 1.1,
  deckDepth: 1.5,
  deckWidth: 2.6,
  rampLength: 3,
  rampWidth: 1.4,
}
const deckBack = COOP.z + COOP.depth / 2
const deckFront = deckBack + COOP.deckDepth
const rampEnd = deckFront + COOP.rampLength

/** How high the ground is at (x, z): 0 on the grass, higher on the coop deck and ramp. */
export function heightAt(x: number, z: number) {
  const dx = Math.abs(x - COOP.x)
  if (dx <= COOP.deckWidth / 2 && z >= deckBack && z <= deckFront) return COOP.deckHeight
  if (dx <= COOP.rampWidth / 2 && z > deckFront && z <= rampEnd) {
    return COOP.deckHeight * (1 - (z - deckFront) / COOP.rampLength)
  }
  return 0
}

export const COOP_DECK = { x: COOP.x, z: (deckBack + deckFront) / 2 }
export const COOP_RAMP = { x: COOP.x, z: (deckFront + rampEnd) / 2 }

type Pos = { x: number; z: number }

/** Push a round thing of radius `r` out of trees, bushes, the coop, and back inside the fence. */
export function pushOut(p: Pos, r: number) {
  for (const [tx, tz] of TREES) pushFromCircle(p, tx, tz, TREE_RADIUS + r)
  for (const [bx, bz, br] of BUSHES) pushFromCircle(p, bx, bz, br + r)
  pushFromCircle(p, SNOWMAN.x, SNOWMAN.z, SNOWMAN.radius + r)

  // The coop's hen house is a box
  const hx = COOP.width / 2 + r
  const hz = COOP.depth / 2 + r
  const dx = p.x - COOP.x
  const dz = p.z - COOP.z
  if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
    const ox = hx - Math.abs(dx)
    const oz = hz - Math.abs(dz)
    if (ox < oz) p.x = COOP.x + Math.sign(dx || 1) * hx
    else p.z = COOP.z + Math.sign(dz || 1) * hz
  }

  // Stay inside the fence
  const d = Math.hypot(p.x, p.z)
  const max = PADDOCK_RADIUS - 0.5 - r
  if (d > max) {
    p.x *= max / d
    p.z *= max / d
  }
}

export function pushFromCircle(p: Pos, cx: number, cz: number, minDist: number) {
  const dx = p.x - cx
  const dz = p.z - cz
  const d = Math.hypot(dx, dz)
  if (d < minDist && d > 0.0001) {
    p.x = cx + (dx / d) * minDist
    p.z = cz + (dz / d) * minDist
  }
}

const MAX_STEP_UP = 0.35 // you can't hop straight up onto the deck: use the ramp

/**
 * Move a round thing from `p` by (dx, dz), sliding along anything in the way.
 * Returns false if it got blocked.
 */
export function move(p: Pos, dx: number, dz: number, r: number) {
  const here = heightAt(p.x, p.z)
  const tryMove = (mx: number, mz: number) => {
    const next = { x: p.x + mx, z: p.z + mz }
    pushOut(next, r)
    if (heightAt(next.x, next.z) - here > MAX_STEP_UP) return false
    p.x = next.x
    p.z = next.z
    return true
  }
  const before = { x: p.x, z: p.z }
  if (!tryMove(dx, dz) && !tryMove(dx, 0)) tryMove(0, dz)
  const moved = Math.hypot(p.x - before.x, p.z - before.z)
  return moved > Math.hypot(dx, dz) * 0.3
}

/** A random open spot on the grass (not in or on anything), away from `avoid`. */
export function randomSpot(avoid?: Pos, minDist = 0) {
  for (let i = 0; i < 50; i++) {
    const a = Math.random() * Math.PI * 2
    const d = Math.sqrt(Math.random()) * (PADDOCK_RADIUS - 2)
    const p = { x: Math.cos(a) * d, z: Math.sin(a) * d }
    const before = { ...p }
    pushOut(p, 0.8)
    const blocked = p.x !== before.x || p.z !== before.z
    if (blocked || heightAt(p.x, p.z) > 0) continue
    if (Math.hypot(p.x - COOP_RAMP.x, p.z - COOP_RAMP.z) < 2.5) continue
    if (avoid && Math.hypot(p.x - avoid.x, p.z - avoid.z) < minDist) continue
    return p
  }
  return { x: 0, z: 4 }
}
