import {distance, direction, segmentDistance} from './space.js'
import {actors} from './valley.js'

// These are the carved hours on the projected dials in art/platform.js.
// Keep their coordinates in world space. Rebuild on retry, even if the
// game keeps the same court object (and its baked artwork).
export function initHazards(c) {
  c.hazards=[]
  const floor=c.court
  const missing=Math.round(floor.notch*6/Math.PI)
  const right=floor.seed&1?1:-1
  floor.marks=[]
  function place(kind,hours,radius,pitch,dy){
    for(const hour of hours){
      const bearing=hour*Math.PI/6
      const x=Math.round(floor.x+Math.cos(bearing)*radius)
      const y=Math.round(floor.y-dy+Math.sin(bearing)*radius*pitch)
      floor.marks.push({x,y,r:13,kind,spent:false})
    }
  }
  if(floor.key==='ridge'){
    const hours=[3,6+right,12-right,9].filter(i=>(i-missing)%12!==0)
    place('brass',hours,103,.492,6)
  }else if(floor.key==='grotto'){
    place('pearl',[3,7+right,11+right],112,.505,6)
  }else if(floor.key==='citadel'){
    place('shadow',[missing,missing+6],103,.473,11)
  }
}

// A counter can catch the first blow. The ground keeps its imprint, winds
// up separately, and can be crossed or vacated before the second pulse.
// A patch cannot keep hitting a player trapped in it.
export function plantHazards(c,m) {
  const a=m.move, born=c.clock
  const put=(kind,zone,r,delay,life)=>{
    const arm=born+delay+(c.mode==='story'?12:0)
    c.hazards.push({...zone,r,kind,born,arm,until:arm+life})
  }
  for(const [i,z] of a.zones.entries()){
    if(m.kind==='hart'&&a.id==='charge'&&!c.court.posts.some(p=>p.cracked)){
      // Before the first root tears free, the charge leaves a living
      // furrow. A mirror can stop the rack, but step sideways afterwards.
      const crossing=Math.ceil(distance(z,z.end)/a.speed)
      put('briar',z,14,Math.max(35,crossing+8),49)
    }
    if(a.id==='briars')put('briar',z,20,32,46)
    // The cocoon unwinds before the next dive plants. Its first hit and
    // its echo share one recovery window. Standing on a spent cocoon
    // must never buy another immunity window against the dive.
    if(a.id==='blossoms')put('pearl',z,19,30,c.mode==='story'?19:31)
    if(a.id==='skyfall')put('shadow',z,20,31,48)
    if(a.id==='fist'&&!a.mark)put('brass',z,22,34,38)
    if(a.id==='crushLine'&&c.court.canWalk(z.x,z.y)){
      const beat=a.side>0?i:a.zones.length-1-i
      put('brass',z,19,29+beat*5,29)
    }
    if(a.id==='torrent'&&distance(z,z.end)>4)put('shadow',z,10,33,40)
  }
}

// A lifted palm must actually hit the dial, a dive must reach its pearl.
// Mirroring a charge early interrupts it and leaves the mark intact.
function breakMark(c,m,{fx,tone,impact}) {
  const a=m.move, p=a.mark
  if(!p||p.spent||!['fist','flight','charge'].includes(a.id))return
  if(a.id!=='fist'&&distance(m,p)>p.r+7)return
  p.spent=true
  p.born=c.clock
  c.hazards=[]
  fx(c,'break',p,33,{big:true})
  tone(c,'seal',p,{name:p.kind})
  tone(c,'break',p)
  impact(c,5,3)
  // Hold the impact cel for the strike before the wrist falls or the
  // wings sag. The change of phase and a finishing blow take precedence.
  a.broken=true
}

function stagger(c,m,hurtFoe) {
  const a=m.move
  hurtFoe(c,m,10,a.angle,0,'seal')
  if(m.hp<=0||m.state==='change')return
  m.stagger=67
  m.poise=actors[m.kind].break
  m.state='stunned';m.move=null;m.time=0;m.walk=false
}

export function stepHazards(c,s,hooks) {
  const m=c.foes[0]
  // A perfect step with Echo of Noon can freeze the exact frame of
  // contact. Register the plate before pausing the rest of the field.
  if(m.state==='rest'&&m.time===0)breakMark(c,m,hooks)
  if(c.slow){
    for(const z of c.hazards){z.born++;z.arm++;z.until++}
    return
  }
  if(m.state==='rest'&&m.time===6&&m.move.broken)stagger(c,m,hooks.hurtFoe)
  if(!c.hazards.length||m.hp<=0)return
  c.hazards=c.hazards.filter(z=>c.clock<z.until&&!(m.opened&&z.kind==='briar'&&z.type==='lane'))
  for(const z of c.hazards){
    if(z.hit||c.clock<z.arm)continue
    const reach=z.type==='lane'?segmentDistance(s,z,z.end):distance(s,z)
    if(reach>z.r+4)continue
    const hp=c.hp
    hooks.hitHero(c,s,m,1,direction(m,s),null,true)
    if(c.hp<hp)z.hit=true
    if(!c.hp)return
  }
}
