import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createWorld} from '../src/world.js'
import {simulate} from '../src/sim.js'
import {read,stand,press} from '../tools/replays/hart.js'

function replay(script,seed='solstice',steps=2100) {
  const world=createWorld(seed),s=simulate(world)
  assert(s.jump('grove'))
  assert(s.awaken('grove'))
  const c=s.hunt,hart=c.foes[0]
  assert.equal(c.run.gifts.length,0)
  assert.equal(c.hp,6);assert.equal(c.light,2)
  const log=[]
  for(let frame=1;frame<=steps&&c.hp>0&&hart.hp>0;frame++){
    const input=press(script,frame)
    s.step(input.dx,input.dy,input.run,input)
    assert(c.court.canWalk(s.x,s.y))
    assert(c.court.canWalk(hart.x,hart.y))
    for(const e of c.events)log.push([frame,e.kind,hart.move?.id])
  }
  return {c,hart,log,s}
}

test('Briar Hart on the same seed and loadout punishes mashing and rewards timing',()=>{
  const base=replay(stand)
  assert.equal(base.c.run.falls,1)
  assert.equal(base.c.hp,0)
  assert(base.hart.hp>0)
  const skilled=replay(read)
  assert.equal(skilled.c.hp,6)
  assert.equal(skilled.hart.hp,0)
  assert.equal(skilled.c.run.damage,0)
  assert(skilled.c.run.parries>=2)
  assert(skilled.c.run.roots>=1)
  assert(skilled.c.run.casts>=2)
  assert.deepEqual(skilled.c.run.victories,['grove'])
  assert.deepEqual(skilled.log,replay(read).log)
})
test('the opening dash evades the locked line. Omitting it costs two hearts',()=>{
  const clean=replay(read,'solstice',185)
  const late=replay(read.slice(1),'solstice',185)
  assert.equal(clean.c.hp,6)
  assert.equal(late.c.hp,4)
  assert(clean.log.some(e=>e[1]==='uproot'))
  assert(clean.hart.stagger>90)
})
test('a route around the lane misses the root when the alignment is wrong',()=>{
  const aim=replay([[82,104,'A'],[145,145,'A ']],'solstice',208)
  assert.equal(aim.c.run.roots,0)
})
