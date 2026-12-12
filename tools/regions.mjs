// Usage: node tools/regions.mjs OUTPUT [all]
// Walk from spawn on the game's surviving trail graph, then inspect the
// rendered world. Quiet mode isolates navigation from changing combat rules.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PNG } from 'pngjs'
import { frame, withGame } from './driver.mjs'
import { createWorld } from '../src/world.js'
import { guidance, lookAhead, routePoint, trail } from '../src/play/path.js'
import { simulate } from '../src/sim.js'
import { direction, distance } from '../src/play/space.js'
import { makeRng, hashString } from '../src/vendor/rng.js'
import { read, press } from './replays/hart.js'

if (!process.argv[2]) throw Error('Pass an output directory')
const out = resolve(process.argv[2])
mkdirSync(out, { recursive: true })
const sample = ['solstice', 'wild-03', 'wild-05']
const all = process.argv[3] === 'all'
const corpus = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
const seeds = all ? corpus : sample
const report = {
  description:
    'WebGL 2. Quiet mode. Simulated directional movement from spawn to each mark. Full-overlap camera checks at fixed game time.',
  captures:
    'Each retained native sheet shows salt, bower, basalt, abyss in reading order. Overviews use row-major seed order and nearest pixels at half scale.',
  returns:
    'Headless stress probes start on sampled dry ground away from the paths. Run for six ticks at a time on the nearest keyboard heading. Stop on finding a path or reaching the goal.',
  departures: 0,
  seeds: [],
  visits: 0,
  ticks: 0,
  pans: 0,
  changed: 0,
  errors: [],
}
const sheets = new Map()
function blit(p, stem, slot, cols, rows, reduction = 1) {
  if (!sheets.has(stem))
    sheets.set(stem, new PNG({ width: (cols * p.width) / reduction, height: (rows * p.height) / reduction }))
  const dest = sheets.get(stem)
  const x0 = ((slot % cols) * p.width) / reduction,
    y0 = (Math.floor(slot / cols) * p.height) / reduction
  if (reduction === 1) PNG.bitblt(p, dest, 0, 0, p.width, p.height, x0, y0)
  else {
    const data = new Uint32Array(p.data.buffer, p.data.byteOffset, p.width * p.height)
    const target = new Uint32Array(dest.data.buffer, dest.data.byteOffset, dest.width * dest.height)
    for (let y = 0; y < p.height; y += reduction)
      for (let x = 0; x < p.width; x += reduction) {
        target[(y0 + y / reduction) * dest.width + x0 + x / reduction] = data[y * p.width + x]
      }
  }
}

function misaligned(a, b, dx, dy) {
  let delta = 0,
    peak = 0
  for (let y = dy; y < a.height; y++)
    for (let x = dx; x < a.width; x++) {
      const i = (y * a.width + x) * 4
      const j = ((y - dy) * a.width + x - dx) * 4
      let magnitude = 0
      for (let k = 0; k < 3; k++) magnitude = Math.max(magnitude, Math.abs(a.data[i + k] - b.data[j + k]))
      if (magnitude) delta++
      peak = Math.max(peak, magnitude)
    }
  return { delta, peak }
}

function departures(w) {
  const s = simulate(w, { quiet: true })
  const random = makeRng(hashString('offroad/' + w.seed))
  const cases = []
  for (const from of [
    'forest',
    'gate',
    'grove',
    'ridge',
    'grotto',
    'spring',
    'citadel',
    'watch0',
    'watch1',
    'watch2',
    'watch3',
  ]) {
    const p = w.places[from],
      key = from.startsWith('watch') ? 'citadel' : 'grove'
    s.jump('forest')
    for (let i = 0; i < 64; i++) {
      const x = p.x + random.int(-153, 153),
        y = p.y + random.int(-113, 113)
      if (!w.canWalk(x, y) || w.sample(x, y).path < 13) continue
      Object.assign(s, { x, y })
      break
    }
    assert(w.sample(s.x, s.y).path >= 13)
    const start = { x: s.x, y: s.y },
      before = s.tick
    let line
    while (distance(s, w.places[key]) > 41 && w.sample(s.x, s.y).path > 4) {
      assert(s.tick - before < 1020, w.seed + ' ' + from + ' return timed out')
      line = guidance(w, s, key, line)
      const q = routePoint(line.points, lookAhead(w, s, line))
      assert(q, w.seed + ' ' + from + ' missing guide')
      const a = (Math.round((direction(s, q) * 4) / Math.PI) * Math.PI) / 4
      for (let j = 0; j < 6; j++) s.step(Math.round(Math.cos(a)), Math.round(Math.sin(a)), true)
    }
    cases.push({ from, start, key, ticks: s.tick - before })
  }
  report.departures += cases.length
  return cases
}

// Reuse the ordinary button replay from the fight test. Advance a fresh
// unplayed copy to the very same time before comparing the two meadows.
async function spring(page) {
  const inputs = Array.from({ length: 1100 }, (_, i) => press(read, i + 1))
  const result = await page.evaluate((inputs) => {
    const g = window.wilds
    g.reset('solstice')
    if (!g.jump('grove') || !g.wake('grove')) throw Error('Cannot enter grove')
    for (const input of inputs) {
      g.act(input)
      if (g.info().phase === 'choice') break
    }
    const { run, options, hp } = g.info()
    if (!run.victories.includes('grove') || !g.pick(options[0])) throw Error('Missing spring reward')
    const tick = g.stats().tick
    g.jump('grove')
    g.quiet(true)
    g.hud(false)
    return { tick, hp, damage: run.damage, parries: run.parries, roots: run.roots }
  }, inputs)
  const restored = await frame(page)
  await page.evaluate((tick) => {
    const g = window.wilds
    g.reset('solstice')
    g.jump('grove')
    g.quiet(true)
    g.hud(false)
    g.move(0, 0, tick)
  }, result.tick)
  const scar = await frame(page)
  const a = PNG.sync.read(scar.png),
    b = PNG.sync.read(restored.png)
  assert.equal(scar.state.tick, restored.state.tick)
  assert.equal(scar.state.camX, restored.state.camX)
  assert.equal(scar.state.camY, restored.state.camY)
  const { delta } = misaligned(a, b, 0, 0)
  assert(delta > 95)
  blit(a, 'meadow', 0, 2, 1)
  blit(b, 'meadow', 1, 2, 1)
  report.meadow = { ...result, changedPixels: delta }
}

await withGame(async ({ page }) => {
  for (const [index, seed] of seeds.entries()) {
    const w = createWorld(seed)
    const records = []
    const retain = sample.includes(seed)
    await page.evaluate((seed) => {
      wilds.reset(seed)
      wilds.quiet(true)
      wilds.hud(false)
    }, seed)
    for (const [slot, e] of w.expeditions.entries()) {
      const points = trail(w, w.spawn, e.key)
      assert(points.length > 1)
      const progress = await page.evaluate(
        ({ points, slot }) => {
          const g = window.wilds
          if (slot > 0) g.pan(0, -1)
          if (!g.jump('forest')) throw Error('Cannot return to spawn')
          const start = g.stats().tick
          // Keep to the ordinary 1.43 px step and let the actual simulation
          // perform its collision test. No coordinate assignments or warps.
          for (const p of points) {
            for (let i = 0; i < 35; i++) {
              const s = g.stats(),
                x = (p.x - s.x) / 1.43,
                y = (p.y - s.y) / (1.43 * 0.78)
              if (Math.hypot(x, y) < 0.01) break
              if (i === 34) throw Error('Blocked at ' + s.seed + ' ' + s.x + ',' + s.y)
              g.move(x, y)
            }
          }
          g.render()
          const end = g.stats()
          return { moves: end.tick - start, x: end.x, y: end.y, occluded: end.occluded, lights: end.lights }
        },
        { points, slot }
      )
      assert(Math.hypot(progress.x - e.x, progress.y - e.y) < 0.02)
      const raw = PNG.sync.read((await frame(page)).png)
      const dx = PNG.sync.read((await frame(page, { pan: [1, 0] })).png)
      const dy = PNG.sync.read((await frame(page, { pan: [-1, 1] })).png)
      const offsets = [misaligned(raw, dx, 1, 0), misaligned(raw, dy, 0, 1)]
      if (retain) blit(raw, seed, slot, 2, 2)
      if (all) blit(raw, e.kind, index, 4, 8, 2)
      if (offsets.some((p) => p.delta) || progress.occluded) {
        report.errors.push({ seed, kind: e.kind, offsets, occluded: progress.occluded })
      }
      report.visits++
      report.ticks += progress.moves
      report.changed += offsets[0].delta + offsets[1].delta
      report.pans += 2
      records.push({ kind: e.kind, site: e.key, from: e.start, bypass: e.bypass, ...progress, offsets })
    }
    report.seeds.push({ seed, cause: w.era.cause, records, returns: departures(w) })
    console.log(seed, w.era.cause, records.map((v) => v.moves).join('/'), 'steps')
  }
  await spring(page)
})
for (const [stem, p] of sheets) writeFileSync(join(out, stem + '.png'), PNG.sync.write(p))
writeFileSync(join(out, 'regions.json'), JSON.stringify(report, null, 2) + '\n')
console.log(
  'Visits',
  report.visits,
  'steps',
  report.ticks,
  'aligned pans',
  report.pans,
  'changed pixels',
  report.changed
)
assert.deepEqual(report.errors, [])
