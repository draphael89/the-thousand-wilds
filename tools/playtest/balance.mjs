// node tools/playtest/balance.mjs --all --runs 4 --output /path/to/results.json
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { createWorld } from '../../src/world.js'
import { trials, unlock } from './arena.mjs'
import { blind, pursue, reader } from './tactics.mjs'

const {values} = parseArgs({options: {
  all: {type:'boolean'}, cadence: {type:'boolean'}, seeds: {type:'string'},
  runs: {type:'string', default:'4'}, output: {type:'string'},
}})
const seeds = values.seeds?.split(',') ?? (values.all
  ? ['solstice', ...Array.from({length:31}, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
  : ['solstice', 'wild-03', 'wild-21'])
const runs = Number(values.runs)
if (!Number.isInteger(runs) || runs < 1 || runs > 100) throw Error('Use 1 to 100 repetitions')
const files = ['../../src/sim.js', '../../src/world.js', ...['combat','patterns','hazards','valley','gifts','space']
  .map(name => '../../src/play/' + name + '.js'), './arena.mjs','./tactics.mjs','./balance.mjs']
const hashes = () => Object.fromEntries(files.map(file => [
  file, createHash('sha256').update(readFileSync(new URL(file, import.meta.url))).digest('hex'),
]))
const report = {
  started: new Date().toISOString(), hashes: hashes(), seeds, runs,
  method: '60 Hz simulation. First three courts individually start fresh. Citadel uses the first gift offered after each ordinary victory. Travel between courts is skipped. Attack progress is observed in thirds. Each noise series is paired across world seeds. These are deterministic probes, not player win rates.',
  sessions: [], journeys: [], cadence: [],
}

for (const seed of seeds) {
  const world = createWorld(seed)
  const {trial, journey, blocked} = unlock(world)
  report.journeys.push({seed, journey, blocked})
  for (const court of ['grove','ridge','grotto','citadel']) {
    const run = court === 'citadel' ? trial : trials(world, court)
    if (!run) continue
    const test = (name, player, repetition = 0) => {
      report.sessions.push({name, repetition, ...run(player)})
    }
    test('hold J', blind())
    test('J + R each second', blind('r'))
    test('J + backstep + F', blind(' f', 24))
    test('J + K + F at 4 Hz', blind('kf', 15))
    test('pursue + J', pursue(false))
    test('pursue + J + F', pursue())
    test('flash + 200 ms', reader({cue:'flash', delay:12}))
    test('mirror', reader({defense:'mirror'}))
    test('step', reader({defense:'step'}))
    test('mixed', reader())
    test('wait for the first tell', reader({lure:true}))
    for (let trial = 0; trial < runs; trial++) {
      test('J + K + F 4 Hz ±50 ms', blind('kf', 15, trial % 15, 3, trial), trial)
      test('mixed ±50 ms', reader({jitter:3, trial}), trial)
      test('mixed ±150 ms', reader({jitter:9, trial}), trial)
      test('mixed +150 ms ±50 ms', reader({delay:18, jitter:3, trial}), trial)
    }
    // Exact original grid. Its 209 samples weight long periods more heavily
    // because they have more phase offsets. Preserve the pointwise results.
    if (values.cadence && court === 'grove' && seed === seeds[0]) {
      for (const keys of ['r', ' f', 'k', 'kf', ' kfr']) {
        for (let period = 6; period <= 60; period += 3) {
          for (let phase = 0; phase < period; phase += 3) {
            const result = run(blind(keys, period, (phase + period - 1) % period))
            const {outcome, frames, hp, bossHP, parries, evades, mends} = result
            report.cadence.push({keys, period, phase, outcome, frames, hp, bossHP, parries, evades, mends})
          }
        }
      }
    }
  }
  console.error(seed, blocked ? 'Gate blocked at ' + blocked : 'Citadel reached')
}

const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
const summary = []
for (const court of new Set(report.sessions.map(r => r.court))) {
  const rows = report.sessions.filter(r => r.court === court)
  for (const strategy of new Set(rows.map(r => r.name))) {
    const group = rows.filter(r => r.name === strategy)
    const won = group.filter(r => r.outcome === 'win')
    summary.push({
      court, strategy, attempts: group.length, wins: won.length,
      timeouts: group.filter(r => r.outcome === 'timeout').length,
      unhurtWins: won.filter(r => r.damage === 0).length,
      medianWinSeconds: won.length ? +(median(won.map(r => r.frames)) / 60).toFixed(1) : null,
      medianDamage: median(group.map(r => r.damage)),
      patterns: new Set(group.map(r => r.attacks.join('/'))).size,
    })
  }
}
report.summary = summary
report.finished = new Date().toISOString()
const finalHashes = hashes()
report.changedDuringRun = files.filter(file => report.hashes[file] !== finalHashes[file])
if (report.changedDuringRun.length) console.warn('Files changed during run:', report.changedDuringRun)
console.table(summary)
for (const keys of new Set(report.cadence.map(row => row.keys))) {
  const rows = report.cadence.filter(row => row.keys === keys)
  console.log('J +', keys.replace(' ', 'Space '), rows.filter(r => r.outcome === 'win').length, '/', rows.length)
}
if (values.output) writeFileSync(values.output, JSON.stringify(report) + '\n')
