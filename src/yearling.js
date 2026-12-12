// A small visitor to the old flower road. It answers a traveller's footsteps
// by bounding a short distance, then glances back; never run it on render time.
import { map, painter } from './art/ink.js'

const colors = {
  k: 0x171529,
  n: 0x38243a,
  a: 0x70403c,
  o: 0xb36239,
  g: 0xed964c,
  b: 0xdda478,
  c: 0xffdd9f,
  w: 0xfff4cc,
  h: 0xd5ffd3,
  t: 0x443c55,
}
const body = map(
  '....ggg.....ccgg.',
  '..gcggggggggggggg',
  '.gcwgggwggwgggggg',
  'cggggwgggggggggoc',
  'cgooogggogcoooocc',
  '.goooogooooobcccb',
  '.goaobbbccccccoaa',
  '..aaoobbbbbaaaaa.',
  '...nnaaaannn.....'
)
const head = map(
  '.....c....',
  'cg...cg...',
  '.cg..cgg..',
  '.gggggggo.',
  '..gcggggo.',
  '..gggkkgg.',
  '...ogkggcck',
  '..ooggccckk',
  '..oggcccca.',
  '.oggcca....',
  'gggccb.....',
  'ggccb......'
)
const lowHead = map(
  '.cg........',
  '..gg..cc...',
  '..ggggggg..',
  '.gggccggg..',
  'ggggggkkgo.',
  'ogggggkggc.',
  'aogggogggck',
  '.ooccbcccak',
  '...cbbaaa..'
)
const tail = map('wwc..', '.wwwc', '..wcc', '...cb')
const tailLow = map('..cc', '.cww', 'cww.', 'cw..')
const ankle = map('kk', 'nk')
const poses = new Map()
// Offsets are from the centre of the torso. Contact, dip, push from the
// hind hoof, two extended holds, gather, forefoot and full landing.
const leaps = [
  { lift: 0, front: [5, 4, 8, 10], rear: [-8, 5, -3, 10], reach: 0 },
  { lift: -2, front: [3, 4, 4, 8], rear: [-9, 4, -6, 8], reach: 1 },
  { lift: 1, front: [8, 4, 6, 7], rear: [-9, 5, -12, 11], reach: 0 },
  { lift: 5, front: [10, 3, 14, 4], rear: [-10, 4, -15, 5], reach: 2 },
  { lift: 6, front: [9, 3, 13, 7], rear: [-9, 2, -13, 4], reach: 3 },
  { lift: 4, front: [8, 4, 10, 9], rear: [-5, 3, -4, 7], reach: 2 },
  { lift: 0, front: [5, 5, 6, 10], rear: [-4, 3, 0, 8], reach: 1 },
  { lift: -1, front: [2, 4, 2, 9], rear: [-5, 4, -2, 9], reach: 0 },
]
export function yearling(dir, cel, look = false) {
  const key = (cel + 1) * (look ? 19 : 1) * dir
  if (poses.has(key)) return poses.get(key)
  const kit = painter(50, 45, dir, colors, 37, 'petal')
  const { p, put, limb, dot } = kit
  const walking = cel >= 3
  const pose = walking ? leaps[cel - 3] : { lift: 0, front: [5, 5, 6, 10], rear: [-8, 5, -6, 10], reach: 0 }
  const y = -12 - pose.lift
  function leg(near, front) {
    const [x1, y1, x2, y2] = front ? pose.front : pose.rear
    const du = near ? 0 : front ? -3 : 3
    const foot = y + y2 - (near ? 0 : 1)
    const path = [
      [front ? 5 : -5, y],
      [x1 + du, y + y1],
      [x2 + du, foot],
    ]
    limb(path, [front ? 3 : 4, 2, 2], near ? 'b' : 'a', near ? 'a' : 'n')
    put(ankle, x2 + du - 1, foot)
  }
  leg(false, true)
  leg(false, false)
  put(walking || cel === 2 ? tail : tailLow, -11, y - 4)
  put(body, -8, y - 4)
  leg(true, false)
  leg(true, true)
  const low = cel === 1 || walking
  put(low ? lowHead : head, (look ? -1 : 3) + pose.reach, y + (low ? -6 : -12), look)
  if (cel === 2) {
    dot('h', look ? 2 : 9, y - 7)
    dot('w', -10, y - 5)
  }
  const cropped = p.cropped()
  poses.set(key, cropped)
  return cropped
}

const journeys = new WeakMap()
function path(world) {
  if (journeys.has(world)) return journeys.get(world)
  const e = world.expeditions?.find((o) => o.kind === 'bower')
  if (!e) return
  const line = world.trails.find((o) => o.watch === e.id && !o.bypass)
  if (!line) return
  const steps = []
  let length = 0
  for (let i = 1; i < line.points.length; i++) {
    const a = line.points[i - 1],
      b = line.points[i]
    const dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy / 0.78)
    if (!d) continue
    steps.push({ a, dx, dy, d, from: length })
    length += d
  }
  const home = { dir: e.dir, steps, end: Math.max(66, length - 77) }
  journeys.set(world, home)
  return home
}

export function startleYearling(world, sim) {
  const route = path(world)
  if (!route) return
  const herd = sim.flock
  const deer = herd.yearling ?? (herd.yearling = { stride: 59, leg: 0, wait: 0, run: 0 })
  if (deer.run > 0 && deer.wait === 0) {
    deer.run--
    deer.stride = Math.min(route.end, deer.stride + 2.93)
    while (route.steps[deer.leg + 1]?.from < deer.stride) deer.leg++
    if (!deer.run || deer.stride === route.end) {
      deer.wait = 12
      deer.run = 0
    }
  }
  const { a, dx, dy, d, from } = route.steps[deer.leg]
  const k = (deer.stride - from) / d
  deer.x = a.x + dx * k
  deer.y = a.y + dy * k
  if (deer.wait > 0) deer.wait--
  else if (!deer.run && deer.stride < route.end) {
    const near = (sim.x - deer.x) ** 2 + ((sim.y - deer.y) / 0.78) ** 2
    if (near < 81 ** 2) {
      deer.wait = 8
      deer.run = 40
    }
  }
}

export function smallDeer(world, sim) {
  const deer = sim.flock?.yearling
  if (!deer || Math.abs(sim.x - deer.x) > 405 || Math.abs(sim.y - deer.y) > 255) return
  const route = path(world)
  const running = deer.run > 0 && deer.wait === 0
  const look = !running && deer.stride > 60 && sim.tick % 192 < 134
  const cel = running
    ? 3 + (Math.floor((40 - deer.run) / 2.5) % 8)
    : deer.wait > 0
      ? 2
      : look
        ? 0
        : sim.tick % 211 < 83
          ? 1
          : 0
  return {
    id: 'bower/yearling',
    type: 'bird',
    x: deer.x,
    y: deer.y,
    shadowSize: 8,
    p: yearling(route.dir, cel, look),
  }
}
