// Reproduce the rapid guard and flare probe. No motion or enemy observation.
// node tools/playtest/mash.mjs [--seeds solstice,wild-17,wild-03] [--output file.json]
import { parseArgs } from 'node:util'
import { writeFileSync } from 'node:fs'
import { createWorld } from '../../src/world.js'
import { trials } from './arena.mjs'
import { blind } from './tactics.mjs'

const {values} = parseArgs({options:{
  seeds:{type:'string',default:'solstice,wild-17,wild-03'}, output:{type:'string'},
}})
const results = []
for (const seed of values.seeds.split(',')) {
  const run = trials(createWorld(seed), 'grove')
  for (const period of [9,12,15,18,21,24]) {
    let wins = 0
    for (let trial = 0; trial < 120; trial++) {
      const result = run(blind('kf', period, trial % period, 3, trial + 30))
      results.push({period, trial, ...result})
      if (result.outcome === 'win') wins++
    }
    console.log(seed, 'J held, K+F every', period, '±3 ticks', wins, '/ 120 wins')
  }
}
if (values.output) writeFileSync(values.output, JSON.stringify(results) + '\n')
