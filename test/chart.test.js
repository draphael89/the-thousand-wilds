import test from 'node:test'
import assert from 'node:assert/strict'
import { Brush, MAT } from '../src/brush.js'
import { chart, chartHit } from '../src/art/chart.js'
import { createWorld } from '../src/world.js'
import { simulate } from '../src/sim.js'
import { guidePath, guidance, lookAhead, routePoint, trail, visibleRoads } from '../src/play/path.js'
import { distance, direction } from '../src/play/space.js'

const known = (w) => new Set(Object.keys(w.places).filter((k) => !k.startsWith('watch')))
const close = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
function changes(a, b, m, r) {
  let n = 0
  for (let y = m.y - r; y <= m.y + r; y++)
    for (let x = m.x - r; x <= m.x + r; x++) if (a.color[x + y * 480] !== b.color[x + y * 480]) n++
  return n
}

for (const seed of ['solstice', 'wild-03', 'wild-05']) {
  test('Chart keeps the ' + seed + ' crossings and watch revelations distinct', () => {
    const w = createWorld(seed),
      s = simulate(w)
    const opening = chart(w, s, { selected: '', tick: 0 })
    const { p, marks } = opening
    assert(p instanceof Brush)
    assert.equal(p.w, 480)
    assert.equal(p.h, 288)
    assert(p.color.every((word) => word >>> 24 === MAT.magic))
    assert.deepEqual(new Set(marks.map((m) => m.key)), known(w))
    assert.equal(chartHit(marks, 0, 0), undefined)
    assert.equal(chartHit(marks, NaN, 23), undefined)
    const hidden = chart(w, s, { selected: 'watch3' })
    assert.deepEqual(hidden.p.color, p.color)
    assert.deepEqual(
      chart({ ...w, trails: w.trails.filter((t) => !t.hidden) }, s, { selected: '' }).p.color,
      p.color,
    )
    for (const e of w.expeditions) {
      const revealed = known(w)
      revealed.add(e.key)
      const one = chart(w, s, { selected: '', revealed })
      const m = one.marks.find((m) => m.key === e.key)
      assert.equal(one.marks.length, marks.length + 1)
      assert(changes(p, one.p, m, 8) > 100)
      assert.equal(chartHit(marks, m.x, m.y), undefined)
      assert.equal(chartHit(one.marks, m.x, m.y)?.key, e.key)
      // Independent skies. Finding one watch house must leave all three
      // other secrets covered, including the opposite bank's island.
      for (const other of w.expeditions)
        if (other !== e) {
          const here = chart(w, other, { revealed, selected: '' }).player
          assert.equal(changes(p, one.p, here, 4), 0)
        }
    }
    const full = chart(w, s, { revealed: new Set(Object.keys(w.places)), selected: '' })
    assert.deepEqual(
      full.marks.filter((m) => known(w).has(m.key)),
      marks,
    )
    assert.equal(full.marks.length, Object.keys(w.places).length)
    for (const m of full.marks) {
      assert(m.x >= m.r && m.x + m.r < 480 && m.y >= m.r && m.y + m.r < 288)
      assert.equal(chartHit(full.marks, m.x, m.y)?.key, m.key)
      assert.equal(chartHit(full.marks, m.pinX, m.pinY)?.key, m.key)
      assert(close(m, { x: m.pinX, y: m.pinY }) <= 16)
      const onSite = chart(w, w.places[m.key], { selected: '', revealed: new Set(Object.keys(w.places)) })
      assert.deepEqual(onSite.player, { x: m.pinX, y: m.pinY })
    }
    assert.deepEqual(chart(w, s, { selected: '', tick: 0 }).p.color, p.color)
  })
}

test('No guide or simulation state is changed by looking at the route', () => {
  const w = createWorld(),
    s = simulate(w)
  const old = { ...s.hunt }
  const a = chart(w, s, { selected: 'ridge', tick: 0 })
  const b = chart(w, s, { selected: 'ridge', tick: 16 })
  assert.notDeepEqual(a.p.color, b.p.color)
  assert.deepEqual(s.hunt, old)
  const c = chart(w, s, { p: b.p, selected: 'ridge', tick: 0 })
  assert.equal(c.p, b.p)
  assert.deepEqual(a.p.color, c.p.color)
  const g = a.marks.find((m) => m.key === 'grove')
  s.hunt.run.victories.push('grove')
  const d = chart(w, s, { selected: 'ridge', tick: 0 })
  assert(changes(a.p, d.p, g, 12) > 10)
  assert.equal(s.tick, 0)
})

test('An erased crossing leaves water in place of the span', () => {
  const a = createWorld('wild-05'),
    b = createWorld('wild-05', { removed: ['bridge:1'] })
  const bridge = a.bridges.find((o) => o.id === 'bridge:1')
  // Omit the aqueduct badge to see the deck itself.
  const o = { revealed: new Set(), selected: '' }
  const foot = chart(a, bridge, o).player
  const open = chart(a, a.spawn, o).p,
    cut = chart(b, b.spawn, o).p
  assert(changes(open, cut, foot, 4) > 20)
  const rgb = cut.color[foot.x + foot.y * 480]
  assert(((rgb >>> 16) & 255) > (rgb & 255), 'channel must remain blue')
})

test('A hidden bypass stays off the guide until the player learns its watch', () => {
  const w = createWorld('wild-25'),
    s = simulate(w)
  assert(s.jump('ridge'))
  const revealed = known(w)
  const start = visibleRoads(w, revealed)
  assert.equal(visibleRoads(w, new Set(revealed)), start)
  assert.equal(visibleRoads(w), w)
  assert(start.trails.every((t) => !t.hidden))
  assert.equal(trail(start, s, 'watch1').length, 0)
  s.hunt.target = 'shrine'
  s.hunt.run.revealed = revealed
  const first = guidePath(w, s)
  assert.deepEqual(first.points, trail(start, s, 'shrine'))
  const oldPicture = chart(w, s)
  revealed.add('watch1')
  const after = visibleRoads(w, revealed)
  assert.notEqual(start, after)
  assert(after.trails.some((t) => t.bypass && t.watch === 'watch:1'))
  assert(after.trails.every((t) => !t.hidden || t.watch === 'watch:1'))
  const next = guidePath(w, s)
  assert(next.size < first.size)
  assert.deepEqual(next.points, trail(after, s, 'shrine'))
  assert.deepEqual(next.points, guidance(after, s, 'shrine', first).points)
  assert(chart(w, s).marks.length === oldPicture.marks.length + 1)
  assert(w.trails.some((t) => t.watch === 'watch:3'))
  assert(start.trails.every((t) => !t.hidden))
  for (const e of w.expeditions) revealed.add(e.key)
  assert.equal(visibleRoads(w, revealed), w)
})

test('The sunbird can lead a lost walker back without mapping a secret road', () => {
  // A crossing of two paths, a shared bank and the narrow edge of a rock.
  for (const [seed, id, bypass, f] of [
    ['wild-04', 'watch:1', true, 0.75],
    ['wild-18', 'watch:2', false, 0.75],
    ['wild-05', 'watch:3', false, 0.5],
  ]) {
    const w = createWorld(seed),
      s = simulate(w, { quiet: true }),
      revealed = known(w)
    const branch = w.trails.find((t) => t.watch === id && !!t.bypass === bypass)
    Object.assign(s, branch.points[Math.floor(f * branch.points.length)])
    const roads = visibleRoads(w, revealed)
    let line = guidance(roads, s, 'forest')
    assert(line.hiddenUntil > 0)
    const start = chart(w, s, { revealed, selected: 'forest' })
    const calm = chart(w, s, { revealed, selected: '' })
    assert.equal(changes(start.p, calm.p, start.player, 5), 0)
    for (let i = 0; i < 240 && distance(s, w.spawn) > 35; i++) {
      line = guidance(roads, s, 'forest', line)
      const lead = routePoint(line.points, lookAhead(w, s, line))
      assert(lead, seed)
      const a = (Math.round((direction(s, lead) * 4) / Math.PI) * Math.PI) / 4
      for (let j = 0; j < 6; j++) s.step(Math.round(Math.cos(a)), Math.round(Math.sin(a)), true)
    }
    assert(distance(s, w.spawn) <= 35, seed)
    assert.deepEqual(revealed, known(w))
  }
})

test('A real inscription adds just its own district to the chart and guide', () => {
  const w = createWorld('wild-05')
  const s = simulate(w)
  const expected = known(w)
  for (const [key, origin, watch] of [
    ['gate', 'gate', 'watch1'],
    ['shrine', 'drowned', 'watch0'],
    ['spring', 'source', 'watch2'],
    ['grotto', 'buried', 'watch3'],
  ]) {
    assert(s.jump(key))
    assert.equal(s.read(), origin)
    expected.add(watch)
    const { marks } = chart(w, s, { selected: watch })
    assert.deepEqual(new Set(marks.map((m) => m.key)), expected)
    assert.equal(s.beacon?.id.replace(':', ''), watch)
    const route = guidance(visibleRoads(w, s.hunt.run.revealed), s, watch)
    assert.deepEqual(route.points.at(-1), w.places[watch])
  }
})
