// Keep the road, never a half-resolved strike. Only our small versioned
// ledger lives in browser storage. Rebuild all art, foes and paths from
// the seed. The live game is never gated on permission to store a save.
import {hashString,makeRng} from '../vendor/rng.js'
import {VERSION} from '../world.js'
import {gifts,maxHealth,capacity} from './gifts.js'
import {population,shrines} from './valley.js'
import {destination} from './combat.js'
const name='wilds:'+VERSION+':journeys'
const endings=[
  ['The Last Keeper','Morning comes. Three empty constellations follow you down the mountain.'],
  ['A Single Flame','One band of gold remains on the horizon. For the first time, the valley casts a shadow of its own.'],
  ['The Longer Day','The herons are still fishing when the first stars come out. One small shadow follows you home.'],
  ['The Whole Sky','At sunrise the shadows of three enormous animals cross the river. In the empty circle above them, a star goes out.'],
]
const setNames=['cleared','found','attuned','revealed']
const tally=['roots','kills','packs','hits','parries','evades','casts','damage','falls','mends','chains','ticks']
const modes=['wild','story','eclipse']
const known=(v,list)=>Array.isArray(v)?[...new Set(v.filter(x=>list.includes(x)))]:[]
const whole=(v,max=1e12)=>Number.isInteger(v)&&v>=0&&v<=max?v:0

export function aftermath(run){
  return endings[run.returned.length]
}
export function nextJourney(run){
  const salt=hashString([run.seed,run.cycle,...run.victories,...run.returned,...run.gifts].join('/'))
  const pick=makeRng(salt)
  const land=pick.pick(['aspen','vesper','cedar','sable','thaw','lilac','vermilion','silver','coral','violet','dusk','brine'])
  const path=pick.pick(['shore','pass','tide','march','valley','sky','crossing','reach','fen','grove','sound','isles'])
  const seed=land+'-'+path+'-'+salt.toString(36).slice(-4)
  return {seed,mode:run.mode,cycle:run.cycle+1,inherit:run.gifts[0]}
}
export function remember(s){
  const c=s.hunt,run=c.run
  if(c.rehearsal||c.tourOnly||s.tour||s.ford.guide||s.ford.crossing||s.ford.ledge||c.court||c.phase!=='road')return
  if(!run.found.size&&!run.kills&&!run.gifts.length&&!run.victories.length&&!run.attuned.size&&!s.ford.friend)return
  const record={...run}
  for(const k of setNames)record[k]=[...run[k]]
  return {version:VERSION,slot:c.slot,seed:run.seed,mode:run.mode,cycle:run.cycle,run:record,friend:s.ford.friend,
    checkpoint:c.checkpoint,target:c.target,light:c.light,hp:c.hp,peace:c.quiet}
}
export function restore(world,s,data){
  if(!data||data.version!==world.version||data.seed!==world.seed||!data.run)return false
  const c=s.hunt,run=c.run,r=data.run
  const names=Object.keys(world.places),victories=shrines.map(g=>g.key)
  if(!modes.includes(data.mode)||run.mode!==data.mode||run.cycle!==whole(data.cycle,9999))return false
  if(!names.includes(data.checkpoint)||!world.canWalk(world.places[data.checkpoint].x,world.places[data.checkpoint].y))return false
  for(const k of tally)run[k]=whole(r[k])
  run.victories=known(r.victories,victories)
  if(run.victories.length<4)run.victories=run.victories.filter(n=>n!=='citadel')
  run.gifts=known(r.gifts,Object.keys(gifts).filter(k=>!gifts[k].return)).slice(0,8)
  run.returned=known(r.returned,run.victories.filter(n=>n!=='citadel'))
  run.found=new Set(known(r.found,names))
  run.attuned=new Set(known(r.attuned,world.expeditions.map(e=>e.id)))
  run.revealed=new Set([...run.revealed,...known(r.revealed,names),...run.found])
  run.cleared=new Set(known(r.cleared,c.foes.map(m=>m.id)))
  for(const e of world.expeditions)if(run.attuned.has(e.id))run.revealed.add(e.key)
  c.foes=population(world,run)
  c.quiet=!!data.peace&&c.mode!=='eclipse'
  c.target=run.revealed.has(data.target)?data.target:destination(c)
  c.slot=data.slot
  c.checkpoint=data.checkpoint
  c.hp=Math.max(1,whole(data.hp,maxHealth(run)))
  c.light=whole(data.light,capacity(run))
  s.ford.friend=!!data.friend
  return s.jump(data.checkpoint)
}

export function ledger(storage){
  function entries(){
    try{
      const data=JSON.parse(storage.getItem(name)||'[]')
      if(!Array.isArray(data))return []
      return data.filter(d=>d?.version===VERSION&&modes.includes(d.mode)&&typeof d.seed==='string'&&d.run&&typeof d.run==='object'&&Array.isArray(d.run.victories))
    }catch{return []}
  }
  const same=(a,b)=>a.slot&&b.slot?a.slot===b.slot:a.seed===b.seed&&a.mode===b.mode&&a.cycle===b.cycle
  function store(list){
    try{storage.setItem(name,JSON.stringify(list.slice(0,6)));return true}catch{return false}
  }
  return {
    entries,
    tuck(s){
      const data=remember(s)
      if(!data)return false
      if(!data.slot){
        const uuid=globalThis.crypto?.randomUUID?.()||String(Date.now())
        data.slot=s.hunt.slot=uuid
      }
      return store([data,...entries().filter(d=>!same(d,data))])
    },
    extinguish(c){
      if(c.mode!=='eclipse'||!c.slot)return
      return store(entries().filter(d=>d.slot!==c.slot))
    },
  }
}
