import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWorld } from '../src/world.js'
import { simulate } from '../src/sim.js'
import { courtFor } from '../src/play/valley.js'
import { direction, distance, offset, segmentDistance } from '../src/play/space.js'
import { aimTell, moves, nextMove } from '../src/play/patterns.js'
import { initHazards, plantHazards, stepHazards } from '../src/play/hazards.js'

const world = createWorld('solstice')

function duel(key) {
  const s = simulate(world)
  assert(s.jump(key) && s.awaken(key))
  return s
}

function until(s, done, dx = 0, dy = 0) {
  for (let i = 0; i < 1800; i++) {
    if (done(s.hunt, s.hunt.foes[0])) return
    s.step(dx, dy)
  }
  assert.fail('Never reached expected state on ' + s.hunt.checkpoint)
}
const planted = id => (_, m) => m.state === 'tell' && m.move.id === id &&
  m.time === m.move.tell - m.move.lock

test('a mirrored charge leaves time to walk out of the furrow', () => {
  for (const dx of [0, 1]) {
    const s = duel('grove')
    until(s, (_, m) => m.state === 'rush' && distance(m, s) < 77)
    s.step(0, 0, false, {mirror:true})
    until(s, c => c.run.parries === 1)
    const [lane] = s.hunt.hazards
    assert.equal(lane.type, 'lane')
    assert(lane.arm > s.hunt.clock + 12)
    until(s, c => c.clock === lane.arm, dx)
    assert.equal(s.hunt.run.damage, 0)
    until(s, c => c.clock >= lane.until)
    assert.equal(s.hunt.run.damage, dx ? 0 : 1)
    assert.equal(s.hunt.run.parries, 1)
    assert(!s.hunt.hazards.includes(lane))
  }
})

test('the Saint can be led onto a dial stone and escaped on foot, but early movement misses it', () => {
  for (const bait of [false, true]) {
    const s = duel('ridge'), c = s.hunt, saint = c.foes[0]
    until(s, () => s.y <= c.court.marks[0].y, 0, -1)
    until(s, planted('fist'), bait ? 0 : 1)
    const target = saint.move.mark
    assert.equal(!!target, bait)
    until(s, (_, m) => m.state === 'rest', 1)
    assert.equal(c.run.damage, 0)
    assert.equal(c.events.some(e => e.kind === 'seal'), bait)
    if (!bait) {
      assert.equal(c.hazards[0].kind, 'brass')
      continue
    }
    assert(target.spent)
    until(s, (_, m) => m.stagger > 0)
    assert(saint.hp < saint.max)
    assert.equal(c.hazards.length, 0)
    until(s, c => c.phase === 'down')
    assert(s.revive())
    assert(c.court.marks.every(p => !p.spent))
    assert.equal(c.hazards.length, 0)
  }
})

test('a planted Silk flight keeps aiming at the pearl after a walking sidestep', () => {
  const s = duel('grotto'), c = s.hunt, moth = c.foes[0]
  until(s, planted('flight'))
  const pearl = moth.move.mark, line = moth.move.zones[0], hp = c.hp
  assert.equal(pearl.kind, 'pearl')
  assert(distance(line.end, pearl) < 20)
  until(s, (_, m) => m.state === 'rush', 1)
  until(s, (_, m) => m.stagger > 0)
  assert(pearl.spent)
  assert(distance(line.end, moth) < 1)
  assert.equal(c.hp, hp)
  assert.equal(c.run.parries + c.run.evades, 0)
})

// Isolate the geometry from the campaign. These fixtures never report wins.
function cast(key, id, side = 1) {
  const court = courtFor(world, key)
  const m = {x:court.x, y:court.y, kind:court.species, seed:court.seed,
    hp:100, boss:true, plan:1, phase:1, state:'tell'}
  const c = {court, clock:100, foes:[m], hp:6}
  initHazards(c)
  const a = m.move = {id, side, ...moves[id], marks:court.marks}
  return {c, m, a}
}

test('the missing hour shields a player from both fire and its afterimage until it breaks', () => {
  const {c,m,a} = cast('citadel', 'torrent')
  const p = c.court.marks[0]
  const target = offset(p, direction(m,p), 18)
  assert(c.court.canWalk(target.x,target.y))
  for (const spent of [false,true]) {
    p.spent = spent
    c.hazards = []
    aimTell(m,target,c.court.canWalk)
    const touches = z => segmentDistance(target,z,z.end) <= z.r + 4
    assert.equal(a.zones.some(touches),spent)
    plantHazards(c,m)
    assert.equal(c.hazards.some(touches),spent)
  }
})

test('a plate still registers once when Echo of Noon freezes the impact', () => {
  const {c,m,a} = cast('ridge','fist')
  aimTell(m,c.court.marks[0],c.court.canWalk)
  m.state = 'rest'
  m.time = 0
  c.slow = 38
  const events = []
  const hooks = {fx(){},impact(){},tone:(_,kind) => events.push(kind)}
  stepHazards(c,a.mark,hooks)
  stepHazards(c,a.mark,hooks)
  assert(a.mark.spent)
  assert.deepEqual(events,['seal','break'])
})

test('Silk answers a close second-phase pursuit with a dive, and a retreat with cocoons', () => {
  const {c,m} = cast('grotto','blossoms')
  m.phase = 2
  for (const previous of ['shards','wheel']) {
    m.previous = previous
    assert.equal(nextMove(m,offset(m,0,45),c),'flight')
    assert.equal(nextMove(m,offset(m,0,96),c),'blossoms')
  }
  aimTell(m,offset(m,0,96),c.court.canWalk)
  for (const mode of ['story','wild']) {
    c.mode = mode
    c.hazards = []
    plantHazards(c,m)
    assert(c.hazards.length > 1)
    for (const z of c.hazards) {
      assert(z.arm-z.born >= 30)
      assert(z.arm < z.until)
      assert(z.until-z.born < 64, 'a second wound could grant immunity to the following dive')
    }
  }
})

test('the second sweep crosses in the advertised direction and leaves the same gap', () => {
  for (const side of [-1,1]) {
    const {c,m,a} = cast('ridge','crushLine',side)
    aimTell(m,offset(m,Math.PI/2,50),c.court.canWalk)
    plantHazards(c,m)
    const points = c.hazards
    assert.equal(points.length,5)
    assert.equal(Math.sign(points[3].arm - points[1].arm),side)
    const slot = offset(a.zones[2],a.angle+Math.PI/2,side*42)
    for (const z of [...points,...a.zones]) assert(distance(slot,z) > z.r + 4)
  }
})

test('a delayed patch bypasses mirror, respects its exact boundaries and cannot hit twice', () => {
  const {c,m,a} = cast('grove','briars')
  const target = offset(m,0,40)
  aimTell(m,target,c.court.canWalk)
  plantHazards(c,m)
  const first = c.hazards[0]
  let hits = 0
  const hooks = {hitHero(state, hero, source, damage, angle, projectile, ground) {
    assert.equal(ground,true)
    state.hp -= damage
    hits++
  }}
  c.clock = first.arm-1
  stepHazards(c,target,hooks)
  assert.equal(hits,0)
  c.clock++
  stepHazards(c,offset(target,0,first.r+4.1),hooks)
  assert.equal(hits,0)
  stepHazards(c,offset(target,0,first.r+4),hooks)
  assert.equal(hits,1)
  c.clock++
  stepHazards(c,target,hooks)
  assert.equal(hits,1)
  c.clock = first.until
  stepHazards(c,target,hooks)
  assert.equal(c.hazards.length,0)
})

test('repeated approach queries stay pure, and distance changes the committed choice', () => {
  for (const [key,prior,near,far] of [
    ['ridge','fist','tremor','shards'],
    ['grotto','shards','blossoms','flight'],
    ['citadel','skyfall','talon','charge'],
  ]) {
    const {c,m} = cast(key,prior)
    m.previous = prior
    m.cause = c.court.cause
    const before = structuredClone(m)
    for (let i = 0; i < 5; i++) {
      assert.equal(nextMove(m,offset(m,0,49),c),near)
      assert.equal(nextMove(m,offset(m,0,145),c),far)
    }
    assert.deepEqual(m,before)
  }
})
