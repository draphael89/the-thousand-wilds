import {thresholds,firebird,blueFlight} from './art/guide.js'
import {courtGround} from './art/court.js'
import {actorsOnRoad,groundSignals,foreground,affinity} from './art/battle.js'
import {colorWord} from './brush.js'
import {vitals,lifeBar} from './art/hud.js'
import { overlook } from './overlook.js'
import { shadow as cast, flight, steps, omen, breeze } from './ford.js'
import { flock } from './wildlife.js'
import { Brush, MAT } from './brush.js'
import { flora } from './flora.js'
import { geology, masonry, cascade, ramps, escarpment, cavern } from './masonry.js'
import { bloom, ground, land, road, TILE } from './terrain.js'
import { traveller } from './traveller.js'
import { SIZE } from './world.js'
import { hashString, hash2 } from './vendor/rng.js'
import { illuminate } from './light.js'

const { floor, round, min, max, sin, abs } = Math
const dims = {
  ancient: [408, 370, 204, 342],
  house: [112, 114, 56, 91],
  citadel: [244, 217, 122, 185],
  fruit: [62, 62, 31, 52],
  watch: [144, 150, 72, 130],
  mouth: [308, 148, 154, 120],
  cascade: [312, 94, 156, 72],
  tree: [200, 190, 100, 165],
  rock: [60, 44, 30, 35],
  bush: [56, 44, 28, 35],
  gate: [168, 150, 84, 130],
  bridge: [240, 144, 120, 64],
  pillar: [56, 112, 28, 98],
  cliff: [174, 109, 87, 96],
  vault: [144, 160, 72, 140],
  shrine: [96, 95, 48, 78],
  torch: [42, 60, 21, 50],
}
const boundsOf = (o) =>
  o.extent || dims[o.ancient ? 'ancient' : o.id === 'buried' ? 'vault' : o.id.startsWith('watch:') ? 'watch' : o.type] ||
  dims.bush
function bake(o) {
  const p = new Brush(...boundsOf(o))
  if (['tree', 'bush', 'flower', 'fern', 'fruit'].includes(o.type)) flora(p, o)
  else if (o.type === 'mouth') cavern(p, o)
  else if (o.type === 'rock') geology(p, o)
  else if (o.type === 'cliff') escarpment(p, o)
  else if (o.type === 'cascade') cascade(p, o)
  else masonry(p, o)
  const cropped = p.cropped()
  if (p.ribbon) {
    cropped.ribbon = p.ribbon.cropped()
    cropped.votive = p.votive
  }
  return cropped
}

function cache(limit) {
  const map = new Map()
  let bytes = 0
  const weight = (p) =>
    p.color.byteLength + p.form.byteLength + (p.eco?.byteLength || 0) + (p.ribbon ? weight(p.ribbon) : 0)
  return {
    get(key, build) {
      let v = map.get(key)
      if (v) map.delete(key)
      else {
        if (map.size >= limit) {
          const oldest = map.keys().next().value
          bytes -= weight(map.get(oldest))
          map.delete(oldest)
        }
        v = build()
        bytes += weight(v)
      }
      map.set(key, v)
      return v
    },
    get size() {
      return map.size
    },
    get bytes() {
      return bytes
    },
    clear() {
      map.clear()
      bytes = 0
    },
  }
}

export function scene(canvas) {
  const W = canvas.width,
    H = canvas.height,
    frame = new Brush(W, H)
  const eco = new Uint32Array(W * H),
    contact = new Uint32Array(W * H)
  const layers = [frame.color, frame.form, eco, contact].map((t) => new Uint8Array(t.buffer))
  const shade = illuminate(canvas)
  const pages = cache(112),
    bodies = cache(820)
  let occluded = 0
  let previous,
    stats = {}
  function terrain(world, X, Y) {
    for (let y = floor(Y / TILE) * TILE; y < Y + H; y += TILE)
      for (let x = floor(X / TILE) * TILE; x < X + W; x += TILE) {
        const p = pages.get(x + ',' + y, () => ground(world, x, y))
        const l = max(0, X - x),
          r = min(TILE, X + W - x)
        for (let j = max(0, Y - y); j < min(TILE, Y + H - y); j++) {
          const a = j * TILE + l,
            b = j * TILE + r,
            i = (y + j - Y) * W + x - X + l
          frame.color.set(p.color.subarray(a, b), i)
          frame.form.set(p.form.subarray(a, b), i)
          eco.set(p.eco.subarray(a, b), i)
        }
      }
  }
  function shadow(o, X, Y) {
    const { p } = o
    if (o.type === 'cascade' || o.type==='ghost'||o.lift > 40) return
    const u = round(o.x) - X,
      v = round(o.y) - Y
    const small = o.type==='foe'|| ['bush', 'rock', 'hero', 'flower', 'fern', 'bird'].includes(o.type)
    const r = o.shadowSize??(
      o.type === 'bird'
        ? 4
        : o.ancient
          ? 46
          : o.type === 'citadel'
            ? 76
            : o.type === 'house'
              ? 33
              : o.width
                ? o.width / 2
                : o.type === 'tree'
                  ? 24
                  : o.type === 'gate'
                    ? 55
                    : small
                      ? 8
                      : 11)
    let f = o.type === 'bridge' ? 20 : small ? 3 : 6
    if(o.foe?.boss){
      f=o.foe.kind==='hart'?6:8
      // A soft projected silhouette under the raised body. Reinforce
      // each planted hoof independently while the others leave the earth.
      for(const foot of p.feet||[]){
        if(o.lift||foot.lifted>1)continue
        for(let j=-1;j<=1;j++)for(let k=-4;k<=4;k++){
          const x=u+foot.x+k, y=v+foot.y+j
          if(x>=0&&x<W&&y>=0&&y<H&&k*k+j*j*7<15)contact[y*W+x]=235
        }
      }
      for(let j=0;j<p.h;j+=2){
        const rise=p.ay-j
        const row=v+round(rise*.17)-3
        if(row<1||row>H-2)continue
        for(let i=0;i<p.w;i+=2){
          if(!p.color[j*p.w+i])continue
          const col=u+i-p.ax+round(rise*.36)
          if(col<1||col>W-2)continue
          const k=row*W+col
          const shade=round(101*max(.15,1-rise/127))
          for(const a of [k,k+1,k+W,k+W+1])if(contact[a]<shade)contact[a]=shade
        }
      }
    }
    for (let y = -f; y <= f; y++) {
      if (v + y < 0 || v + y >= H) continue
      const span = round(r * Math.sqrt(1 - (y / f) ** 2))
      for (let x = max(-span, -u); x <= min(span, W - 1 - u); x++) {
        const i = (v + y) * W + u + x
        const a = round((o.foe?.boss?130:195) - 55 * ((x * x) / (r * r) + (y * y) / (f * f)))
        if ((contact[i] & 255) < a) contact[i] = a
      }
    }
    if (o.type === 'bridge') {
      // The throat casts on the channel, the piers on the shore.
      for (let y = 16; y < 45; y++) {
        if (v + y < 0 || v + y >= H) continue
        for (let x = max(-r + 2, -u); x < min(r + 6, W - u); x++) {
          const i = (v + y) * W + u + x,
            lip = abs(x) < r * 0.61 ? 36 : 43
          if (y < lip) contact[i] = 192
        }
      }
    }
    if (o.type === 'mouth') {
      for (let y = max(-57, -v); y < min(8, H - v); y++)
        for (let x = max(-r, -u); x < min(r, W - u); x++)
          contact[(v + y) * W + u + x] = round(194 * min(1, (y + 57) / 20, (9 - y) / 17))
    }
    if (small || o.type === 'bridge') return
    // Project the silhouette onto the ground toward the southeast.
    for (let j = 0; j < Math.min(p.h, p.ay); j += 2) {
      const h = p.ay - j,
        x0 = u - p.ax + round(h * 0.48),
        y = v + round(h * 0.36)
      if (y < 0 || y >= H) continue
      for (let k = max(0, -x0); k < min(p.w, W - x0); k++)
        if (p.color[j * p.w + k]) {
          const i = y * W + x0 + k
          if ((contact[i] & 255) < 154) contact[i] = 154
          if (frame.color[i] >>> 24 === MAT.water) contact[i] |= 0xb0000000
        }
    }
  }
  function stamp(o, X, Y, t, player) {
    const ghost=o.type==='ghost', flash=o.flash
    const ally=o.type==='hero'
    const shine=flash?colorWord(ally?0xffb4ad:0xffffdf,MAT.magic):0
    const after=ghost?colorWord(o.faint>4?0xd02b46:0xffad47,MAT.magic):0
    const { p } = o
    const x0 = round(o.x) - p.ax - X,
      y0 = round(o.y) - p.ay - Y
    const phase = t * 1.6 - o.x * 0.028 + o.y * 0.012
    const occludes = o.type !== 'hero' && o.type !== 'bridge' && o.y > player.y && abs(o.x - player.x) < p.w + 16
    for (let y = max(0, -y0); y < min(p.h, H - y0); y++) {
      const h = max(0, p.ay - y)
      const wind = o.type === 'tree' || o.type === 'fruit' ? round(min(1.5, h / 93) * sin(phase + h * 0.014)) : 0
      const silk = o.ribbonInfo
      const dy = silk ? y - p.ay - silk.y : -1
      const offset = dy > 0 ? round(3.2 * min(1, dy / silk.h) ** 1.55 * sin(phase * 1.36 - dy * 0.066)) : 0
      const x = x0 + wind + offset
      const depth = (min(255, h * 2) << 8) | (min(255, max(0, round((o.y - Y) * 0.53 + 20))) << 16)
      for (let k = max(0, -x); k < min(p.w, W - x); k++) {
        const j = y * p.w + k,
          c = p.color[j]
        if (!c) continue
        if(o.release){
          const h=(p.h-y)/p.h
          if((o.release-32)*.04>h+.31*hash2(k,y,7))continue
        }
        if(ghost) {
          // Preserve the direction of the hem. Avoid a solid afterimage
          // that could be mistaken for another character.
          const rim=!k||k===p.w-1||!y||!p.color[j-1]||!p.color[j-p.w]
          if(o.faint>7||!rim&&((k+y*3+o.faint)%7)<4+o.faint)continue
          if(rim&&o.faint>4&&(y+o.faint)%3!==0)continue
        }
        const u = x + k,
          v = y0 + y,
          i = v * W + u
        if(!ally&&(frame.color[i]>>>24)===MAT.beast&&o.type!=='foe'&&player.hunt?.combat){
          // Preserve an engaged opponent as a cool silhouette if a stalk
          // or roof crosses it. Distant wildlife stays behind the scenery.
          if(Math.abs(X+u-player.x)<119&&Math.abs(Y+v-player.y)<122){
            frame.form[i]=(frame.form[i]&0xff00ffff)|0x720000
            continue
          }
        }
        if (occludes && frame.color[i] >>> 24 === MAT.coat) {
          // A cool silhouette behind the roof keeps the traveller trackable.
          if(o.type==='foe'||ghost)continue
          if (((frame.form[i] >>> 16) & 255) !== 114) occluded++
          frame.form[i] = (frame.form[i] & 0xff00ffff) | 0x720000
          continue
        }
        if((shine||o.release)&&o.foe){
          // Preserve internal planes of large creatures during a hit stop.
          const light=o.release?min(.91,o.release*.017):o.foe.boss?.24:.43
          const r=Math.round((c&255)*(1-light)+255*light)
          const g=Math.round((c>>>8&255)*(1-light)+237*light)
          const b=Math.round((c>>>16&255)*(1-light)+198*light)
          frame.color[i]=(MAT.magic<<24)|(b<<16)|(g<<8)|r
        }else frame.color[i] = shine||after||c
        frame.form[i] = p.form[j]
        contact[i] = depth
      }
    }
  }
  // Move the world as one integer plate during a heavy impact. Duplicate
  // edge texels and shift the light origin with it. The HUD stays planted.
  function kick(dx,dy) {
    for(const b of [frame.color,frame.form,eco,contact]){
      if(dy>0){
        b.copyWithin(W*dy,0)
        for(let j=0;j<dy;j++)b.copyWithin(j*W,dy*W,(dy+1)*W)
      }else if(dy<0){
        b.copyWithin(0,-dy*W)
        for(let j=H+dy;j<H;j++)b.copyWithin(j*W,(H-1)*W,H*W)
      }
      if(dx)for(let v=0;v<W*H;v+=W){
        if(dx>0){
          b.copyWithin(v+dx,v,v+W-dx)
          b.fill(b[v+dx],v,v+dx)
        }else{
          b.copyWithin(v,v-dx,v+W)
          b.fill(b[v+W+dx-1],v+W+dx,v+W)
        }
      }
    }
  }
  function render(world, sim, opt) {
    if (world !== previous) {
      pages.clear()
      bodies.clear()
      previous = world
    }
    const { camX: X, camY: Y, gallery } = opt
    const t = floor(opt.time * 9) / 9,
      lights = [],
      objects = []
    if (sim.ford?.ledge && !gallery) {
      overlook(frame, world, sim)
      shade(layers, 0, 0, [], { ...opt, view: 'albedo' }, world.places)
      stats = {
        objects: 0,
        lights: 0,
        patches: pages.size,
        artCache: bodies.size,
        cacheBytes: bodies.bytes + pages.bytes,
      }
      return
    }
    const c=sim.hunt
    const fighting=c&&!gallery&&!c.quiet&&!sim.tour&&!sim.ford?.guide&&!sim.ford?.crossing
    const court=!gallery&&c?.court
    let scenery=world.places
    const pass = gallery||court ? null : cast(sim)
    const hero = { id: '~', type: 'hero', x: sim.x, y: sim.y, p: traveller(sim, world.era.breakAngle) }
    hero.flash=fighting&&(c.flinch>6||(c.immune>12&&c.clock-c.lastHurt<42&&c.clock%8<2))
    occluded = 0
    contact.fill(0)
    const lamp = (x, y, r, strength) => {
      if (x + r >= X && y + r >= Y && x - r < X + W && y - r < Y + H) lights.push(x, y, r, strength)
    }
    const add = (input) => {
      const o = input.id === 'buried' ? { ...input, type: 'vault' } : input
      const p = bodies.get(o.cacheKey || o.id, () => bake({ ...o, cause: world.era.cause }))
      objects.push({ ...o, p })
      if (o.id === 'breach') lamp(o.x, o.y - 52, 51, 1.31)
      if (o.type === 'mouth') for (const d of [-1, 1]) lamp(o.x + d * (o.gap + 14), o.y - 23, 37, -1.06)
      if (o.type === 'torch') lamp(o.x, o.y - 27, 31, 0.47 + 0.068 * sin(t * 4))
      if (o.type === 'gate') lamp(o.x, o.y - (o.form === 'terrace' ? 63 : 83), 34, 0.44)
      if (o.type === 'house' && o.ember) lamp(o.x, o.y - 23, 44, 0.78)
      if (o.type === 'citadel') {
        lamp(o.x, o.y - 72, 56, 1.23)
        for (const d of [-1, 1]) lamp(o.x + d * 40, o.y - 22, 36, -0.78)
      }
      if (o.type === 'vault') {
        lamp(o.x, o.y - 60, 60, 0.97)
        for (const d of [-1, 1]) lamp(o.x + d * 46, o.y - 27, 44, -0.75)
      }
      if (o.type === 'shrine') lamp(o.x, o.y - (o.forecourt ? 40 : 32), 47, o.district==='salt'||o.district==='abyss'?-.68:.83)
      if (o.type === 'tree' && o.biome === 'grotto') lamp(o.x, o.y - 50 * o.size, 58, -1.09)
    }
    if(court){
      scenery=courtGround(frame,eco,sim,lamp)
      actorsOnRoad(objects,sim,X,Y,lamp)
      objects.push(hero)
      lamp(sim.x,sim.y-9,33,.14)
    }else if (!gallery) {
      terrain(world, X, Y)
      bloom(frame, world, X, Y, t, sim)
      for (let cy = floor((Y - 154) / SIZE); cy <= floor((Y + H + 348) / SIZE); cy++)
        for (let cx = floor((X - 374) / SIZE); cx <= floor((X + W + 207) / SIZE); cx++)
          for (const o of world.chunk(cx, cy)) {
            const [w, h, ax, ay] = boundsOf(o)
            const fringe = o.ancient ? 166 : o.type === 'tree' ? 90 : o.type === 'citadel' ? 90 : 64
            if (
              o.x - X < ax - w - fringe ||
              o.x - X > W + ax + fringe ||
              o.y - Y < ay - h - fringe ||
              o.y - Y > H + ay + fringe
            )
              continue
            add(o)
          }
      for (const f of world.cascades || [])
        if (f.y > Y - 20 && f.y < Y + H + 80 && abs(f.x - X - W / 2) < W / 2 + 155) {
          const q = world.sample(f.x, f.y)
          add({
            ...f,
            id: 'fall' + f.y,
            type: 'cascade',
            biome: q.grotto > 0.5 ? 'grotto' : q.ridge > 0.5 ? 'ridge' : 'forest',
          })
        }
      // A gold arc opens at both ends of a recovered flight path. Keep
      // the inner ring under the traveller and let the sparks rise through it.
      if (sim.ford.friend) {
        for (const end of [world.places.citadel, world.places[sim.refuge]]) {
          if (!end || abs(end.x - X - W / 2) > W / 2 + 49 || abs(end.y - Y - H / 2) > H / 2 + 50) continue
          const x = end.x - X,
            y = end.y - Y,
            angle = world.era.breakAngle
          lamp(end.x, end.y - 6, 45, 0.78 + 0.15 * sin(t * 4))
          for (let k = 0; k < 88; k++) {
            const a = angle + 0.38 + k * 0.063
            const dx = Math.cos(a),
              dy = sin(a)
            frame.ink(k % 4 === 0 ? 0xfff3ad : 0xf2b24b, 'gold', 0, -0.81, 1, 0.67)
            frame.line(x + dx * 24, y + dy * 10, x + dx * (k % 8 === 0 ? 30 : 25), y + dy * (k % 8 === 0 ? 13 : 10))
            if (k % 7 === 0)
              frame
                .ink(0xffe36d, 'glow', 0, -0.5, 1, 0.92)
                .rect(x + dx * 20, y + dy * 7 - ((t * 12 + k * 3) % 22), 1, 2)
          }
        }
      }
      if(fighting)actorsOnRoad(objects,sim,X,Y,lamp)
      objects.push(...flock(world, sim), hero)
      lights.unshift(
        round(sim.x),
        round(sim.y) - 14,
        46,
        0.22 + world.sample(sim.x, sim.y).grotto * 0.84 + (1 - opt.day) * 1.02
      )
    } else {
      frame.ink(0x394953, 'soil').rect(0, 0, W, H)
      eco.fill(0)
      const names = ['forest', 'ridge', 'grotto']
      if (gallery === 'citadel' || gallery === 'ancient') {
        for (let i = 0; i < 2; i++) {
          const id = gallery + i
          add({
            id,
            seed: hashString(id + world.seed),
            type: gallery === 'ancient' ? 'tree' : gallery,
            ancient: gallery === 'ancient',
            biome: i === 0 ? 'forest' : 'ridge',
            wet: i ? 0.24 : 0.86,
            age: 0.5,
            size: 2.16,
            x: X + 120 + i * 240,
            y: Y + 250,
            breakAngle: world.era.breakAngle,
          })
        }
      } else if (gallery === 'watch') {
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 4; i++) {
            const id = 'watch:' + i,
              key = 'sheet/' + id + '/' + j
            add({
              id,
              cacheKey: key,
              forecourt: true,
              type: 'shrine',
              seed: hashString(key + world.seed),
              x: X + i * 120 + 60,
              y: Y + 132 + j * 144,
              biome: ['forest', 'forest', 'ridge', 'grotto'][i],
              age: j ? 0.72 : 0.28,
              wet: i ? 0.3 : 0.8,
              size: 0.98,
              breakAngle: world.era.breakAngle,
            })
          }
      } else if (gallery === 'palette') {
        const colors = [...Object.values(land), ...Object.values(road), ...Object.values(ramps)]
        colors.forEach((row, j) =>
          row.forEach((c, i) => frame.ink(c, 'stone').rect(17 + 64 * i, 10 + 22 * j, 60, 18))
        )
      } else {
        const cols =
          { mouth: 2, house: 5, bridge: 2, tree: 4, gate: 3, vault: 3, cascade: 3, cliff: 3, shrine: 5 }[gallery] ??
          8
        const rows = ['gate', 'vault', 'mouth'].includes(gallery) ? 2 : 3
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            const id = 'sheet/' + gallery + '/' + j + '/' + i
            add({
              id,
              seed: hashString(id + world.seed),
              type: gallery,
              biome: ['vault', 'mouth'].includes(gallery) ? 'grotto' : names[(i + j) % 3],
              wet: i / cols,
              x: X + round((W * (i + 0.5)) / cols),
              y: Y + round(((j + 1) * H) / rows) - (gallery === 'bridge' ? 44 : 12),
              gap: 36,
              aqueduct: gallery === 'bridge' && i === 1 && j === 1,
              width: { mouth: 152, cascade: 70, bridge: i ? 176 : 100 }[gallery] ?? 101,
              height: (gallery === 'cliff' ? 47 : 20) + (i + j) * 3,
              size: gallery === 'tree' ? 0.63 + 0.074 * (i % 3) : 1,
              age: i / cols,
            })
          }
      }
    }
    objects.sort(
      (a, b) => (a.type === 'bridge' ? -1e5 : a.y) - (b.type === 'bridge' ? -1e5 : b.y) || (a.id < b.id ? -1 : 1)
    )
    for (const o of objects) shadow(o, X, Y)
    if (!gallery&&!court) steps(frame, sim, X, Y, t)
    if(fighting&&!court&&opt.hud!==false)thresholds(frame,sim,world,X,Y,lamp)
    if(fighting)groundSignals(frame,c,X,Y)
    if(court)affinity(frame,objects,c,X,Y,lamp)
    const player = gallery ? { x: Infinity, y: Infinity } : sim
    for (const o of objects) {
      stamp(o, X, Y, t, player)

      if (o.p.ribbon) stamp({ ...o, p: o.p.ribbon, ribbonInfo: o.p.votive }, X, Y, t, player)
    }
    if (!gallery&&!court) {
      if(sim.beacon)blueFlight(frame,sim,world,X,Y,lamp)
      // Flight orbits stay fixed to flowering shrubs. The traveller scatters
      // the pair without introducing state tied to visibility or chunk order.
      for (const o of objects)
        if (o.type === 'bush' && o.seed % 17 === 0) {
          const cave = o.biome === 'grotto'
          for (let i = 0; i < 2; i++) {
            const a = t * 1.32 + (o.seed % 157) + i * 2.4
            const flee = max(0, 1 - Math.hypot(o.x - sim.x, o.y - sim.y) / 51)
            const x = round(o.x - X + sin(a) * (13 + flee * 19))
            const y = round(o.y - Y - 15 - flee * 19 + sin(a * 1.56) * 6 + i * 3)
            const beat = round(2 * sin(a * 7))
            frame.ink(cave ? 0x65ffff : 0xffce51, 'petal', 0, -0.65, 1, 0.45)
            frame.line(x, y, x - 2, y - beat, 2)
            frame.line(x, y, x + 2, y - beat, 2)
            frame.ink(cave ? 0xceb7ff : 0xa53642, 'petal').rect(x, y - 1, 1, 3)
          }
        }
      // Rare, world-anchored pollen in the shafts.
      for (let j = floor((Y - 24) / 48); j <= (Y + H + 24) / 48; j++)
        for (let i = floor((X - 24) / 48); i <= (X + W + 24) / 48; i++) {
          const a = hash2(i, j, 14),
            b = hash2(i, j, 823)
          if (a < 0.45) continue
          const x = round(i * 48 + b * 44 + 10 * sin(t * 0.8 + i + j) - X),
            y = round(j * 48 + a * 46 + 7 * sin(t + b * 34) - Y)
          if (x >= -1 && x < W && y >= 0 && y < H && sin(t * 1.4 + a * 71) > 0.08)
            frame.ink(0xffec8c, 'glow', 0, 0, 1, 0.86).rect(x, y, 2, 1)
        }
    }
    if (!gallery) {
      if(!court)breeze(frame, sim, X, Y, t, world)
      if(!court){
        flight(frame, sim, X, Y)
        omen(frame, contact, sim, X, Y, pass)
        if(fighting&&opt.hud!==false)firebird(frame,sim,world,X,Y,lamp)
      }
      if(fighting)foreground(frame,sim,X,Y,lamp)
    }
    let pushX=0,pushY=0
    if(court&&c.shake>1&&!opt.reduce&&opt.view==='final'){
      pushX=round(.48*c.shake*Math.sin(c.clock*2.43))
      pushY=round(.37*c.shake*Math.cos(c.clock*2.17))
      kick(pushX,pushY)
    }
    if(fighting&&opt.view==='final'&&opt.hud!==false){
      vitals(frame,c,opt.reduce,!opt.touch)
      if(c.court&&c.foes[0].hp>0)lifeBar(frame,c)
    }
    shade(layers, X-pushX, Y-pushY, lights, opt, scenery)
    stats = {
      occluded,
      objects: objects.length,
      lights: min(144, lights.length / 4),
      patches: pages.size,
      artCache: bodies.size,
      cacheBytes: bodies.bytes + pages.bytes,
    }
  }
  return { render, stats: () => stats }
}
