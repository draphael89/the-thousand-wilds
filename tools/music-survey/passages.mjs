// The generation checks and transport checks have different scopes. A score
// can be valid for a place which a walking player never hears for a full bar.
import assert from 'node:assert/strict'
import {simulate} from '../../src/sim.js'
import {enterLedge} from '../../src/ford.js'
import {trail} from '../../src/play/path.js'
import {conductor} from '../../src/music/conductor.js'
import {musicSite} from '../../src/music/locality.js'
import {movements} from '../songbook/catalogue.js'
import {fingerprints,fraction,distribution} from './measure.mjs'

export function venue(world,{landmark,region,site,trial},s=simulate(world)) {
  s.ford.friend=false
  s.hunt.run.victories=[]
  const canJump=s.jump(landmark)
  assert.ok(canJump,'Blocked '+world.seed+'/'+landmark)
  if (region==='sky') {
    assert.ok(enterLedge(s))
    s.ford.friend=true
  } else if (trial || region==='dawn') {
    if (landmark==='citadel') s.hunt.run.victories=['grove','ridge','grotto']
    assert.ok(s.awaken(landmark),'Unreachable court '+world.seed+'/'+landmark)
    if (region==='dawn') {
      s.hunt.run.victories.push('citadel')
      s.hunt.phase='released'
    }
  }
  const actual=musicSite(world,s)
  assert.equal(actual.region,region,world.seed+'/'+site)
  assert.equal(actual.site,site,world.seed+'/'+site)
  return s
}

// At most one address per world and cell, even at a biome boundary. An
// actual walkable point on a generated trail is the witness for each cell.
export function unnamed(world,s=simulate(world)) {
  const positions=new Map()
  s.hunt.run.victories=[]
  assert.ok(s.jump('forest'))
  for (const t of world.trails) for (const {x,y} of t.points) {
    s.x=x
    s.y=y
    const {region,site}=musicSite(world,s)
    if (!site.startsWith('wild:') || positions.has(site) || !world.canWalk(x,y)) continue
    positions.set(site,{region,site,x,y})
  }
  return [...positions.values()]
}

// Only the synth is substituted. Count notes declared by 'bar' versus
// 'note' notifications and estimate simultaneous handles until their written
// end or a fade. This does not inspect Web Audio's native allocations.
function meter(world,s,onBar=()=>{},onNote=()=>{}) {
  let now=0, live=[], due=0, last=null, previous=null, position=null
  const stats={bars:0, empty:0, notes:0, birds:0, maxDue:0, maxLive:0, fades:0,
    late:0, unissued:0, barResets:0, earlyOrLateBars:0, longestQuiet:0}
  const entries=[]
  let lastEnd=0
  const play=(id,at,pitch,gain,length)=>{
    const v={end:at+length}
    live.push(v)
    return {fade(start,duration){ v.end=Math.min(v.end,start+duration); stats.fades++ }}
  }
  const orchestra={music:play,play,musicBus:{gain:{setTargetAtTime(){}}}}
  const player=conductor(orchestra,e=>{
    if(e.kind==='enter') {
      if(last && !last.hard && !e.hard && last.region===e.region && last.bar+last.count!==e.bar) stats.barResets++
      position=e
      entries.push(last={...e,count:0})
      if(e.hard) previous=null
      stats.unissued+=due
      due=0
    } else if(e.kind==='bar') {
      last.count++
      assert.equal(e.site,position.site)
      if(previous!==null && Math.abs(e.at-previous)>.025)stats.earlyOrLateBars++
      previous=e.at+player.info().signature*60/position.bpm
      stats.bars++
      if(!e.notes)stats.empty++
      due+=e.notes
      stats.maxDue=Math.max(due,stats.maxDue)
      onBar(e)
    } else if(e.kind==='note') {
      stats.notes++
      if(e.start-e.time>1e-6)stats.late++
      assert.ok(e.start>=now && Number.isFinite(e.start) && --due>=0)
      stats.longestQuiet=Math.max(stats.longestQuiet,e.start-lastEnd)
      lastEnd=Math.max(lastEnd,e.start+e.seconds)
      onNote(e)
    } else if(e.kind==='bird') stats.birds++
  })
  return {
    stats,entries,player,
    tick(time,idle=false) {
      now=time
      live=live.filter(v=>v.end>time)
      const f=s.ford
      const shadow=!s.hunt.court&&!f.disabled&&!f.ledge&&Math.hypot(s.x-f.start,s.y-f.y)<265&&f.phase>47&&f.phase<150
      player.tick(world,s,time,shadow,idle)
      stats.maxLive=Math.max(stats.maxLive,live.length)
      stats.pendingAtStop=due
    },
  }
}

const expedition=['watch0','watch1','watch2','watch3','grove','forest']
export function walk(world,tour=false) {
  const s=simulate(world,{quiet:!tour})
  const m=meter(world,s)
  if(tour)s.tour=true
  m.tick(0)
  function step(dx,dy) {
    s.step(dx,dy)
    m.tick(s.tick/60)
  }
  const arrivals=[]
  if (tour) {
    for(let i=0;i<1260;i++)step(0,0)
  } else {
    // Real movement commands, collisions and projected walking speed.
    for(const key of expedition) {
      const route=trail(world,s,key)
      assert.ok(route.length,'No trail '+world.seed+'/'+key)
      for(const p of route) {
        for(let i=0;i<40;i++) {
          const dx=(p.x-s.x)/1.43,dy=(p.y-s.y)/(1.43*.78)
          if(Math.hypot(dx,dy)<.001)break
          assert.ok(i<39,'Stuck on '+world.seed+'/'+key+' at '+s.x+','+s.y)
          step(dx,dy)
        }
      }
      assert.ok(Math.hypot(s.x-world.places[key].x,s.y-world.places[key].y)<.01)
      const wanted=world.expeditions.find(e=>e.key===key)?.id
      if(wanted)arrivals.push({site:wanted,at:s.tick/60})
    }
  }
  const spans=[],missed=[],afterArrival=[]
  const heard=m.entries.filter(e=>e.at<=s.tick/60)
  for (const {site,at} of arrivals) {
    const first=heard.find(e=>e.site===site)
    if (!first)missed.push(site)
    else if(first.at>at)afterArrival.push({site,delay:first.at-at})
  }
  const locations=heard.slice(0,-1)
  for(const e of heard) {
    const prior=spans.at(-1)
    if(prior && prior.region===e.region && prior.bar+prior.count===e.bar)prior.count+=e.count
    else spans.push({...e})
  }
  spans.pop() // right-censored by the stopping time
  return {seed:world.seed, seconds:s.tick/60, stride:s.stride, ...m.stats, missed,afterArrival,
    oneBarLocations:locations.filter(e=>e.count===1).length, locations:locations.length,
    oneBarSpans:spans.filter(e=>e.count===1).length, spans:spans.length,
    wildHeard:new Set(heard.filter(e=>e.site.startsWith('wild:')).map(e=>e.site)).size,
    route:m.entries.map(e=>[e.region,e.site,e.bar,e.count])}
}

export function travelSummary(rows) {
  const sum=field=>rows.reduce((n,r)=>n+r[field],0)
  return {
    runs:rows.length, minutes:sum('seconds')/60, missingWatchSongs:rows.flatMap(r=>r.missed.map(site=>[r.seed,site])),
    startsAfterArrival:rows.flatMap(r=>r.afterArrival.map(({site,delay})=>[r.seed,site,delay])),
    totals:Object.fromEntries(['bars','notes','birds','wildHeard','barResets','earlyOrLateBars','unissued','late',
      'locations','oneBarLocations','spans','oneBarSpans'].map(k=>[k,sum(k)])),
    oneBarLocationShare:fraction(sum('oneBarLocations'),sum('locations')),
    oneBarSpanShare:fraction(sum('oneBarSpans'),sum('spans')),
    ranges:Object.fromEntries(['locations','seconds','maxDue','maxLive','longestQuiet'].map(k=>[k,distribution(rows.map(r=>r[k]))])),
  }
}

// A controlled hold. Keep game state at the venue and advance the transport
// at 10 Hz. No claims about winning a six-minute fight or wall-clock pacing.
export function hold(world,movement,seconds=360) {
  const s=venue(world,movement)
  const bars=[]
  const m=meter(world,s,e=>bars.push({expected:e.notes,events:[]}),n=>bars.at(-1).events.push(n))
  for(let i=0;i<=seconds*10;i++) {
    s.tick=i*6
    if(movement.trial && i===seconds*5) s.hunt.foes[0].phase=2
    m.tick(i/10)
  }
  for(const b of bars.slice(0,-1))assert.equal(b.events.length,b.expected)
  const phrases=[]
  for(let i=0;i+4<bars.length;i+=4) {
    const bar=bars.slice(i,i+4).map(b=>b.events)
    const f=fingerprints(bar,m.player.tonic)
    phrases.push({pitches:f.all, bass:f.bass, full:f.all+'|'+f.support})
  }
  const lag=movement.trial?8:12
  const repeat=(key,offset)=>phrases.slice(offset).filter((p,i)=>p[key]===phrases[i][key]).length
  const first=phrases.findIndex((p,i)=>p.full===phrases[i+lag]?.full && p.pitches.length>8)
  const secondsPerBar=60*m.player.info().signature/m.player.info().bpm
  return {
    seed:world.seed, region:movement.region, seconds, ...m.stats, entries:m.entries.length,
    phrases:phrases.length, pairs:Math.max(0,phrases.length-lag), lagBars:lag*4,
    returningLead:repeat('pitches',lag), returningBass:repeat('bass',lag), returningBoth:repeat('full',lag),
    reprise:first<0?null:{first:first*4,second:(first+lag)*4,secondsPerBar},
    immediate:repeat('full',1), differentLeads:new Set(phrases.map(p=>p.pitches)).size,
  }
}

export function holdsSummary(rows) {
  const groups=Object.groupBy(rows,r=>r.region)
  const report={}
  for(const [region,data] of Object.entries(groups)) {
    const sum=k=>data.reduce((n,r)=>n+r[k],0)
    report[region]={
      settings:data.length, bars:sum('bars'), notes:sum('notes'), lagBars:data[0].lagBars,
      recurrentPairs:sum('pairs'), sameLead:fraction(sum('returningLead'),sum('pairs')),
      sameBass:fraction(sum('returningBass'),sum('pairs')), sameLeadAndSupport:fraction(sum('returningBoth'),sum('pairs')),
      immediateRepeats:sum('immediate'), unissued:sum('unissued'), late:sum('late'),
      maxLive:Math.max(...data.map(r=>r.maxLive)), maxDue:Math.max(...data.map(r=>r.maxDue)),
      longestQuiet:Math.max(...data.map(r=>r.longestQuiet)),
    }
  }
  return report
}

export function interruptions(world) {
  const s=venue(world,movements.find(m=>m.region==='dawn'))
  const m=meter(world,s)
  for(let i=0;i<103;i++) {
    s.tick=i
    m.tick(i/60)
  }
  s.hunt.phase='ending'
  for(let i=103;i<1200;i++)m.tick(i/60,true)
  const held=m.player.info()
  s.continue()
  for(let i=1200;i<1500;i++) {
    s.tick++
    m.tick(i/60)
  }
  const resumed=m.player.info()
  const dawn={heldBars:held.bar, resumedBars:resumed.bar, starts:m.entries.length, site:resumed.site}
  assert.ok(dawn.heldBars>=5 && dawn.resumedBars>dawn.heldBars && dawn.starts===1 && resumed.region==='dawn')
  const previous=m.stats.bars
  const before=m.stats.notes
  m.tick(3600)
  const woke={bars:m.stats.bars-previous, notes:m.stats.notes-before}
  assert.equal(woke.bars,1)
  // Hard transitions that overtake future starts. Public game actions alone
  // should clear outstanding score notes without dumping them on the road.
  const fresh=simulate(world)
  const burst=meter(world,fresh)
  assert.ok(fresh.jump('grove'))
  for(let i=0;i<1000;i++) {
    assert.ok(fresh.awaken('grove'))
    burst.tick((2*i+1)/60)
    assert.ok(fresh.retreat())
    burst.tick((2*i+2)/60)
  }
  const {maxLive,maxDue,fades}=burst.stats
  return {dawn,woke,stress:{transitions:burst.entries.length,maxLive,maxDue,fades}}
}
