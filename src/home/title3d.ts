import * as THREE from 'three'

/**
 * Chunky 3D text: the words drawn onto a canvas, then stacked in many thin
 * layers one behind another, so it looks carved out of something solid.
 * The front layer is bright; the layers behind are darker, like the sides.
 */
export function makeTitle3D(text: string, { width = 10, depth = 0.5, layers = 16 } = {}) {
  const font = 'bold 150px "Georgia", "Times New Roman", serif'
  const measure = document.createElement('canvas').getContext('2d')!
  measure.font = font
  const pad = 30
  const w = Math.ceil(measure.measureText(text).width) + pad * 2
  const h = 210

  function draw(fill: string | CanvasGradient | ((ctx: CanvasRenderingContext2D) => string | CanvasGradient), outline?: string) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d')!
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = typeof fill === 'function' ? fill(ctx) : fill
    ctx.fillText(text, w / 2, h / 2 + 8)
    if (outline) {
      ctx.lineWidth = 5
      ctx.strokeStyle = outline
      ctx.strokeText(text, w / 2, h / 2 + 8)
    }
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }

  const frontTex = draw((ctx) => {
    const g = ctx.createLinearGradient(0, 30, 0, h - 30)
    g.addColorStop(0, '#ff6b6b')
    g.addColorStop(1, '#c1121f')
    return g
  }, '#ffd23f')
  const sideTex = draw('#7a0c14')

  const height = (width * h) / w
  const geometry = new THREE.PlaneGeometry(width, height)
  const frontMat = new THREE.MeshBasicMaterial({ map: frontTex, transparent: true, alphaTest: 0.4 })
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex, transparent: true, alphaTest: 0.4 })

  const group = new THREE.Group()
  for (let i = 0; i < layers; i++) {
    const front = i === layers - 1
    const mesh = new THREE.Mesh(geometry, front ? frontMat : sideMat)
    mesh.position.z = (i / (layers - 1)) * depth
    group.add(mesh)
  }
  return {
    group,
    dispose() {
      geometry.dispose()
      frontMat.dispose()
      sideMat.dispose()
      frontTex.dispose()
      sideTex.dispose()
    },
  }
}
