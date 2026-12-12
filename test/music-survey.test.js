import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createWorld} from '../src/world.js'
import {conductor} from '../src/music/conductor.js'
import {musicSite} from '../src/music/locality.js'
import {press,read} from '../tools/replays/hart.js'
import {movements} from '../tools/songbook/catalogue.js'
import {control,collisions,fingerprints,surveySetting} from '../tools/music-survey/measure.mjs'
import {unnamed,venue,walk,hold,interruptions} from '../tools/music-survey/passages.mjs'

test('cosmetic retakes count once, and interval changes survive a common contour',()=>{
  const {raw,...structural}=control(24)
  assert.equal(raw,24)
  assert.ok(Object.values(structural).every(n=>n===1))
  const make=notes=>fingerprints([notes.map((midi,at)=>({midi,at,id:'bow',line:true}))],48)
  const a=make([50,57,53]),b=make([50,55,53]),c=make([62,57,53])
  assert.equal(a.contour,b.contour)
  assert.notEqual(a.one,b.one)
  assert.equal(a.one,c.one)
  assert.notEqual(a.contour,c.contour)
  assert.notEqual(make([]).one,make([60]).one)
  assert.equal(collisions([a,b,c],'one').matchingPairs,1)
})

test('the full catalogue resolves and the opening Hart answers its own forest',()=>{
  const world=createWorld('solstice')
  const first={}
  let s
  for(const m of movements) {
    s=venue(world,m,s)
    const {region,site}=m
    const song=surveySetting({region,site,seed:world.seed,cause:world.era.cause})
    first[region]=song.first.slice(0,2)
  }
  assert.equal(Object.keys(first).length,15)
  assert.deepEqual(first.forest,first.hart)
  const sites=unnamed(world,s)
  assert.ok(sites.length>0)
  assert.equal(sites.length,new Set(sites.map(n=>n.site)).size)
  assert.ok(sites.every(n=>n.site.startsWith('wild:') && world.canWalk(n.x,n.y)))
})

test('a watch cue on the downbeat after arrival still counts as visited',()=>{
  const trip=walk(createWorld('wild-115'))
  assert.deepEqual(trip.missed,[])
  assert.equal(trip.unissued,0)
  assert.equal(trip.earlyOrLateBars,0)
  assert.equal(trip.barResets,0)
})

test('Copperpine Rise keeps its own music at the edge of the basalt district',()=>{
  const world=createWorld('wild-1956')
  const s=venue(world,movements.find(m=>m.region==='ridge'))
  assert.equal(musicSite(world,s,{region:'basalt',site:'watch:2'}).site,'ridge')
  assert.ok(s.jump('watch2'))
  assert.equal(musicSite(world,s,{region:'ridge',site:'ridge'}).site,'watch:2')
})

test('modal music continues, a sleep gap is skipped and ordinary holds clear dispatched bars',()=>{
  const world=createWorld('solstice')
  const {dawn,woke,stress}=interruptions(world)
  assert.equal(dawn.starts,1)
  assert.equal(woke.bars,1)
  assert.ok(stress.maxLive<stress.transitions/10)
  const stay=hold(world,movements.find(m=>m.region==='dawn'),48)
  assert.equal(stay.entries,1)
  assert.ok(stay.bars>8)
  assert.equal(stay.late,0)
  assert.equal(stay.unissued,0)
})

test('choosing a gift after the Hart does not bring its drums back on the peaceful road',()=>{
  const world=createWorld('solstice')
  const s=venue(world,movements.find(m=>m.region==='hart'))
  const log=[]
  const score=conductor({music(){},play(){},musicBus:{gain:{setTargetAtTime(){}}}},e=>log.push(e))
  let frame=0
  score.tick(world,s,0)
  while(s.hunt.phase!=='choice' && frame<1800) {
    const input=press(read,++frame)
    s.step(input.dx,input.dy,input.run,input)
    score.tick(world,s,frame/60)
  }
  assert.equal(s.hunt.phase,'choice')
  for(let i=0;i<600;i++)score.tick(world,s,++frame/60,false,true)
  assert.ok(s.choose(s.hunt.gifts[0]))
  for(let i=0;i<480;i++) {
    s.step()
    score.tick(world,s,++frame/60)
  }
  const road=log.filter(e=>e.site==='grove')
  assert.equal(s.hunt.combat,false)
  assert.ok(road.some(e=>e.kind==='bar'))
  assert.ok(!road.some(e=>e.kind==='note'&&e.id==='drum'))
})
