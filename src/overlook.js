// Adapted from the supplied Missing Hour study. The portal connects
// the distant western city to the matching landmark in the playable world.
import { wing } from './wing.js'
import { horizon } from './horizon.js'
import { hashString, makeRng, valueNoise as noise } from './vendor/rng.js'
import { Brush } from './brush.js'
import { traveller } from './traveller.js'
import { flight, ledgeLayout, lowTide } from './ford.js'
const { cos, sin, floor, round, min, max, abs } = Math
const stone = [0x140f29, 0x261d3d, 0x3c325b, 0x674574, 0x956188, 0xc9797a, 0xffb879, 0xffe596]
const leaf = [0x11172f, 0x14253f, 0x243855, 0x325264, 0x4e6971, 0xc38173, 0xffab72, 0xffe8a3]
const rose = [0x24162f, 0x4b183b, 0x792345, 0xb93250, 0xf34b53, 0xfd7861, 0xffb768, 0xffdf94]
function paste(p, q, x = 0, y = 0) {
  x = round(x) - q.ax
  y = round(y) - q.ay
  for (let j = max(0, -y); j < min(q.h, 288 - y); j++)
    for (let k = max(0, -x); k < min(q.w, 480 - x); k++) {
      const u = j * q.w + k,
        v = (j + y) * 480 + k + x
      if (q.color[u]) {
        p.color[v] = q.color[u]
        p.form[v] = q.form[u]
      }
    }
}
function ledge(seed, nestX, flood) {
  const p = new Brush(480, 288),
    r = makeRng(seed)
  const b = (c) => p.ink(c, 'coat')
  // Moss, strata and fractured marble. The back lip catches the last of the sun.
  for (let y = 182; y < 288; y++)
    for (let x = 0; x < 480; x++) {
      const k = noise(x / 45, y / 18, seed),
        m = noise(x / 9, y / 3, seed + 4)
      const top = 211 - 15 * abs((x - 240) / 240) + k * 8 + m * 3
      if (y < top) continue
      const t = 6.3 - (y - top) / 13 + k * 0.8 + m * 0.9 - abs(x - 265) / 158
      b(stone[y < top + 2 ? 7 : max(0, min(6, floor(t)))]).dot(x, y)
    }
  for (let y = 216; y < 282; y += 8)
    for (let x = -10; x < 476;) {
      const w = r.int(12, 46),
        h = r.int(4, 7),
        a = x + r.int(2, 8)
      const tone = max(1, 5 - floor((y - 216) / 14))
      if (r() < 0.73) {
        b(stone[tone - 1]).poly([
          [x, y + 2],
          [x + w, y],
          [x + w - 4, y + h],
          [x + 6, y + h + 2],
        ])
        b(stone[tone]).poly([
          [x, y + 1],
          [x + w, y - 1],
          [x + w - 4, y + h - 1],
          [x + 6, y + h],
        ])
        b(stone[tone + 1]).line(x, y + 1, x + w - 4, y - 1)
        b(stone[tone - 1]).line(a, y + 2, a - 3, y + 4)
      }
      x += w
    }
  function spray(x, y, w, h, pal) {
    const col = r.int(0, 1)
    b(pal[col]).oval(x, y, w, h)
    for (let j = 0; j < 23; j++) {
      const a = r.range(0, 6.283),
        k = r.range(0.36, 1.18),
        u = x + cos(a) * w * k,
        v = y + sin(a) * h * k
      const tone = max(0, min(4, round(((y - v) / h) * 1.9) + r.int(0, 2)))
      b(pal[tone]).oval(u, v, w * 0.26, h * 0.44)
      if (tone > 1) b(pal[tone + 1]).oval(u + 1, v - h * 0.23, w * 0.19, h * 0.23)
      for (let i = 0; i < 6; i++)
        b(pal[min(7, tone + r.int(0, 2))]).rect(u + r.signed() * w * 0.27, v + r.signed() * h * 0.52, 3, 2)
    }
  }
  // Slopes at either side hold the foreground over open air.
  for (const d of [-1, 1]) {
    const ox = d === 1 ? 478 : 1,
      i = d === 1 ? -1 : 1
    for (let k = 0; k < 3; k++) {
      const u = ox + i * k * 16,
        v = 212 - k * 6
      const h = k === 2 ? 42 : r.int(49, 94)
      b(stone[0]).poly([
        [u - 23, 236],
        [u - 10, v - h + 4],
        [u + 7, v - h],
        [u + 16, v - 9],
        [u + 41, 246],
      ])
      b(stone[2]).poly([
        [u - 11, v - h + 4],
        [u + 7, v - h],
        [u + 1, v - 30],
        [u - 14, v - 5],
      ])
      b(stone[4]).line(u - i * 7, v - h + 4, u - i * 11, v - 14, 2)
      b(stone[6]).line(u + i * 7, v - h + 2, u + i * 9, v - 27)
      for (let j = 0; j < 4; j++)
        spray(u + i * r.int(-14, 10), v - h + r.int(5, 46), r.int(10, 23), r.int(6, 11), leaf)
    }
    for (let a = 0; a < 5; a++) {
      const u = ox + i * r.int(0, 23),
        height = r.int(8, 105)
      b(stone[0]).poly([
        [u - 21, 231],
        [u - 8, 113],
        [u + i * 23, height + 26],
        [u + i * 33, height],
        [u + i * 30, height + 39],
        [u + 7, 118],
        [u + 19, 229],
      ])
      b(stone[2]).line(u, 101, u + i * 11, 198, 3)
    }
    for (let j = 0; j < 31; j++)
      spray(ox + i * r.int(-8, 41), r.int(12, 169), r.int(12, 34), r.int(7, 21), j % 4 ? leaf : rose)
    for (let j = 0; j < 12; j++) {
      const u = ox + i * r.int(23, 62)
      for (let k = 0; k < r.int(34, 83); k++)
        b(leaf[r.int(0, 3)]).rect(u + sin(k * 0.09) * 3, k, 1 + r.int(0, 1), 2)
    }
    for (let j = 0; j < 12; j++) spray(ox + i * r.int(22, 85), r.int(-12, 30), r.int(15, 41), 11, leaf)
    for (let j = 0; j < 8; j++)
      spray(ox + i * r.int(10, 110), r.int(201, 222), r.int(12, 31), r.int(5, 14), j % 3 ? leaf : rose)
  }
  for (let n = 0; n < 180; n++) {
    const x = r.int(1, 478),
      y = r.int(194, 279)
    if ((y > 229 && y < 261 && x > 56 && x < 423) || (y < 216 && x > 115 && x < 365)) continue
    const h = r.int(6, 21)
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 4,
        v = y - h + r.int(0, 8)
      b(leaf[r.int(0, 3)]).poly([
        [x, y],
        [u - 1, v + 3],
        [u, v - 3],
        [x + 3, y],
      ])
      b(leaf[r.pick([3, 5, 6])]).line(u, v, u + 1, v + 3)
    }
    if (r() < 0.48) {
      b(rose[4]).oval(x, y - h, 3, 3)
      b(rose[6]).rect(x - 1, y - h - 3, 3, 2)
    }
  }
  for (let i = 0; i < 38; i++)
    spray(r.int(0, 480), r.int(281, 298), r.int(9, 31), r.int(5, 13), i % 6 ? leaf : rose)
  if (flood) {
    // A collapsed course of wet stones rings the tidal basin. Their tops
    // stay bright even when the water has drained back through the step.
    for (let i = 0; i < 31; i++) {
      const a = (i * 2 * Math.PI) / 31
      const x = nestX + cos(a) * r.int(43, 49)
      const y = 221 + sin(a) * r.int(21, 24)
      const w = r.int(4, 9)
      b(stone[1]).oval(x, y, w + 1, 4)
      b(stone[3]).oval(x, y - 2, w, 3)
      b(stone[5]).line(x - w + 1, y - 3, x + w - 2, y - 5)
      b(stone[6]).rect(x - w + 2, y - 4, 4, 1)
    }
  }
  // Cairn at the nest.
  for (let j = 0; j < 5; j++) {
    const w = 29 - j * 3
    b(stone[1]).oval(nestX, 239 - j * 3, w, 5)
    b(stone[3 + (j % 2)]).oval(nestX, 237 - j * 3, w, 4)
    b(stone[6]).line(nestX - w + 3, 236 - j * 3, nestX - 2, 234 - j * 3)
  }
  for (let i = 0; i < 24; i++) {
    const x = nestX + r.signed() * 16
    b(stone[r.pick([1, 2, 5])]).line(x, 224, x + 6 * r.signed(), 217 + r.int(0, 7), 2)
  }
  return p
}
let cache
// Two oculi answer one another. Gold leaves the newly opened nest, lights
// the rim of the passage, then travels over the cloud bank to the citadel.
function passage(frame, s, angle) {
  const t = floor((s.tick - s.ford.hatched) / 4)
  const ink = (c) => frame.ink(c, 'coat')
  const { direction, nestX } = s.ford
  const x = 240 + 168 * direction,
    y = 215
  for (let k = 0; k < min(6, t); k++) {
    const u = nestX + (20 + 10 * k) * direction
    ink(stone[1]).oval(u, 244, 6, 2)
    ink(stone[5]).oval(u, 242, 6, 2)
    ink(k === t % 6 ? 0xffffd7 : 0xffc86d).line(u - 3, 242, u + 3, 242)
  }
  if (t < 4) return
  for (const d of [-1, 1]) {
    const u = x + d * 13
    ink(stone[0]).rect(u - 3, y, 7, 27)
    ink(stone[3]).rect(u - 2, y, 5, 24)
    ink(stone[6]).rect(u - 2, y, 1, 24)
    ink(stone[2]).rect(u - 5, y + 22, 11, 4)
    ink(stone[7]).rect(u - 4, y + 22, 9, 1)
  }
  ink(stone[0]).oval(x, y, 18, 18)
  ink(stone[5]).oval(x, y, 16, 16)
  ink(stone[1]).oval(x, y, 14, 14)
  for (let k = 0; k < min(24, (t - 3) * 4); k++) {
    const a = angle + 0.45 + k * 0.234
    ink(k % 3 ? 0xffd572 : 0xffffcd).line(x + cos(a) * 10, y + sin(a) * 10, x + cos(a) * 13, y + sin(a) * 13)
  }
  ink(0xffb052).oval(x, y, 7, 7)
  ink(0xffffe6).oval(x, y, 4, 4)
  for (let i = 0; i < 10; i++) {
    const u = ((t - i - 9 + 44) % 44) / 29
    if (u < 0 || u > 1 || i > t - 9) continue
    const v = u * u * (3 - 2 * u)
    const wx = x + (107 - x) * v,
      wy = y + (102 - y) * v - 37 * sin(v * Math.PI)
    ink(i < 2 ? 0xffffef : 0xffd376).oval(wx, wy, i < 2 ? 2 : 1, 1)
  }
  const glint = round(3 + 2 * sin(t * 0.22))
  ink(0xffffe0).line(107 - glint, 102, 107 + glint, 102)
  ink(0xffffe0).line(107, 101 - glint, 107, 103 + glint)
}

// The last wave runs off the stair when the traveller stands still.
// Its retreat uncovers the egg, then the twigs and all five stone courses.
function tidepool(frame, x, tick, tide) {
  const b = (c) => frame.ink(c, 'coat')
  const t = floor(tick / 5)
  const level = 1 - tide / lowTide
  const h = max(1, round(24 * level)),
    w = round(45 * Math.sqrt(level))
  const center = 244 - h
  for (let j = -h; j <= h; j++) {
    const radius = round(w * Math.sqrt(1 - (j / h) ** 2))
    const l = x - radius + round(3 * sin(j * 0.46) + sin(j + t * 0.25))
    const width = 2 * radius + 1 + round(3 * sin(j * 0.65))
    const y = center + j
    const v = j / h
    b(v < -0.48 ? 0xb66f87 : v < -0.35 ? 0x795580 : v < 0.7 ? 0x245377 : 0x202954).rect(l, y, width, 1)
    const rim = min(width, 4 + round(3 * sin(j * 0.5)))
    b(0x43779c).rect(l, y, rim, 1)
    b(0x508fa5).rect(l + width - rim, y, rim, 1)
    if (v < -0.16 && j % 2) {
      const glint = min(radius, round(1 - v * 14 + 4 * sin(j * 3 + t * 0.42)))
      b(v < -0.5 ? 0xffdb8a : 0xd89690).rect(x - glint + round(sin(j * 4) * 4), y, glint + 2, 1)
    }
  }
  for (let k = 0; k < 2; k++) {
    const r = 0.19 + ((t + k * 10) % 20) / 26
    for (let i = 0; i < 56; i++) {
      const a = (i * Math.PI) / 28
      if (sin(a * 3 + t * 0.2 + k) < -0.36) continue
      b(r > 0.74 ? 0x4985a6 : 0x90e4db).rect(x + w * r * cos(a), center + h * r * 0.69 * sin(a), 3, 1)
    }
  }
  const shimmer = round(3 + 2 * sin(t * 0.4))
  b(0xffcb69).line(x - shimmer, center, x + shimmer, center)
  b(0xffffda).line(x, center - shimmer, x, center + shimmer)
}

export function overlook(frame, world, s) {
  const seed = hashString('upper/' + world.seed)
  const t = s.tick / 60
  horizon(frame, seed, t, world.era.breakAngle)
  // Idle prewarming can precede a visit and has no encounter state.
  const { direction, nestX, cause } = s.ford.direction ? s.ford : ledgeLayout(world.era.cause)
  if (!cache || cache.seed !== seed) cache = { seed, ledge: ledge(seed, nestX, cause === 'flood') }
  // The same silhouette that eclipsed the bridge crosses the sun at a distance.
  const elapsed = (s.tick - (s.ford.arrived || 0)) / 60
  const q = wing(elapsed * 0.72, -1),
    xx = round(475 - (elapsed % 17) * 61)
  if (xx > 0) {
    for (let v = 0; v < q.h; v += 3)
      for (let u = 0; u < q.w; u += 3) {
        if (q.color[u + q.w * v])
          frame.ink(0x493455, 'coat').dot(xx + (u - q.ax) * 0.27, 72 + (v - q.ay) * 0.21 + (xx - 300) * 0.085)
      }
  }
  paste(frame, cache.ledge)
  const b = (c) => frame.ink(c, 'coat')
  if (s.ford.friend && s.ford.citadel) passage(frame, s, world.era.breakAngle)
  if (!s.ford.friend) {
    const x = nestX,
      y = 214
    b(stone[1]).oval(x, y, 10, 13)
    b(0xaee5cb).oval(x, y, 8, 12)
    b(0xfffbcb).oval(x + 2, y - 3, 6, 8)
    for (let j = -1; j <= 1; j++) b(stone[5]).line(x - 4, y + j + 2, x + 1, y + j - 3)
    b(stone[5]).line(x + 1, y - 3, x + 5, y)
    b(0xffffd9).line(x + 4, y - 15, x + 4, y - 9)
    b(0xffffd9).line(x + 1, y - 12, x + 7, y - 12)
    if (cause === 'flood') tidepool(frame, nestX, s.tick, s.ford.tide || 0)
  }
  const home = 240 - 162 * direction
  for (let i = 0; i < 9; i++) {
    const u = home + (8 - i) * direction
    b(0xffd875).line(u, 239, u + 3 * direction, 236)
  }
  b(0xffd875).line(home, 239, home + 4 * direction, 242)
  const x = round(s.x),
    y = round(s.y)
  b(stone[1]).oval(x, y, 12, 3)
  paste(frame, traveller(s, world.era.breakAngle), x, y)
  flight(frame, s, 0, 0)
  for (let j = 0; j < 30; j++) {
    const u = round((j * 131 + t * 13) % 542) - 32,
      v = round((j * 71 + t * 10 + 10 * sin(t * 1.2 + j)) % 314) - 16
    b(j % 2 ? 0xffcd65 : 0xff8c55).line(u, v, u + 2, v + sin(t * 6 + j))
  }
}
