import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../src/world.js'
import { simulate } from '../src/sim.js'
import { trail } from '../src/play/path.js'
import { ground, TILE } from '../src/terrain.js'
import { flock } from '../src/wildlife.js'

const seeds = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
const point = (p) => [p.x, p.y].join(',')

test('watch roads begin on surviving ground, reach the actual mark, and rejoin only where promised', () => {
  const survivors = new Set()
  for (const seed of seeds) {
    const w = createWorld(seed)
    const network = new Set(w.trails.filter((t) => !t.hidden).flatMap((t) => t.points.map(point)))
    const open = []
    assert.deepEqual(
      w.expeditions.map((e) => e.kind),
      ['salt', 'bower', 'basalt', 'abyss']
    )
    for (const e of w.expeditions) {
      const site = w.relics.find((s) => s.id === e.id)
      assert.equal(site.x, e.x)
      assert.equal(site.y + 32, e.y)
      assert.equal(w.sample(e.x, e.y).district, e.kind)
      assert(w.sample(e.x, e.y).influence > 0.8)
      assert(w.canWalk(e.x, e.y))
      const path = w.trails.find((t) => t.hidden && !t.bypass && t.watch === e.id)
      assert(network.has(point(e.start)), seed + ' ' + e.kind)
      assert.deepEqual(path.points[0], e.start)
      assert.deepEqual(path.points.at(-1), w.places[e.key])
      const bypass = w.trails.find((t) => t.watch === e.id && t.bypass)
      assert.equal(!!bypass, !!e.bypass)
      if (bypass) {
        assert(bypass.hidden && network.has(point(e.bypass.start)))
        assert.deepEqual(bypass.points[0], e.bypass.start)
        assert.deepEqual(bypass.points.at(-1), e.bypass.join)
        assert(path.points.some((p) => point(p) === point(e.bypass.join)))
        assert(Math.abs(e.bypass.start.y - e.start.y) >= 163)
        open.push(e.kind)
      }
      if (e.kind === 'abyss') {
        const x = e.x + 157 * e.dir,
          y = e.y - 52
        assert(w.sample(x, y).chasm < 0)
        assert(!w.canWalk(x, y), seed + ' walked into the eye')
      }
      if (e.kind === 'salt') {
        const y = w.bounds.bottom - 18
        assert(w.sample(e.x, y).river < 0)
        assert(!w.canWalk(e.x, y))
      }
    }
    if (w.era.cause === 'flood') assert(!open.includes('salt') && !open.includes('bower'))
    if (w.era.cause === 'landslide') assert(!open.includes('basalt') && !open.includes('abyss'))
    survivors.add(open.join('/'))
  }
  assert(survivors.size >= 3)
})

test('the guide reaches each forecourt on foot instead of stopping at the nearest river bank', () => {
  for (const seed of ['solstice', 'wild-03', 'wild-05', 'outside-205']) {
    const w = createWorld(seed)
    const s = simulate(w, { quiet: true })
    for (const e of w.expeditions) {
      assert(s.jump('forest'))
      for (const p of trail(w, w.spawn, e.key)) {
        let count = 0
        while (Math.hypot(s.x - p.x, s.y - p.y) > 0.01) {
          assert(count++ < 30, seed + ' stopped on the way to ' + e.name)
          s.step((p.x - s.x) / 2.55, (p.y - s.y) / (0.78 * 2.55), true)
        }
      }
      assert(Math.hypot(s.x - e.x, s.y - e.y) < 0.02)
      assert.equal(s.read(), e.id)
    }
  }
})

test('tile aprons agree where an overhang, a shell or a flower straddles the bake edge', () => {
  const w = createWorld()
  for (const e of w.expeditions) {
    for (const [u, v] of [
      [-176, -92],
      [64, -96],
      [-3, 20],
    ]) {
      const x = e.x + u,
        y = e.y + v
      const a = ground(w, x, y)
      const b = ground(w, x + 24, y + 24)
      for (const k of ['color', 'form', 'eco']) {
        for (let j = 24; j < TILE; j++) {
          const row = a[k].subarray(j * TILE + 24, (j + 1) * TILE)
          const offset = (j - 24) * TILE
          assert.deepEqual(row, b[k].subarray(offset, offset + row.length), e.name + ' ' + k + ' at ' + j)
        }
      }
    }
  }
})

test('a yearling leads a walker down the flower road, rests without pursuit and never takes a water shortcut', () => {
  for (const seed of ['solstice', 'wild-05']) {
    const w = createWorld(seed)
    const e = w.expeditions[1]
    const s = simulate(w, { quiet: true })
    s.step()
    const deer = s.flock.yearling
    const initial = point(deer)
    for (let i = 0; i < 90; i++) s.step()
    assert.equal(point(deer), initial)
    let moving = 0
    for (let j = 0; j < 700; j++) {
      const old = point(deer)
      s.x = deer.x
      s.y = deer.y
      s.step()
      if (old !== point(deer)) moving++
      assert(w.canWalk(deer.x, deer.y))
    }
    assert(moving > 60)
    assert(Math.hypot(e.x - deer.x, e.y - deer.y) < 81)
    const first = flock(w, s).find((o) => o.id === 'bower/yearling')
    assert(first)
    assert.deepEqual(
      first,
      flock(w, s).find((o) => o.id === 'bower/yearling')
    )
    assert(s.jump('forest'))
    assert.equal(s.flock, undefined)
  }
})
