// Adapted from the supplied Missing Hour study. The high overlook uses a
// separate, locked camera. Its ramps include atmospheric depth and sunlight.
import { Brush } from './brush.js'
import { makeRng } from './vendor/rng.js'
import { skyPainters } from './skyline.js'
const { abs, round, PI, sin, cos, min, max, floor, hypot } = Math
const tau = PI * 2,
  clamp = (x) => max(0, min(1, x))
const tint = (a, b, k) => {
  const t = clamp(k)
  return [0, 8, 16].reduce((n, i) => n | (round(((a >> i) & 255) * (1 - t) + ((b >> i) & 255) * t) << i), 0)
}
function paint(seed, breakAngle) {
  const p = new Brush(480, 288),
    r = makeRng(seed),
    falls = []
  const col = (c) => p.ink(c, 'coat')
  const sunX = r.int(280, 309),
    sunY = 64
  const sky = [0x554985, 0x805a94, 0xb6739d, 0xe48793, 0xffac85, 0xffcc85, 0xffdf9a, 0xffefbf, 0xfff2bb]
  const gold = 0xffd783,
    ivory = 0xfffbd2
  for (let y = 0; y < 240; y++) {
    const v = max(0, min(7.98, y / 15)),
      i = floor(v)
    const air = tint(sky[i], sky[i + 1], floor((v - i) * 5) / 5)
    for (let x = 0; x < 480; x++) {
      const d = hypot((x - sunX) * 0.8, y - sunY)
      const halo = clamp(1 - d / 147) ** 2
      col(tint(air, 0xffdf96, round(halo * 30) / 30)).dot(x, y)
    }
  }
  for (let i = 0; i < 105; i++) {
    const x = r.int(0, 479),
      y = r.int(0, 44)
    if (r() > 1 - y / 52) continue
    col(0xffefc3).dot(x, y)
    if (i % 11 === 0) {
      col(0xe9b9b4).line(x - 1, y, x + 1, y)
      col(ivory).line(x, y - 2, x, y + 2)
    }
  }
  // A traveling sunset, half hidden by its calendar of fractured gilt.
  const polar = (a, d) => [sunX + sin(a) * d, sunY - cos(a) * d]
  const arc = (a, b, d, color, w = 1) => {
    col(color)
    for (let j = a; j < b; j += 0.013) p.line(...polar(j, d), ...polar(min(j + 0.013, b), d), w)
  }
  for (let y = -41; y <= 41; y++) {
    const d = round(Math.sqrt(max(0, 41 * 41 - y * y)))
    col(tint(0xfff4ba, 0xfffddc, (y + 41) / 60)).rect(sunX - d, sunY + y, 2 * d + 1, 1)
  }
  // The valley's masonry measures clockwise from east. This polar frame
  // starts at the zenith. Carry the same lost wedge through both projections.
  const gap = breakAngle + PI / 2
  for (let j = 0; j < 34; j++) {
    const a = gap + 0.32 + ((tau - 0.65) * j) / 34,
      b = a + (tau - 0.65) / 34
    const w = r.range(0, 1.3) + (j < 3 ? 0.87 * (3 - j) : 0)
    const d = 43 + w,
      e = d + (j % 5 === 0 ? 7 : 4)
    col(0x994359).poly([polar(a, d), polar(b, d), polar(b, e), polar(a, e)])
    col(0xd46749).poly([polar(a, d), polar(b, e - 1), polar(a, e - 1)])
    arc(a, b, d, 0xf59648)
    arc(a, b, d - 1, 0xffdc79)
    if (j % 3 !== 1) {
      const m = (a + b) / 2,
        tip = e + (j % 5 === 0 ? 11 : 4)
      col(0xab555a).poly([polar(a, e - 1), polar(m, tip), polar(b, e - 1)])
      col(gold).line(...polar(a, e - 1), ...polar(m, tip))
    }
    if (j % 5 === 0) col(ivory).oval(...polar((a + b) / 2, d + 2), 1, 1)
    col(gold).line(...polar(a, d + 1), ...polar(a, e - 1))
  }
  arc(gap + 0.29, gap + tau - 0.35, 53, 0xffc17c)
  arc(gap + 0.32, gap + tau - 0.28, 39, 0xffd376)
  // Let the fault run through the white disk.
  col(0xfca46f).poly([
    polar(gap - 0.17, 42),
    polar(gap - 0.08, 31),
    polar(gap - 0.19, 27),
    polar(gap + 0.04, 7),
    polar(gap - 0.04, 25),
    polar(gap + 0.08, 31),
    polar(gap + 0.23, 45),
  ])
  for (let i = 0; i < 19; i++) {
    const a = gap + r.signed() * 0.34,
      d = r.range(42, 65),
      w = r.range(1.1, 5)
    col(i % 2 ? 0xcd6451 : 0xf68652).poly([polar(a, d), polar(a + 0.09, d - w), polar(a + 0.04, d + w * 1.6)])
    col(gold).line(...polar(a, d), ...polar(a + 0.04, d + w))
  }
  // Cirrus bands stretched by the high wind.
  for (let i = 0; i < 46; i++) {
    const x = r.int(0, 479),
      y = r.int(11, 91)
    if (abs(x - sunX) < 73 && y < 67) continue
    const w = r.int(21, 99),
      shade = tint(0xe091ae, 0xffc68a, y / 90)
    for (let j = 0; j < 10; j++) {
      const a = r.range(-0.46, 0.46),
        u = x + a * w,
        v = y + round(2 * sin(a * 5) - a * 3)
      const k = r.range(0.1, 0.47)
      col(shade).oval(u, v, k * w * 0.68, 2.6 * k)
      if (j % 4 === 0) col(tint(0xffbbb0, ivory, y / 116)).rect(u, v + 1, k * w, 1)
    }
  }
  const { peak, bank, island } = skyPainters(p, { seed, r, sunX, falls, material: 'coat' })
  const remote = [0xc7869b, 0xd98992, 0xf9ac8e, 0xffbe98, 0xffb47e, 0xffe9ad]
  const range = [0x85659a, 0xa96b98, 0xe69691, 0xe9a0a1, 0xee907f, 0xffe5b1]
  const near = [0x413e78, 0x5a538e, 0x8170aa, 0xb9a1cd, 0xcf748c, 0xffc5a2]
  for (let i = -20; i < 520; i += r.int(7, 17)) {
    const h = r.int(29, 53)
    peak(i, 137 - h, r.int(19, 42), h, remote)
  }
  for (const [x, y, w] of [
    [-20, 59, 86],
    [70, 59, 75],
    [185, 80, 65],
    [217, 62, 56],
    [373, 56, 54],
    [444, 25, 63],
    [511, 55, 70],
  ]) {
    const v = y + r.int(-6, 6)
    peak(x, v, w, 170 - v, range)
  }
  for (const [x, y, w] of [
    [-33, 25, 90],
    [24, 40, 89],
    [68, 65, 64],
    [456, 48, 83],
    [420, 58, 64],
    [501, 22, 67],
  ])
    peak(x, y + r.int(-5, 5), w, 181 - y, near, 0.39)
  bank(124, 13, [0xffedad, 0xffd192, 0xffbb89], 0.51)
  const farCity = [0x996195, 0xb77794, 0xd0838c, 0xffb17f, 0xffec9e]
  const closeCity = [0x272655, 0x38366b, 0x625180, 0xda796c, 0xffca74]
  island(186, 122, 15, 45, 9, farCity)
  island(328, 119, 10, 26, 8, farCity)
  bank(146, 21, [0xffe894, 0xffb979, 0xec8b82], 0.95)
  island(389, 140, 27, 44, 17, [0x553c75, 0x79497b, 0xb56682, 0xe6957d, 0xffca76], true)
  bank(177, 21, [0xffd388, 0xfa9a7a, 0xdc7985], 1.26)
  // The ancient road continues over the clouds, then breaks off in space.
  for (let i = 0; i < 4; i++) {
    const u = i * 21
    col(0x4c366a).rect(u - 2, 133, 5, 83)
    col(0xc56d7e).rect(u + 2, 135, 1, 65)
    col(0x724775).rect(u - 3, 149, 7, 2)
    col(0xcf7b7f).rect(u - 3, 149, 7, 1)
    col(0x674574).rect(u - 3, 132, 8, 4)
    col(0x443365).rect(u - 1, 125, 3, 7)
    col(0xffd481).dot(u, 125)
    for (let j = -10; j <= 10; j++) {
      const rise = round(15 * (1 - Math.sqrt(1 - (j * j) / 100)))
      col(0x4c366a).rect(u + 11 + j, 135, 1, rise + 3)
      col(0xb56c79).dot(u + 11 + j, 138 + rise)
    }
  }
  col(0xfdae83).line(0, 134, 69, 134)
  island(107, 121, 47, 92, 29, closeCity, true)
  for (let i = 0; i < 40; i++) {
    const x = r.int(0, 142),
      y = r.int(161, 194)
    if (x > 61 && x < 131 && y < 183) continue
    col(r.pick([0xffbc84, 0xf3977d, 0xffd397])).oval(x, y, r.int(4, 25), r.range(0.2, 1.33))
  }
  bank(205, 25, [0xffb079, 0xe47c7e, 0x9a5480], 1.15)
  return { seed, p, falls, breakAngle }
}
let cached
export function horizon(p, seed, t, breakAngle) {
  if (!cached || seed !== cached.seed || breakAngle !== cached.breakAngle) cached = paint(seed, breakAngle)
  p.color.set(cached.p.color)
  p.form.set(cached.p.form)
  const n = floor(t * 12)
  for (const [x, y, w, h] of cached.falls)
    for (let j = 0; j < 5; j++) {
      const d = (n * 2 + j * 19) % h
      for (let k = 0; k < 3; k++) {
        const X = x + (j % w),
          Y = y + d + k
        if ((cached.p.color[Y * 480 + X] & 0xffffff) === 0xeee0bf) p.ink(0xfbf5ce, 'coat').dot(X, Y)
      }
    }
  for (let i = 0; i < 9; i++) {
    const x = round((t * 8 + 172 + sin(i * 4) * 27) % 550) - 35,
      y = round(49 + i * 3 + 7 * cos(t * 0.6 + i * 3))
    const d = round(1.4 * sin((n + i * 7) * 0.57))
    p.ink(0x49345d, 'coat').line(x - 2, y - d, x, y)
    p.line(x, y, x + 2, y - d)
  }
}
