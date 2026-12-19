import * as THREE from 'three'

// ---- Settings: tweak these to change the forest ----
export const PATH_WIDTH = 4 // how wide the path looks
export const TREE_DENSITY = 0.042 // trees per square unit of forest
export const RIVER_WIDTH = 7

// The route: one trunk from the start to the fork, then two branches. Each is a
// winding path made of straight "legs" with sharp bends between them, and every
// character waits just round a bend, so the trees hide them until you get close.
// A leg is [turn in degrees (+ = left), length]. Walking forward is roughly -z.
type Leg = [turn: number, length: number]

const TRUNK_LEGS: Leg[] = [
  [0, 20],
  [45, 18], // round the 1st bend: the reindeer
  [-50, 16],
  [50, 26], // round the 3rd bend: the bear, a little way down this stretch
  [-45, 16],
  [40, 16],
  [-55, 14], // round the last bend: the signpost at the fork
]
const PALACE_LEGS: Leg[] = [
  [45, 14],
  [-40, 46], // round a bend: the winter palace (with the snowman) straddles this leg
  [55, 18], // out of the back gate and round a bend: the chilly squirrel
  [-55, 18], // round another bend: Father Christmas
]
const RIVER_LEGS: Leg[] = [
  [-45, 14],
  [45, 42], // round a bend: the goose, then the river crosses this leg
  [-45, 18], // round a bend: the shivering sheep
  [50, 18], // round another bend: Father Christmas
]
// Where along its leg the palace / river sit
const PALACE_ALONG = 17
const RIVER_ALONG = 17
// How far past a bend each character waits
const AFTER_BEND = 7
const BEAR_FURTHER = 6 // the bear waits a bit further on than the others

type Winding = { points: [number, number][]; corners: [number, number][]; endHeading: number }

/** Turn a list of legs into curve points. Each leg gets a midpoint so it stays straight. */
function winding(start: [number, number], heading: number, legs: Leg[]): Winding {
  const points: [number, number][] = [start]
  const corners: [number, number][] = [start]
  let [x, z] = start
  let h = heading
  for (const [turn, len] of legs) {
    h += (turn * Math.PI) / 180
    const dx = -Math.sin(h)
    const dz = -Math.cos(h)
    points.push([x + (dx * len) / 2, z + (dz * len) / 2])
    x += dx * len
    z += dz * len
    points.push([x, z])
    corners.push([x, z])
  }
  return { points, corners, endHeading: h }
}

const trunkWind = winding([0, 6], 0, TRUNK_LEGS)
const forkAt = trunkWind.corners[trunkWind.corners.length - 1]!
const palaceWind = winding(forkAt, trunkWind.endHeading, PALACE_LEGS)
const riverWind = winding(forkAt, trunkWind.endHeading, RIVER_LEGS)

// A point `along` units down leg `i` of a winding path
function alongLeg(w: Winding, i: number, along: number): [number, number] {
  const [ax, az] = w.corners[i]!
  const [bx, bz] = w.corners[i + 1]!
  const len = Math.hypot(bx - ax, bz - az)
  return [ax + ((bx - ax) * along) / len, az + ((bz - az) * along) / len]
}

const palaceSpot = alongLeg(palaceWind, 1, PALACE_ALONG)
const riverCross = alongLeg(riverWind, 1, RIVER_ALONG)

// The river flows across the river path at riverCross, square to it, with a few wiggles
function makeRiverPoints(): [number, number][] {
  const [ax, az] = riverWind.corners[1]!
  const [bx, bz] = riverWind.corners[2]!
  const len = Math.hypot(bx - ax, bz - az)
  // Pointing across the path (to Lyra's right), and along it
  const ox = -(bz - az) / len
  const oz = (bx - ax) / len
  const fx = (bx - ax) / len
  const fz = (bz - az) / len
  const [cx, cz] = riverCross
  return [
    [-7, 0],
    [0, 0],
    [12, -3],
    [24, 2],
    [38, -4],
    [56, 3],
  ].map(([across, wiggle]) => [cx + ox * across! + fx * wiggle!, cz + oz * across! + fz * wiggle!])
}

export const PALACE_CENTER = new THREE.Vector3(palaceSpot[0], 0, palaceSpot[1])
export const PALACE_HALF = 7 // the palace courtyard is 14 x 14

export type Branch = 'palace' | 'river'
export type StopId = 'reindeer' | 'bear' | 'fork' | 'snowman' | 'goose' | 'chilly' | 'santa'

/** Where on screen the speech bubble should point: the head of whoever Lyra is talking to */
export type BubbleAnchor = { focus: StopId | null; x: number; y: number; visible: boolean }

function curve(points: [number, number][]) {
  return new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)))
}

export const trunk = curve(trunkWind.points)
export const branchCurves: Record<Branch, THREE.CatmullRomCurve3> = {
  palace: curve(palaceWind.points),
  river: curve(riverWind.points),
}
export const riverCurve = curve(makeRiverPoints())

export const trunkLength = trunk.getLength()
export const branchLength: Record<Branch, number> = {
  palace: branchCurves.palace.getLength(),
  river: branchCurves.river.getLength(),
}
export const routeLength = (b: Branch) => trunkLength + branchLength[b]

// Lyra starts a little way in and finishes a little before the very end
export const S_START = 1
export const sEnd = (b: Branch) => routeLength(b) - 1

// Point on the route `s` units from the start
export function pointAt(s: number, branch: Branch | null, target = new THREE.Vector3()) {
  if (s <= trunkLength || !branch) return trunk.getPointAt(clamp01(s / trunkLength), target)
  return branchCurves[branch].getPointAt(clamp01((s - trunkLength) / branchLength[branch]), target)
}

// Which way you face when walking forward at `s`
export function headingAt(s: number, branch: Branch | null) {
  const t =
    s <= trunkLength || !branch
      ? trunk.getTangentAt(clamp01(s / trunkLength))
      : branchCurves[branch].getTangentAt(clamp01((s - trunkLength) / branchLength[branch]))
  return Math.atan2(-t.x, -t.z)
}

// A point beside the route: `side` > 0 is to Lyra's right
export function besideRoute(s: number, branch: Branch | null, side: number) {
  const p = pointAt(s, branch)
  const h = headingAt(s, branch)
  return new THREE.Vector3(p.x + Math.cos(h) * side, 0, p.z - Math.sin(h) * side)
}

// How far along the route (from the start) a path passes closest to (x, z)
function sNear(b: Branch | null, [x, z]: [number, number]) {
  const c = b ? branchCurves[b] : trunk
  const offset = b ? trunkLength : 0
  const pts = c.getSpacedPoints(800)
  let best = 0
  let bestD = Infinity
  pts.forEach((p, i) => {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < bestD) {
      bestD = d
      best = i
    }
  })
  return offset + (best / 800) * c.getLength()
}
const afterBend = (b: Branch | null, w: Winding, corner: number) => sNear(b, w.corners[corner]!) + AFTER_BEND
const BRANCH_WINDS: Record<Branch, Winding> = { palace: palaceWind, river: riverWind }

// Where things happen along the route (distances from the start)
export const S_REINDEER = afterBend(null, trunkWind, 1)
export const S_BEAR = afterBend(null, trunkWind, 3) + BEAR_FURTHER

export const S_FORK_STOP = trunkLength - 3 // stop just before the sign
export const S_SNOWMAN = sNear('palace', palaceSpot) - 1.5
export const S_RIVER = sNear('river', riverCross) // middle of the river
export const S_GOOSE = S_RIVER - RIVER_WIDTH / 2 - 2.5 // on the near bank
// A chilly animal who'd love the bear's cardigan: a squirrel by the palace, a sheep by the river
export const sChilly = (b: Branch) => afterBend(b, BRANCH_WINDS[b], 2)
export const sSanta = (b: Branch) => afterBend(b, BRANCH_WINDS[b], 3) // Father Christmas, round the last bend

function clamp01(v: number) {
  return Math.min(Math.max(v, 0), 1)
}

// ---- Placement helpers ----
const allPathSamples = [
  ...trunk.getSpacedPoints(200),
  ...branchCurves.palace.getSpacedPoints(200),
  ...branchCurves.river.getSpacedPoints(200),
]
const riverSamples = riverCurve.getSpacedPoints(200)

function minDist(samples: THREE.Vector3[], x: number, z: number) {
  let best = Infinity
  for (const p of samples) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < best) best = d
  }
  return Math.sqrt(best)
}

// A seeded random number generator so the forest looks the same every time
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

// Where each character stands: beside the path, a little past where Lyra stops.
// `side` > 0 is to Lyra's right. Each is on the outside of its bend, where it's easiest to see.
export const CHARACTER_SPOTS = {
  reindeer: { s: () => S_REINDEER, branch: null, ahead: 0, side: 1.8 },
  bear: { s: () => S_BEAR, branch: null, ahead: 2.5, side: -2.6 },
  goose: { s: () => S_GOOSE, branch: 'river', ahead: 1.5, side: 2 },
  squirrel: { s: () => sChilly('palace'), branch: 'palace', ahead: 2.2, side: 2.2 },
  sheep: { s: () => sChilly('river'), branch: 'river', ahead: 2.4, side: -2.4 },
  santaPalace: { s: () => sSanta('palace'), branch: 'palace', ahead: 2.5, side: -2.6 },
  santaRiver: { s: () => sSanta('river'), branch: 'river', ahead: 2.5, side: 2.6 },
} satisfies Record<string, { s: () => number; branch: Branch | null; ahead: number; side: number }>
export type CharacterSpot = keyof typeof CHARACTER_SPOTS

/** Where a character stands, and which way they face (back towards Lyra, angled at the path) */
export function characterSpot(id: CharacterSpot) {
  const c = CHARACTER_SPOTS[id]
  const s = c.s()
  const position = besideRoute(s + c.ahead, c.branch, c.side)
  // Turn to face Lyra a little, towards whichever side of the path they're on
  const heading = headingAt(s, c.branch) + (c.side > 0 ? -0.4 : 0.4)
  return { position, heading }
}
const CLEARING_RADIUS = 3.2
const characterSpots = () => (Object.keys(CHARACTER_SPOTS) as CharacterSpot[]).map((id) => characterSpot(id).position)

// The signpost stands where the two branches split, facing Lyra as she arrives
const splitDir = () =>
  branchCurves.palace.getTangentAt(0.02).add(branchCurves.river.getTangentAt(0.02)).normalize()
export const SIGN_POS = pointAt(trunkLength, null).addScaledVector(splitDir(), 5.5)
export const SIGN_HEADING = Math.atan2(-splitDir().x, -splitDir().z)
const SIGN_CLEARING = 7 // no trees this close to the signpost

// Trees near the palace are frosted white
export const isSnowy = (x: number, z: number) => Math.hypot(x - PALACE_CENTER.x, z - PALACE_CENTER.z) < 26

export type Tree = { x: number; z: number; scale: number }

export function makeTrees(): Tree[] {
  const rand = seeded(42)
  // Fill a box around all the paths, with a margin of forest on every side
  const box = new THREE.Box3().setFromPoints([...allPathSamples, ...riverSamples]).expandByScalar(28)
  const w = box.max.x - box.min.x
  const d = box.max.z - box.min.z
  const count = Math.round(w * d * TREE_DENSITY)
  const trees: Tree[] = []
  // A little clearing round every character, so no tree hides them
  const clearings = characterSpots().map((p) => [p.x, p.z] as const)
  const clear = (x: number, z: number) =>
    minDist(allPathSamples, x, z) >= PATH_WIDTH / 2 + 1.5 &&
    minDist(riverSamples, x, z) >= RIVER_WIDTH / 2 + 1 &&
    Math.hypot(x - PALACE_CENTER.x, z - PALACE_CENTER.z) >= PALACE_HALF * 1.42 + 3 &&
    clearings.every(([cx, cz]) => (x - cx) ** 2 + (z - cz) ** 2 >= CLEARING_RADIUS ** 2) &&
    !trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 3)

  // A thick screen of big trees on the inside of every bend, so you can't see
  // round the corner until you get there
  for (const w of [trunkWind, palaceWind, riverWind]) {
    for (let i = 1; i < w.corners.length - 1; i++) {
      const [px, pz] = w.corners[i - 1]!
      const [cx, cz] = w.corners[i]!
      const [nx, nz] = w.corners[i + 1]!
      const inX = (cx - px) / Math.hypot(cx - px, cz - pz)
      const inZ = (cz - pz) / Math.hypot(cx - px, cz - pz)
      const outX = (nx - cx) / Math.hypot(nx - cx, nz - cz)
      const outZ = (nz - cz) / Math.hypot(nx - cx, nz - cz)
      // Points from the corner into the inside of the turn
      const len = Math.hypot(outX - inX, outZ - inZ) || 1
      const ix = (outX - inX) / len
      const iz = (outZ - inZ) / len
      for (const dist of [4.5, 6.5, 8.5, 11]) {
        for (const spread of [-2.2, 0, 2.2]) {
          // Spread sideways (across the bisector) to make a wall, not a line
          const x = cx + ix * dist - iz * spread
          const z = cz + iz * dist + ix * spread
          if (clear(x, z)) trees.push({ x, z, scale: 1.2 + rand() * 0.4 })
        }
      }
    }
  }

  let attempts = 0
  while (trees.length < count && attempts < count * 30) {
    attempts++
    const x = box.min.x + rand() * w
    const z = box.min.z + rand() * d
    if (!clear(x, z)) continue
    // Keep a wide clearing round the fork and its signpost, so the signs are easy to read
    if ((x - forkAt[0]) ** 2 + (z - forkAt[1]) ** 2 < 36) continue
    if ((x - SIGN_POS.x) ** 2 + (z - SIGN_POS.z) ** 2 < SIGN_CLEARING ** 2) continue
    trees.push({ x, z, scale: 0.8 + rand() * 0.7 })
  }
  return trees
}

/** The area the forest covers, for sizing the ground */
export function forestBounds() {
  return new THREE.Box3().setFromPoints([...allPathSamples, ...riverSamples]).expandByScalar(40)
}

// Low-poly trees drawn as two instanced meshes (one draw call each)
export function makeTreeMeshes(trees: Tree[]) {
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 5)
  trunkGeo.translate(0, 0.8, 0)
  const leafGeo = new THREE.ConeGeometry(1.4, 3.4, 6)
  leafGeo.translate(0, 3.0, 0)

  // A white cap of snow on top of every tree
  const capGeo = new THREE.ConeGeometry(0.95, 1.5, 6)
  capGeo.translate(0, 4.05, 0)
  const caps = new THREE.InstancedMesh(
    capGeo,
    new THREE.MeshLambertMaterial({ color: '#f7fbff', flatShading: true }),
    trees.length,
  )

  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshLambertMaterial({ color: '#7a4f2a', flatShading: true }),
    trees.length,
  )
  const leaves = new THREE.InstancedMesh(
    leafGeo,
    new THREE.MeshLambertMaterial({ flatShading: true }),
    trees.length,
  )

  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  const color = new THREE.Color()
  // Snow-dusted greens (a touch of frost on every tree)
  const greens = ['#3d7f4a', '#4a8d56', '#336f40', '#5a9a63']
  const snowy = ['#dcebf2', '#c9dfe8', '#e8f3f7', '#b9d3dc']
  trees.forEach((t, i) => {
    q.setFromAxisAngle(up, (i * 1.7) % (Math.PI * 2))
    m.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.scale, t.scale, t.scale))
    trunks.setMatrixAt(i, m)
    leaves.setMatrixAt(i, m)
    caps.setMatrixAt(i, m)
    const palette = isSnowy(t.x, t.z) ? snowy : greens
    leaves.setColorAt(i, color.set(palette[i % palette.length]!))
  })
  return { trunks, leaves, caps }
}

// A flat ribbon following a curve
export function makeRibbon(c: THREE.Curve<THREE.Vector3>, width: number, y: number, color: string) {
  const pts = c.getSpacedPoints(Math.ceil(c.getLength()))
  const positions: number[] = []
  const indices: number[] = []
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!
    const next = pts[Math.min(i + 1, pts.length - 1)]!
    const prev = pts[Math.max(i - 1, 0)]!
    const dx = next.x - prev.x
    const dz = next.z - prev.z
    const len = Math.hypot(dx, dz) || 1
    const nx = (-dz / len) * (width / 2)
    const nz = (dx / len) * (width / 2)
    positions.push(p.x - nx, y, p.z - nz, p.x + nx, y, p.z + nz)
    if (i > 0) {
      const a = (i - 1) * 2
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }))
}

// Sparkles floating just above the river
export function makeRiverSparkles(count = 220) {
  const rand = seeded(7)
  const positions: number[] = []
  for (let i = 0; i < count; i++) {
    const p = riverCurve.getPointAt(rand())
    positions.push(
      p.x + (rand() - 0.5) * RIVER_WIDTH,
      0.15 + rand() * 0.5,
      p.z + (rand() - 0.5) * RIVER_WIDTH,
    )
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: '#ffffff', size: 0.22, transparent: true, opacity: 0.9 }),
  )
}

// Text drawn onto a canvas, for the signpost boards. The text shrinks if needed so
// there's always a margin all round it (long names used to run off the ends).
export function makeTextTexture(text: string, bg: string, fg: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 224
  const PADDING = 64 // clear space at each end
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = fg
  let size = 84
  do {
    ctx.font = `bold ${size}px system-ui, sans-serif`
    size -= 2
  } while (ctx.measureText(text).width > canvas.width - PADDING * 2 && size > 20)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
