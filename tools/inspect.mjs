// Usage: node tools/inspect.mjs OUTPUT [quick|corpus|perf|video|all]
import { mkdirSync, writeFileSync } from 'node:fs'
import { cpus, totalmem, platform, release, homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { PNG } from 'pngjs'
import { withGame, frame, decode } from './driver.mjs'
import { createWorld } from '../src/world.js'

const out = resolve(process.argv[2] || join(homedir(), 'Scratch/codex/wilds-genesis/inspect'))
const mode = process.argv[3] || 'quick'
if (!['quick', 'corpus', 'perf', 'video', 'all'].includes(mode)) throw Error('Unknown capture mode ' + mode)
const seeds = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
const start = { seed: seeds[0], view: 'final', gallery: '' }
const destination = createWorld(start.seed).places.grotto
const arrived = (s) => !s.tour && Math.hypot(s.x - destination.x, s.y - destination.y) < 0.01
const write = (file, data) => writeFileSync(join(out, file), data)
const json = (name, data) => write(name + '.json', JSON.stringify(data, null, 2) + '\n')

// Labels are outside each capture. A sheet always displays the full native frame.
async function sheet(page, file, items, cols) {
  const src = await page.evaluate(
    async ({ items, cols }) => {
      const c = document.createElement('canvas')
      c.width = cols * 488 + 8
      c.height = Math.ceil(items.length / cols) * 320 + 8
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#0c1822'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.fillStyle = '#f7e2b6'
      ctx.font = '14px monospace'
      for (const [i, { name, src }] of items.entries()) {
        const x = (i % cols) * 488 + 8,
          y = Math.floor(i / cols) * 320 + 8
        const image = new Image()
        image.src = 'data:image/png;base64,' + src
        await image.decode()
        ctx.drawImage(image, x, y)
        ctx.fillText(name, x + 4, y + 307)
      }
      return c.toDataURL()
    },
    { items: items.map(({ name, png }) => ({ name, src: png.toString('base64') })), cols }
  )
  write(file + '.png', decode(src))
}

// Quantiles help choose inspection candidates. They do not rank artistic quality.
function quantiles(samples, fractions) {
  const sorted = [...samples].sort((a, b) => a - b)
  return fractions.map((p) => +sorted[Math.ceil(p * sorted.length) - 1].toFixed(3))
}
function values(png) {
  const { data } = PNG.sync.read(png),
    luma = []
  for (let i = 0; i < data.length; i += 4) {
    luma.push(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2])
  }
  const [p10, median, p90] = quantiles(luma, [0.1, 0.5, 0.9])
  return { p10, median, p90, range: +(p90 - p10).toFixed(2) }
}

async function corpus(page, save) {
  mkdirSync(join(out, 'seeds'), { recursive: true })
  const data = [],
    images = []
  for (const seed of seeds) {
    const { png, state } = await save('seeds/' + seed, { ...start, seed })
    if (state.occluded) throw Error(seed + ' hides ' + state.occluded + ' traveller pixels at spawn')
    data.push({ seed, ...values(png), state })
    images.push({ name: seed, png })
  }
  json('corpus', data)
  for (const i of [0, 16]) await sheet(page, 'seeds-' + (i / 16 + 1), images.slice(i, i + 16), 4)
  const groups = {
    diagnostics: [
      'final',
      'albedo',
      'normal',
      'material',
      'depth',
      'occlusion',
      'emissive',
      'light',
      'ecology',
      'chunks',
    ].map((view) => [view, { view }]),
    regions: ['forest', 'gate', 'ridge', 'grotto', 'shrine', 'spring'].map((place) => [place, { place }]),
    gallery: [
      'tree',
      'gate',
      'rock',
      'bridge',
      'shrine',
      'palette',
      'vault',
      'cascade',
      'mouth',
      'cliff',
      'watch',
      'flower',
      'citadel',
      'house',
      'ancient',
      'fern',
    ].map((gallery) => [gallery, { gallery }]),
    histories: [
      ['solstice', 'breach'],
      ['solstice', 'entrance'],
      ['wild-03', 'village'],
      ['wild-03', 'orchard'],
      ['wild-05', 'aqueduct'],
      ['wild-05', 'spillway'],
      ['solstice', 'grove'],
      ['solstice', 'citadel'],
    ].map(([seed, place]) => [seed + '-' + place, { seed, place }]),
    trees: seeds.slice(0, 6).map((seed) => [seed, { seed, gallery: 'tree' }]),
    passage: [30, 82, 165, 259, 330, 460, 620, 765, 926, 1080, 1180, 1252].map((tick) => [
      'tick-' + tick,
      { tour: true, tick },
    ]),
    lighting: [0, 0.25, 0.5, 0.75, 1].map((day) => ['day-' + day, { day }]),
  }
  for (const [name, group] of Object.entries(groups)) {
    const items = []
    for (const [label, options] of group) {
      const { png } = await save(name + '-' + label, { ...start, ...options })
      items.push({ name: label, png })
    }
    await sheet(page, name, items, group.length > 6 ? 2 : 3)
  }
  // Exercise actual CSS presentation at three viewport sizes, not resampled PNGs.
  await frame(page, start)
  for (const [width, height] of [
    [480, 288],
    [1280, 800],
    [1536, 960],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => wilds.render())
    await page.screenshot({ path: join(out, 'viewport-' + width + 'x' + height + '.png') })
  }
  await page.setViewportSize({ width: 960, height: 576 })
}

function compare(a, b) {
  const dx = b.state.camX - a.state.camX,
    dy = b.state.camY - a.state.camY
  if (![dx, dy].every(Number.isInteger)) throw Error('Expected an integer grid camera')
  const { width, height, data } = PNG.sync.read(a.png),
    other = PNG.sync.read(b.png).data
  let samples = 0,
    changed = 0,
    max = 0,
    over10 = 0
  for (let y = Math.max(0, dy); y < height + Math.min(0, dy); y++) {
    for (let x = Math.max(0, dx); x < width + Math.min(0, dx); x++) {
      const i = 4 * (width * y + x),
        j = i - 4 * (width * dy + dx)
      let d = 0
      for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(data[i + c] - other[j + c]))
      samples++
      if (d) changed++
      if (d > 10) over10++
      max = Math.max(max, d)
    }
  }
  return { dx, dy, samples, changed, over10, max }
}

async function perf({ open, page, errors }) {
  const pans = {}
  for (const view of ['albedo', 'light', 'final']) {
    pans[view] = []
    for (const place of ['forest', 'ridge', 'grotto', 'shrine']) {
      const a = await frame(page, { ...start, place, view })
      let prev = [0, 0]
      for (const [x, y] of [
        [1, 0],
        [17, 11],
        [193, 71],
        [-113, -109],
        [0, 0],
      ]) {
        const b = await frame(page, { pan: [x - prev[0], y - prev[1]] })
        const diff = compare(a, b)
        if (diff.dx !== x || diff.dy !== y) throw Error('Camera did not reach requested offset')
        pans[view].push({ place, ...diff })
        prev = [x, y]
      }
    }
  }
  const repeat = compare(await frame(page, start), await frame(page, start))
  await open()
  const report = await page.evaluate(async () => {
    const g = window.wilds,
      gl = document.querySelector('#world').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
    const samples = [],
      intervals = [],
      submits = []
    const raf = () => new Promise(requestAnimationFrame)
    const record = () => samples.push({ ...g.stats(), heap: performance.memory?.usedJSHeapSize })
    g.reset('solstice')
    g.tour(true)
    for (let i = 0; i < 15; i++) {
      await raf()
      g.render()
    }
    record()
    let last = await raf()
    for (let i = 1; i <= 1500; i++) {
      const t = performance.now()
      g.tick(1)
      g.render()
      submits.push(performance.now() - t)
      const now = await raf()
      intervals.push(now - last)
      last = now
      if (!(i % 60)) record()
      if (!g.stats().tour) break
    }
    record()
    return { gpu, browser: navigator.userAgent, samples, intervals, submits, glError: gl.getError() }
  })
  const dist = (times) => {
    const [p50, p95, p99, max] = quantiles(times, [0.5, 0.95, 0.99, 1])
    const mean = times.reduce((a, b) => a + b, 0) / times.length
    return {
      frames: times.length,
      mean: +mean.toFixed(3),
      p50,
      p95,
      p99,
      max,
      over20: times.filter((x) => x > 20).length,
    }
  }
  const { intervals, submits, ...device } = report
  await open('')
  const stats = () => page.evaluate(() => wilds.stats())
  const before = await stats()
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction((x) => wilds.stats().x > x + 5, before.x)
  await page.keyboard.up('ArrowRight')
  const after = await stats()
  const raf = dist(intervals)
  const result = {
    cpu: cpus()[0].model,
    os: platform() + ' ' + release(),
    ram: totalmem(),
    viewport: [960, 576],
    native: [480, 288],
    ...device,
    rafMs: raf,
    cpuSubmitMs: dist(submits),
    fps: +(1000 / raf.mean).toFixed(2),
    pans,
    repeat,
    keyboard: { before, after },
    errors,
  }
  json('perf', result)
  const drift = Object.values(pans)
    .flat()
    .filter((p) => !p.samples || p.changed)
  console.log({ raf, fps: result.fps, drift, repeat })
  if (report.glError || repeat.changed || !arrived(report.samples.at(-1)) || drift.length)
    throw Error('Traversal or camera test failed. See perf.json')
}

async function video(page) {
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      '30',
      '-vcodec',
      'png',
      '-i',
      'pipe:0',
      '-vf',
      'scale=iw*2:ih*2:flags=neighbor',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '12',
      '-threads',
      '4',
      '-movflags',
      '+faststart',
      join(out, 'tour.mp4'),
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] }
  )
  await once(ff, 'spawn')
  const done = once(ff, 'close')
  let streamError
  ff.stdin.on('error', (e) => {
    streamError = e
  })
  const trace = []
  let frames = 0,
    last
  try {
    for (; frames < 660; frames++) {
      const { png, state } = await frame(page, frames ? { tick: 2 } : { ...start, tour: true })
      if (streamError) throw streamError
      if (!state.tour && last == null) last = frames
      if (frames % 30 === 0 || last === frames) trace.push({ frame: frames, ...state })
      if (!ff.stdin.write(png)) await once(ff.stdin, 'drain')
      if (last != null && frames >= last + 18) break
    }
  } finally {
    ff.stdin.end()
    const [code] = await done
    if (code) throw Error('ffmpeg exited with code ' + code)
  }
  json('tour', { fps: 30, seed: start.seed, frames: frames + 1, trace })
  if (!last || !arrived(trace.at(-1))) throw Error('Tour failed to reach its destination')
}

mkdirSync(out, { recursive: true })
await withGame(async (ctx) => {
  const save = async (name, options) => {
    const result = await frame(ctx.page, options)
    write(name + '.png', result.png)
    return result
  }
  if (['quick', 'corpus', 'all'].includes(mode)) {
    await save('final', start)
    await save('2x', { ...start, scale: 2 })
  }
  if (['corpus', 'all'].includes(mode)) await corpus(ctx.page, save)
  if (['perf', 'all'].includes(mode)) await perf(ctx)
  if (['video', 'all'].includes(mode)) {
    if (mode === 'all') await ctx.open()
    await video(ctx.page)
  }
  console.log('Saved', mode, 'in', out)
})
