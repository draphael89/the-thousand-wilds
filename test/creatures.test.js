import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Brush,MAT,colorWord} from '../src/brush.js'
import {beast} from '../src/art/beasts.js'
import {cels} from '../src/art/god-anatomy.js'
import {aimTell,moves} from '../src/play/patterns.js'
import {initHazards} from '../src/play/hazards.js'
import {beastAt,courtFor} from '../src/play/valley.js'

const casts={
  saint:['ridge','fist','crushLine','shards','tremor'],
  silk:['grotto','flight','wheel','blossoms','shards'],
  vesper:['citadel','talon','comets','torrent','charge','skyfall','eclipse','wheel']
}
const rose={saint:0xff3172,silk:0xff3c76,vesper:0xff4461}
const world={seed:'solstice',era:{cause:'landslide',breakAngle:-1.15}}

function guardian(kind,phase=1){
  const home=courtFor(world,casts[kind][0])
  const m=beastAt({kind,x:home.x,y:home.y-33,seed:home.seed},{id:home.key,boss:true},0)
  return Object.assign(m,{phase,notch:home.notch,cause:home.cause,plan:1})
}
function prepare(m,id,target={x:240,y:224}){
  m.state='tell'
  m.move={id,...moves[id]}
  if(m.phase===2)m.move.tell=Math.round(.85*m.move.tell)
  m.time=m.move.tell-9
  aimTell(m,target,courtFor(world,casts[m.kind][0]).canWalk)
}
function at(p,x,y){
  const i=p.ax+x,j=p.ay+y
  return i<0||j<0||i>=p.w||j>=p.h?0:p.color[j*p.w+i]
}
function check(m,tick=0){
  const p=beast(m,tick)
  const name=m.kind+' '+m.move?.id+' '+m.state+' '+m.time
  assert(p.w>0&&p.h>0,name)
  assert.equal(p.color.length,p.form.length)
  for(const [key,[x,y]] of Object.entries(p.sockets)){
    assert(Number.isInteger(x)&&Number.isInteger(y),name+' '+key)
    assert.equal(at(p,x,y)>>>24,MAT.beast,name+' missing '+key)
  }
  return p
}
// Compare occupied pixels about the foot anchor. Changing only the
// palette or the crop does not count as changing a silhouette.
function outline(p){
  let hash=2166136261
  for(let i=0;i<p.color.length;i++)if(p.color[i]){
    const x=i%p.w-p.ax,y=Math.floor(i/p.w)-p.ay
    hash=Math.imul(hash^(y*512+x),16777619)
  }
  return hash>>>0
}

for(const [kind,[key,...attacks]] of Object.entries(casts)){
  test(kind+' has a distinct lock pose for every cast and flashes with the warning note',()=>{
    for(const phase of [1,2]){
      const m=guardian(kind,phase)
      const seen=new Set()
      for(const id of attacks){
        prepare(m,id)
        m.time--
        const lock=check(m)
        assert(!seen.has(outline(lock)),id+' reuses another silhouette')
        seen.add(outline(lock))
        m.time++
        const flash=check(m)
        const signal=colorWord(rose[kind],MAT.beast)
        assert(flash.color.includes(signal),id+' lost its cue')
        assert.notDeepEqual(flash.color,lock.color)
        assert.equal(beast(m,0),flash,'held cel should be cached')
        m.state=m.move.shape==='lane'?'rush':'rest'
        m.time=1
        const hit=check(m)
        assert.notEqual(outline(hit),outline(flash))
      }
    }
  })
  test(kind+' keeps its warning pose in frame at the side and back of the court',()=>{
    const m=guardian(kind,2),court=courtFor(world,key)
    let top=0,left=0
    while(top<288&&!court.canWalk(240,top))top++
    while(left<240&&!court.canWalk(left,202))left++
    for(const [x,y] of [[240,top],[left,202],[480-left,202]]){
      m.x=x;m.y=y
      m.dx=Math.sign(240-x)
      for(const id of attacks){
        prepare(m,id,{x:240,y:208})
        const p=check(m,11)
        assert(x>=p.ax&&x-p.ax+p.w<=480&&y>=p.ay&&y-p.ay+p.h<=288,
          id+' left the court at '+x+','+y)
      }
    }
  })
  test(kind+' changes with its history and returns to the same unlit material after cache eviction',()=>{
    const m=guardian(kind)
    const first=check(m)
    const image=first.color.slice(),form=first.form.slice()
    const other=check({...m,cause:'flood'})
    assert.notDeepEqual(image,other.color)
    // More than a full page of new attack poses in a different order.
    for(let j=1;j<=42;j++){
      const other={...m,seed:m.seed+j,phase:j%2+1,plan:j}
      prepare(other,attacks[j%attacks.length])
      beast(other,j*5)
    }
    const again=check(m)
    assert.deepEqual(again.color,image)
    assert.deepEqual(again.form,form)
    assert.deepEqual(first.color,image,'repainting mutated an older cel')
    assert.deepEqual(again.sockets,first.sockets)
  })
}

test('the Brass Saint drops a real fist on the locked disc, including behind the tower',()=>{
  const m=guardian('saint')
  for(const target of [{x:260,y:82},{x:154,y:169},{x:283,y:225}]){
    for(const id of ['fist','crushLine']){
      prepare(m,id,target)
      m.state='rest'
      m.time=0
      const p=check(m)
      const hands=[p.sockets.left,p.sockets.right]
      for(const i of id==='fist'?[0]:[1,3]){
        const z=m.move.zones[i]
        const u=Math.round(z.x)-m.x,v=Math.round(z.y)-m.y
        assert(hands.some(([x,y])=>x===u&&y===v-7))
        assert(at(p,u,v-2)||at(p,u+4,v-2)||at(p,u-4,v-2),'knuckles missed the floor')
      }
    }
  }
})

test('Mother folds to a spear before the dive and opens the flight stroke on launch',()=>{
  const m=guardian('silk')
  const rest=check(m)
  prepare(m,'flight')
  const tell=check(m)
  assert(tell.w<rest.w*.5)
  m.state='rush';m.time=6
  assert(check(m).w>tell.w*2)
  m.move=null;m.state='ready'
  m.seed=0
  const parked=check(m,12)
  m.walk=true
  assert.notEqual(outline(parked),outline(check(m,12)))
})

test('an intact plate lights the attacking limb only while it lines up',()=>{
  const green=colorWord(0x7fffdc,MAT.beast)
  for(const [kind,id] of [['saint','fist'],['silk','flight'],['vesper','charge'],['vesper','torrent']]){
    const c={court:courtFor(world,casts[kind][0])}
    initHazards(c)
    const {marks,canWalk}=c.court
    const m=guardian(kind)
    const target=marks.find(p=>p.y>=c.court.y)
    prepare(m,id,target)
    m.move.marks=marks
    aimTell(m,target,canWalk)
    assert(m.move.mark)
    const lit=check(m)
    const [x,y]=lit.sockets.source
    assert.equal(at(lit,x-11,y),green,id)
    m.move.mark.spent=true
    const spent=check(m)
    assert(!spent.color.includes(green))
    assert.deepEqual(spent.sockets,lit.sockets)
    m.state='rest';m.time=0;m.move.broken=true
    if(id!=='torrent')assert(check(m).color.includes(green),id+' break glint missing')
  }
})

test('the palm that rises first leads the returning sweep, even across the back line',()=>{
  const m=guardian('saint')
  for(const side of [-1,1])for(const y of [95,220]){
    prepare(m,'crushLine')
    m.move.side=side
    aimTell(m,{x:240,y},()=>true)
    m.time=4
    const {left,right}=check(m).sockets
    const first=m.move.zones[side===1?1:3]
    assert.equal(left[1]<right[1],first.x<m.x)
  }
})

test('the stolen light breaks at the same hour as the world, then the crown remains',()=>{
  const m=guardian('vesper')
  const a=check({...m,notch:-2.62})
  const b=check({...m,notch:-.52})
  assert.notEqual(outline(a),outline(b))
  const fallen=beast({...m,state:'fall',dead:9,phase:2},140)
  const freed=beast({...m,redeemed:true,release:27},168)
  assert(fallen.ay<a.ay)
  assert(freed.w<fallen.w*.5)
  assert(at(freed,0,-8),'no crown at the foot of the released sun')
})

test('cel storage evicts on combined color and normal bytes',()=>{
  const book=cels(2*4*4*8)
  const paint=()=>{
    const p=new Brush(4,4)
    p.ink(0xab66ff,'beast').rect(0,0,4,4)
    return {p}
  }
  const first=book([0],paint)
  book([1],paint)
  assert.equal(book([0],paint),first)
  book([2],paint)
  assert.notEqual(book([0],paint),first)
})
