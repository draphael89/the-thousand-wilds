// Cloud and mountain painters adapted from the supplied Missing Hour study.
// The observatory, upper valley and courts look into the same bands of sky.
import { makeRng, valueNoise as noise } from './vendor/rng.js'
const { abs, round, sin, max, floor } = Math

export function skyPainters(
  p,
  { seed, r = makeRng(seed), sunX = 289, falls = [], material = 'distance', width = 480, height = 288 }
) {
  const col = (c) => p.ink(c, material)
  const gold = 0xffd783,
    ivory = 0xfffbd2
  // A single mountain can have several sunward buttresses. Warp the
  // snowline and rock together so every glacial seam follows the fold.
  function peak(x, y, w, h, pal, snow = 0.31) {
    const d = x < sunX ? 1 : -1,
      salt = r.int(10, 1e6)
    const lean = r.range(-0.61, 0.61),
      tooth = r.range(0.38, 0.75)
    const [dark, mid, low, glacier, rose, cap] = pal
    for (let v = 0; v < h; v++) {
      const t = v / h,
        span = w * (0.018 + t * (0.98 + 0.18 * t)),
        ox = x + lean * w * t
      for (let u = -round(span * 1.5); u <= span * 1.5; u++) {
        const q = u / (span + 2)
        const a = noise(q * 4 + 0.6 * t, 1.1 * t, salt) - 0.5
        const b = noise((u + v * 0.39) / 6, v / 5, salt + 1) - 0.5
        const c = noise(u / 2.92, v / 1.6, salt + 3) - 0.5
        const z = q + 0.27 * a + 0.17 * b + 0.075 * c + 0.14 * sin(t * 8)
        if (abs(z) > 1 + 0.19 * (noise(v * 0.059, d, salt + 6) - 0.5)) continue
        const sun = d * z + 0.34 * a + 0.16 * b + 0.085 * c - 0.21
        const facet = sin(z * 17 + 8 * a + 2 * t) + sin(z * 40 + 3 * b + 4 * t) * 0.48
        const ice = t < snow + tooth * 0.37 * facet + 0.18 * a + 0.1 * b + 0.053 * c
        const lit = sun > 0.39 || (sun > -0.24 && facet < -0.21)
        let k = lit ? (ice ? cap : rose) : ice ? glacier : facet > 0.22 ? dark : mid
        if (t > 0.65 && t > 0.8 + a * 0.21 + b * 0.14) k = low
        else if (lit && sun > 0.58 && !ice && facet > 0.1) k = mid
        else if (!lit && facet < -0.97) k = mid
        col(k).dot(ox + u, v + y)
      }
    }
  }
  // Horizontal seams of light separate successive shelves in the cloud sea.
  function bank(center, amp, tone, scale, bottom = height) {
    const shelf = r.int(0, 654321)
    for (let x = 0; x < width; x++) {
      const y = round(center + amp * (noise(x / (81 * scale), 0.33, shelf) - 0.5))
      col(tone[2]).rect(x, y, 1, bottom - y)
    }
    const lobes = []
    for (let i = -50; i < width + 44; i += r.int(5, 13)) {
      const h = scale * (4 + 17 * noise(i / (36 * scale), 0.37, shelf + 31))
      const y = round(center + amp * (noise(i / (81 * scale), 0.33, shelf) - 0.5))
      const w = h * r.range(0.93, 1.92)
      lobes.push([i, y, w, h])
      col(tone[0]).oval(i, y, w, h)
    }
    for (const [x, y, w, h] of lobes) {
      const side = x < sunX ? -1 : 1
      col(tone[1]).oval(x + side * h * 0.34, y + h * 0.23, w, h * 0.93)
      col(tone[2]).oval(x + side * h * 0.38, y + h * 0.77, w, h * 0.91)
      for (let j = 0; j < 3; j++) {
        const u = x + r.signed() * w,
          v = y + h * r.range(0.19, 1.28),
          a = r.range(0.22, 0.54) * w
        col(tone[0]).oval(u, v, a, 0.54 * a)
        col(tone[1]).oval(u + side * a * 0.15, v + a * 0.14, a, 0.54 * a)
      }
    }
    for (let i = 0; i < round((width * 33) / 480); i++) {
      const x = r.int(-28, width),
        y = center + amp * noise(x / 55, 1, shelf) + r.int(0, 13)
      col(tone[i % 3]).oval(x, y, r.int(7, 31) * scale, r.range(0.4, 1.6))
    }
  }
  function island(x, y, w, h, columns, pal, water = false) {
    const [ink, deep, mid, lit, edge] = pal
    const side = sunX > x ? 1 : -1
    for (let i = -w; i < w;) {
      const j = i / w,
        n = r.int(2, 6)
      const gap = r.int(-2, 3)
      const drop = h * (0.15 + 0.92 * (1 - abs(j) ** 1.58)) + r.int(-8, 8)
      col(ink).rect(x + i, y + gap, n + 1, drop)
      col(r.pick([deep, mid, deep])).rect(x + i, y + gap, n, drop * 0.7)
      if (side * j > 0.28) col(lit).rect(x + i, y + gap, 1, drop * 0.52)
      if (n > 3) col(ink).rect(x + i + 1, y + gap + 3, 1, drop * 0.51)
      i += n
    }
    // Broken basalt shelves, small cypresses and hanging garden terraces.
    const botan = r.fork(301)
    for (let i = -w; i < w; i += botan.int(2, 6)) {
      const u = x + i,
        v = y + botan.range(3, 10) + h * (1 - abs(i / w)) * botan.range(0, 0.58)
      const z = botan.int(2, 9)
      col(deep).oval(u, v, z, 3)
      col(ink).oval(u, v + 2, z * 0.84, 3)
      if (botan() < 0.5) col(lit).rect(u - z, v - 2, z, 1)
      for (let j = 0; j < 5; j++) {
        const k = u + botan.signed() * z
        col(botan.pick([ink, mid, deep])).rect(k, v, 1, botan.int(3, 17))
      }
    }
    col(ink).oval(x, y + 4, w, 5)
    col(mid).rect(x - w, y, w * 2, 2)
    function spire(u, v, a, b, center) {
      const l = u - a,
        Y = v - b
      col(deep).rect(l, Y, 2 * a + 1, b + 4)
      col(ink).rect(l + 1, Y + 1, a, b)
      const e = u + a * side
      col(lit).rect(e, Y, 1, b)
      for (let k = Y + 6; k < v - 3; k += 10) {
        col(mid).rect(l, k, 2 * a, 1)
        if (r() < 0.52) col(gold).rect(e - 2 * side, k - 2, 1, 2)
      }
      if (center) {
        col(ink).oval(u, Y, a + 3, a + 4)
        col(lit).oval(u + a * side * 0.6, Y, a * 0.48, a + 3)
        col(edge).rect(l - 4, Y, 2 * a + 9, 1)
        col(edge).line(u, Y - a - 17, u, Y - a - 2)
        col(lit).oval(u, Y - a - 12, 4, 4)
        col(gold).oval(u, Y - a - 12, 3, 3)
        col(ink).oval(u, Y - a - 12, 2, 2)
        col(ivory).dot(u, Y - a - 11)
      } else {
        col(ink).poly([
          [l - 2, Y + 1],
          [u, Y - a * 2 - 4],
          [u + a + 2, Y + 1],
        ])
        col(lit).line(u, Y - a * 2 - 4, u + a * side, Y)
      }
      col(edge).rect(l - 1, Y + 2, 2 * a + 3, 1)
      if (a > 2) for (let q = -a + 1; q < a; q += 3) col(mid).rect(u + q, Y + 5, 1, b * 0.65)
    }
    for (let i = 0; i < columns; i++) {
      const dx = r.int(-w + 4, w - 4),
        height = r.int(4, round(w * 0.94)) * (1 - abs(dx / w) * 0.56)
      spire(x + dx, y, r.int(1, max(2, round(w * 0.09))), round(height), false)
    }
    spire(x, y, max(2, round(w * 0.135)), round(w * 1.21), true)
    for (let i = -w; i <= w; i++) {
      const d = floor(noise(i / 6, y, seed) * 7) + round(abs(i / w) ** 2 * botan.range(2, 16))
      col(deep).rect(x + i, y - d, 1, d + 4)
      if (i % 5 === 0) col(edge).dot(x + i, y - d)
      if (i % 3 === 0) col(ink).rect(x + i, y - d + 4, 2, botan.int(2, 7))
    }
    if (water) {
      for (let i = 0; i < 47; i++) {
        const u = x + botan.signed() * w,
          v = y + botan.range(-2, 5),
          a = botan.range(2, 7)
        const b = botan.range(2, 5)
        col(deep).oval(u, v, a, b)
        col(ink).oval(u, v + 2, a, b)
        col(mid).oval(u + side, v - b * 0.53, a * 0.82, b * 0.62)
        if (botan() < 0.4) col(lit).rect(u, v - b, a * 0.66, 1)
      }
      // Two buttresses carry the upper gallery over the garden.
      if (w > 35) {
        for (const dir of [-1, 1]) {
          col(ink).rect(x + dir * 13 - 2, y - 39, 5, 33)
          col(lit).rect(x + dir * 13 + 2, y - 40, 1, 28)
          col(edge).rect(x + dir * 13 - 3, y - 36, 7, 1)
          col(ink).poly([
            [x + dir * 13 - 4, y - 38],
            [x + dir * 13, y - 53],
            [x + dir * 13 + 4, y - 38],
          ])
          col(lit).line(x + dir * 13, y - 53, x + dir * 13 + 4, y - 38)
        }
        col(ink).rect(x - 14, y - 31, 28, 7)
        col(edge).rect(x - 14, y - 31, 28, 1)
        for (let i = -11; i < 13; i += 3) col(gold).rect(x + i, y - 29, 1, 2)
        col(ink).oval(x, y - 19, 10, 10)
        col(lit).oval(x, y - 19, 8, 8)
        col(ink).oval(x, y - 19, 7, 7)
        col(gold).oval(x, y - 19, 5, 5)
        col(lit).oval(x, y - 19, 4, 4)
        col(ivory).oval(x, y - 19, 2, 2)
      }
    }
    if (water)
      for (const u of [-0.68, 0.27, 0.58]) {
        const X = x + round(u * w),
          size = u === 0.27 ? 4 : 2,
          drop = round(h * 0.76)
        col(0x7391bd).rect(X, y + 2, size + 1, drop)
        col(0xffdfbb).oval(X, y + drop, size * 2, 2)
        col(0xffb587).oval(X + 3, y + drop + 2, size * 3, 3)
        col(0xbfe0ee).rect(X, y + 3, size, drop)
        col(0xffffd5).rect(X, y + 2, size, 3)
        falls.push([X, y + 4, size, drop - 7])
      }
  }
  return { peak, bank, island, falls }
}
