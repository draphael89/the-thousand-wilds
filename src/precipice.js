// A glimpse into the space below a broken road. No camera or second walkable
// layer is involved. Cut the sky to the very same field that stops the feet.
import { Brush, MAT } from './brush.js'
import { skyPainters } from './skyline.js'
import { hash2, makeRng, valueNoise as noise } from './vendor/rng.js'

const { abs, floor, round, sin, cos, min, max } = Math
const ramp = (r, k) => r[max(0, min(r.length - 1, round(k)))]
const dusk = [0x756898, 0x9d79a1, 0xcc8aa7, 0xe9aa9d, 0xffc696, 0xffe1ac, 0xfff5d1]
const storm = [0x283163, 0x393b72, 0x53598e, 0x7879a8, 0x8caacf, 0xb1d9e4, 0xffdfa4]
const basalt = [0x19182b, 0x29223b, 0x423048, 0x714354, 0xad5d53, 0xf69b65]
const stone = [0x0c1128, 0x161836, 0x202350, 0x38386d, 0x575995, 0x8577b3]
const nebula = [0x070c24, 0x0c1132, 0x151741, 0x271b50, 0x492263, 0x743776, 0xa15789]
const ice = [0x0a1030, 0x131746, 0x142861, 0x12457d, 0x226393, 0x428cb0, 0x6cbeca]

// The same mountain and cloud grammar as the overlook. This panorama
// belongs to the gorge in world space. Keep only its color, one seed deep.
let atmosphere
function* paintElevation(e) {
  const width = 1632,
    height = 704
  const p = new Brush(width, height)
  const r = makeRng(e.seed ^ 177),
    d = e.dir
  const x0 = d > 0 ? 480 : 1152,
    y0 = 352
  const { bank, island } = skyPainters(p, { seed: e.seed, r, sunX: x0 + 145 * d, width, height })
  const col = (c) => p.ink(c, 'distance')
  const level = e.cause === 'flood' ? -19 : e.cause === 'exodus' ? 6 : 0
  const rain = e.cause === 'flood'
  const last = e.cause === 'exodus'
  const x = (u) => x0 + d * u,
    y = (v) => y0 + v + level
  // Yellow opens between distant ridges. Every lower rank closes a little
  // more of it, shifting through coral and violet into the basalt's shadow.
  for (let j = 0; j < height; j++)
    col(ramp(rain ? storm : dusk, 3 + (j - y0 + 130) / 29)).rect(0, j, width, 1)
  yield
  for (let i = 0; i < width; i++) {
    const v = noise(i / 63, 0.25, e.seed) * 41 + 31 * noise(i / 23, 0.61, e.seed + 15)
    const q = noise(i / 38, 0.74, e.seed + 119) * 38 + 39 * noise(i / 104, 0.18, e.seed + 61)
    const a = y(-103 - v),
      b = y(-61 - q)
    col(rain ? 0x83a3c0 : 0xe99993).rect(i, a, 1, y(-55) - a)
    col(rain ? 0x606c9d : 0xc67995).rect(i, b, 1, y(-55) - b)
    for (let k = 0; k < 2; k++) {
      const peak = k ? a : b
      const drop = round(9 + 10 * noise(i / 9, 1.1, e.seed + 22))
      const tilt = noise(i / 23, k, e.seed + 51)
      if (tilt < 0.58)
        col(rain ? (k ? 0x6b92b9 : 0x515981) : k ? 0xe1919f : 0x9d6796).line(
          i,
          peak,
          i + round(0.55 * drop),
          peak + drop
        )
      if (tilt > 0.64)
        col(rain ? (k ? 0xb1cdce : 0x97b2c6) : k ? 0xffc199 : 0xe49091).line(
          i,
          peak,
          i + round(0.4 * drop),
          peak + drop
        )
    }
  }
  yield
  // A bank need only reach the lower edge of the next one.
  bank(y(-70), 23, rain ? [0xffe2a7, 0xbddade, 0x88b2cb] : [0xffedbc, 0xffcb8d, 0xffac85], 0.74, y(-21))
  yield
  const far = rain
    ? [0x4a5a8a, 0x54719f, 0x7895b6, 0xe2ad9d, 0xffe795]
    : [0x845484, 0xa86286, 0xc47486, 0xf3a47c, 0xffe795]
  const mid = rain
    ? [0x29265b, 0x443f80, 0x786293, 0xb57589, 0xffcf75]
    : [0x443365, 0x673e75, 0xa85675, 0xdd7a6a, 0xffcf75]
  const near = [0x2a2351, 0x393268, 0x585189, 0xbd657b, 0xffb57d]
  for (let i = -3; i < 9; i++) {
    const reach = 143 * i + r.int(-21, 21)
    island(x(reach), y(r.int(-82, -37)), r.int(9, 21), r.int(24, 47), r.int(7, 14), far)
  }
  yield
  bank(y(-38), 17, rain ? [0xf5d3ac, 0x89b7cf, 0x676caa] : [0xffd990, 0xffab7e, 0xed7881], 0.89, y(26))
  yield
  // Three tiers of a causeway span the cloud sea. Arrival, collapse and
  // departure leave different openings through the spandrels.
  for (let i = -19; i <= 41; i++) {
    const center = x(26 * i)
    const base = y(-24 + round(16 * sin(i * 0.31)))
    const rising = round(5 * cos(i * 0.31))
    if (hash2(i, 18, e.seed) < (e.cause === 'landslide' ? 0.34 : 0.13)) continue
    col(mid[0]).rect(center - 3, base, 7, 83)
    col(mid[2]).rect(center - 2, base, 2, 65)
    col(mid[3]).rect(center - 3, base, 1, 56)
    col(mid[0]).rect(center - 5, base, 11, 5)
    for (let j = 0; j <= 26; j++) {
      const h = floor(17 * (1 - Math.sqrt(1 - ((j - 13) / 13) ** 2)))
      const u = center + d * j,
        b = base + round((j * rising) / 26)
      col(mid[0]).rect(u, b, 1, h + 4)
      col(mid[2]).dot(u, b + h + 4)
      col(0xf9ad76).dot(u, b)
    }
    col(mid[0]).rect(center - 1, base - 6, 3, 7)
    col(mid[4]).dot(center, base - 6)
    col(mid[2]).rect(center - 4, base + 16, 9, 3)
  }
  island(x(r.int(-163, -119)), y(r.int(-54, -18)), 34, 73, 23, mid, !last)
  island(x(r.int(163, 225)), y(r.int(-7, 9)), 43, 80, 21, mid, true)
  island(x(415), y(-41), 52, 100, 22, mid, true)
  yield
  bank(y(7), 31, rain ? [0xcad8e9, 0x8698bf, 0x5f669c] : [0xffbe85, 0xed8781, 0xbe5f82], 1.13, y(81))
  yield
  bank(y(58), 37, rain ? [0x9fb7d1, 0x6a77aa, 0x4e4980] : [0xff9d78, 0xcf627c, 0x844c7f], 1.43, y(155))
  yield
  island(x(114), y(99), 22, 69, 14, near, e.cause === 'flood')
  island(x(-228), y(116), 53, 107, 21, near, false)
  bank(y(130), 43, rain ? [0x7778a7, 0x53477e, 0x352d5d] : [0xdc7081, 0x8b4e83, 0x45376d], 1.97, y(266))
  yield
  bank(y(241), 44, [0x8b5284, 0x523e76, 0x322b5c], 2.29)
  return { e, width, x: e.x - x0, y: e.y - y0, color: p.color }
}

// Paint one bank per approach frame, without changing any sampled outcome.
// A cold camera jump drains the same generator before revealing the ledge.
function prepare(e, warm) {
  if (atmosphere?.e !== e) atmosphere = { e, work: paintElevation(e) }
  while (atmosphere.work) {
    const entry = atmosphere.work.next()
    if (entry.done) atmosphere = entry.value
    if (warm) break
  }
  return atmosphere
}

function cloudSea(p, ox, oy, e) {
  const a = prepare(e, false)
  p.ink(0x443769, 'distance')
  p.form.fill(p.f)
  const x = ox - a.x
  const first = max(0, -x),
    last = min(p.w, a.width - x)
  p.color.fill(p.c)
  for (let j = 0; j < p.h; j++) {
    const i = (j + oy - a.y) * a.width + x
    if (i + first < 0 || i + last > a.color.length || first >= last) continue
    p.color.set(a.color.subarray(i + first, i + last), j * p.w + first)
  }
}

// The same threshold seen under the first canopy lies at an impossible
// depth, with a line of tiny cloaks still crossing towards it.
function drownedRoad(p, e, notch) {
  const d = e.dir
  const ink = 0x111334,
    mid = 0x252456,
    face = 0x443369,
    edge = 0x7c5684
  const gold = 0xaf7393
  const col = (c) => p.ink(c, 'distance')
  const base = -303,
    y = -2
  const u = (a) => (base + a) * d
  // The piers disappear into stars rather than ending in the air.
  for (let j = -4; j <= 6; j++) {
    const x = j * 16,
      h = y + round(6 * sin(0.31 * j))
    const side = hash2(j, 18, e.seed) > 0.26
    if (e.cause === 'landslide' && j !== 0 && !side) continue
    col(ink).rect(u(x) - 2, h, 5, 32)
    col(mid).rect(u(x) - 1, h, 3, 39)
    col(face).rect(u(x) - 2, h, 1, 17)
    col(edge).rect(u(x) - 3, h + 6, 7, 1)
    for (let i = 0; i < 16; i++) {
      const a = x + i,
        drop = round(9 * (1 - Math.sqrt(1 - ((i - 8) / 8) ** 2)))
      col(ink).rect(u(a), h, 1, 3 + drop)
      col(face).dot(u(a), h + drop + 3)
      col(edge).dot(u(a), h)
    }
  }
  for (const s of [-1, 1]) {
    const x = u(s * 17),
      h = e.cause === 'landslide' && s === d ? 19 : 36
    col(ink).rect(x - 4, y - h, 9, h + 1)
    col(mid).rect(x - 3, y - h, 4, h)
    col(face).rect(x - 4, y - h, 1, h)
    for (let j = 1; j <= 2; j++) {
      const v = y - round(h * j * 0.43)
      col(mid).rect(x - 6, v, 12, 3)
      col(edge).rect(x - 5, v, 10, 1)
    }
    col(ink).poly([
      [x - 5, y - h],
      [x, y - h - 11],
      [x + 5, y - h],
    ])
    col(edge).line(x - 5, y - h, x, y - h - 11)
    col(mid).line(x, y - h, x + 6 * s, y - h + 6)
  }
  for (let j = -15; j <= 15; j++) {
    const top = round(12 * Math.sqrt(1 - (j / 15) ** 2))
    col(ink).rect(u(j), y - top - 19, 1, 7)
    col(face).dot(u(j), y - top - 13)
  }
  for (let j = 0; j < 62; j++) {
    const a = notch + 0.4 + j * 0.09,
      c = cos(a),
      s = sin(a)
    col(j % 5 === 0 ? gold : edge).line(
      u(0) + c * 10,
      y - 34 + s * 10,
      u(0) + c * (j % 5 ? 12 : 16),
      y - 34 + s * (j % 5 ? 12 : 16)
    )
  }
  col(mid).oval(u(0), y - 34, 8, 8)
  col(ink).oval(u(0), y - 34, 6, 6)
  col(gold).oval(u(0), y - 34, 2, 2)
  const n = e.cause === 'exodus' ? 8 : e.cause === 'flood' ? 3 : 1
  for (let i = 0; i < n; i++) {
    const x = u(-8 - 6 * i),
      b = y - 3 - i * 0.41
    col(ink).poly([
      [x - 2, b],
      [x, b - 7],
      [x + 2, b],
    ])
    col(0xb45580).line(x - d, b - 4, x - 2 * d, b - 1)
    col(0xffb99e).dot(x + d, b - 4)
  }
}

// The iris is an inhabited place in the pit, not a HUD or a jump scare.
// Nested orbits continue behind the shoreline. A ring has a missing hour.
const center = (e) => ({ x: e.x + e.dir * (144 + (e.seed % 16)), y: e.y - 62 + ((e.seed >>> 5) % 19) })
function undersky(p, ox, oy, e, notch) {
  const hub = center(e),
    x0 = hub.x - ox,
    y0 = hub.y - oy,
    seed = e.seed
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const u = x - x0,
        v = y - y0
      const strand = v + u * 0.37 + 33 * sin(u / 65)
      const f = noise(u / 114, strand / 31, seed)
      const tuft = noise(u / 35, strand / 13, seed + 63)
      const l =
        3.1 * f +
        1.8 * tuft +
        0.65 * noise(u / 12, strand / 7, seed + 8) +
        1.12 * max(0, 1 - abs(strand) / 74)
      const c = ramp(f > (e.cause === 'flood' ? 0.82 : 0.56) ? nebula : ice, l - 1.41)
      p.ink(c, 'distance').dot(x, y)
    }
  p.ax = x0
  p.ay = y0
  const stars = [0xc8d4ea, 0x8597d2, 0x6dcdee, 0xe187c4, 0x8a6ba6]
  for (let j = floor((-y0 - 6) / 12); j <= (p.h - y0 + 6) / 12; j++) {
    for (let i = floor((-x0 - 6) / 13); i <= (p.w - x0 + 6) / 13; i++) {
      const key = hash2(i, j, seed)
      if (key < 0.44) continue
      const x = i * 13 + round(hash2(i, j, seed + 2) * 12)
      const y = j * 12 + round(hash2(i, j, seed + 1) * 11)
      p.ink(stars[floor(key * 13) % 5], 'distance').dot(x, y)
      if (key > 0.964) {
        p.line(x - 2, y, x + 2, y)
        p.line(x, y - 3, x, y + 3)
        p.ink(0xffefbf, 'distance').rect(x, y - 1, 1, 2)
      }
    }
  }
  if (abs(x0 - 303 * e.dir - p.w / 2) < p.w / 2 + 121 && abs(y0 - p.h / 2) < p.h / 2 + 73)
    drownedRoad(p, e, notch)
  const colors = [0x6b609a, 0x84659a, 0x604d86, 0x48467f]
  for (let i = 0; i < 4; i++) {
    const rx = 89 + i * 26,
      ry = 47 + i * 24,
      slope = i % 2 ? -0.18 : 0.09
    for (let j = 0; j < 790; j++) {
      const a = notch + 0.48 + j * 0.0073
      const x = cos(a) * rx,
        y = sin(a) * ry + slope * x
      if (abs(x + x0 - p.w / 2) > p.w / 2 + 7 || abs(y + y0 - p.h / 2) > p.h / 2 + 7) continue
      if (j % 43 > i * 3 || i === 0) p.ink(colors[i], 'distance').dot(x, y)
      if (j % 43 === 0) {
        p.ink(j % 3 ? 0x9c638e : 0xe7ad8c, 'distance').line(x, y, x * 1.03, y * 1.04)
        if (i === 1 && j % 2 === 0) p.oval(x, y, 2, 2)
      }
    }
  }
}

// A row of cliff faces hangs below each dry overhang. Look into the apron
// above a tile to continue those faces across its seam without a saved edge.
export function precipice(p, world, ox, oy, deep) {
  const e = world.expeditions[deep ? 3 : 2]
  const below = new Brush(p.w, p.h)
  if (deep) undersky(below, ox, oy, e, world.era.breakAngle)
  else cloudSea(below, ox, oy, e)
  const rock = deep ? stone : basalt
  const q = {}
  for (let i = 0; i < p.w; i++) {
    const x = ox + i
    let y0 = oy - 100
    if (!p.color[i]) {
      for (let j = 1; j <= 72; j++) {
        if (world.sample(x, oy - j, q).chasm >= 0) {
          y0 = oy - j + 1
          break
        }
      }
    }
    const width = deep ? 11 : 17
    const drift = noise(x / 63, 3, e.seed)
    const fold = (x + 3618 + round(drift * 19)) / width
    const f = fold - floor(fold)
    const seam = hash2(floor(fold), 8, e.seed)
    const height = round((deep ? 17 : 28) + 17 * seam + 16 * drift)
    const turn = f < 0.27 ? -0.6 : f < 0.68 ? -0.12 : 0.52
    for (let j = 0; j < p.h; j++) {
      const idx = j * p.w + i
      if (p.color[idx]) {
        y0 = oy + j + 1
        continue
      }
      const dy = oy + j - y0
      if (dy < height) {
        const ledge = dy <= 1
        const k = ledge ? 4.1 : f < 0.09 ? 0 : 3.09 - turn * 1.9 + seam * 0.46 - (2.27 * dy) / height
        p.ink(ramp(rock, k), 'stone', turn, ledge ? -0.72 : 0.19, 0.93 - (0.35 * dy) / height)
        if (!deep && f > 0.1 && f < 0.24 && seam < 0.125) p.ink(0x97e5d9, 'foam', -0.2, 0.16, 0.7)
        p.color[idx] = p.c
        p.form[idx] = p.f
      } else {
        p.color[idx] = below.color[idx]
        p.form[idx] = below.form[idx]
      }
    }
  }
}

const iris = [0x25163e, 0x5d1a53, 0xa62e5b, 0xe14857, 0xfa7451, 0xffb25a, 0xffd580, 0xffffbb]
const ember = [0x2a133a, 0x521a48, 0x983138, 0xc76736, 0xfba743, 0xffdb64, 0xffecad, 0xfff6df]
const drowned = [0x151844, 0x222068, 0x3f3894, 0x4a6fc9, 0x5babdd, 0x74efed, 0xbcfff6, 0xfffee0]
const peace = [0x131644, 0x222a65, 0x254a94, 0x216aab, 0x1fb0c0, 0x58e3d6, 0x9ffbe8, 0xe6ffff]
const lids = [0x090d29, 0x2e1749, 0x702256, 0xbd4162, 0xe88673, 0xffc279]

// Swifts fly below the lip, disappearing behind real rock and returning
// over the far span. The restored road brings a second flight up from below.
function thermal(frame, e, X, Y, t, restored) {
  if (
    !e ||
    Math.abs(e.x - X - frame.w / 2) > frame.w / 2 + 448 ||
    Math.abs(e.y - Y - frame.h / 2) > frame.h / 2 + 267
  )
    return
  const dot = (x, y) => {
    if (
      x < 0 ||
      y < 0 ||
      x >= frame.w ||
      y >= frame.h ||
      frame.color[y * frame.w + x] >>> 24 !== MAT.distance
    )
      return
    frame.dot(x, y)
  }
  for (let i = 0; i < (restored ? 13 : 6); i++) {
    const d = i < 6 ? e.dir : -e.dir
    const j = i < 6 ? i : i - 6
    const phase = ((t * (i < 6 ? 17 : 21) + j * 14 + (e.seed % 781)) % 890) - 445
    const x = round(e.x - X + phase * d + 6 * sin(i))
    const y = round(e.y - Y + (i < 6 ? -69 : 85) + (i % 2 ? -1 : 1) * j * 2.7 + 16 * sin(phase / 93))
    const wing = round(1.45 * cos(t * 5 + i))
    frame.ink(i < 6 ? 0x452e55 : 0xffddb2, 'distance')
    dot(x, y)
    for (const dir of [-1, 1]) {
      dot(x + dir, y - 1)
      dot(x + dir * 2, y + wing - 1)
      if (i % 2 === 0) dot(x + dir * 3, y + wing - 2)
    }
  }
}

// Anchor even the gaze to world coordinates. A still camera pan does not
// wake the star. Its pupils contract when you step close, then stop following
// you when the keeper's pact has been made.
export function watchful(frame, world, X, Y, t, sim) {
  const stair = world.expeditions?.[2]
  if (atmosphere && atmosphere.e !== stair) atmosphere = undefined
  if (stair) {
    if (Math.abs(stair.x - X - frame.w / 2) < 806 && Math.abs(stair.y - Y - frame.h / 2) < 660)
      prepare(stair, true)
    thermal(frame, stair, X, Y, t, sim?.hunt?.run.attuned.has(stair.id))
  }
  const e = world.expeditions?.[3]
  if (!e) return
  const hub = center(e),
    x0 = hub.x - X,
    y0 = hub.y - Y
  if (x0 < -97 || x0 > frame.w + 97 || y0 < -82 || y0 > frame.h + 82) return
  const still = sim?.hunt?.run.attuned.has(e.id)
  const dist = sim ? Math.hypot(e.x - sim.x, e.y - sim.y) : 0
  const notice = still ? 0 : max(0, min(1, (344 - dist) / 229))
  const blink = (t + (e.seed % 12)) % 13.6
  const lid = still ? 0 : 1 - max(0, 1 - abs(blink - 7.3) / 0.38)
  const open = (0.17 + 0.83 * notice) * lid
  const look = (notice * 11) / (Math.hypot(sim?.x - hub.x, sim?.y - hub.y) || 1)
  const aimX = sim ? round((sim.x - hub.x) * look) : 0
  const aimY = sim ? round((sim.y - hub.y) * look * 0.67) : 0
  const pulse = round((1 + sin(t * 1.85)) * 2)
  const r = still ? peace : e.cause === 'exodus' ? ember : e.cause === 'flood' ? drowned : iris
  const fold = still ? peace : e.cause === 'flood' ? drowned : lids
  const project = (u, v, c) => {
    const i = (y0 + v) * frame.w + x0 + u
    if (
      x0 + u < 0 ||
      x0 + u >= frame.w ||
      y0 + v < 0 ||
      y0 + v >= frame.h ||
      frame.color[i] >>> 24 !== MAT.distance
    )
      return
    frame.ink(c, 'distance')
    frame.color[i] = frame.c
    frame.form[i] = frame.f
  }
  for (let u = -80; u <= 80; u++) {
    const w = 1 - (u / 80) ** 2
    const height = (38 * open + 2) * w
    const shift = 0.16 * cos(e.breakAngle) * u + sin(u / 40) * 2
    for (let v = floor(shift - height - 6 * w) - 1; v <= shift + height + 6 * w; v++) {
      const a = v - shift
      const rim = height - abs(a)
      const dx = u - aimX,
        dy = v - aimY
      const d = Math.sqrt(dx * dx + dy * dy)
      let color
      if (rim < 0) color = ramp(fold, 4.1 + rim + (a < 0 ? 1 : 0))
      else if (d > 33) {
        const vein = noise(u / 13, (a + 0.22 * u) / 5, e.seed)
        color = ramp(still ? peace : nebula, 1 + 5 * vein + (2 * rim) / (height + 1) - d / 26)
      } else {
        const theta = Math.atan2(dy, dx)
        const flame = sin(theta * 49 + d * 0.092) + 0.65 * sin(theta * 29 - d * 0.15) + 0.43 * sin(theta * 84)
        const pupil = Math.sqrt(dx * dx * (e.cause === 'exodus' ? 2.4 : 5) + dy * dy * 0.5)
        const rank = (33 - d) * 0.18 + flame * 0.92
        color =
          pupil < 14 + pulse ? 0x07091e : ramp(r, d > 30 ? 4 - flame : pupil < 19 + pulse ? 7 : rank + 2)
        if ((dx + 9) ** 2 + (dy + 11) ** 2 < 16 || (dx + 15) ** 2 + (dy + 5) ** 2 < 3) color = 0xffffdb
      }
      project(u, v, color)
    }
    if (abs(u) > 64 || u % 5 !== 0) continue
    const h = round((still ? 5 : 9 + 13 * open) * w * (0.5 + hash2(u, 3, e.seed)))
    for (const d of [-1, 1])
      for (let s = 2; s <= h; s++) {
        const x = u + round((u / 83 + sin(u * 5) * 0.39) * s)
        const y = round(shift + d * (height + s))
        project(x, y, ramp(fold, 4.1 - (4 * s) / (h + 1)))
      }
  }
}
