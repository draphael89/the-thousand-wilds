// Browser checks of whole journeys and the one-row lamp discontinuity.
// Usage: node tools/journeys.mjs OUTPUT
import { withGame, frame, decode } from './driver.mjs'
import { createWorld, SIZE } from '../src/world.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import assert from 'node:assert/strict'

const out = resolve(process.argv[2] || 'dist/evidence')
mkdirSync(join(out, 'journeys'), { recursive: true })
const seeds = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
const report = { motion: 'Held simulation tick 0. Native RGB. No discarded border.', seeds: [], pans: [] }
await withGame(async ({ page }) => {
  for (const seed of seeds) {
    const w = createWorld(seed),
      { gate, grotto, ridge, citadel } = w.places
    const stem = join(out, 'journeys', seed)
    const save = async (name, options = {}) => {
      const { state, png } = await frame(page, options)
      writeFileSync(stem + '-' + name + '.png', png)
      return state
    }
    const form = w.chunk(Math.floor(gate.x / SIZE), Math.floor(gate.y / SIZE)).find((o) => o.id === 'gate').form
    const stop = w.journey.stops[2]
    await save('landmark', { seed, place: stop })
    await page.evaluate(({ x, y }) => {
      wilds.tour(true)
      while (wilds.stats().tour && Math.hypot(wilds.stats().x - x, wilds.stats().y - y) > 3) wilds.tick()
      if (!wilds.stats().tour) throw Error('Fork is off the main route')
    }, w.journey.decision)
    await save('decision')
    await save('entrance', { place: 'entrance' })
    await page.evaluate((seed) => {
      wilds.reset(seed)
      wilds.tour(true)
    }, seed)
    // Step every tick. Render samples along each road, including arrival.
    const walk = await page.evaluate(() => {
      const g = wilds
      while (g.stats().tour && g.stats().tick < 1600) {
        g.tick(1)
        if (g.stats().tick % 90 === 0) g.render()
      }
      return g.stats()
    })
    assert(!walk.tour && Math.hypot(walk.x - grotto.x, walk.y - grotto.y) < 0.01, seed + ' road stopped')
    await save('grotto')
    const result = await page.evaluate((seed) => {
      const g = wilds
      g.reset(seed)
      g.encounter()
      let vista,
        cross = 0,
        ledge = 0,
        hatched = 0
      while (g.stats().guide && g.stats().tick < 1650) {
        g.tick(1)
        const s = g.stats()
        if (s.crossing && !cross) {
          cross = s.tick
          g.render()
        }
        if (s.ledge && !ledge) {
          ledge = s.tick
          g.render()
        }
        if (s.ledge && s.tick === ledge + 44) {
          g.render()
          vista = document.querySelector('#world').toDataURL()
        }
        if (s.friend && !hatched) {
          hatched = s.tick
          g.render()
        }
      }
      g.render()
      const s = g.stats()
      return {
        vista,
        cross,
        ledge,
        hatched,
        tick: s.tick,
        complete: !!(s.friend && !s.guide && !s.ledge && !s.missed),
      }
    }, seed)
    assert(
      result.complete && result.cross < result.ledge && result.ledge < result.hatched,
      seed + ' lost companion'
    )
    writeFileSync(stem + '-vista.png', decode(result.vista))
    delete result.vista
    const summit = await page.evaluate(() => {
      const g = wilds
      for (let i = 0; i < 345 && !g.stats().ledge; i++) g.move(0, -1)
      for (let i = 0; i < 330 && g.stats().ledge; i++) g.move(g.stats().direction, 0)
      g.render()
      return g.stats()
    })
    assert(summit.friend && Math.hypot(summit.x - citadel.x, summit.y - citadel.y) < 0.01, seed + ' failed summit')
    await save('citadel')
    const flight = await page.evaluate(() => {
      const g = wilds,
        destination = g.stats().refuge
      if (!g.fly()) throw Error('Missing flight from the citadel')
      g.render()
      const first = g.stats()
      if (!g.fly()) throw Error('Missing flight back to the citadel')
      return { destination, x: first.x, y: first.y }
    })
    assert.equal(flight.x, w.places[flight.destination].x)
    assert.equal(flight.y, w.places[flight.destination].y)
    report.seeds.push({
      seed,
      form,
      history: w.era.cause,
      stops: w.journey.stops,
      landmark: stop,
      decision: w.journey.decision,
      trails: w.trails.length,
      bridges: w.bridges.length,
      places: Object.keys(w.places).length,
      latitudeOffset: grotto.y - ridge.y,
      walkTicks: walk.tick,
      encounter: result,
      arrived: citadel,
      flight,
    })
  }
  // gl.readPixels has a bottom-left origin. After a +1 camera Y move the
  // matching row in the second buffer has a +1 buffer index.
  for (const seed of ['solstice', 'wild-03', 'wild-05', 'wild-09', 'wild-30']) {
    report.pans.push(
      await page.evaluate((seed) => {
        const g = wilds
        g.reset(seed)
        g.jump('grotto')
        g.pan(30, 4)
        g.render()
        const gl = document.querySelector('#world').getContext('webgl2')
        const W = gl.drawingBufferWidth,
          H = gl.drawingBufferHeight,
          stride = W * 4
        let a = new Uint8Array(H * stride),
          b = new Uint8Array(H * stride)
        const grab = (u) => gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, u)
        grab(a)
        const log = []
        for (let j = 0; j < 60; j++) {
          g.pan(0, 1)
          g.render()
          grab(b)
          let changed = 0,
            max = 0,
            over10 = 0
          for (let i = 0; i < a.length - stride; i += 4) {
            const d = Math.max(
              Math.abs(a[i] - b[i + stride]),
              Math.abs(a[i + 1] - b[i + 1 + stride]),
              Math.abs(a[i + 2] - b[i + 2 + stride])
            )
            if (d) changed++
            max = Math.max(max, d)
            if (d > 10) over10++
          }
          log.push({ changed, max, over10 })
          ;[a, b] = [b, a]
        }
        return { seed, origin: [30, 4], step: [0, 1], pixelsPerStep: W * (H - 1), log, glError: gl.getError() }
      }, seed)
    )
  }
})
writeFileSync(join(out, 'journeys.json'), JSON.stringify(report, null, 2))
const drift = report.pans.flatMap((p) => p.log.filter((k) => k.changed).map((k) => ({ seed: p.seed, ...k })))
console.log({
  worlds: report.seeds.length,
  panCount: report.pans.length * 60,
  drift: drift.length,
  examples: drift.slice(0, 4),
})
assert(!drift.length && report.pans.every((p) => !p.glError), 'See journeys.json for lighting drift')
