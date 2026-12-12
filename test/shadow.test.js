import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../src/world.js'
import { simulate } from '../src/sim.js'
import { followShadow, enterLedge, threat, lowTide, shadowCue } from '../src/ford.js'

const seeds = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]

test('a shadow reveals the upstream arm, the guide returns and the companion opens the citadel', () => {
  for (const seed of seeds) {
    const world = createWorld(seed),
      s = simulate(world),
      f = s.ford
    const direction = world.era.cause === 'exodus' ? -1 : 1
    assert.equal(f.direction, direction, seed)
    assert.equal(f.nestX, direction < 0 ? 141 : 339, seed)
    const bridge = world.bridges.find((b) => b.id === 'bridge:0')
    assert.equal(f.y, bridge.y)
    assert.equal(f.path(0), bridge.x)
    assert.equal(f.path(f.length), f.fall.x)
    for (let d = 1; d <= f.length; d++) {
      assert(world.sample(f.path(d), f.y - d).river < -8, seed + ' stone on dry land')
      assert(Math.abs(f.path(d) - f.path(d - 1)) <= 4, seed + ' discontinuous ford')
    }
    assert(followShadow(s))
    let sawShadow = false,
      crossed = false,
      reached = false
    while (f.guide && s.tick < 1600) {
      s.step()
      sawShadow ||= threat(s) > 0.9
      crossed ||= f.crossing
      if (!reached && f.ledge) assert.equal(s.x, direction < 0 ? 369 : 111, seed)
      reached ||= f.ledge
      assert(!f.missed, seed + ' stalled crossing')
      if (!f.ledge && !f.crossing) assert(world.canWalk(s.x, s.y), seed + ' invalid landing')
    }
    assert(sawShadow && crossed && reached && f.friend && !f.ledge && !f.guide, seed)
    if (world.era.cause === 'flood') assert.equal(f.tide, lowTide, seed)
    assert.equal(s.x, bridge.x)
    assert.equal(s.y, bridge.y + 1)
    // The same ford stays safe indefinitely when the drake is present.
    for (let i = 0; i < 65; i++) s.step(0, -1)
    for (let i = 0; i < 360; i++) s.step()
    assert(f.crossing && !f.missed, seed)
    for (let i = 0; i < 250 && !f.ledge; i++) s.step(0, -1)
    assert(f.ledge, seed)
    for (let i = 0; i < 270 && f.ledge; i++) s.step(direction, 0)
    assert.deepEqual({ x: s.x, y: s.y }, world.places.citadel, seed)
    assert(f.friend && !f.ledge, seed)
    assert(enterLedge(s))
    for (let i = 0; i < 40 && f.ledge; i++) s.step(-direction, 0)
    assert(!f.ledge && f.friend, seed)
    assert.equal(s.x, bridge.x)
  }
})

test('the nest is reachable by hand in every history and floodwater only recedes while still', () => {
  const seen = new Set()
  for (const seed of seeds) {
    const w = createWorld(seed),
      s = simulate(w),
      f = s.ford
    const flood = w.era.cause === 'flood'
    const direction = w.era.cause === 'exodus' ? -1 : 1
    seen.add(w.era.cause)
    // Start on the same walkable bridge as a traveller who ignored the guide.
    Object.assign(s, { x: f.start, y: f.y })
    for (let i = 0; i < 210; i++) s.step()
    for (let i = 0; !f.ledge && i < 240; i++) s.step(0, -1)
    assert(f.ledge && !f.guide && !f.friend, seed)
    assert.match(shadowCue(s), direction < 0 ? /left/ : /right/)
    for (let i = 0; i < 161; i++) s.step(direction, 0)
    if (flood) {
      assert(!f.friend, seed)
      assert.match(shadowCue(s), /still/)
      for (let i = 0; i < lowTide - 1; i++) s.step()
      assert.equal(f.tide, lowTide - 1)
      s.step(direction, 0)
      assert.equal(f.tide, 0)
      for (let i = 0; i < lowTide; i++) s.step()
    }
    assert(f.friend, seed)
    assert.match(shadowCue(s), direction < 0 ? /left to the citadel/ : /right to the citadel/)
    for (let i = 0; f.ledge && i < 100; i++) s.step(direction, 0)
    assert.deepEqual({ x: s.x, y: s.y }, w.places.citadel, seed)
  }
  assert.equal(seen.size, 3)
})

test('taking over, losing footing and retrying never disable the ordinary route', () => {
  const w = createWorld(),
    s = simulate(w),
    f = s.ford
  followShadow(s)
  while (!f.crossing && s.tick < 450) s.step()
  s.step(1, 0)
  assert(!f.guide && f.crossing)
  for (let i = 0; i < 310; i++) s.step()
  assert(f.missed && !f.crossing && w.canWalk(s.x, s.y))
  for (let i = 0; i < 290 && !f.ledge; i++) s.step(0, -1)
  assert(f.ledge && !f.friend)
  s.tour = true
  assert(!f.ledge && !f.crossing && s.tour)
  const changed = simulate(createWorld('solstice', { removed: ['bridge:0'] }))
  assert(!followShadow(changed))
  changed.step(0, -1)
  assert(!changed.ford.crossing)
})
