import assert from 'node:assert/strict'
import { simulate } from '../../src/sim.js'
import { buttons, observe, reader } from './tactics.mjs'

// Cache the *road* save, never an in-progress fight. Each invocation receives
// a fresh copy, awakens through the normal gate and advances only with step().
// Keep all the original terrain and enemies, including the legal loadout.
export function trials(world, key, s = simulate(world)) {
  assert.equal(s.hunt.phase, 'road')
  assert(s.jump(key), 'Missing shrine: ' + key)
  const save = {...s}
  return (player, options) => {
    Object.assign(s, save, {hunt: structuredClone(save.hunt)})
    assert(s.awaken(key), 'Locked shrine: ' + key)
    return fight(s, player, options)
  }
}

export function fight(s, player, {limit = 3600, log = false} = {}) {
  const c = s.hunt, foe = c.foes[0]
  assert.equal(c.phase, 'awaken')
  const begin = {...c.run}
  const loadout = {hp: c.hp, light: c.light, gifts: [...begin.gifts], bossHP: foe.hp}
  const trace = [], attacks = [], broken = []
  let frame = 0, before = '', freeze = 0, phaseTwo = null, stagger = 0
  let wounds = 0, taps = 0, blocks = 0, steps = 0, mostOverlap = 0, overlap = 0
  while (frame < limit && c.hp && foe.hp) {
    const keys = player(frame, observe(s, c, foe))
    const input = buttons(keys, before)
    if (input.mirror || input.dash) taps++
    const time = c.clock
    s.step(input.dx, input.dy, input.run, input)
    frame++
    assert(c.court.canWalk(s.x, s.y), 'Hero off court at ' + frame)
    assert(c.court.canWalk(foe.x, foe.y), 'Boss off court at ' + frame)
    if (c.clock === time) freeze++
    if (foe.stagger) stagger++
    if (foe.phase === 2 && !phaseTwo) phaseTwo = frame
    // Only a foot-position proxy for visual overlap. Inspect frames to
    // determine whether the character or combat telegraph is actually hidden.
    const behind = s.y <= foe.y + 5 && s.y > foe.y - 47 && Math.abs(s.x - foe.x) < 24
    overlap = behind ? overlap + 1 : 0
    mostOverlap = Math.max(mostOverlap, overlap)
    for (const e of c.events) {
      if (e.kind === 'tell') attacks.push(e.name)
      if (e.kind === 'seal') broken.push(e.name)
      if (e.kind === 'wound') wounds++
      if (e.kind === 'guard') blocks++
      if (e.kind === 'dash') steps++
    }
    if (log && (c.events.length || keys !== before)) {
      trace.push({
        frame, keys, hp: c.hp, light: c.light, bossHP: foe.hp,
        pose: foe.state, move: foe.move?.id, x: Math.round(s.x), y: Math.round(s.y),
        rangeX: Math.round(foe.x - s.x), rangeY: Math.round(foe.y - s.y),
        events: c.events.map(e => e.kind),
      })
    }
    before = keys
  }
  const metrics = {}
  for (const k of ['damage', 'evades', 'parries', 'mends', 'roots', 'casts', 'hits']) {
    metrics[k] = c.run[k] - begin[k]
  }
  return {
    seed: c.run.seed, court: c.court.key, loadout,
    outcome: !c.hp ? 'loss' : !foe.hp ? 'win' : 'timeout',
    frames: frame, hp: c.hp, bossHP: foe.hp, ...metrics, wounds,
    taps, blocks, steps, phaseTwo, attacks, broken, freeze, stagger, mostOverlap,
    ...(log && {trace}),
  }
}

export function settle(s) {
  for (let n = 0; n < 240 && ['dying', 'released'].includes(s.hunt.phase); n++) s.step()
  return s.hunt.phase
}

// Vesper's gate requires three victories. Travel between courts is skipped
// here. Never inject flags, health, or gifts to make an encounter available.
export function unlock(world) {
  const s = simulate(world), journey = []
  for (const key of ['grove', 'ridge', 'grotto']) {
    assert(s.jump(key) && s.awaken(key))
    let cleared = false
    for (const [index, defense] of ['mixed', 'mirror', 'step'].entries()) {
      if (index && !s.revive()) break
      const player = reader({defense, lure: key === 'grove', side: index === 2 ? -1 : 1})
      const result = fight(s, player)
      journey.push({defense, ...result})
      if (settle(s) === 'choice') {
        const gift = s.hunt.gifts[0]
        journey.at(-1).chosen = gift
        assert(s.choose(gift))
        cleared = true
        break
      }
    }
    if (!cleared) return {journey, blocked: key}
  }
  return {journey, trial: trials(world, 'citadel', s)}
}
