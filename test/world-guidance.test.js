import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../src/world.js'
import { simulate } from '../src/sim.js'
import { guidance, lookAhead, routePoint } from '../src/play/path.js'
import { distance, direction } from '../src/play/space.js'
import { Brush } from '../src/brush.js'

function keyStep(world, s, key, prev) {
  const line = guidance(world, s, key, prev)
  const lead = lookAhead(world, s, line)
  const p = routePoint(line.points, lead)
  assert(p, world.seed + ' missing ' + key + ' marker')
  assert(world.canWalk(p.x, p.y), world.seed + ' marker over an obstacle')
  const angle = (Math.round((direction(s, p) * 4) / Math.PI) * Math.PI) / 4
  for (let i = 0; i < 6; i++) s.step(Math.round(Math.cos(angle)), Math.round(Math.sin(angle)), true)
  return line
}

// Positions are recorded player traces, never part of generation. Earlier
// builds rounded a clear diagonal into a cardinal input against a wall.
test('at the lip of a ruin the first visible keyboard heading is walkable', () => {
  for (const [seed, key, x, y] of [
    ['wild-09', 'citadel', -603.442591078602, -446.0454148677492],
    ['wild-14', 'grotto', 569.980229206266, -468.4209683002729],
    ['wild-18', 'citadel', -261.79377971430984, -678.0673894143629],
    ['wild-23', 'citadel', 72.75507811654172, -635.9433708934304],
    ['wild-24', 'citadel', 591.0361401501739, -376.63744052841656],
    ['wild-25', 'grotto', 133.0822936379609, -545.5110295992293],
  ]) {
    const w = createWorld(seed),
      s = simulate(w, { quiet: true })
    assert(w.canWalk(x, y))
    Object.assign(s, { x, y })
    const first = keyStep(w, s, key)
    assert(distance(s, { x, y }) > 8, seed + ' pressed against wall')
    let line = first
    for (let i = 0; i < 180 && distance(s, w.places[key]) > 41; i++) line = keyStep(w, s, key, line)
    assert(distance(s, w.places[key]) <= 41, seed + ' never got away from wall')
  }
})

test('an eight-way return leaves the far side of stone and the lee of a sandbar', () => {
  for (const [seed, key, x, y] of [
    ['solstice', 'citadel', -754, 620],
    ['wild-01', 'grove', -279, -873],
    ['wild-04', 'grove', 213, -937],
    ['wild-09', 'citadel', -994, 680],
    ['wild-15', 'grove', 5, -752],
  ]) {
    const w = createWorld(seed),
      s = simulate(w, { quiet: true })
    assert(w.canWalk(x, y) && w.sample(x, y).path > 10)
    Object.assign(s, { x, y })
    let line
    for (let i = 0; i < 100 && w.sample(s.x, s.y).path > 4; i++) line = keyStep(w, s, key, line)
    assert(w.sample(s.x, s.y).path <= 4, seed + ' no return to road')
  }
})

test('narrow vertical strokes preserve clipped color and form rows at fractional anchors', () => {
  for (const ax of [-3.5, -2, 0, 15.7])
    for (const ay of [-2.4, 0, 9]) {
      const p = new Brush(23, 20, ax, ay)
      const colors = new Uint32Array(p.color.length),
        normals = new Uint32Array(p.form.length)
      for (const w of [1, 2, 9, 16, 17, 25]) {
        const x = 2.23,
          y = 1.65,
          h = 18
        p.ink(0xff6800 + w, 'gold', -0.2, 0.33, 1, 0.3).rect(x, y, w, h)
        const left = Math.round(x) + ax,
          top = Math.round(y) + ay
        const a = Math.max(0, left),
          b = Math.min(p.w, left + w)
        for (let j = Math.max(0, top); j < Math.min(p.h, top + h); j++) {
          colors.fill(p.c, j * p.w + a, j * p.w + b)
          normals.fill(p.f, j * p.w + a, j * p.w + b)
        }
        assert.deepEqual(p.color, colors)
        assert.deepEqual(p.form, normals)
      }
    }
})
