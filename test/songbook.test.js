import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWorld } from '../src/world.js'
import { compose } from '../src/music/composition.js'
import { study } from '../tools/songbook/landscape.js'
import { arrangement, movements, preset, scoreLength, wrap } from '../tools/songbook/catalogue.js'

test('the listening room previews the game’s locations and phases without advancing combat', () => {
  assert.equal(new Set(preset).size,128)
  assert.equal(new Set(movements.map(m => m.region)).size,15)
  assert.equal(wrap(-1,movements.length),14)
  assert.equal(wrap(preset.length,preset.length),0)
  for (const seed of ['solstice','wild-05','wild-03']) {
    const world = createWorld(seed)
    const cause = world.era.cause
    for (const movement of movements) {
      const view = study(world,movement)
      const song = compose({...movement,seed,cause})
      const [,s,opt] = view({tick:10,tension:false,reduce:false})
      assert.equal(opt.hud,false)
      assert.ok(Math.abs(song.beats/scoreLength(song)*60 - song.bpm) < 1e-8)
      if (movement.trial) {
        assert.equal(s.hunt.court.species,movement.region)
        assert.equal(s.hunt.foes[0].phase,1)
      } else if (movement.region==='sky') assert.ok(s.ford.ledge && s.ford.friend)
      else {
        const p = world.places[movement.landmark]
        assert.equal(s.x,p.x)
        assert.equal(s.y,p.y)
        assert.ok(s.hunt.quiet)
      }
      const start = [s.x,s.y,s.hunt.hp,s.hunt.run.ticks]
      view({tick:18000,tension:true,reduce:false})
      assert.deepEqual([s.x,s.y,s.hunt.hp,s.hunt.run.ticks],start)
      if (movement.trial) assert.equal(s.hunt.foes[0].phase,2)
      assert.deepEqual(arrangement(song,5,movement.trial,true),song.bar(5,1,movement.trial ? 2 : 1))
      assert.deepEqual(arrangement(song,5,movement.trial,false),song.bar(5,+movement.trial,1))
    }
  }
})
