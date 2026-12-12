import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../src/world.js'
import { simulate } from '../src/sim.js'
import { fight, trials } from '../tools/playtest/arena.mjs'
import { blind, buttons, reader } from '../tools/playtest/tactics.mjs'

test('playtest controls preserve held strike and only trigger defense on the key edge', () => {
  const first = buttons('DW+j ')
  assert(first.held && first.strike && first.dash && first.run)
  assert.equal(first.dx, 1)
  assert.equal(first.dy, -1)
  const held = buttons('j k', 'j ')
  assert(held.held && !held.strike && !held.dash && held.mirror)
})

test('cached road saves replay a fresh fight without carrying over an earlier attempt', () => {
  const world = createWorld('solstice')
  const run = trials(world, 'grove')
  const control = run(blind())
  const policy = () => reader({lure:true, jitter:3, trial:47})
  const observed = run(policy(), {log:true})
  const fresh = simulate(world)
  assert(fresh.jump('grove') && fresh.awaken('grove'))
  assert.deepEqual(observed, fight(fresh, policy(), {log:true}))
  assert.deepEqual(run(blind()), control)
  assert.equal(control.outcome, 'loss')
  assert.equal(control.roots, 0)
  assert.equal(control.parries, 0)
  assert.equal(control.evades, 0)
})
