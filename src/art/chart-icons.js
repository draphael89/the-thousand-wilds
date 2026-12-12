// Heraldry on the keeper's chart. One row is one art pixel. Reflected
// wings and antlers fit a fourteen-pixel face without scaling a battle cel.
import { map } from './ink.js'

const ink = {
  k: 0x16162d,
  n: 0x2a203d,
  v: 0x49336c,
  V: 0x8962bd,
  l: 0xc8afff,
  d: 0x582739,
  a: 0xa14b30,
  o: 0xe88534,
  g: 0xffcb58,
  y: 0xffed8d,
  s: 0x6d6270,
  b: 0xb4997b,
  c: 0xf2d6a1,
  w: 0xfffbd6,
  t: 0x17425a,
  m: 0x317b83,
  f: 0x4fbdb7,
  h: 0xabffe8,
  B: 0x63c1ff,
  i: 0x37724e,
  e: 0x83bc4e,
  u: 0xd3e875,
  r: 0x831a3f,
  R: 0xe12936,
  C: 0xff6941,
  P: 0xef4a82,
  X: 0xff9fb6,
  j: 0x10101f,
}
const pen = (p, c) => p.ink(c, 'magic')
const crest = (...half) => map(half.map((row) => row + [...row.slice(0, -1)].reverse().join('')))

const masks = {
  // The flower bridge, gilt fork and parted beard survive at this scale.
  grove: crest(
    '...kk..kk...',
    '..kXPkkgk..k',
    '..kPPkko..kg',
    'k.kagkkogkow',
    'gogggggo.kky',
    '.kkakkogk..o',
    '...ok.kggk.k',
    '...gk..kocwc',
    '....kcwkkwwg',
    '....kbcwkwww',
    '.....kkkmkcw',
    '......ktfkwc',
    '.......ktmkw',
    '........ktfc',
    '.........ktw',
    '..........kk',
  ),
  ridge: crest(
    '.........kg',
    '....k...kog',
    '...kgk.kgyw',
    'k..kokkkagd',
    'gkkkggkgoyg',
    'oygggggokkd',
    'kgoygcggkPk',
    '.kagggoakXw',
    '..kgogakkgo',
    '...kdogaody',
    '....kkagkkg',
    '.....kogkkd',
    '....kogk.ko',
    '....kgk...k',
  ),
  grotto: crest(
    '.......kk...',
    'kkk....klk.k',
    'khhkk...kVkg',
    'kfhhlkk.klkg',
    'kmfklhvk.koo',
    'kVvkklhkkkgw',
    '.kltmflVkggw',
    '..kvfVVlgkoy',
    '...kklhkkkgk',
    '..kVlhBfkkgk',
    '..klhkmVk.kc',
    '...kfvkk..kk',
    '...khk......',
    '..kfk.......',
    '..kk........',
  ),
  citadel: crest(
    '...........ky',
    '...k.......kg',
    '...kk...kk.gy',
    '...kvk..kgkco',
    '....kVk.kaokg',
    'kk..kvlkkcgkk',
    'kvkkkVkVkkowy',
    '.klVVkvvnkgwc',
    '..kvkkVkngwcc',
    '...kVkknkogyw',
    '...kkvkgkkbbg',
    '....kgkwcsgkg',
    '....kakwksckk',
    '....kcgwbscko',
    '....kbgcbbckk',
    '...kkdgaggogo',
    '...kftkkbnknk',
    '....khkktmksb',
    '....kBk.kkkkt',
    '.....f......k',
  ),
}

const hood = map(
  '...............kw..',
  '.............kkwyk.',
  '...........kgwygk..',
  '..........kgoykk...',
  '.........kCCok.....',
  '........kCyCRRk....',
  '.......kCggRRrRk...',
  '......kCCRRrrrRRk..',
  '......kCRrjjjjjrk..',
  '.......kRjyjjyjrk..',
  '....kkRRRrjjjjjrk..',
  '..kkCRCCCRrkrRRCk..',
  'kkCCRRrgRRgyggRRRk.',
  'kRrrkkRCrykgykrRRk.',
  'kk..kCRrdkdoakkkRk.',
  '...kCRrrkkakok.kRk.',
  '...krrkkbk.kbk..kk.',
  '...kk..kkk.kkk.....',
)

// Northbound, the missing hour on the mantle replaces the hood's eyes.
const back = map(
  '...............kw..',
  '.............kkwyk.',
  '...........kgwygk..',
  '..........kgoykk...',
  '.........kCCok.....',
  '........kCyCRRk....',
  '.......kCCRrrrRk...',
  '......kCCRRRrrRRk..',
  '......kCRRRRRrrrk..',
  '.......krrrrrrrk...',
  '....kkRRoggggoRRk..',
  '..kkRCCCRRcrogRCk..',
  'kkCCRRrRgoRRrgRRRk.',
  'kRrrkkRCygRRgRRrRk.',
  'kk..kCRrryggRrrkRk.',
  '...kCRrrRkrkrkkkRk.',
  '...krrkkbk.kbk..kk.',
  '...kk..kkk.kkk.....',
)

const small = {
  gate: crest(
    '....kkkg',
    '...kgkgy',
    '..kgykgo',
    '..kgokkg',
    'kkkagggy',
    'kccgbbbb',
    '.kwckkkk',
    '.kcbk..k',
    '.kbsk...',
    'kggggk..',
    'kkkkkk..',
  ),
  shrine: crest(
    '....kkk',
    '.k.kgyw',
    'kgkgokt',
    'kbkgkhw',
    'kckogkt',
    'kccbogg',
    'ksbkbbk',
    'kbbgkkk',
    'kfmmfhh',
    'kkttmff',
  ),
  spring: crest(
    '.....kg',
    '....kgw',
    '..kk.kg',
    '.khfk.k',
    'kfkkhkk',
    '.k..khk',
    'kkhkkhf',
    'kfhhhhw',
    '.ktffmf',
    '..kkttk',
  ),
  breach: map(
    '.......kkgk.',
    '.kkk..kgcbk.',
    'kgck..kbsk..',
    'kcbk..kcbk..',
    'ksbk.kkbbk..',
    'kbbkkcccgk..',
    '.kkkbcbsbkk.',
    '..kcbsskkbk.',
    '..kkkkkkkkk.',
  ),
  entrance: crest(
    '.....kk',
    '...kklc',
    '..klVcg',
    '.klVvvk',
    '.kvVkjj',
    'klvkjjk',
    'kVvkjkt',
    'kvnkjfh',
    'kbbkkmm',
  ),
  village: map(
    '....kkk....',
    '..kkgcgkk..',
    '.kogckcgok.',
    'kagggggggak',
    '.kcckscgck.',
    '.kbcksbcbk.',
    '.kcbkkkbbk.',
    '.kkkkkkkkk.',
  ),
  pass: map('.....kk..', '....kgk..', '...kgwgk.', '..kogggok', '..kccsbk.', '.kkckkbk.', 'kgkkkkkkk'),
  orchard: map(
    '..kkkkk..',
    '.kcuuek..',
    'kueCoiek.',
    'kieiegick',
    'kgiCeiek.',
    '.kkiigk..',
    '...kbk...',
    '..kbbbk..',
  ),
  forest: map('.kkkkk...', '.kgogokkk', '.kgggggk.', '.kbkkkk..', '.kbk.....', '.kbk.....', 'kbcbk....'),
  ford: map('...kkk...', '..kcwck..', '.kcbggbk.', 'kbbkkkbck', 'kck...kbk', 'ktmfhffmk', '.kktttkk.'),
  aqueduct: crest('....kgk', '.kk.kyk', 'kgggggg', 'kcccbbb', 'kbkkkcb', 'ksk.kbb', 'kmffhtm'),
  spillway: crest('..k..k', '.kgk.g', 'kcbkkc', 'kbbbbc', 'kskhkf', 'kbkBkm', 'kffhhw', '.kmmff'),
}
const enclaves = {
  salt: crest(
    '....kkkgk',
    '..kkcygkc',
    '.kggbykcc',
    'kccggbkcg',
    'kgycbkgyg',
    '.kkgcbgkb',
    '...kkktmt',
    '....khfhw',
    '....kfhgw',
    '....kkmfh',
    '...kbcktt',
    '...kbsbbb',
    '..kffhhff',
  ),
  bower: map(
    '.....kkk..kkk....',
    '...kkXXPkkPXXkk..',
    '..kXXwXPPPXXPPkk.',
    '.kXXPPPkPPkXPPPrk',
    'kPPrrrkbkkbkkrrrk',
    'krrrkkscbskkkrrk.',
    '.kkk..ksbsbk.kk..',
    '.....ksbgock.....',
    '....kbsogobbk....',
    '....kbokykgsbk...',
    '...kbskkgkksbk...',
    '..kbskskkksksbk..',
    '..kk.kk...kk.kk..',
  ),
  basalt: crest(
    '......kg',
    '......ky',
    '.....kgw',
    'k....kgy',
    'kgk.kcgc',
    'kgogkbbc',
    '.koggggy',
    '..kagokc',
    '...kkcog',
    '....kckc',
    '...kgogo',
    '..kbbbbs',
    '..knvsnk',
    '...ksvkn',
    '...kfnkn',
    '....hk.k',
  ),
  abyss: crest(
    '........kg',
    '....k...ko',
    '....kvkkag',
    '...kkPVkgX',
    '..kVXXoggy',
    '.kVXoggwkj',
    'kkPoggwykj',
    'kroggwywkj',
    '.kPogggwkj',
    '..krgoooyg',
    '...kkPVkgX',
    '....kVnkro',
    '....kk..kv',
  ),
}
const asleep = { ...ink, g: 0xa2958c, y: 0xd4b693, o: 0x716072, a: 0x453957, c: 0xb2a7a2, w: 0xd3cbbc }
const released = { ...ink, P: 0x9ed997, X: 0xffee98, r: 0x38736b, V: 0x498ca7, v: 0x275163 }

// Coordinates supplied to the UI are the center of the illustration, not
// its foot. Keep the foot separately for the actual path and its pin.
function plate(p, shape, x, y, palette = ink) {
  x -= shape.width >> 1
  y -= shape.height >> 1
  for (const [u, v, w, c] of shape.runs) pen(p, palette[c]).rect(x + u, y + v, w, 1)
}
const choices = [
  [0, 0],
  [0, -3],
  [0, -6],
  [-5, -4],
  [5, -4],
  [0, 5],
  [-6, 2],
  [6, 2],
  [0, -10],
  [-9, -6],
  [9, -6],
  [-10, 0],
  [10, 0],
  [0, 9],
  [-9, 5],
  [9, 5],
  [-15, -3],
  [15, -3],
  [-12, -9],
  [12, -9],
  [0, -14],
  [-12, 9],
  [12, 9],
  [0, 14],
]
export function locate(world, project, roads) {
  const occupied = [],
    all = Object.entries(world.places).map(([key, place]) => {
      const watch = world.expeditions.find((e) => e.key === key)
      const badge = masks[key] || enclaves[watch?.kind] || small[key] || small.forest
      const { x: pinX, y: pinY } = project(place)
      return {
        key,
        pinX,
        pinY,
        id: watch?.id,
        kind: watch?.kind,
        major: !!masks[key],
        badge,
        r: Math.max(7, Math.ceil(badge.width / 2)),
      }
    })
  const spawn = project(world.spawn)
  // Give the tiny town its own stretch of road before fitting a portrait.
  for (const m of all.slice().sort((a, b) => a.r - b.r)) {
    const { pinX, pinY, badge, major } = m
    let best = Infinity
    for (const [dx, dy] of choices) {
      const x = pinX + dx,
        y = pinY + dy
      const w = badge.width >> 1,
        h = badge.height >> 1
      let cost = Math.hypot(dx, dy + 3) * (major ? 0.92 : 2)
      // Preserve a visible first turn between the hood and the Hart.
      if (m.key === 'grove') cost += Math.max(0, 30 - Math.hypot(x - spawn.x, y - spawn.y)) * 4
      if (x - w < 9 || x + w > 470 || y - h < 10 || y + h > 278) cost += 200
      for (const a of occupied) {
        const overX = w + (a.badge.width >> 1) + 3 - Math.abs(x - a.x)
        const overY = h + (a.badge.height >> 1) + 3 - Math.abs(y - a.y)
        if (overX > 0 && overY > 0) cost += 100 + overX * overY
      }
      for (const a of all)
        if (a !== m && Math.abs(x - a.pinX) <= w + 1 && Math.abs(y - a.pinY) <= h + 1) cost += 50
      for (let j = -h; j <= h; j += 2)
        for (let i = -w; i <= w; i += 2) if (roads[x + i + (y + j) * 480]) cost += major ? 1.7 : 0.62
      if (cost < best) {
        best = cost
        m.x = x
        m.y = y
      }
    }
    occupied.push(m)
  }
  return all
}

export function landmark(p, m, sim, visited, tick) {
  const { x, y, major, kind, key, badge } = m
  const run = sim.hunt?.run
  const done = run?.victories?.includes(key) || run?.attuned?.has(m.id)
  const locked = key === 'citadel' && (run?.victories?.length || 0) < 3
  const colors = done ? released : locked ? asleep : ink

  if (done) restored(p, m, tick)
  if (major || kind) {
    const r = key === 'citadel' ? 12 : major ? 10 : 8
    const dark = locked ? 0x262139 : done ? 0x114541 : 0x1f1b32
    const rim = done ? ink.y : locked ? 0x7e7487 : major ? 0xd39140 : 0x6eb2ae
    pen(p, ink.k).oval(x, y, r + 1, r + 1)
    pen(p, rim).oval(x, y, r, r)
    pen(p, dark).oval(x, y, r - 1, r - 1)
    if (major) {
      pen(p, dark).rect(x - r + 1, y - 4, r * 2 - 1, 9)
      pen(p, key === 'citadel' ? ink.s : ink.y).rect(x - 1, y - r, 3, 1)
    }
  }
  // An eyelid briefly breaks the symmetry of the lower sky.
  if (kind === 'abyss' && tick % 312 >= 298) {
    pen(p, ink.P).line(x - 7, y, x + 7, y)
    pen(p, ink.g).rect(x - 4, y, 9, 1)
    if (tick % 312 < 303 || tick % 312 > 309) pen(p, ink.y).rect(x - 1, y - 1, 3, 3)
  } else plate(p, badge, x, y, colors)
  if (key === 'citadel') {
    for (let i = 0; i < 3; i++) {
      const u = x + (i - 1) * 6,
        v = y + 9 + (i === 1 ? 1 : 0)
      const on = i < (run?.victories?.length || 0)
      pen(p, ink.k).oval(u, v, 3, 3)
      pen(p, on ? ink.g : ink.s).oval(u, v, 2, 2)
      pen(p, on ? ink.y : ink.n).oval(u, v, 1, 1)
      if (on) pen(p, ink.w).dot(u, v)
    }
  }
  if (visited.has(key) || done) {
    const u = x + (badge.width >> 1) - 1,
      v = y + (badge.height >> 1)
    pen(p, ink.k).oval(u, v, 3, 3)
    pen(p, done ? ink.y : ink.f).line(u - 2, v, u - 1, v + 1)
    pen(p, done ? ink.y : ink.h).line(u - 1, v + 1, u + 2, v - 2)
  }
}
// Stay on the foot, even beside a guardian. A pennant stem leads back to
// the actual position when the face would otherwise cover another mark.
const stances = [
  [0, -10],
  [-10, -10],
  [10, -10],
  [-13, 0],
  [13, 0],
  [0, 12],
  [-12, 11],
  [12, 11],
  [-18, -14],
  [18, -14],
  [-20, 3],
  [20, 3],
  [0, 20],
  [0, -20],
]
export function traveller(p, at, sites, sim) {
  let best = Infinity,
    x,
    y
  for (const [dx, dy] of stances) {
    const u = at.x + dx,
      v = at.y + dy
    if (u < 10 || u > 469 || v < 10 || v > 277) continue
    let score = Math.abs(dx) + Math.abs(dy + 10)
    for (const m of sites) {
      if (m.key === 'forest' && Math.hypot(at.x - m.pinX, at.y - m.pinY) < 6) continue
      const r = m.r + 9
      const d = Math.hypot(m.x - u, m.y - v)
      score += Math.max(0, r - d) * 9
    }
    if (score < best) {
      x = u - 1
      y = v
      best = score
    }
  }
  pen(p, ink.k).line(at.x, at.y, x, y, 3)
  pen(p, ink.w).line(at.x, at.y, x, y)
  pen(p, ink.k).oval(at.x, at.y, 3, 2)
  pen(p, ink.g).oval(at.x, at.y, 2, 1)
  pen(p, ink.w).dot(at.x, at.y)
  const pose = sim.dy < -0.25 ? back : hood
  const start = (u, w) => (sim.dx < -0.25 ? x + 10 - u - w : x - 9 + u)
  for (const [u, v, w] of pose.runs) pen(p, ink.w).rect(start(u, w) - 1, y - 10 + v, w + 2, 3)
  for (const [u, v, w, c] of pose.runs) pen(p, ink[c]).rect(start(u, w), y - 9 + v, w, 1)
  return { x, y }
}

const wing = [
  map(
    '..kk....kk.',
    '.kywk..kgwk',
    'kgyywkkywk.',
    '.kgwyggywk.',
    '..kogwywk..',
    '...kgyok...',
    '...kokgk...',
    '...k.k.k...',
  ),
  map(
    '........kk.',
    '....kk.kgwk',
    'kkkkgykywk.',
    'kyywwggywk.',
    '.koggwywk..',
    '..kkgyok...',
    '...kokgk...',
    '...k.k.k...',
  ),
  map(
    '........kk.',
    '.....kkkgwk',
    '....kgyywk.',
    '...kgwyywk.',
    '..kgywywk..',
    '.kgyyyok...',
    'kgwkkogk...',
    'kk..kk.k...',
  ),
]
// The same gold wings as the guide, seen from far above. Hold each
// upstroke and follow the real bends, including the detour round a ford.
export function messenger(p, points, tick) {
  if (points.length < 54) return
  const t = Math.floor(tick / 3)
  const j = 15 + Math.floor((t * 2 + points.length * 0.4) % (points.length - 30))
  const d = points[j - 4].x > points[j + 4].x ? -1 : 1
  const { x, y } = points[j]
  const cel = wing[[0, 0, 1, 2, 2, 1][t % 6]]
  for (const [u, v, w, c] of cel.runs)
    pen(p, ink[c]).rect(x + (u - 5) * d - (d < 0 ? w - 1 : 0), y + v - 8, w, 1)
}

function restored(p, m, tick) {
  const { x, y } = m
  const phase = Math.floor(tick / 6)
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.21
    const d = 11 + (i % 3)
    const u = x + Math.round(d * Math.cos(a)),
      v = y + Math.round(d * Math.sin(a))
    const bright = (i + phase) % 9 < 2
    pen(p, ink.t).oval(u, v, 2, 1)
    pen(p, bright ? ink.w : ink.f).rect(u - 1, v, 3, 1)
    pen(p, bright ? ink.w : ink.h).rect(u, v - 1, 1, 3)
    pen(p, ink.y).dot(u, v)
  }
}
