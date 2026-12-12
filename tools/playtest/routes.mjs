// A route can be mathematically connected and still be hard to follow.
// Walk from the real spawn using only eight directions, the current sunbird
// marker, and the ordinary action buttons. No jumps or map coordinates.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { createWorld } from '../../src/world.js'
import { simulate } from '../../src/sim.js'
import { guidePath, routePoint, lookAhead } from '../../src/play/path.js'
import { gateAt } from '../../src/play/valley.js'
import { direction } from '../../src/play/space.js'
import { buttons, reader, steer } from './tactics.mjs'
import { fight, settle } from './arena.mjs'

const {values} = parseArgs({options:{
  interval: {type:'string', default:'6'}, seeds: {type:'string'}, output:{type:'string'},
  'poll-only': {type:'boolean'}, trace: {type:'boolean'},
}})
const interval = Number(values.interval)
if (!Number.isInteger(interval) || interval < 1 || interval > 60) throw Error('Use an interval of 1 to 60 ticks')
const seeds = values.seeds?.split(',') ?? ['solstice', ...Array.from({length:31}, (_, i) =>
  'wild-' + String(i + 1).padStart(2, '0'))]
const report = {
  method: 'Direction rounded to nearest keyboard heading on the ground. Shift held. No road attacks. Gate checks at steering intervals. Observe public marker coordinates, even when the marker sprite is hidden. Take first offer. Maximum three duel attempts. No warps.',
  interval, pollOnly: !!values['poll-only'], journeys:[],
}

function travel(world, s, key) {
  const walk = []
  const start = s.tick, prior = s.hunt.run.damage
  let stopped = 0, longestStop = 0, failure = null
  while (gateAt(world,s)?.key !== key) {
    if (s.tick - start >= 2400) { failure = 'timeout'; break }
    const line = guidePath(world, s)
    const target = routePoint(line?.points || [], lookAhead(world, s, line))
    if (!target) { failure = 'no marker'; break }
    const keys = steer(direction(s, target)) + '+'
    const {dx, dy, run} = buttons(keys)
    const {x, y} = s
    walk.push({tick:s.tick, x, y, target, keys, hp:s.hunt.hp})
    for (let j = 0; j < interval; j++) {
      s.step(dx, dy, run)
      if (!s.hunt.hp) break
      // The rendered sunbird refreshes its cached trail line each display
      // frame. Also test clients that query the route only when steering.
      if (!report.pollOnly && !s.hunt.freeze) guidePath(world, s)
    }
    stopped = s.x === x && s.y === y ? stopped + interval : 0
    longestStop = Math.max(longestStop, stopped)
    if (!s.hunt.hp) { failure = 'road death'; break }
  }
  return {key, ticks:s.tick-start, damage:s.hunt.run.damage-prior, longestStop,
    failure, walk:values.trace ? walk : failure ? walk.slice(-16) : undefined, duels:[]}
}

function journey(seed) {
  const world = createWorld(seed), s = simulate(world), legs = []
  for (const key of ['grove', 'ridge', 'grotto', 'citadel']) {
    const leg = travel(world, s, key)
    legs.push(leg)
    if (leg.failure) break
    assert(s.awaken(key))
    for (const [index, defense] of ['mixed', 'mirror', 'step'].entries()) {
      if (index && !s.revive()) break
      leg.duels.push(fight(s, reader({defense, lure:key === 'grove'})))
      if (settle(s) === 'choice') {
        leg.gift = s.hunt.gifts[0]
        assert(s.choose(leg.gift))
        break
      }
      if (s.hunt.phase === 'ending') break
    }
    if (!['road', 'ending'].includes(s.hunt.phase)) { leg.failure = 'duel'; break }
  }
  return {seed, cause:world.era.cause, phase:s.hunt.phase, legs}
}

for (const seed of seeds) {
  const record = journey(seed)
  report.journeys.push(record)
  const end = record.legs.at(-1)
  console.log(seed, record.cause, end.key, end.failure ?? record.phase,
    'longest stop', Math.max(...record.legs.map(l => l.longestStop)), 'ticks')
}
console.log('Complete journeys', report.journeys.filter(j => j.phase === 'ending').length, '/', seeds.length)
if (values.output) writeFileSync(values.output, JSON.stringify(report) + '\n')
