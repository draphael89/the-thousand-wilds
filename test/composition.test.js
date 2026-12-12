import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compose } from '../src/music/composition.js'

const home = { seed:'solstice', cause:'landslide', region:'forest', site:'forest' }
const courts = { hart:'grove', saint:'ridge', silk:'grotto', vesper:'citadel' }
const locations = ['forest','river','ridge','grotto','citadel','sky','salt','bower','basalt','abyss','dawn']
const regions = [...locations, ...Object.keys(courts)]
const world = (region, props) => compose({
  ...home, region, site:courts[region] ? 'trial:' + courts[region] : region, ...props,
})
const bars = (song, count, start = 0, ...args) =>
  Array.from({ length:count }, (_, i) => song.bar(start + i, ...args))

// Ignore touch, volume, panning, tempo, transposition and the tiny timing
// differences between instrumentalists. Coincident notes form one chord.
function music(song, count, start = 0, ...args) {
  return bars(song, count, start, ...args).map(notes => notes
    .filter(n => n.id !== 'drum' && n.id !== 'seed')
    .map(n => [Math.round(n.at * 4), Math.round(n.midi) - song.tonic])
    .sort(([a, b], [c, d]) => a - c || b - d)
    .map(event => event.join('/')).join(' ')).join('|')
}

test('direct seeks and edits to a returned bar leave later performances untouched', () => {
  for (const region of regions) {
    const song = world(region), again = world(region)
    for (const i of [0, 4, 1, 4893, 22, 8, 705849, 5, 0]) {
      const part = song.bar(i, 0.74, 2)
      song.bar(i, 1, 1)
      assert.deepEqual(part, again.bar(i, 0.74, 2))
      if (part.length) part[0].midi = 0
      assert.deepEqual(song.bar(i, 0.74, 2), again.bar(i, 0.74, 2))
    }
    assert.equal(song.tonic, world('forest').tonic)
    assert.notEqual(music(song, 8), music(song, 8, 8))
    assert.notEqual(music(song, 8), music(world(region, { cycle:2 }), 8))
  }
})

test('metre, timing, pitch ranges and note levels survive different histories', () => {
  const range = { deep:[32,49], bow:[43,76], lute:[46,81], reed:[58,84],
    veil:[46,84], drum:[34,55], seed:[58,67] }
  const settings = [['solstice','landslide'],['wild-05','flood'],['wild-03','exodus']]
  for (const [seed, cause] of settings) for (const region of regions) {
    const song = world(region, {seed, cause})
    assert.ok(song.tonic >= 48 && song.tonic < 60)
    assert.ok(song.beats >= 3 && song.beats <= 5)
    assert.ok(song.bpm >= 60 && song.bpm <= 149)
    for (let i = 0; i < 48; i++) {
      const notes = song.bar(i, i % 3 / 2, i < 6 ? 1 : 2)
      let prev = 0
      for (const {id,midi,at,len,gain,pan} of notes) {
        assert.ok(at >= prev && at < song.beats)
        assert.ok(len > 0 && len < song.beats * 1.5)
        assert.ok(gain > 0 && gain <= 0.15)
        assert.ok(pan >= -1 && pan <= 1)
        assert.ok(midi >= range[id][0] && midi <= range[id][1])
        prev = at
      }
    }
  }
})

test('the same site remembers its history without changing the home key', () => {
  const songs = ['flood','landslide','exodus'].map(cause => world('forest', {cause}))
  assert.equal(new Set(songs.map(song => song.tonic)).size, 1)
  assert.equal(new Set(songs.map(song => music(song, 4))).size, 3)
  const exposed = songs[1].bar(0)
  const threatened = songs[1].bar(0, 1)
  const line = notes => notes.filter(n => n.id === 'reed').map(n => n.midi)
  assert.deepEqual(line(exposed), line(threatened))
  assert.ok(!exposed.some(n => n.id === 'drum'))
  assert.ok(threatened.some(n => n.id === 'drum'))
})

test('the same home call returns before the Hart lowers its antlers, then leaves the first charge clear', () => {
  const melody = song => bars(song, 2).flat().filter(n => n.id === 'reed').map(n => n.midi)
  const hart = world('hart')
  assert.deepEqual(melody(world('forest')), [64,72,69,74,76,74])
  assert.deepEqual(melody(hart), [64,72,69])
  assert.equal(hart.beats, 3)
  assert.deepEqual(hart.bar(1, 1), [])
  assert.ok(hart.bar(0, 1).every(n => n.at * 60 / hart.bpm < 0.75))
  assert.ok(hart.bar(2, 1).some(n => n.id === 'drum'))
  const beats = phase => hart.bar(4, 1, phase).filter(n => n.id === 'bow' && n.pan < -0.25)
    .map(n => Math.round(n.at * 2))
  assert.deepEqual(beats(1), [0, 3])
  assert.deepEqual(beats(2), [0, 2, 4, 5])
})

test('the landscape has real silences, skirmish layers and contrasting guardian movements', () => {
  for (const region of locations) {
    const song = world(region)
    assert.deepEqual(song.bar(18), [])
    assert.ok(song.bar(18, 1).some(n => n.id === 'drum'))
    assert.notEqual(music(song, 4), music(song, 4, 0, 1))
  }
  const openings = new Set()
  for (const region of Object.keys(courts)) {
    const song = world(region)
    openings.add(music(song, 4))
    assert.notEqual(music(song, 4, 4, 1, 1), music(song, 4, 4, 1, 2))
  }
  assert.equal(openings.size, 4)
  assert.ok(bars(world('abyss'), 2).flat().some(n => !Number.isInteger(n.midi)))
})

test('a thousand nearby sites and a thousand valleys vary the actual notes', () => {
  const count = 1024
  const valley = new Set(), atHome = new Set(), glimpses = new Set()
  for (let i = 0; i < count; i++) {
    const song = world('forest', {site:'wild:' + (i % 32) + ':' + Math.floor(i / 32)})
    valley.add(music(song, 4))
    glimpses.add(music(song, 1))
    atHome.add(music(world('forest', {seed:'valley-' + i}), 4))
  }
  assert.ok(valley.size > count * 0.98)
  assert.ok(atHome.size > count * 0.98)
  assert.ok(glimpses.size > 128)
})
