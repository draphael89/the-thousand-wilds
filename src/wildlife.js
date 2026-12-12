import { Brush } from './brush.js'
import { hashString, makeRng } from './vendor/rng.js'
import { smallDeer, startleYearling } from './yearling.js'

const { abs, sin, cos, PI, round, floor, max, min } = Math
const grounds = new WeakMap(),
  poses = new Map()
const journey = 372

// A white heron fishes a shallow lip, often with a younger bird downstream.
// Habitat belongs to the seed. Flight times belong to this playthrough.
function heronries(world) {
  if (grounds.has(world)) return grounds.get(world)
  const list = []
  const seed = hashString('herons/' + world.seed)
  const bridge = world.bridges?.find((o) => o.id === 'bridge:0')
  if (!world.waterAt) return list
  const crossing = bridge?.y ?? 0
  const shore = (y, side, depth) => {
    const row = world.waterAt(y)
    const x = round(row.x + side * (row.half - min(depth, (row.half - row.bar) * 0.44)))
    return { x, y, dir: -side }
  }
  for (let j = -4; j <= 6; j++) {
    const r = makeRng(seed + 983 * j)
    const y0 = j === 0 ? crossing - r.int(35, 46) : j === 1 ? 103 : j * 173 + r.int(-36, 36)
    const row = world.waterAt(y0)
    const side = j === 0 && row.bar && bridge ? Math.sign(bridge.x - row.x) || 1 : r.pick([-1, 1])
    const birds = []
    const count = j === 0 ? 2 : j === 1 ? 1 : r.int(1, 3)
    for (let k = 0; k < count; k++) {
      const y = y0 - k * r.int(13, 17)
      const spot = shore(y, side, r.int(6, 8) + (k % 2) * 13)
      if (
        world.sample(spot.x, y).grotto > 0.2 ||
        world.bridges?.some((b) => abs(y - b.y) < 29) ||
        world.cascades.some((f) => y >= f.y - f.height - 15 && y <= f.y + 13)
      )
        continue
      birds.push({
        ...spot,
        id: 'heron/' + j + '/' + k,
        phase: r.int(0, 226),
        span: r.int(78, 109),
        delay: k * 5,
      })
    }
    if (birds.length) list.push({ birds, nearPass: abs(y0 - crossing) < 165 })
  }
  // Feeding birds gather on the sheltered side of a bar, never in deep
  // water. Their presence helps a walker read how far the flood reached.
  const flat = world.expeditions?.find((e) => e.kind === 'salt')
  if (flat) {
    const r = makeRng(flat.seed ^ 3407)
    for (let i = 0; i < 3; i++) {
      const birds = []
      for (let k = 0; k < 22 && birds.length < 2; k++) {
        const u = [-248, 42, 203][i] + r.int(-61, 62),
          v = r.int(33, 100)
        const x = flat.x + flat.dir * u,
          y = flat.y + v
        const t = world.sample(x, y)
        if (t.river > -5 || t.river < -14 || birds.some((b) => abs(b.x - x) < 26)) continue
        birds.push({
          id: 'salt/heron/' + i + '/' + k,
          x,
          y,
          dir: -flat.dir,
          phase: r.int(0, 220),
          span: r.int(69, 97),
          delay: birds.length * 5,
        })
      }
      if (birds.length) list.push({ birds, nearPass: false })
    }
  }
  grounds.set(world, list)
  return list
}

export function startle(world, sim, shadow = 0) {
  if (sim.ford?.ledge) return
  const sites = heronries(world)
  const flights = sim.flock ?? (sim.flock = [])
  startleYearling(world, sim)
  for (let i = 0; i < sites.length; i++) {
    if (flights[i] !== undefined && sim.tick - flights[i] < journey + 56) continue
    const { birds, nearPass } = sites[i]
    const radius = sim.moving ? 60 : 36
    if (
      (nearPass && shadow > 0.08) ||
      birds.some((b) => (b.x - sim.x) ** 2 + 1.6 * (b.y - sim.y) ** 2 < radius * radius)
    )
      flights[i] = sim.tick
  }
}

// Keep the bend in the neck when the shoulders rise. The outer primaries
// trail the elbow. The beak dips to the water only on the last fishing pose.
function heron(dir, pose, air) {
  const key = dir * (1 + pose + (air ? 5 : 0))
  if (poses.has(key)) return poses.get(key)
  const p = new Brush(42, 38, 21, 31)
  const ink = 0x142134,
    pearl = 0xfff6de,
    blue = 0x8cbbca,
    flame = 0xff9732
  const line = (x, y, u, v, w) => p.line(x * dir, y, u * dir, v, w)
  if (air) {
    p.ink(ink, 'bark', 0, 0.4)
    line(-3, -8, -13, -6, 1)
    line(-4, -8, -11, -4, 1)
  } else {
    p.ink(0x83d9c6, 'water', 0, -0.7).oval(0, 0, 6, 1)
    p.ink(0x296d7d, 'water', -0.3, 0.15).line(-3, 0, 4, 0)
    p.ink(ink, 'bark')
    line(1, -8, 2, 0, 1)
    line(-2, -8, -3, -1, 1)
  }
  function wing(side) {
    const a = (pose * PI) / 4
    const height = round(-9 + side * 4 - 10 * cos(a))
    const reach = side * 4 - 1
    for (let i = 0; i < 5; i++) {
      const x = reach - 7 + i * 2,
        y = height + round(2.2 * sin(a - 0.34 * i) + abs(i - 2) * 0.85)
      p.ink(ink, 'leaf', 0.4, 0)
      line(-3 + i, -9, x - 2, y, 3)
      p.ink(side === 1 ? pearl : blue, 'leaf', -0.35, -0.62)
      line(-3 + i, -9, x - 1, -9 + (y + 9) * 0.73, 2)
    }
  }
  if (air) wing(-1)
  p.ink(ink, 'leaf', 0.1, 0.46).oval(0, -8, 6, 3)
  p.ink(blue, 'leaf', 0.08, 0.12).oval(0, -9, 5, 3)
  p.ink(pearl, 'leaf', -0.38, -0.71).oval(dir, -10, 4, 2)
  if (!air) {
    p.ink(ink, 'leaf', 0.44, 0.26)
    line(-3, -9, -7, -7, 2)
    p.ink(blue, 'leaf', -0.29, -0.4)
    line(-5, -9, 1, -9, 2)
    p.ink(pearl, 'leaf', -0.52, -0.61)
    line(-4, -10, 1, -11, 1)
  }
  const headX = air ? 7 : [5, 7, 9, 10, 11][pose]
  const headY = air ? -12 : [-18, -16, -13, -9, -5][pose]
  const joint = air ? 4 : [1, 2, 4, 6, 7][pose]
  const bend = air ? -11 : round((-11 + headY) * 0.5 - 1)
  p.ink(blue, 'leaf', 0.32, 0.21)
  line(3, -8, joint, bend, 3)
  line(joint, bend, headX, headY, 3)
  p.ink(pearl, 'leaf', -0.5, -0.49)
  line(3, -9, joint, bend, 2)
  line(joint, bend, headX, headY, 2)
  p.oval(headX * dir, headY, 3, 2)
  p.ink(flame, 'petal', -0.5, -0.52)
  line(headX + 2, headY, headX + 7, air ? headY : headY + pose + 1, 1)
  p.ink(ink, 'bark').dot((headX + 1) * dir, headY)
  p.ink(0xed4e31, 'petal').rect((headX - 2) * dir, headY - 2, 2, 1)
  if (air) wing(1)
  const b = p.cropped()
  poses.set(key, b)
  return b
}

export function flock(world, sim) {
  if (sim.ford?.ledge) return []
  const result = [],
    sites = heronries(world)
  const fawn = smallDeer(world, sim)
  if (fawn) result.push(fawn)
  for (let i = 0; i < sites.length; i++)
    for (const b of sites[i].birds) {
      const elapsed = sim.tick - (sim.flock?.[i] ?? -Infinity) - b.delay
      const air = elapsed >= 0 && elapsed < journey
      const a = air ? (elapsed * 2 * PI) / journey : 0
      const x = b.x + b.dir * b.span * sin(a),
        y = b.y + 34 * (cos(a) - 1)
      const lift = round(61 * sin(0.5 * a))
      const peck = (sim.tick + b.phase) % 227
      const pose = air ? floor(elapsed / 4) % 8 : max(0, min(4, 6 - floor(abs(peck - 75) / 5)))
      const dir = b.dir * (cos(a) >= 0 ? 1 : -1)
      const held = heron(dir, pose, air)
      result.push({ id: b.id, type: 'bird', x, y, lift, p: air ? { ...held, ay: held.ay + lift } : held })
    }
  return result
}
