// Stock Pixelcore API only. This is a repeatable camera and depth probe, not the playable game.
import {
  createApp, setFrame, rampFrom, registerPalette, buildPalette, hash2, zToByte,
  materialId, materialCount, bakeScene, bakeOcclusion, keyLight, OCC_CAST,
  paintSurface, formPlane, formRound, formFlat, patternOf, shapeRect, shapeEllipse,
} from './engine/pixelcore.js'

const W = 480, H = 288, w = W * 2, h = H * 2
setFrame(W, H)
const jade = rampFrom([0x0b202e, 0x17504c, 0x508d48, 0xc7de68], 26)
const lime = rampFrom([0x171f38, 0x456474, 0xa4ae92, 0xffebc4], 22)
const clay = rampFrom([0x311c36, 0x844f4b, 0xd7965a, 0xffdf84], 18)
const tide = rampFrom([0x0f1533, 0x14546c, 0x38b8a6, 0xbafae1], 19)
const flame = rampFrom([0x4d1643, 0xde393c, 0xff9d62, 0xfffacb], 16)
const shade = rampFrom([0x081427, 0x292c42, 0x455564, 0x87b3a6], 19)
const leaf = rampFrom([0x0d2b37, 0x1a7561, 0x73ba50, 0xf4f587], 23)
const palette = buildPalette({ ramps: [jade, lime, clay, tide, flame, shade, leaf] })
registerPalette('grove', palette)

const river = y => 442 + Math.round(24 * Math.sin((y - 289) / 39) + 11 * Math.cos(y / 25))
const path = x => {
  const dx = x - 442
  const bend = Math.sign(dx) * Math.max(0, Math.abs(dx) - 83)
  return 289 - Math.round(.25 * bend + 8 * Math.sin(bend / 37))
}
const depth = y => .50 - .20 * y / h
const deckLift = x => Math.min(10, Math.max(0, 83 - Math.abs(x - 442)))
const camera = { x: 240, y: 120 }
let baked, surfaces = 0, trees = 0, stress = false, probe = null, sorted = false, lights = true

function terrain({ layers: { field: p }, seed }) {
  const u = (i, j) => hash2(i, j, seed)
  p.brush({ z: .56, ny: -.65, occ: 0 })
  p.rect(0, 0, w, h, jade[13])
  for (let i = 0; i < 2600; i++) {
    p.ellipse(Math.floor(w * u(2, i)), Math.floor(h * u(3, i)),
      3 + Math.round(18 * u(4, i)), 2 + Math.round(6 * u(5, i)), jade[10 + (i % 7)])
  }
  for (let x = 0; x < w; x += 2) p.ellipse(x, path(x) - deckLift(x), 15, 10 + Math.floor(5 * u(60, x)), clay[11])
  for (let y = 0; y < h; y++) {
    const x = river(y), width = 32 + Math.round(8 * Math.sin(y * .115))
    p.brush({ z: .55, mat: null, ny: -.5 })
    p.rect(x - width - 7, y, 2 * width + 14, 1, jade[16])
    p.rect(x - width - 4, y, 2 * width + 8, 1, clay[5])
    p.brush({ z: .54, mat: { gloss: .3 }, ny: -.8 })
    p.rect(x - width, y, 2 * width, 1, tide[9])
    // A shallow shelf on the outside of each bend and a darker current.
    const bend = Math.round(Math.sin(y / 21) * 6)
    p.rect(x - width + 6, y, 2 * width - 13, 1, tide[8])
    p.rect(x + bend - width + 14, y, 2 * width - 26, 1, tide[6])
    const deep = Math.round(6 + 5 * Math.sin(y / 15) + 4 * Math.sin(y / 9))
    if (deep > 2) p.rect(x + bend - deep, y, 2 * deep, 1, tide[4])
    if (u(55, y) < .22) p.rect(x - 17 + Math.floor(u(50, y) * 32), y, 4 + y % 13, 1, tide[12])
  }
  const surface = (...args) => { surfaces++; paintSurface(p, ...args) }
  const stone = (body, occ = 0) => ({ ramp: lime, body, occ,
    pattern: patternOf('courses', { cell: [16, 6], seed }), wear: .18, seed })
  surface(shapeRect(364, 289, 156, 12), formFlat(), stone(10), { z: .52 })
  surface(shapeRect(364, 264, 156, 26), formPlane({ pitch: 52 }), stone(14), { z: .51 })
  for (const y of [265, 291]) {
    for (let x = 364; x < 520; x += 13) {
      if (u(x, y) > .19) surface(shapeRect(x, y - 7, 12, 9), formFlat(), stone(13), { z: depth(y + 10) })
    }
  }
  for (const x of [552, 628]) {
    surface(shapeRect(x, 148, 27, 93), formFlat(), stone(12, OCC_CAST), { z: depth(241) })
    for (const [y, width] of [[147, 35], [154, 31], [224, 31], [230, 35]]) {
      surface(shapeRect(x - (width - 27) / 2, y, width, 8), formFlat(), stone(16), { z: .39 })
    }
  }
  // Flat lintel at one precise contact row. The controlled probe crosses this row.
  p.brush({ z: depth(241), mat: null, nx: 0, ny: 0, occ: OCC_CAST })
  p.rect(550, 133, 108, 14, lime[11])
  p.rect(545, 130, 118, 4, lime[16])
  for (let i = 0; i < 7; i++) {
    const y = 129 - Math.round(18 * Math.sin(Math.PI * i / 6))
    surface(shapeRect(553 + 14 * i, y, 15, 132 - y), formFlat(), stone(12), { z: depth(241) })
  }
  p.brush({ z: .38, occ: 0, emis: 126 })
  p.disc(604, 128, 4, flame[14])
  for (let i = 0; i < 330; i++) {
    const x = Math.floor(w * u(i, 9)), y = Math.floor(h * u(i, 10))
    if (Math.abs(y - path(x) - 34) < 76 || Math.abs(x - river(y)) < 44 ||
        (x > 521 && x < 683 && y > 106 && y < 292)) continue
    trees++
    const z = depth(y), size = 14 + Math.floor(u(i, 11) * 15)
    surface(shapeRect(x - 5, y - size * 2, 10, size * 2),
      formRound({ of: 'cylinder', box: [x - 5, y - size * 2, 10, size * 2] }),
      { ramp: clay, body: 5, occ: OCC_CAST }, { z })
    for (let j = 0; j < 18; j++) {
      const a = u(i, 25 + j) * Math.PI * 2
      const r = 6 + Math.floor(size * u(i, j + 44) * .47)
      const cx = x + Math.round(Math.cos(a) * size * u(i, j + 77))
      const cy = y - size * 2 + Math.round(Math.sin(a) * size * .72 * u(i, j + 94))
      surface(shapeEllipse(cx, cy, r, .8 * r),
        formRound({ of: 'sphere', box: [cx - r, cy - .8 * r, r * 2, r * 1.6] }),
        { ramp: leaf, body: 8 + j % 6, occ: OCC_CAST, light: { transl: .22 } }, { z: z - .014 })
    }
  }
  bakeOcclusion(p, { reach: 4 })
}

function pose(t) {
  const x = Math.round(480 - 214 * Math.cos(t * Math.PI / 5))
  const y = path(x)
  return { x, y, screenY: y - deckLift(x) }
}

function follow(t) {
  const { x, screenY } = pose(t)
  camera.x = x - W / 2
  camera.y = screenY - 177
}

const scene = {
  camera,
  enter(app) {
    baked = bakeScene({ seed: app.seed, view: [W, H], size: [w, h],
      layers: [{ name: 'field', z: .42, parallax: 1 }],
      stages: [{ name: 'grove', paint: terrain }] })
    app.renderer.setEnvironment({
      palette: 'grove', ambient: { near: [.21, .27, .34], far: [.34, .41, .46] },
      ...keyLight({ azimuth: 135, elevation: 51, color: [1, .91, .7], intensity: 1.35 }),
      grade: { dither: 0, ditherFar: 0 }, lights: { arrive: 0, breath: 0 },
    })
    app.renderer.preloadPalette('grove')
    app.setLayers(baked, { keep: ['field'] })
    follow(0)
  },
  update(dt, app) { follow(app.sceneTick / 60) },
  time: follow,
  set(options) {
    if ('probe' in options) probe = options.probe
    if ('sorted' in options) sorted = options.sorted
    if ('stress' in options) stress = options.stress
    if ('lights' in options) lights = options.lights
  },
  render(r) {
    const { x, y, screenY: foot } = pose(r.time), b = r.batch
    const step = Math.round(2 * Math.sin(r.time * 17))
    b.style({ z: depth(y), shade: 'round' })
    b.rect(x - 3, foot - 4 - step, 2, 5, shade[3])
    b.rect(x + 1, foot - 4 + step, 2, 5, shade[3])
    b.tri(x, foot - 16, x - 6, foot - 3, x + 6, foot - 3, flame[8])
    b.circle(x, foot - 14, 4, flame[11])
    b.style({ emis: 135 })
    b.circle(x + 7, foot - 8, 1.5, flame[14])
    b.style({ z: .53, emis: 0, shade: 'flat' })
    for (let i = 0; i < 80; i++) {
      const v = (i * 19 + Math.round(r.time * 20)) % h
      b.rect(river(v) + i * 17 % 40 - 20, v, 4 + i % 5, 1, tide[14])
    }
    if (lights) {
      r.addLight({ kind: 'point', x: 604, y: 128, color: [1, .52, .18], radius: 62, intensity: 1.2 })
      r.addLight({ kind: 'point', x: x + 7, y: foot - 8, color: [1, .5, .19], radius: 37, intensity: 1.7 })
    }
    if (stress) {
      for (let i = 0; i < 2000; i++) {
        b.rect(camera.x + i * 59 % W, camera.y + i * 83 % H, 3, 1, jade[15])
      }
      for (let i = 0; i < 10; i++) {
        const spot = camera.x + 38 + i * 44
        r.addLight({ kind: 'point', x: spot, y: path(spot) - deckLift(spot),
          radius: 30, color: [.2, .8, .5], intensity: .4 })
      }
    }
    if (probe != null) {
      // Compare stock baked-beam ordering with resubmitting the overlapping
      // primitives in contact order, holding the same camera, light and bytes.
      const marks = [[probe, 600, 135, 9, 10, flame[6]]]
      if (sorted) {
        marks.unshift([241, 550, 133, 108, 14, lime[11]])
        marks.sort((a, b) => a[0] - b[0])
      }
      for (const [row, ...rect] of marks) {
        b.style({ z: depth(row) })
        b.rect(...rect)
      }
    }
  },
}
const app = await createApp({
  canvas: document.querySelector('canvas'), width: W, height: H, seed: 821,
  initial: 'grove', scenes: { grove: scene }, rendererOptions: { subpixel: false },
})
app.start()

// Upload all three texture planes for a resident page, then restore the original data.
const patch = [384, 256, 128, 128]
const p = baked.buffers.field
const pages = [p.albedo, p.aux, p.mat].map(array => {
  const stride = array.length / (w * h)
  const saved = Array.from({ length: 128 }, (_, i) => {
    const start = ((i + patch[1]) * w + patch[0]) * stride
    return array.slice(start, start + 128 * stride)
  })
  return { array, saved, stride }
})
window.trial = {
  describe() {
    return {
      w, h, W, H, trees, surfaces, colors: palette.length, materials: materialCount(),
      bytes: pages.reduce((sum, p) => sum + p.array.byteLength, 0),
      contactRows: new Set(Array.from({ length: h }, (_, y) => zToByte(depth(y)))).size,
      beam: { row: 241, z: p.zAt(604, 141) },
    }
  },
  swap(restore) {
    if (restore) {
      for (const { array, saved, stride } of pages) {
        saved.forEach((row, i) => array.set(row, ((patch[1] + i) * w + patch[0]) * stride))
      }
    } else {
      p.brush({ z: .54, occ: 0, emis: 0, mat: 0, ao: 0, ztest: false })
      p.rect(...patch, tide[8])
    }
    app.renderer.updateLayerRect('field', ...patch)
  },
  depthByte(y) { return zToByte(depth(y)) },
  limits() {
    const result = {}
    try { buildPalette({ ramps: [Array.from({ length: 257 }, (_, i) => i)] }) }
    catch (e) { result.palette = e.message }
    try { for (let i = 0; i < 50; i++) materialId({ gloss: (i % 16) / 16, transl: Math.floor(i / 16) / 16 }) }
    catch (e) { result.material = e.message }
    return result
  },
}
