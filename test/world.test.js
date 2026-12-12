import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createWorld, SIZE, VERSION } from '../src/world.js'
import { simulate } from '../src/sim.js'

const seeds = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
const digest = (data) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
const chunkAt = (w, p) => w.chunk(Math.floor(p.x / SIZE), Math.floor(p.y / SIZE))

test('seed and version identify a repeatable semantic world independent of visit order and eviction', () => {
  const coords = Array.from({ length: 224 }, (_, i) => [(i % 16) - 8, Math.floor(i / 16) - 8])
  for (const seed of seeds) {
    const a = createWorld(seed),
      b = createWorld(seed)
    assert.equal(a.version, VERSION)
    assert.equal(
      digest([a.places, a.trails, a.era, a.cascades, a.journey]),
      digest([b.places, b.trails, b.era, b.cascades, b.journey])
    )
    const ids = new Set()
    const hashes = coords.map(([cx, cy]) => {
      const objects = a.chunk(cx, cy)
      for (const o of objects) {
        assert.equal(Math.floor(o.x / SIZE), cx)
        assert.equal(Math.floor(o.y / SIZE), cy)
        assert(!ids.has(o.id), o.id)
        ids.add(o.id)
      }
      return digest(objects)
    })
    for (let i = coords.length - 1; i >= 0; i--) {
      assert.equal(digest(b.chunk(...coords[i])), hashes[i], seed + ' ' + coords[i])
    }
    assert.equal(digest(a.chunk(...coords[0])), hashes[0])
  }
})

test('history changes the surviving roads, crossing order, and footprint of the underground', () => {
  const separations = new Set(),
    lengths = new Set(),
    bridgeCounts = new Set()
  assert.equal(VERSION, 3)
  const golden = createWorld()
  assert.equal(golden.era.cause, 'landslide')
  assert.deepEqual(golden.expeditions.map(e=>e.kind),['salt','bower','basalt','abyss'])
  assert.equal(golden.relics.find((o) => o.id === 'gate').form, 'avenue')
  assert.deepEqual(golden.spawn, { x: -75, y: 34 })
  for (const seed of seeds) {
    const w = createWorld(seed)
    const { ridge, grotto, village, breach, aqueduct } = w.places
    const { cause, stops } = w.journey
    assert.equal(w.era.cause, cause)
    separations.add(grotto.y - ridge.y)
    lengths.add(w.trails.length)
    bridgeCounts.add(w.bridges.length)
    // The same latitude can be deep underground or open to daylight.
    assert.equal(w.sample(1472, grotto.y).grotto, 0)
    assert.equal(w.sample(-1472, grotto.y).grotto, 0)
    let last = -1
    for (const key of stops) {
      const i = w.route.findIndex((p) => p.x === w.places[key].x && p.y === w.places[key].y)
      assert(i > last, seed + ' skipped ' + key)
      last = i
    }
    if (cause === 'landslide') {
      assert(grotto.y > ridge.y)
      assert(w.sample(breach.x, breach.y).grotto > 0.75)
      assert(stops.indexOf('breach') < stops.indexOf('ridge'))
    } else if (cause === 'flood') {
      const deck = w.bridges.find((b) => b.aqueduct)
      assert(deck.width >= 188 && deck.width <= 210)
      assert(w.sample(aqueduct.x, aqueduct.y).river < -65)
      assert.equal(w.canWalk(aqueduct.x, aqueduct.y), true)
      assert.equal(createWorld(seed, { removed: [deck.id] }).canWalk(aqueduct.x, aqueduct.y), false)
    } else {
      assert(village && w.places.orchard && w.places.pass)
      const { x, half, bar } = w.waterAt(village.y)
      assert(bar > 90 && half > bar)
      assert(w.sample(x, village.y).river > 0)
      const houses = new Set()
      for (const dx of [-58, 58])
        for (const dy of [-44, 44]) {
          for (const o of chunkAt(w, { x: village.x + dx, y: village.y + dy }))
            if (o.type === 'house') houses.add(o.id)
        }
      assert.equal(houses.size, 4)
    }
  }
  assert(separations.size > 20)
  assert(lengths.size > 1 && bridgeCounts.size > 1)
})

test('every trail joins the network from spawn, including the citadel approach', () => {
  const key = (p) => p.x + ',' + p.y
  for (const seed of seeds) {
    const w = createWorld(seed)
    const network = new Set([key(w.spawn)])
    for (const { points } of w.trails) {
      assert(network.has(key(points[0])), seed + ' detached trail')
      for (const p of points) network.add(key(p))
    }
    for (const [name, p] of Object.entries(w.places)) {
      assert(network.has(key(p)), seed + ' detached ' + name)
    }
    const p = w.places.citadel
    assert(w.canWalk(p.x, p.y))
    const wall = { x: p.x, y: p.y - 36 }
    assert(chunkAt(w, wall).some((o) => o.id === 'citadel'))
    assert(!w.canWalk(wall.x, wall.y))
  }
})

test('each arch keeps daylight on the approach and opens onto darkness inside', () => {
  for (const seed of seeds) {
    const w = createWorld(seed)
    const { x, y } = w.places.entrance
    const direction = w.era.cause === 'landslide' ? 1 : -1
    if (direction === 1) assert(w.places.grotto.y - y >= 166)
    assert(w.sample(x, y - 24 * direction).grotto < 0.1, seed)
    assert(w.sample(x, y + 34 * direction).grotto > 0.9, seed)
  }
})

test('the orchard loop keeps the village accessible when the high street crossing disappears', () => {
  for (const seed of seeds) {
    const w = createWorld(seed)
    if (!w.places.orchard) continue
    const { village, orchard } = w.places
    const orchardDeck = w.bridges.find((b) => b.y === orchard.y)
    const highStreet = w.bridges.find(
      (b) => b.y === village.y && (b.x - village.x) * (orchardDeck.x - village.x) > 0
    )
    const closed = createWorld(seed, { removed: [highStreet.id] })
    assert(!closed.canWalk(highStreet.x, highStreet.y))
    const path = closed.trails.find((t) => t.points.includes(closed.places.orchard)).points
    assert.deepEqual(path[0], village)
    assert.deepEqual(path.at(-1), closed.journey.decision)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)) || 1
      for (let j = 0; j <= n; j++)
        assert(closed.canWalk(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n), seed)
    }
  }
})

test('geography, shrine layouts and history vary across the fixed corpus', () => {
  const channels = new Set(),
    forms = new Set(),
    dynasties = new Set()
  for (const seed of seeds) {
    const world = createWorld(seed)
    const { gate, ridge, grotto } = world.places
    const temple = chunkAt(world, gate).find((o) => o.id === 'gate')
    forms.add(temple.form)
    dynasties.add(world.era.cause)
    channels.add(digest(world.cascades.map((f) => [f.x, f.y, f.width])))
    for (const f of world.cascades) {
      assert(Math.abs(world.sample(f.x, f.y).river + f.width / 2) <= 1)
      assert(!world.canWalk(f.x, f.y))
    }
    assert.equal(world.era.breakAngle, temple.breakAngle)
    assert(world.sample(gate.x, gate.y).ridge < 0.5)
    assert(world.sample(ridge.x, ridge.y).ridge > 0.5)
    assert(world.sample(grotto.x, grotto.y).grotto > 0.5)
    assert(Math.abs(gate.x - world.startCam.x) <= 175)
    assert(gate.y - world.startCam.y > -34)
  }
  assert.equal(channels.size, seeds.length)
  assert.equal(forms.size, 4)
  assert.equal(dynasties.size, 3)
})

test('all named destinations, trails and shoulders are walkable across all 32 seeds', () => {
  for (const seed of seeds) {
    const w = createWorld(seed),
      sim = simulate(w)
    for (const name of Object.keys(w.places)) assert(sim.jump(name), seed + ' ' + name)
    for (const { points } of w.trails) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i],
          dx = b.x - a.x,
          dy = b.y - a.y
        const n = Math.ceil(Math.hypot(dx, dy)) || 1
        for (let step = 0; step <= n; step++)
          for (const k of [-4, 0, 4]) {
            const x = a.x + (dx * step + dy * k) / n,
              y = a.y + (dy * step - dx * k) / n
            if (!w.canWalk(x, y)) assert.fail(`${seed} obstructed at ${x},${y}`)
          }
      }
    }
  }
})

test('island courts have dry foundations and a separate crossing over each river arm', () => {
  let courts = 0
  for (const seed of seeds) {
    const w = createWorld(seed),
      { gate } = w.places
    if (!chunkAt(w, gate).some((o) => o.form === 'court')) continue
    courts++
    const spans = [-1, 0]
      .flatMap((i) => [-1, 0].flatMap((j) => w.chunk(i, j)))
      .filter((o) => o.type === 'bridge')
      .sort((a, b) => b.y - a.y)
    assert.equal(spans.length, 2)
    assert(spans[0].y > gate.y && spans[1].y < gate.y)
    assert((spans[0].x - gate.x) * (spans[1].x - gate.x) < 0)
    for (let i = -63; i <= 63; i++) assert(w.sample(gate.x + i, gate.y).river > 0)
    for (const { x, y, width, id } of spans) {
      assert(width >= 50 && width <= 212 && width % 2 === 0)
      assert(w.sample(x, y).river < 0 && w.canWalk(x, y))
      assert(w.sample(x - width / 2, y).river > 0 && w.sample(x + width / 2, y).river > 0)
      assert(!createWorld(seed, { removed: [id] }).canWalk(x, y))
    }
  }
  assert(courts > 0)
})

test('reservoir terraces lead through the gate before crossing the river upstream', () => {
  let terraces = 0
  for (const seed of seeds) {
    const w = createWorld(seed),
      { gate } = w.places
    if (!w.relics.some((o) => o.form === 'terrace')) continue
    terraces++
    assert(w.sample(gate.x, gate.y).river > 65)
    assert(w.sample(0, w.spawn.y).river < -90)
    const sim = simulate(w)
    sim.tour = true
    let passedGate = false,
      crossed = false
    while (sim.tour && sim.tick < 1320) {
      sim.step()
      passedGate ||= sim.x === gate.x && sim.y === gate.y
      if (w.sample(sim.x, sim.y).river < 0) {
        assert(passedGate, seed)
        assert(sim.y < w.startCam.y - 144, seed)
        crossed = true
        break
      }
    }
    assert(crossed)
  }
  assert.equal(terraces, 10)
})

test('tour travels with collision checks, no hops, through the gate to the grotto', () => {
  for (const seed of seeds) {
    const w = createWorld(seed),
      sim = simulate(w)
    sim.tour = true
    let gate = false,
      ridge = false
    while (sim.tour && sim.tick < 1320) {
      const { x, y } = sim
      sim.step()
      assert(Math.hypot(sim.x - x, sim.y - y) < 3)
      assert(w.canWalk(sim.x, sim.y))
      gate ||= sim.x === w.places.gate.x && sim.y === w.places.gate.y
      ridge ||= sim.x === w.places.ridge.x && sim.y === w.places.ridge.y
    }
    assert(gate && ridge && !sim.tour && sim.tick >= 1080)
    assert.deepEqual({ x: sim.x, y: sim.y }, w.places.grotto)
    sim.step()
    assert(!sim.moving)
  }
})

test('removing a bridge invalidates the crossing without mutating the base world', () => {
  const original = createWorld(),
    saved = createWorld('solstice', { removed: ['bridge:0'] })
  assert(original.canWalk(0, 0))
  assert(!saved.canWalk(0, 0))
  assert.deepEqual(
    original.chunk(0, 0).filter((o) => o.id !== 'bridge:0'),
    saved.chunk(0, 0)
  )
  assert.deepEqual(original.places, saved.places)
  const sim = simulate(saved)
  sim.tour = true
  for (let i = 0; i < 180; i++) sim.step()
  assert(!sim.tour && sim.x < 0)
  assert(saved.canWalk(sim.x, sim.y))
})

test('manual movement normalizes diagonals and respects bounds, idle facing and gate posts', () => {
  const w = createWorld(),
    sim = simulate(w)
  const { x, y } = sim
  sim.step(1, 1)
  assert(sim.moving && sim.stride > 0 && Math.hypot(sim.x - x, sim.y - y) <= 1.43)
  const { dx, dy } = sim
  sim.step()
  assert(!sim.moving && sim.dx === dx && sim.dy === dy)
  assert(!sim.jump('unknown'))
  sim.jump('gate')
  for (let i = 0; i < 40; i++) sim.step(1, 0, true)
  assert(sim.x < w.places.gate.x + 16)
  assert(!w.canWalk(w.bounds.right + 1, 0))
})

test('solar inscriptions lead to four distinct surviving outposts without changing geography', () => {
  for (const seed of seeds) {
    const w = createWorld(seed),
      s = simulate(w),
      targets = new Set()
    for (const k of ['gate', 'shrine', 'spring', 'grotto']) {
      s.jump(k)
      assert.equal(s.beacon, null)
      const id = s.read()
      assert(id && s.beacon)
      targets.add(s.beacon.id)
      assert(w.relics.includes(s.beacon))
      const site = s.beacon
      for (let dx = -15; dx <= 15; dx++)
        for (let dy = 20; dy <= 45; dy++) {
          if (!w.canWalk(site.x + dx, site.y + dy)) assert.fail(`${seed} ${site.id} blocked at offset ${dx},${dy}`)
        }
      s.x = site.x
      s.y = site.y + 32
      assert.equal(s.read(), site.id)
      assert.equal(s.beacon, null)
    }
    assert.equal(targets.size, 4)
  }
})

test('the companion restores different two-way flights according to the local history', () => {
  const seen = new Set()
  for (const seed of seeds) {
    const world = createWorld(seed),
      sim = simulate(world)
    const landing = { landslide: 'breach', exodus: 'orchard', flood: 'spillway' }[world.era.cause]
    assert(sim.jump('citadel'))
    assert(!sim.fly())
    sim.ford.friend = true
    assert.equal(sim.passage(), landing)
    assert(sim.fly())
    assert.equal(sim.passage(), 'citadel')
    assert.deepEqual({ x: sim.x, y: sim.y }, world.places[landing])
    assert(sim.fly())
    assert.deepEqual({ x: sim.x, y: sim.y }, world.places.citadel)
    assert(sim.ford.friend)
    seen.add(landing)
  }
  assert.equal(seen.size, 3)
})
