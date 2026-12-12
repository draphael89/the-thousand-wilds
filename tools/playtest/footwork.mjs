// Isolated clearance check for planted ground shapes in the faster phase.
// Sample legal actor placements, wait six ticks after tracking stops, then
// ask if *any* eight-way walk can get clear before release. This is an upper
// bound for picking a direction, not an input replay. Deliberately exclude
// attack commitment, shifting bodies, old hazards, parries and invincibility.
import { createWorld } from '../../src/world.js'
import { courtFor, actors } from '../../src/play/valley.js'
import { PITCH, TAU, direction, distance, turn, offset, segmentDistance, slide } from '../../src/play/space.js'
import { moves, aimTell } from '../../src/play/patterns.js'
import { initHazards } from '../../src/play/hazards.js'

const attacks = {
  grove:{charge:230, rake:53, briars:290},
  ridge:{fist:113, crushLine:146},
  grotto:{flight:216, blossoms:289},
  citadel:{torrent:310, talon:62, charge:230, skyfall:290},
}
const headings = Array.from({length:8}, (_,i) => TAU*i/8)
const stats = {}

function inside(s,z) {
  if (z.type === 'lane') return segmentDistance(s,z,z.end) < z.r+4
  if (distance(s,z) > z.r+4) return false
  return z.type !== 'arc' || Math.abs(turn(z.angle,direction(z,s))) <= z.span/2+.1
}

function sample(court, m, s, id) {
  const row = stats[court.key+' '+id] ??= {samples:0, covered:0, walk:0, run:0}
  const move = m.move = {...moves[id], id, marks:court.marks, side:court.seed%2?1:-1}
  aimTell(m,s,court.canWalk)
  const deadline = Math.round(Math.round(move.tell*.85)*move.lock/move.tell) - 6
  const blocked = p => move.zones.some(z => inside(p,z))
  function clear(speed) {
    for (const a of headings) {
      const p = {...s}
      for (let tick=0; tick<deadline; tick++) {
        slide(p,court.canWalk,Math.cos(a)*speed,Math.sin(a)*speed*PITCH)
        if (distance(p,m) < actors[m.kind].size+14) break
        if (!blocked(p)) return true
      }
    }
    return false
  }
  row.samples++
  const safe = !blocked(s)
  if (safe) row.covered++
  if (safe || clear(1.75)) row.walk++
  if (safe || clear(2.58)) row.run++
}

for (const seed of ['solstice','wild-01','wild-03','wild-23']) {
  const world = createWorld(seed)
  for (const [key, list] of Object.entries(attacks)) {
    const court = courtFor(world,key)
    const kind = court.species
    initHazards({court})
    for (let i=0; i<16; i++) {
      const theta = i*TAU/16
      let r = 0
      while (court.canWalk(offset(court,theta,r).x,offset(court,theta,r).y)) r+=2
      for (const fraction of [.27,.72,.96]) {
        const s = offset(court,theta,r*fraction)
        for (const a of headings) for (const gap of [actors[kind].size+17,53,86,138]) {
          const m = {...offset(s,a,gap),kind,seed:court.seed,boss:true,plan:2}
          if (!court.canWalk(m.x,m.y)) continue
          for (const [id,reach] of Object.entries(list)) if (gap<=reach) sample(court,m,s,id)
        }
      }
    }
  }
}
console.log(JSON.stringify(stats,null,2))
