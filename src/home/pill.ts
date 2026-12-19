import * as THREE from 'three'

/** A chunky 3D pill (a rounded-end bar), centred on the origin, front face at +z */
export function makePillGeometry(width: number, height: number, depth: number) {
  const r = height / 2
  const half = width / 2 - r
  const shape = new THREE.Shape()
  shape.moveTo(-half, -r)
  shape.lineTo(half, -r)
  shape.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false)
  shape.lineTo(-half, r)
  shape.absarc(-half, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false)
  const bevel = Math.min(0.12, depth * 0.3)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 24,
  })
  geo.translate(0, 0, -(depth - bevel * 2) / 2) // centre it front-to-back
  return geo
}

/** Text drawn on a transparent canvas, for laying on the front of a pill */
export function makeLabel(text: string, { colour = '#c1121f', heightPx = 120, font = 'bold 84px system-ui, sans-serif' } = {}) {
  const measure = document.createElement('canvas').getContext('2d')!
  measure.font = font
  const c = document.createElement('canvas')
  c.width = Math.ceil(measure.measureText(text).width) + 40
  c.height = heightPx
  const ctx = c.getContext('2d')!
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = colour
  ctx.fillText(text, c.width / 2, c.height / 2 + 4)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return { texture: tex, aspect: c.width / c.height }
}
