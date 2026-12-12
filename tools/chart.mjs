// node tools/chart.mjs OUTPUT [all|SEED]
// Isolate the same painter used in the menu. The late-game states below are
// illustrative fixtures, not claims about the outcome of a gameplay replay.
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { withGame, decode } from './driver.mjs'

if (!process.argv[2]) throw Error('Pass a chart output directory')
const out = resolve(process.argv[2])
mkdirSync(out, { recursive: true })
const sample = ['solstice', 'wild-03', 'wild-05']
const many = process.argv[3] === 'all'
const seeds = many
  ? ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
  : process.argv[3]
    ? [process.argv[3]]
    : sample
const sheets = new Map()
const report = {
  method:
    'Playwright Chromium, independent Brush shown via putImageData. The first state starts at spawn. Partial and ready fixtures supply victory, location and visit state without replaying the duels.',
  scale: 'Each atlas tile is native 480 by 288. Read across four columns in the order of the seeds below.',
  timings:
    'Browser CPU milliseconds in chart() only, excluding world creation, putImageData, presentation and PNG encoding. Reused Brush and stationary player for the warm animation measurements.',
  hitTargets: 0,
  hiddenWatches: 0,
  guideChecks: 0,
  returns: 0,
  returnTicks: 0,
  guardianLegs: 0,
  watchLegs: 0,
  outboundTicks: 0,
  returnMethod:
    'Start at the quarter, half and three-quarter vertices on each veiled branch with only public roads known. Run with quiet-mode collision rules on eight headings, steering from the public guide every six ticks. Stop within 35 ground pixels of spawn.',
  outboundMethod:
    'Start at spawn and follow the four guardians in sequence. For each watch, begin a fresh quiet simulation at the corresponding inscription, read it and walk using only the newly known network. Both use identical heading and arrival rules.',
  seeds: [],
}
function tile(url, key, i) {
  if (!sheets.has(key)) sheets.set(key, new PNG({ width: 480 * 4, height: 288 * 8 }))
  PNG.bitblt(
    PNG.sync.read(decode(url)),
    sheets.get(key),
    0,
    0,
    480,
    288,
    (i % 4) * 480,
    Math.floor(i / 4) * 288,
  )
}
await withGame(async ({ page }) => {
  for (const [index, seed] of seeds.entries()) {
    const retain = sample.includes(seed) || !many
    const data = await page.evaluate(
      async ({ seed, retain }) => {
        const { chart, chartHit } = await import('/src/art/chart.js')
        const { trail, guidePath, guidance, visibleRoads, lookAhead, routePoint } = await import(
          '/src/play/path.js'
        )
        const { distance, direction } = await import('/src/play/space.js')
        const { createWorld } = await import('/src/world.js')
        const { simulate } = await import('/src/sim.js')
        const w = createWorld(seed),
          s = simulate(w)
        const complete = new Set(Object.keys(w.places)),
          known = new Set([...complete].filter((k) => !k.startsWith('watch')))
        const canvas = document.createElement('canvas')
        canvas.width = 480
        canvas.height = 288
        const ctx = canvas.getContext('2d')
        const copy = document.createElement('canvas')
        copy.width = 960
        copy.height = 576
        const big = copy.getContext('2d')
        big.imageSmoothingEnabled = false
        const validate = (ok, why) => {
          if (!ok) throw Error(seed + ' ' + why)
        }
        const measurements = []
        function shot(revealed, selected, visited = new Set()) {
          const before = performance.now()
          const { p, marks } = chart(w, s, { revealed, selected, visited, tick: 72 })
          const ms = performance.now() - before
          validate(marks.length === revealed.size, 'incorrect destination count')
          for (const m of marks) {
            validate(revealed.has(m.key), 'spoiled ' + m.key)
            validate(chartHit(marks, m.x, m.y)?.key === m.key, 'unreachable illustration ' + m.key)
            validate(chartHit(marks, m.pinX, m.pinY)?.key === m.key, 'unreachable pin ' + m.key)
            validate(m.x >= m.r && m.y >= m.r && m.x + m.r < 480 && m.y + m.r < 288, 'clipped ' + m.key)
          }
          const data = new ImageData(480, 288)
          const pixels = new Uint32Array(data.data.buffer)
          for (let i = 0; i < p.color.length; i++) pixels[i] = p.color[i] | 0xff000000
          ctx.putImageData(data, 0, 0)
          if (retain) big.drawImage(canvas, 0, 0, 960, 576)
          return { ms, marks, sml: canvas.toDataURL(), big: retain ? copy.toDataURL() : null }
        }
        const opening = shot(known, 'grove')
        const scratch = chart(w, s, { revealed: known, selected: 'grove', tick: 72 }).p
        for (let i = 0; i < 24; i++) {
          const before = performance.now()
          chart(w, s, { revealed: known, selected: 'grove', tick: 6 * i, p: scratch })
          measurements.push(performance.now() - before)
        }
        measurements.sort((a, b) => a - b)
        const revealed = shot(complete, 'watch3')
        validate(
          revealed.marks.every((m) => {
            if (!known.has(m.key)) return !chartHit(opening.marks, m.x, m.y)
            const k = opening.marks.find((a) => a.key === m.key)
            return k && m.x === k.x && m.y === k.y
          }),
          'a known pin moved, or a veiled one can be selected',
        )
        const views = { opening, revealed }
        if (retain) {
          s.hunt.run.victories = ['grove']
          validate(s.jump('grove'), 'missing grove')
          views.partial = shot(new Set([...known, 'watch1']), 'watch1', new Set(['forest', 'gate', 'grove']))
          s.hunt.run.victories.push('ridge', 'grotto')
          validate(s.jump('grotto'), 'missing grotto')
          views.ready = shot(complete, 'citadel', complete)
        }
        // Independently filter the trail list for a fresh navigation graph.
        // The bird should take that exact walk even if a hidden shortcut is faster.
        const publicWorld = { ...w, trails: w.trails.filter((t) => !t.hidden) }
        let checks = 0
        for (const from of ['forest', 'grove', 'ridge', 'grotto', 'citadel']) {
          for (const key of known) {
            if (from === key) continue
            const feet = w.places[from]
            const expected = trail(publicWorld, feet, key)
            const probe = { ...feet, hunt: { target: key, run: { revealed: known } }, ford: {} }
            const live = guidePath(w, probe)
            validate(
              expected.length && JSON.stringify(live.points) === JSON.stringify(expected),
              'missed ' + from + ' → ' + key,
            )
            checks++
          }
        }
        // Quiet motion isolates collisions. The separate probe keeps the
        // guide active and lets us hold the known roads fixed on returns.
        function walk(walker, key, from, roads) {
          const probe = { hunt: { target: key, run: { revealed: known } }, ford: {} }
          let elapsed = 0,
            line
          while (distance(walker, w.places[key]) > 35) {
            Object.assign(probe, { x: walker.x, y: walker.y })
            line = roads ? guidance(roads, walker, key, line) : guidePath(w, probe)
            const lead = routePoint(line.points, lookAhead(w, probe, line))
            validate(lead && elapsed < 2400, 'lost the road from ' + from + ' to ' + key)
            const a = (Math.round((direction(walker, lead) * 4) / Math.PI) * Math.PI) / 4
            for (let k = 0; k < 6; k++) walker.step(Math.round(Math.cos(a)), Math.round(Math.sin(a)), true)
            elapsed += 6
          }
          return elapsed
        }
        const walker = simulate(w, { quiet: true })
        let returns = 0,
          returnTicks = 0,
          longest = 0
        for (const t of w.trails.filter((t) => t.hidden)) {
          for (const fraction of [0.25, 0.5, 0.75]) {
            walker.jump('forest')
            Object.assign(walker, t.points[Math.floor(t.points.length * fraction)])
            const elapsed = walk(walker, 'forest', t.watch + ' at ' + fraction)
            returns++
            returnTicks += elapsed
            longest = Math.max(longest, elapsed)
          }
        }
        const pilgrim = simulate(w, { quiet: true })
        let guardianLegs = 0,
          watchLegs = 0,
          outboundTicks = 0,
          from = 'forest'
        for (const key of ['grove', 'ridge', 'grotto', 'citadel']) {
          outboundTicks += walk(pilgrim, key, from)
          guardianLegs++
          from = key
        }
        for (const [i, source] of ['shrine', 'gate', 'spring', 'grotto'].entries()) {
          const pilgrim = simulate(w, { quiet: true })
          const key = 'watch' + i
          validate(pilgrim.jump(source) && pilgrim.read(), 'failed to read ' + source)
          const seen = pilgrim.hunt.run.revealed
          validate(seen.has(key) && seen.size === known.size + 1, 'unexpected revelation at ' + source)
          outboundTicks += walk(pilgrim, key, source, visibleRoads(w, seen))
          watchLegs++
        }
        return {
          views,
          record: {
            seed,
            cause: w.journey.cause,
            marks: complete.size,
            veiled: complete.size - known.size,
            checks,
            returns,
            returnTicks,
            guardianLegs,
            watchLegs,
            outboundTicks,
            longest,
            coldMs: opening.ms,
            revealMs: revealed.ms,
            warmMedianMs: measurements[11],
            warmP95Ms: measurements[22],
          },
        }
      },
      { seed, retain },
    )
    const { record, views } = data
    for (const [state, shot] of Object.entries(views)) {
      if (many && (state === 'opening' || state === 'revealed')) tile(shot.sml, state, index)
      if (retain) {
        const stem = join(out, encodeURIComponent(seed) + '-' + state)
        writeFileSync(stem + '.png', decode(shot.sml))
        writeFileSync(stem + '-2x.png', decode(shot.big))
      }
    }
    console.log(
      seed,
      record.cause,
      record.marks,
      'pins',
      record.coldMs.toFixed(1),
      'ms cold',
      record.warmP95Ms.toFixed(1),
      'ms warm p95',
    )
    report.seeds.push(record)
    report.hitTargets += record.marks
    report.guideChecks += record.checks
    report.returns += record.returns
    report.returnTicks += record.returnTicks
    report.guardianLegs += record.guardianLegs
    report.watchLegs += record.watchLegs
    report.outboundTicks += record.outboundTicks
    report.hiddenWatches += record.veiled
  }
})
assert.equal(report.hiddenWatches, 4 * seeds.length)
for (const [key, sheet] of sheets) writeFileSync(join(out, 'atlas-' + key + '.png'), PNG.sync.write(sheet))
writeFileSync(
  join(out, 'charts.json'),
  JSON.stringify(report, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v), 2) + '\n',
)
