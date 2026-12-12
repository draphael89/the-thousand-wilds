import {gifts,maxHealth} from './play/gifts.js'
import { riverPath, moveFord, resetFord, threat, shadowInput } from './ford.js'
import { startle } from './wildlife.js'
import { newHunt, onRelocate, held, playStep, readWatch, awaken, revive, retreat, choose, continueAfterWin, setQuiet } from './play/combat.js'
// One call per simulation tick. Velocity lives on the ground plane, so north
// covers fewer screen pixels than east. Camera snapping belongs to presentation.
const PITCH = 0.78
const length = (x, y) => Math.hypot(x, y / PITCH)

export function simulate(world, options={}) {
  const { route } = world
  // The companion can follow the old line between the highest dial
  // and the place where this valley's inhabitants last gathered.
  const refuge = { landslide: 'breach', flood: 'spillway', exodus: 'orchard' }[world.era.cause]
  let waypoint = 1,
    touring = false
  const tourSpeed =
    route.slice(1).reduce((sum, p, i) => sum + length(p.x - route[i].x, p.y - route[i].y), 0) / (20 * 60)

  function move(dx, dy) {
    const { x, y } = sim
    if (world.canWalk(x + dx, y + dy)) {
      sim.x += dx
      sim.y += dy
    } else if (dx && world.canWalk(x + dx, y)) sim.x += dx
    else if (dy && world.canWalk(x, y + dy)) sim.y += dy
    const distance = Math.hypot(sim.x - x, sim.y - y)
    if (distance > 0) {
      sim.dx = (sim.x - x) / distance
      sim.dy = (sim.y - y) / distance
      sim.stride += distance
      sim.moving = true
    }
  }

  const sim = {
    ...world.spawn,
    dx: 0,
    dy: 1,
    stride: 0,
    tick: 0,
    moving: false,
    beacon: null,
    hunt:newHunt(world,options.mode,options.cycle),
    awaken(key){return awaken(world,sim,key)},
    revive(){return revive(world,sim)},
    retreat(){return retreat(sim)},
    choose(id){return choose(sim,id)},
    continue(){return continueAfterWin(sim)},
    quiet(on){return setQuiet(sim,on)},
    ford: riverPath(world),
    nearby() {
      if (sim.hunt.court||sim.ford.ledge || sim.ford.crossing) return
      return world.relics.find((o) => Math.hypot(o.x - sim.x, o.y - sim.y) < 54)
    },
    read() {
      const o = sim.nearby()
      if (!o) return
      const lost = { gate: 1, drowned: 0, buried: 3, source: 2 }[o.id]
      sim.beacon = world.relics.find((site) => site.id === 'watch:' + lost) ?? null
      if(sim.beacon)sim.hunt.run.revealed.add(sim.beacon.id.replace(':',''))
      if(o.id.startsWith('watch:'))sim.hunt.run.revealed.add(o.id.replace(':',''))
      sim.mothLine=null
      readWatch(sim,o.id)
      return o.id
    },
    refuge,
    passage() {
      if (sim.hunt.court||!sim.ford.friend || sim.ford.ledge || sim.ford.crossing || sim.tour || sim.ford.guide) return
      for (const from of [refuge, 'citadel']) {
        const p = world.places[from]
        if (p && Math.hypot(sim.x - p.x, sim.y - p.y) < 28) return from === refuge ? 'citadel' : refuge
      }
    },
    fly() {
      const to = sim.passage()
      if (!to || !sim.jump(to)) return false
      sim.landed = sim.tick
      return true
    },
    get tour() {
      return touring
    },
    set tour(on) {
      if (on && !touring) {
        sim.jump('forest')
        waypoint = 1
      }
      touring = Boolean(on)
    },
    jump(name) {
      if (!Object.hasOwn(world.places, name)) return false
      const { x, y } = world.places[name]
      if (!world.canWalk(x, y)) return false
      touring = false
      onRelocate(sim)
      resetFord(sim)
      sim.flock = undefined
      sim.landed = undefined
      Object.assign(sim, { x, y, beacon: null, dx: 0, dy: 1, stride: 0, moving: false })
      return true
    },
    step(dx = 0, dy = 0, run = false,commands={}) {
      const c=sim.hunt
      c.events.length=0
      if(held(c))return
      if(c.court){
        sim.tick++
        playStep(world,sim,dx,dy,run,commands)
        return
      }
      const input = shadowInput(sim, dx, dy, run)
      ;[dx, dy, run] = input
      sim.tick++
      if (!sim.ford.ledge) startle(world, sim, threat(sim))
      sim.moving = false
      const travelling=sim.ford.guide||sim.ford.crossing||sim.ford.ledge
      if(moveFord(sim,dx,dy,run)){
        if(!travelling&&sim.ford.crossing)onRelocate(sim)
        return
      }
      if (touring) {
        const next = route[waypoint]
        const x = next.x - sim.x,
          y = next.y - sim.y
        const t = Math.min(1, tourSpeed / (length(x, y) || 1))
        move(x * t, y * t)
        if (t === 1 && ++waypoint === route.length) touring = false
        // A changed world may have lost its bridge. Never warp over an obstruction.
        if (!sim.moving && (x || y)) touring = false
      }else if(!c.quiet&&!sim.ford.guide){
        playStep(world,sim,dx,dy,run,commands)
      }else if (dx || dy) {
        const speed = (run ? 2.55 : 1.43) / Math.max(1, Math.hypot(dx, dy))
        move(dx * speed, dy * speed * PITCH)
      }
    },
  }
  sim.hunt.quiet=!!options.quiet&&sim.hunt.mode!=='eclipse'
  if(options.cycle>0&&Object.hasOwn(gifts,options.inherit)&&!gifts[options.inherit].return){
    sim.hunt.run.gifts.push(options.inherit)
    sim.hunt.hp=maxHealth(sim.hunt.run)
  }
  return sim
}
