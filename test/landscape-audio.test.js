import { test } from 'node:test'
import assert from 'node:assert/strict'
import { habitat } from '../src/music/air.js'
import { createWorld } from '../src/world.js'
import { simulate } from '../src/sim.js'

test('a river around an island sounds on the side of the nearer arm', () => {
  const row = { x: 40, half: 138, bar: 72 }
  const world = {
    sample: x => ({ river: row.bar - Math.abs(x - row.x) }),
    waterAt: () => row,
    cascades: [],
  }
  const west = { x: -12, y: 10 }, east = { x: 92, y: 10 }
  const a = habitat(world, west, 'river'), b = habitat(world, east, 'river')
  assert.ok(a.side < 0 && b.side > 0)
  assert.equal(a.water, b.water)
  const centre = habitat(world, { x: 40, y: 10 }, 'river')
  assert.ok(centre.water < a.water)
  assert.equal(centre.side, 0)
  assert.ok(Math.abs(habitat(world, { x: 41, y: 10 }, 'river').side) < .03)
  world.cascades.push({ x: 22, y: 7, height: 30 })
  assert.ok(habitat(world, west, 'river').side > a.side)
})

test('a court or ledge never samples the world at its local screen coordinates', () => {
  const world = { sample: () => assert.fail('Sampled unrelated ground') }
  const hart = habitat(world, { hunt: { court: { key: 'grove', species: 'hart' } } })
  assert.equal(hart.kind, 'hart')
  assert.ok(hart.fall > 0)
  const sky = habitat(world, { ford: { ledge: true } }, 'grotto')
  assert.equal(sky.kind, 'sky')
  assert.equal(sky.water, 0)
})

test('landmarks sound on their physical side and the Inverted Sky quiets after attunement', () => {
  for (const seed of ['solstice', 'wild-03', 'wild-05']) {
    const world = createWorld(seed), s = simulate(world)
    for (const site of world.expeditions) {
      assert.ok(s.jump(site.key))
      const field = habitat(world, s, 'forest')
      assert.equal(field.kind, site.kind)
      if (site.kind !== 'abyss') assert.ok(field.proximity > 0, seed + ' ' + site.kind)
    }
    const eye = world.expeditions[3]
    const beforeClose = (7.08 - eye.seed % 12 + 13.6) % 13.6
    s.tick = Math.round(beforeClose * 60)
    const live = habitat(world, s)
    assert.equal(Math.sign(live.side), eye.dir)
    assert.ok(live.eye > .94)
    assert.ok(habitat(world, { ...s, tick: s.tick + 14 }).eye < .01)
    assert.equal(s.read(), eye.id)
    assert.equal(habitat(world, s).eye, 0)
    s.jump('forest')
    assert.equal(habitat(world, s, 'abyss').kind, 'forest')
  }
})
