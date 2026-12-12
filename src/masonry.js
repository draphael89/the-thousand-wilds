import { settlement } from './cities.js'
import { watch } from './watch.js'
import { landform } from './landforms.js'
import { makeRng, valueNoise } from './vendor/rng.js'

export const ramps = {
  forest: [0x1c323f, 0x43565c, 0x79827a, 0xadb29a, 0xd6cdad, 0xf2e6bc],
  ridge: [0x322533, 0x684650, 0x996856, 0xc38c6a, 0xe4b888, 0xffdda3],
  grotto: [0x191935, 0x343365, 0x465683, 0x6886a3, 0x7ab0c1, 0xbde4db],
  gold: [0x4c2533, 0x894332, 0xb86527, 0xe49026, 0xffc540, 0xffed99],
  moss: [0x103a37, 0x196143, 0x418041, 0x88ac35, 0xc3d94b, 0xe6ef7a],
  silk: [0x501532, 0x951335, 0xc82038, 0xee3526, 0xff6241, 0xffa360],
}
const { floor, round, cos, sin, PI } = Math
const tau = PI * 2

// A south-facing course. Faces, returns, joint shade and lip all have different normals.
export function masonry(p, o) {
  const R = makeRng(o.seed),
    stone = ramps[o.biome],
    gold = ramps.gold
  const green = o.biome === 'forest' ? ramps.moss : o.biome === 'ridge' ? ramps.ridge : ramps.grotto
  const age = o.age ?? R.range(0.3, 0.95)
  const chipped = (x, y, w, h, a = 3, cap = 1, mat = stone) => {
    const kind = mat === gold ? 'gold' : 'stone'
    const nick = R.chance(0.52 * age) ? R.int(1, 3) : 0
    p.ink(mat[0], kind, 0.3, 0.3, 0.6).rect(x, y, w, h)
    p.ink(mat[a], kind, R.signed() * 0.13, 0.06).rect(x + 1, y, w - 2, h - 1)
    p.ink(mat[a - 1], kind, 0.72, 0.12, 0.92).rect(x + w - 3, y + 1, 2, h - 2)
    p.ink(mat[Math.min(5, a + 1)], kind, -0.76, -0.15).rect(x + 1, y + 1, 1, h - 2)
    if (cap) p.ink(mat[Math.min(5, a + 1)], kind, 0, -0.92).rect(x + nick, y - cap + 1, w - 1 - nick, cap)
    if (nick) {
      const u = R.int(x + 2, x + w - 2)
      p.ink(mat[a - 1], kind, 0.3, 0.44, 0.85).line(u, y + h - 2, u - nick, y + h - 1)
      if (h > 5) p.line(u - nick, y + h - 1, u - nick + 1, y + h - 4)
    }
  }
  function ivy(x, y, w, drop = 6) {
    for (let j = 0; j < w; j += R.int(2, 5)) {
      const u = x + j,
        v = y + R.int(-1, 1),
        r = R.int(2, 4)
      const h = R.chance(0.27) ? R.int(5, drop + 3) : R.int(1, 4)
      p.ink(green[0], 'moss', 0.2, 0.4, 0.7).oval(u, v + 1, r, 2)
      p.line(u, v, u + 1, v + h)
      for (let i = h; i > 0; i -= 2) {
        p.ink(green[R.int(1, 3)], 'leaf', R.signed() * 0.55, -0.4).oval(u + (i % 3) - 1, v + i, 1, 1)
      }
      p.ink(green[2], 'moss', 0, -0.3).oval(u, v, r, 2)
      p.ink(green[R.int(3, 4)], 'moss', -0.3, -0.8).oval(u - 1, v - 1, r - 1, 1)
    }
  }
  function column(x, y, w, h, ruin = false) {
    const l = x - floor(w / 2),
      b = y - h
    chipped(l - 4, y - 5, w + 8, 6, 2, 3)
    chipped(l - 2, y - 9, w + 4, 5, 3, 2)
    for (let u = y - 10; u > b;) {
      const a = R.int(3, 4),
        d = Math.min(u - b, R.int(7, 13))
      chipped(l, u - d, w, d + 1, a, 0)
      for (let j = 3; j < w - 2; j += 4) {
        p.ink(stone[a - 1], 'stone', 0.57, 0.08, 0.8).rect(l + j, u - d, 2, d)
        p.ink(stone[a], 'stone', -0.7, -0.1).rect(l + j + 1, u - d, 1, d)
      }
      u -= d
    }
    // Water enters at the joints. Recesses weather in streaks.
    if (h > 26) {
      const E = makeRng(o.seed ^ ((x + 77) * 1171 + h * 73))
      for (let i = 0; i < round(age * 10); i++) {
        const a = E.int(l + 2, l + w - 3),
          j = E.int(b + 5, y - 9)
        p.ink(stone[E.int(1, 3)], 'stone', 0.44, 0.08, 0.9).line(a, j, a + E.int(-1, 1), j + E.int(1, 4))
      }
      if (E.chance(0.65)) ivy(l, b + 6, E.int(2, w - 2), h * 0.44)
      if (E.chance(0.75)) ivy(l - 1, y - 6, w, 4)
    }
    if (ruin) {
      chipped(l - 1, b - 2, w + 2, 4, 2, 3)
      chipped(l + R.int(0, 2), b - 5, R.int(5, w), 4, 3, 3)
      ivy(l, b - 5, w, 12)
    } else {
      chipped(l - 1, b + 3, w + 2, 4, 3, 1, gold)
      chipped(l - 3, b - 1, w + 6, 5, 3, 1)
      chipped(l - 5, b - 5, w + 10, 5, 4, 2)
      if (R.chance(0.8)) ivy(l - 2, b - 6, w + 5, 9)
    }
  }
  // Wedge courses share the ellipse of the load-bearing arch.
  function arc(x, y, rx, ry, d, n, mat = stone, from = PI, to = tau) {
    const pt = (a, r) => [x + cos(a) * (rx + r), y + sin(a) * (ry + r)]
    const kind = mat === gold ? 'gold' : 'stone'
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = a + (to - from) / n,
        m = (a + b) / 2
      const k = R.int(3, 4),
        w = d + (i * 2 === n - 1 ? 2 : 0)
      p.ink(mat[1], kind, 0, 0.6, 0.72).poly([pt(a, -2), pt(b, -2), pt(b, w), pt(a, w)])
      p.ink(mat[k], kind, cos(m) * 0.24, sin(m) * 0.28).poly([pt(a, 0), pt(b, 0), pt(b, w), pt(a, w)])
      p.ink(mat[5], kind, cos(m) * 0.63, sin(m) * 0.8).line(...pt(a, w), ...pt(b, w))
      p.ink(mat[2], kind, 0.6, 0.1, 0.86).line(...pt(a, 0), ...pt(a, w))
    }
  }
  function disk(x, y, r) {
    const pt = (a, d) => [x + cos(a) * d, y + sin(a) * d]
    const missing = o.breakAngle ?? R.range(-1.22, -0.18)
    const a = missing + 0.35,
      b = missing + tau - 0.35
    for (let i = 0; i < 16; i++) {
      const u = a + ((b - a) * i) / 16,
        v = u + (b - a) / 16
      const tip = r + R.int(3, 7),
        m = (u + v) / 2
      p.ink(gold[1], 'gold', 0, 0.3, 0.72).poly([pt(u, r - 2), pt(m, tip), pt(v, r - 2)])
      p.ink(gold[4], 'gold', -0.5, -0.5).line(...pt(u, r - 1), ...pt(m, tip - 1))
      p.ink(gold[2], 'gold', 0.1, 0.1).poly([[x, y], pt(u, r), pt(v, r)])
      p.ink(gold[i % 2 ? 3 : 4], 'gold', cos(m) * 0.6, sin(m) * 0.6).poly([pt(u, 3), pt(m, r - 3), pt(v, r - 2)])
      p.ink(gold[1], 'gold', 0.45, 0.4, 0.75).line(...pt(u, 2), ...pt(u, r))
      p.ink(gold[5], 'gold', -0.6, -0.4).line(...pt(u + 0.07, 3), ...pt(u + 0.07, r - 2))
    }
    arc(x, y, r - 2, r - 2, 2, 18, gold, a, b)
    for (let i = 5; i > 0; i--)
      p.ink(gold[[0, 5, 4, 2, 5, 0][i]], 'gold', -0.2, -0.42, 1, i < 3 ? 0.7 : 0).oval(x, y, i, i)
  }
  function flag(x, y, h, w) {
    const silk = ramps.silk
    p.ink(gold[1], 'gold').rect(x - w / 2 - 2, y - 1, w + 5, 2)
    for (let u = 0; u < w; u++) {
      const i = u - w / 2,
        k = sin(u * 0.95),
        bottom = h - Math.abs(i) * 1.4 - R.int(0, 2)
      p.ink(silk[u === 0 || u === w - 1 ? 1 : k < -0.3 ? 2 : k > 0.4 ? 4 : 3], 'silk', k * 0.7, 0).rect(
        x + i,
        y + 1,
        1,
        bottom
      )
      p.ink(gold[4], 'silk').dot(x + i, y + bottom - 3)
    }
    p.ink(gold[4], 'silk').line(x, y + 3, x, y + h - 7)
    p.ink(gold[5], 'silk').oval(x, y + h * 0.42, 3, 3)
    p.ink(silk[2], 'silk').oval(x, y + h * 0.42, 1, 2)
  }
  function steps(y, w, n) {
    for (let i = 0; i < n; i++) {
      const d = w - i * 5,
        b = y - i * 4
      chipped(-d / 2, b, d, 3, 2, 3)
      for (let j = -d / 2 + R.int(6, 13); j < d / 2 - 2; j += R.int(10, 17)) {
        p.ink(stone[1], 'stone', 0, -0.8, 0.7).line(j, b - 2, j - 1, b + 1)
      }
    }
  }
  // Fractured ring and free-hanging silk from the supplied Missing Hour study.
  function eclipseGate() {
    // The city cast a golden eclipse into the old limestone span. Its fault
    // angle belongs to the valley, and also determines which side collapsed.
    const fracture = o.breakAngle ?? R.range(-2.5, -0.4)
    const side = cos(fracture) > 0 ? -1 : 1
    const face = [0x121d2c, 0x233c47, 0x395962, 0x58827c, 0x8db69a, 0xbce1af]
    const patina = (n, nx = 0, ny = 0.04, a = 1) => p.ink(face[n], 'stone', nx, ny, a)
    const lime = (n, nx = 0, ny = 0.04, a = 1) => p.ink(stone[n], 'stone', nx, ny, a)
    const gilt = (n, nx = 0, ny = -0.18, e = 0) => p.ink(gold[n], 'gold', nx, ny, 1, e)
    const crown = 20
    const spring = -36,
      top = -83
    const spire = R.int(67, 83)
    const q = makeRng(o.seed ^ 0x58d90)
    function gem(x, y, w, h, mat) {
      mat.poly([
        [x - w, y],
        [x, y - h],
        [x + w, y],
        [x, y + h],
      ])
    }
    function beard(x, y, h, n) {
      for (let j = 0; j < n; j++) {
        const len = q.int(7, h),
          sx = x + q.int(-5, 5)
        for (let i = 0; i < len; i++) {
          const u = sx + round(1.5 * sin(i * 0.18 + j))
          p.ink(green[1], 'moss', 0, 0.31).dot(u, y + i)
          if ((i + j) % 3 === 0)
            p.ink(green[q.int(2, 4)], 'leaf', -0.23, -0.52).rect(u + q.pick([-1, 0]), y + i, 2, 2)
        }
      }
    }
    function spireFace(x, b, h, d, intact) {
      const y = b - h
      patina(0).poly([
        [x - 11, b],
        [x - 7, y + 5],
        [x + 6, y],
        [x + 11, b],
      ])
      patina(2).poly([
        [x - 10, b - 2],
        [x - 6, y + 5],
        [x + 4, y],
        [x + 6, b - 2],
      ])
      lime(4, -0.43, -0.1).poly([
        [x - 10, b - 3],
        [x - 6, y + 4],
        [x - 3, y + 4],
        [x - 6, b - 3],
      ])
      lime(3, 0.32).poly([
        [x + 5, b - 3],
        [x + 2, y + 1],
        [x + 6, y + 4],
        [x + 9, b - 3],
      ])
      patina(1).rect(x - 3, y + 4, 6, h - 9)
      for (let a = y + 13; a < b - 9; a += q.int(9, 18)) {
        lime(1, 0.29).line(x - 8, a, x + 8, a)
        lime(3, -0.33, -0.31).rect(x - 8, a + 1, 4, 1)
      }
      if (intact) {
        chipped(x - 9, y, 19, 6, 3, 2)
        chipped(x - 11, y - 3, 23, 4, 3, 2)
        gilt(4, -0.42, -0.42).rect(x - 8, y + 4, 16, 2)
        const z = y - 13
        patina(1).poly([
          [x - 7, y - 4],
          [x + d * 2, z - 1],
          [x + 7, y - 4],
        ])
        lime(4, -0.44).poly([
          [x - 6, y - 4],
          [x + d * 2, z],
          [x, y - 4],
        ])
        gilt(5, -0.3, -0.6).line(x - 7, y - 4, x + d * 2, z)
        gilt(4).line(x + d * 2, z, x + 6, y - 4)
        gem(x, y + 16, 4, 7, gilt(4))
        gem(x, y + 16, 3, 5, patina(1))
        gilt(4).line(x, y + 10, x, b - 11)
        ivy(x - 8, y - 4, 9, 8)
      } else {
        lime(4, 0, -0.8).poly([
          [x - 7, y + 6],
          [x - 5, y + 1],
          [x + 1, y - 2],
          [x + 7, y],
          [x + 3, y + 6],
        ])
        lime(1, 0.3).line(x + 4, y + 2, x - 3, y + 9)
        beard(x + 1, y + 4, 19, 4)
        ivy(x - 6, y + 1, 13, 9)
      }
      chipped(x - 13, b - 8, 27, 8, 2, 3)
      chipped(x - 11, b - 12, 23, 4, 3, 2)
      ivy(x + 1, b - 5, 12, 5)
    }
    // A broken lateral aisle. Fewer, larger masonry planes behind the two piers.
    for (const d of [-1, 1]) {
      const tall = d === side
      const center = d * 54
      const h = tall ? spire + q.int(-5, 5) : q.int(20, 38)
      const courses = round(Math.min(h - 4, 25 + q.int(-8, 11)) / 7)
      for (let j = 0; j < courses; j++) {
        const n = j === courses - 1 ? q.int(1, 3) : 3
        for (let i = 0; i < n; i++) chipped(d * (35 + i * 11) - 6, -12 - j * 7, 13, 8, q.int(1, 3), 1)
      }
      if (tall) {
        {
          arc(d * 41, -42, 15, 17, 7, 9)
          arc(d * 41, -42, 22, 23, 2, 11, gold)
        }
        for (let k = 0; k < 2; k++) {
          const y = -h + 7 + k * 4
          for (let i = 0; i <= 31; i++) {
            const x = center - d * i,
              v = y + round(sin((PI * i) / 31) * 8 + ((h - 70) * i) / 31)
            gilt(0).rect(x, v + 1, 2, 1)
            if (!(i % 2)) gilt(4, -0.52, -0.33).rect(x, v, 2, 1)
          }
        }
      }
      spireFace(center, -4, h, d, tall)
      if (!tall) {
        chipped(d * 66 - 7, -10, 15, 8, 2, 3)
        ivy(d * 66 - 7, -12, 13, 5)
      }
    }

    steps(8, 78, 5)
    // Recess the arch. The blue underside outlines the opening, even on grass.
    arc(0, spring + 1, 17, 23, 9, 13, face)
    arc(0, spring - 2, 21, 25, 10, 15)
    arc(0, spring - 3, 31, 35, 2, 21, gold)
    for (const d of [-1, 1]) {
      const x = 27 * d,
        h = 7 - spring
      patina(0).rect(x - 11, spring, 23, -spring + 1)
      patina(2, 0.2).rect(x - 10, spring, 21, -spring)
      lime(3, -0.26).rect(x - 9, spring, 14, -spring)
      lime(4, -0.52).rect(x - 9, spring, 4, -spring)
      patina(1).rect(x - 4, spring, 7, -spring)
      patina(3, -0.5).rect(x - 3, spring, 2, -spring)
      gilt(4, -0.3).rect(x + 2, spring, 1, -spring - 3)
      chipped(x - 13, -6, 27, 7, 2, 2)
      chipped(x - 11, -10, 23, 5, 3, 2)
      chipped(x - 11, spring - 1, 23, 6, 3, 2)
      chipped(x - 13, spring - 5, 27, 5, 3, 2)
      gilt(4, -0.2).rect(x - 10, spring + 2, 21, 1)
      if (d !== side) {
        ivy(x - 10, spring - 7, 19, 19)
        beard(x - 3, spring - 5, 18, 4)
        gem(x, spring + 16, 4, 7, gilt(3))
        gem(x, spring + 16, 2, 5, gilt(5, -0.3, -0.4))
      }
      ivy(x - 12, -5, 12, 8)
    }
    // Small mirrored gilt flecks on the shadowed underside of the arch.
    for (let i = 0; i < 19; i++) {
      const u = PI + (i * PI) / 18,
        x = 19 * cos(u),
        y = spring + 23 * sin(u)
      gilt(i % 3 === 0 ? 4 : 2, -0.1, 0.05, 0.12).line(
        x,
        y,
        x + cos(u) * (i % 3 === 0 ? 2 : 1),
        y + sin(u) * (i % 3 === 0 ? 3 : 1)
      )
    }
    // Carved shoulder blocks cup the broken solar instrument.
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = d * (21 + 6 * i),
          y = -50 + 6 * i
        const h = d === side ? 26 - i * 3 : 13 - i * 2
        patina(0).poly([
          [x - 7 * d, y],
          [x + 5 * d, y + 6],
          [x + 8 * d, y - h],
          [x + 1 * d, y - h + 5],
        ])
        lime(3, d * 0.34).poly([
          [x - 6 * d, y],
          [x + 3 * d, y + 3],
          [x + 7 * d, y - h + 1],
          [x + 1 * d, y - h + 7],
        ])
        lime(5, -0.6, -0.6).line(x - 5 * d, y, x + 6 * d, y - h + 1)
        gilt(3).line(x, y, x + 5 * d, y - h + 7)
      }
    }
    // Erosion travels downward along the cut edges. The recesses remain dark.
    for (const d of [-1, 1]) {
      const y = spring,
        x = 27 * d
      for (let j = 0; j < 4; j++) {
        const u = x - 9 + q.int(0, 2) * 6
        const v = q.int(y + 6, -12)
        lime(2, 0.24, 0.37, 0.83).line(u, v, u + q.pick([-1, 0, 1]), v + q.int(2, 4))
        if (j % 2 === 0) lime(1, 0.18, 0.33).line(x - 10, v + 2, x + 9, v + 2)
      }
      const start = side === d ? 0 : 1
      for (let j = start; j <= 2; j++) {
        const z = (21 + 6 * j) * d
        patina(2, 0.24, 0.32).line(z - d * 3, -54 + 6 * j, z + 3 * d, -58 + 6 * j)
        lime(3, -0.4, -0.35).line(z - d * 2, -52 + 6 * j, z + 3 * d, -56 + 6 * j)
      }
      if (d === side) {
        ivy(d * 55 - 9, -13, 9, 7)
        beard(d * 51, -spire - 4, 20, 3)
        ivy(d * 53 - 8, -spire - 7, 8, 11)
      } else {
        ivy(d * 27 - 4, -49, 14, 11)
        beard(d * 29, -45, 21, 3)
      }
    }
    const v = side * 39,
      by = spring - 7
    const length = -by + 6
    p.votive = { x: v - 8, y: by, w: 17, h: length }
    // Silk falls in three broad folds, then whips sideways into a forked tail.
    const ribbon = (p.ribbon = new p.constructor(p.w, p.h, p.ax, p.ay))
    const silk = ramps.silk
    const sway = (j) => round((j / length) ** 2 * 8 + 2 * sin(j * 0.15))
    for (let i = -8; i <= 8; i++) {
      const end = length - q.int(0, 3) - round(Math.abs(i) * 0.69) - (i > -3 && i < 2 ? 7 : 0)
      for (let j = 1; j < end; j++) {
        const f = i + round(sin(j * 0.12))
        const tone = i === -8 || i === 8 ? 1 : f < -5 ? 3 : f < -3 ? 2 : f <= 0 ? 4 : f <= 4 ? 3 : 2
        const brocade = (Math.abs(i) === 7 && j < end - 6) || j === end - 5
        ribbon
          .ink(brocade ? gold[4] : silk[tone], 'silk', tone === 4 ? -0.43 : 0.1, -0.16, 1, 0.18)
          .dot(v + i + sway(j), by + j)
      }
    }
    gilt(1).rect(v - 11, by - 1, 23, 3)
    gilt(5, -0.3, -0.6).rect(v - 11, by - 1, 22, 1)
    gem(v + 1, by + 17, 6, 9, ribbon.ink(gold[5], 'silk', -0.2, -0.4, 1, 0.24))
    gem(v + 1, by + 17, 4, 6, ribbon.ink(silk[2], 'silk'))
    ribbon.ink(gold[5], 'silk', -0.3, -0.1).line(v + 1, by + 5, v + 1, by + 32)
    // A metal ring around a dark eye. One wedge hangs free in the opening.
    const r = crown,
      a = fracture + 0.39,
      b = fracture + tau - 0.39
    const pt = (ang, rad) => [cos(ang) * rad, top + sin(ang) * rad]
    p.gateSun = { x: 0, y: top, r }
    patina(0, 0.2, 0.24, 0.54).oval(0, top, r + 2, r + 2)
    for (let i = 0; i < 13; i++) {
      const u = a + ((b - a) * i) / 13,
        l = a + ((b - a) * (i + 1)) / 13,
        m = (u + l) * 0.5
      const tip = r + q.int(3, 5) + (i % 3 === 0 ? 6 : 0)
      gilt(0).poly([pt(u, r - 2), pt(m, tip + 2), pt(l, r - 2)])
      gilt(3, 0.1, 0.02).poly([pt(u, r), pt(m, tip), pt(l, r)])
      gilt(5, -0.4, -0.3).line(...pt(u, r), ...pt(m, tip))
    }
    arc(0, top, r - 5, r - 5, 5, 21, gold, a, b)
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 73; i++) {
        const u = a + ((b - a) * i) / 72,
          v = a + ((b - a) * (i + 1)) / 72
        gilt(j === 0 ? 5 : 3, -0.4, -0.5, 0.27).line(...pt(u, r - 5 - 3 * j), ...pt(v, r - 5 - 3 * j))
      }
    }
    for (let i = 0; i < 7; i++) {
      const [x, y] = pt(fracture + q.range(-0.29, 0.29), q.int(r - 3, r + 10))
      gem(x, y, i % 2 ? 2 : 1, i % 2 ? 3 : 1, gilt(i % 2 ? 4 : 5, -0.3, -0.5, 0.42))
    }
    gem(0, top, 9, 14, gilt(2))
    gem(-1, top - 1, 8, 13, gilt(4, -0.3, -0.18, 0.33))
    gem(0, top, 6, 10, patina(0))
    gem(0, top, 3, 7, p.ink(0xffe7a4, 'glow', -0.3, -0.6, 1, 0.84))
    for (let d of [-1, 1]) {
      ivy(d * 23 - 7, spring - 6, 11, 9)
      if (d !== side) beard(d * 30, spring - 6, 26, 4)
    }
  }
  switch (o.type) {
    case 'citadel':
    case 'house':
      settlement(p, o, { arc, ivy, flag, steps, chipped, disk, gold })
      break
    case 'pillar': {
      const toppled = R.chance(0.32 + age * 0.24)
      const h = round(R.int(29, 58) * o.size * (toppled ? 0.51 : 1))
      column(0, 0, 13, h, true)
      if (toppled) {
        const d = R.pick([-1, 1])
        for (let i = 0; i < 19; i++) {
          const x = d * (3 + i),
            y = round(-i * 0.36)
          const k = i % 8 === 0 ? 1 : 3
          p.ink(stone[1], 'stone', 0.33, 0.4, 0.7).rect(x, y - 4, 1, 10)
          p.ink(stone[k], 'stone', 0, -0.14).rect(x, y - 5, 1, 7)
          p.ink(stone[k + 1], 'stone', -0.2, -0.93).rect(x, y - 5, 1, 3)
        }
        ivy(d === 1 ? 5 : -19, -8, 12, 7)
      }
      break
    }
    case 'torch':
      column(0, 0, 8, 19)
      p.ink(gold[2], 'gold').oval(0, -25, 6, 2)
      p.ink(0xff982c, 'glow', 0, 0, 1, 0.7).poly([
        [-4, -25],
        [1, -36],
        [3, -26],
      ])
      p.ink(0xfffba9, 'glow', 0, 0, 1, 1).oval(0, -28, 2, 3)
      break
    case 'gate': {
      const form = o.form ?? R.pick(['court', 'avenue', 'causeway', 'terrace'])
      if (form === 'avenue') {
        eclipseGate()
        break
      }
      const h = R.int(36, 43)
      // One dynasty, four different surviving structures.
      if (form === 'terrace') {
        // Two tapering sighting needles hold the noonday ring between them.
        // No lintel survives. The opening continues up the exposed stair.
        steps(11, 106, 7)
        const elevation = R.int(58, 68),
          broken = R.pick([-1, 1])
        for (const d of [-1, 1]) {
          const x = d * 34,
            tip = -(elevation + R.int(13, 20))
          const ruin = d === broken && age > 0.51
          column(55 * d, -3, 11, R.int(25, 43), true)
          chipped(x - 16, -9, 33, 10, 2, 3)
          chipped(x - 13, -16, 27, 8, 3, 3)
          for (let j = -17; j > tip; j--) {
            const width = round(11 + 5 * ((j + 17) / (Math.abs(tip) - 17)))
            p.ink(stone[1], 'stone', 0.5, 0, 0.85).rect(x - width, j, width * 2 + 1, 1)
            p.ink(stone[4], 'stone', -0.24, -0.07).rect(x - width + 1, j, width, 1)
            p.ink(stone[3], 'stone', 0.38, 0.07).rect(x, j, width - 2, 1)
            p.ink(stone[5], 'stone', -0.8, -0.14).dot(x - width + 1, j)
            if ((j - tip) % 15 === 0)
              p.ink(stone[2], 'stone', 0.28, 0.24, 0.8).rect(x - width + 1, j, width * 2 - 2, 1)
          }
          if (ruin) ivy(x - 7, tip, 14, 23)
          else {
            p.ink(gold[2], 'gold', 0.68, -0.24).poly([
              [x - 7, tip],
              [x, tip - 17],
              [x + 7, tip],
            ])
            p.ink(gold[5], 'gold', -0.53, -0.42).poly([
              [x - 7, tip],
              [x, tip - 17],
              [x, tip],
            ])
            chipped(x - 8, tip - 1, 17, 4, 3, 1, gold)
          }
          for (let j = 0; j < 3; j++) {
            const y = tip + 11 + 13 * j
            p.ink(stone[1], 'stone', 0.1, 0.48, 0.72).poly([
              [x - 4, y],
              [x, y - 6],
              [x + 4, y],
              [x, y + 6],
            ])
            p.ink(gold[j === 0 ? 5 : 3], 'gold', -0.36, -0.65).line(x, y - 3, x, y + 3, 2)
          }
          flag(x + d * 7, -38, R.int(19, 25), 8)
          for (let k = 0; k < 2; k++) {
            p.ink(gold[1], 'gold', 0, 0.23).line(d * 29, tip + 5 + k * 4, d * 10, -elevation + 5 + k * 4, 3)
            p.ink(gold[4], 'gold', -0.3, -0.71).line(d * 29, tip + 4 + k * 4, d * 10, -elevation + 4 + k * 4)
          }
          ivy(x - 17, -9, 28, 9)
          ivy(x + 1, -41, 10, 15)
        }
        arc(0, -elevation, 21, 21, 3, 22, gold, -0.29, PI + 0.29)
        for (let i = -2; i <= 2; i++) {
          const x = i * 6,
            y = -elevation + round(Math.sqrt(21 * 21 - x * x)),
            n = R.int(3, 9)
          p.ink(gold[2], 'gold').line(x, y, x, y + n)
          p.ink(0xffec7d, 'glow', 0, -0.5, 1, 0.68).oval(x, y + n, 1, 2)
        }
        p.ink(stone[0], 'stone', 0, 0.17, 0.6).oval(0, -elevation, 15, 15)
        disk(0, -elevation, 14)
        break
      }
      steps(7, 78, 5)
      for (const dir of [-1, 1]) {
        const end = form === 'court' ? R.int(5, 8) : R.int(2, 5)
        if (form === 'avenue' || form === 'court') {
          const y = -h - R.int(1, 7)
          if (dir === -1 || age < 0.5) {
            arc(dir * 42, y + 3, 12, 12, 6, 9)
            column(dir * 57, 0, 11, -y - 5)
            ivy(dir * 42 - 11, y - 15, 18, 14)
          }
        }
        for (let j = 0; j < end; j++) {
          for (let i = 0; i < 2 + (j === 0 ? 1 : 0); i++)
            chipped(dir * (42 + i * 10) - 5, -6 - j * 7, 11, 8, R.int(2, 3), 2)
        }
        ivy(dir === 1 ? 40 : -58, -end * 7, 17, 9)
        if (form !== 'avenue') column(dir * 56, -3, 10, R.int(21, 44), true)
        if (form === 'causeway') {
          const tall = h + R.int(18, 29)
          column(dir * 39, -7, 13, tall)
          chipped(dir * 39 - 5, -tall - 19, 11, 8, 4, 3)
          p.ink(gold[4], 'gold', -0.3, -0.7).poly([
            [dir * 39 - 4, -tall - 19],
            [dir * 39, -tall - 31],
            [dir * 39 + 4, -tall - 19],
          ])
        } else column(dir * 38, -7, 12, h + R.int(4, 14), true)
      }
      arc(0, -h - 5, 19, 20, 14, 15)
      arc(0, -h - 4, 17, 19, 3, 17, gold)
      arc(0, -h - 5, 33, 34, 4, 23)
      for (const dir of [-1, 1]) {
        column(dir * 26, 0, 15, h)
        chipped(dir * 26 - 5, -h - 16, 11, 9, 3, 2)
        if (dir === 1 || age < 0.57) flag(dir * 31, -h + 6, R.int(23, 35), 11)
        ivy(dir * 21 - 10, -h - 24, 18, R.int(8, 21))
        ivy(dir * 32 - 6, -7, 14, 5)
      }
      if (form === 'court') {
        for (let j = 0; j < 3; j++) {
          const w = 87 - j * 16
          chipped(-w / 2, -h - 29 - j * 6, w, 7, 3, 2)
          ivy(-w / 2, -h - 30 - j * 6, R.int(8, 17))
        }
        ivy(12, -h - 42, 15, 14)
      }
      // A recessed oculus preserves the missing hour even over bright grass.
      const size = form === 'causeway' ? 12 : form === 'court' ? 20 : 17
      p.ink(stone[0], 'stone', 0.13, 0.18, 0.6).oval(0, -h - 34, size + 2, size + 2)
      disk(0, -h - 34, size)
      break
    }
    case 'vault': {
      // An underground instrument. The wings cantilever beyond the piers.
      const y = -60,
        r = R.int(29, 34)
      p.ink(0x0f1128, 'stone', 0, 0.16, 0.55).oval(0, y, r + 9, r + 10)
      p.rect(-20, y, 41, 58)
      for (const d of [-1, 1]) {
        for (let i = 4; i > 0; i--) {
          const x = d * (24 + i * 7),
            b = -10 - i * 9,
            h = R.int(23, 41) + i * 4
          chipped(x - 4, b - h, 9, h, 2, 3)
          p.ink(0x64cada, 'crystal', -0.5, -0.4, 0.84, 0.28).rect(x - 2, b - h + 2, 1, h - 9)
          p.ink(gold[3], 'gold', 0, -0.36).rect(x - 4, b - h, 8, 3)
          p.ink(stone[4], 'stone', 0.2, -0.7).poly([
            [x - 4, b - h],
            [x, b - h - 12],
            [x + 4, b - h],
          ])
          p.ink(0x83ffed, 'glow', 0, 0, 1, 0.91).oval(x, b - h - 11, 1, 2)
        }
        p.ink(stone[1], 'stone', d * 0.4, 0.26, 0.8).poly([
          [d * 16, -1],
          [d * 63, -57],
          [d * 35, -73],
          [d * 16, -60],
        ])
        for (let i = 0; i < 3; i++) {
          p.ink(stone[3 - (i % 2)], 'stone', d * 0.55, -0.32).line(
            d * (19 + i * 2),
            -10 - i * 8,
            d * 57,
            -57 - i * 4,
            2
          )
        }
      }
      arc(0, y, r + 4, r + 4, 7, 27, stone, 0, tau)
      arc(0, y, r, r, 2, 29, gold, 0, tau)
      for (let j = 0; j < 3; j++) {
        const radius = r - 3 - j * 6
        for (let i = 0; i < 64; i++) {
          const a = (i * tau) / 64,
            x = cos(a) * radius,
            v = y + sin(a) * radius
          if (i % 8 === 0) {
            p.ink(j % 2 ? 0x92f8ed : 0xffc778, 'glow', 0, 0, 1, 0.72)
            p.line(x - 1, v, x + 1, v)
            p.line(x, v - 2, x, v + 2)
          } else p.ink(stone[3], 'gold', 0, -0.5).dot(x, v)
        }
      }
      for (const d of [-1, 1]) {
        column(d * 22, 0, 12, 36)
        ivy(d * 36 - 5, y - 19, 12, 26)
        for (let i = 0; i < 6; i++) {
          const x = d * R.int(34, 54),
            v = -38 - R.int(0, 12),
            z = R.int(8, 32)
          p.ink(stone[3], 'crystal', 0, 0, 0.83, 0.16).line(x, v, x, v + z)
          p.ink(0x5bede5, 'glow', 0, 0, 1, 0.85).oval(x, v + z, 1, 2)
        }
      }
      steps(9, 73, 6)
      p.ink(stone[1], 'stone', 0, 0.13, 0.67).rect(-10, -32, 21, 19)
      for (let i = -1; i <= 1; i++) {
        p.ink(0xf3b54b, 'glow', 0, 0, 1, 0.9).line(i * 5, -30, i * 5, -23)
        p.oval(i * 5, -21, 1, 1)
      }
      disk(0, y, 13)
      break
    }
    case 'shrine':
      if (o.id.startsWith('watch:')) {
        watch(p, o, { column, arc, disk, ivy, flag, steps, chipped, stone, gold })
        break
      }
      steps(4, 56, 3)
      arc(0, -30, 13, 14, 7, 11)
      for (const d of [-1, 1]) column(16 * d, 0, 10, 27)
      disk(0, -32, R.int(9, 13))
      ivy(-13, -48, 21, 7)
      break
    case 'bridge': {
      const w = round(o.width),
        l = -floor(w / 2),
        r = -l
      if (w <= 137 && !o.aqueduct) {
        const throat = round(w * 0.31)
        const t = makeRng(o.seed ^ 0x9e8177),
          deck = o.biome === 'grotto' ? ramps.grotto : ramps.forest
        const edge = o.biome === 'forest' ? [0x18283d, 0x2d4653, 0x4f716e, 0x699381, 0x9bc5a0, 0xc1dfab] : stone
        // The footing is damp, the parapet is sun-bleached. Grow moss where
        // the capstone joints admit water. Keep the centre free for the traveller.
        const course = (x, y, n, k, pat = stone) => {
          const s = p.ink(pat[k], 'stone', 0.12, 0.08)
          s.rect(x, y, n, 5)
          s.ink(pat[k - 1], 'stone', 0.52, 0.27, 0.85).rect(x + n - 2, y, 2, 5)
          s.ink(pat[k + 1], 'stone', -0.44, -0.61).rect(x, y - 2, n - 1, 3)
          if (n > 7 && t.chance(0.67)) {
            const u = t.int(x + 3, x + n - 3)
            s.ink(pat[k - 1], 'stone', 0.5, 0.34).line(u, y, u + 2, y + 2)
            s.ink(pat[k], 'stone', 0, -0.33).rect(u - 2, y - 1, 3, 1)
          }
        }
        for (const d of [-1, 1]) {
          const x = d < 0 ? l : throat
          p.ink(edge[0], 'stone', 0, 0.15, 0.62).rect(x, 12, r - throat + 2, 28)
          for (let j = 0; j < 4; j++) course(x, 16 + 6 * j, r - throat + 1, 3 - floor(j / 2), edge)
          p.ink(edge[1], 'stone', 0.1, 0.53, 0.82).rect(x + 1, 36, r - throat - 2, 4)
          p.ink(edge[3], 'stone', -0.1, -0.35).rect(x + 2, 38, r - throat - 4, 1)
        }
        arc(0, 36, throat - 4, 14, 6, 15)
        for (let i = -throat + 3; i <= throat - 3; i++) {
          const b = round(36 - 14 * Math.sqrt(Math.max(0, 1 - (i / (throat - 3)) ** 2)))
          p.ink(0x10303d, 'stone', 0, 0.8, 0.52).rect(i, b, 1, 4)
          p.ink(0x145261, 'water', 0, -0.66, 0.75).rect(i, b + 4, 1, 2)
        }
        // Patchy gilding survives under the lintel in the lee of the cornice.
        for (let j = 0; j < 27; j++) {
          const a = PI + (j * PI) / 27,
            b = PI + ((j + 1) * PI) / 27
          if (j % 4 && t.chance(0.82))
            p.ink(gold[3], 'gold', -0.12, -0.15).line(
              (throat - 2) * cos(a),
              36 + 16 * sin(a),
              (throat - 2) * cos(b),
              36 + 16 * sin(b)
            )
        }
        p.ink(deck[2], 'road', 0, -0.8).rect(l, -17, w, 33)
        for (let j = 0; j < 5; j++) {
          for (let u = l; u < r;) {
            const d = Math.min(r - u, R.int(11, 22)),
              y = j * 6 - 15
            const tone = R.chance(0.73) ? 4 : 3
            p.ink(deck[tone], 'road', R.signed() * 0.12, -0.82).rect(u, y, d - 1, 6)
            p.ink(deck[3], 'road', 0, -0.78).rect(u + 2, y + 5, d - 2, 1)
            p.ink(deck[tone + 1], 'road', -0.35, -0.85).rect(u + 1, y, Math.min(d - 2, 8), 1)
            if (d > 5 && R.chance(0.44)) p.ink(deck[3], 'road', 0.14, -0.78).rect(u + 2, y + R.int(2, 4), 3, 1)
            u += d
          }
        }
        // Long parallel bronze slips stitch the broken road together. The
        // inlaid compass is worn nearly level with the stone on the high tread.
        for (const d of [-1, 1]) {
          p.ink(edge[2], 'road', 0, -0.75).rect(l, d * 9, w, 2)
          for (let x = l; x < r - 4; x += 5)
            if (t.chance(0.73)) p.ink(gold[3], 'road', 0, -0.7).rect(x, d * 9, 5, 1)
        }
        for (let i = 0; i < 30; i++) {
          if (t.chance(0.18)) continue
          const a = (i * tau) / 30,
            b = ((i + 1) * tau) / 30
          for (let j = 0; j < 2; j++)
            p.ink(j ? deck[3] : edge[2], 'road', 0.1, -0.55).line(
              (16 - j) * cos(a),
              (7 - j) * sin(a),
              (16 - j) * cos(b),
              (7 - j) * sin(b)
            )
        }
        p.ink(deck[3], 'road', 0.1, -0.6).poly([
          [-11, 0],
          [0, -4],
          [11, 0],
          [0, 5],
        ])
        p.ink(deck[5], 'road', 0, -0.7).poly([
          [-7, 0],
          [0, -2],
          [7, 0],
          [0, 3],
        ])
        for (let i = 0; i < w * 0.45; i++) {
          const x = t.int(l + 1, r - 3),
            y = t.int(-13, 12)
          if (Math.abs(y) < 7 && t.chance(0.82)) continue
          p.ink(deck[t.int(2, 4)], 'road', t.signed() * 0.31, -0.77).rect(x, y, t.int(1, 4), 1)
          if (t.chance(0.28)) p.ink(deck[2], 'stone', 0.13, 0.22, 0.82).line(x, y, x - 3, y + 2)
          if (Math.abs(y) > 9 && t.chance(0.37)) ivy(x, y, t.int(1, 4), 3)
        }
        const ageMarks = makeRng(o.seed ^ 0x56ee19)
        for (const d of [-1, 1]) {
          const shoulder = d * (r - 1)
          for (let i = 0; i < 8; i++) {
            const y = ageMarks.int(-12, 12)
            const u = ageMarks.int(0, 6)
            const n = ageMarks.int(2, 5)
            p.ink(deck[2], 'soil', 0.12, 0.24, 0.85).rect(shoulder - d * u, y, n, 1)
            p.ink(deck[4], 'road', -0.3, -0.72).rect(shoulder - d * u, y - 1, n, 1)
          }
          const foot = d * (throat + 4)
          for (let j = 0; j < 7; j++) {
            const x = foot + d * ageMarks.int(0, r - throat - 8)
            const h = ageMarks.int(1, 6)
            p.ink(edge[1], 'moss', 0.41, 0.13, 0.83).rect(x, 37 - h, 2, h)
            p.ink(edge[2], 'moss', -0.1, -0.51, 0.9).rect(x, 38, ageMarks.int(1, 4), 1)
          }
        }
        const damage = t.int(0, 1)
        for (const b of [-18, 15]) {
          for (let x = l; x < r; x += 13) {
            const n = Math.min(13, r - x)
            if (t.chance(0.13) || n < 3) continue
            p.ink(edge[0], 'stone', 0, 0.4, 0.7).rect(x, b, n, 6)
            course(x, b, n - 1, t.pick([2, 3]), edge)
            if (t.chance(0.42)) ivy(x, b - 2, t.int(4, 9), b > 0 ? 13 : 4)
          }
          for (const x of [l + 4, r - 5]) {
            const tall = b < 0 && (x > 0 ? 1 : 0) !== damage
            const h = tall ? 19 : 11
            chipped(x - 5, b - h + 3, 11, h + 3, 2, 2)
            chipped(x - 6, b - h, 13, 5, 4, 3)
            p.ink(edge[1], 'stone', 0.1, 0.17).rect(x - 2, b - h + 5, 5, h - 1)
            p.ink(edge[3], 'stone', -0.36, -0.19).rect(x - 4, b - h + 5, 2, h - 1)
            p.ink(edge[4], 'stone', -0.4, -0.35).rect(x - 4, b + 2, 8, 1)
            const j = b - h + 8
            p.ink(gold[4], 'gold', -0.35, -0.21).poly([
              [x - 2, j],
              [x, j - 3],
              [x + 2, j],
              [x, j + 4],
            ])
            p.ink(gold[2], 'gold', 0.3, 0.18).line(x + 1, j, x + 1, j + 3)
            if (tall) p.ink(gold[3], 'gold', -0.4, -0.2).line(x, j + 3, x, j + 7)
            if (tall) {
              p.ink(edge[1], 'stone', 0, 0.07).poly([
                [x - 6, b - h],
                [x, b - h - 10],
                [x + 6, b - h],
              ])
              p.ink(edge[4], 'stone', -0.68, -0.14).poly([
                [x - 6, b - h],
                [x, b - h - 10],
                [x, b - h],
              ])
              p.ink(gold[4], 'gold', -0.4, -0.5).line(x, b - h - 11, x + 6, b - h)
              p.ink(gold[5], 'gold', -0.1, -0.6).rect(x - 1, b - h - 11, 3, 3)
            } else ivy(x - 5, b - h, 6, 7)
            if (b > 0) ivy(x - 5, b + 5, 11, 17)
          }
        }
        p.ink(gold[1], 'gold', 0.16, 0.18).poly([
          [-6, 13],
          [6, 13],
          [3, 23],
          [0, 28],
          [-4, 23],
        ])
        p.ink(gold[4], 'gold', -0.27, -0.18).poly([
          [-5, 13],
          [5, 13],
          [2, 21],
          [0, 26],
          [-3, 21],
        ])
        p.ink(edge[1], 'stone', 0.1, 0.12).poly([
          [0, 13],
          [3, 18],
          [0, 23],
          [-3, 18],
        ])
        p.ink(gold[5], 'gold', -0.5, -0.42).line(0, 16, 0, 20)
        for (const d of [-1, 1]) {
          p.ink(0xc4f4df, 'foam').oval(d * throat, 40, 7, 1)
          p.ink(0x60d2c9, 'foam').rect(d * throat - 7, 43, 8, 1)
        }
        break
      }
      // Vault, then a sun-bleached, pitched tread. Keep mortar close in
      // value to the deck so that it reads as a road between parapets.
      const spans = o.aqueduct ? 3 : 2,
        throat = round((w * 0.395) / spans)
      for (let j = 0; j < spans; j++) {
        const mid = round(l + ((j + 0.5) * w) / spans)
        const left = round(l + (j * w) / spans),
          right = round(l + ((j + 1) * w) / spans)
        for (const d of [-1, 1]) {
          const x = d < 0 ? left : mid + throat
          for (let k = 0; k < 4; k++)
            chipped(x, 14 + 6 * k, (d < 0 ? mid - throat - x : right - x) + 1, 7, k === 3 ? 1 : 2, 1)
        }
        arc(mid, 36, throat - 4, 14, 6, 15)
        for (let i = -throat + 3; i <= throat - 3; i++) {
          const b = round(36 - 14 * Math.sqrt(Math.max(0, 1 - (i / (throat - 3)) ** 2)))
          p.ink(0x10303d, 'stone', 0, 0.8, 0.52).rect(mid + i, b, 1, 4)
          p.ink(0x145261, 'water', 0, -0.66, 0.75).rect(mid + i, b + 4, 1, 2)
        }
      }
      const deck = o.biome === 'grotto' ? ramps.grotto : ramps.forest
      p.ink(deck[2], 'road', 0, -0.8).rect(l, -17, w, 33)
      for (let j = 0; j < 5; j++) {
        for (let u = l; u < r;) {
          const d = Math.min(r - u, R.int(12, 22)),
            y = j * 6 - 15
          const tone = R.chance(0.68) ? 4 : 3
          p.ink(deck[tone], 'road', R.signed() * 0.12, -0.82).rect(u, y, d - 1, 6)
          p.ink(deck[3], 'road', 0, -0.78).rect(u + 2, y + 5, d - 2, 1)
          p.ink(deck[tone + 1], 'road', -0.35, -0.85).rect(u + 1, y, Math.min(d - 2, 8), 1)
          if (R.chance(0.5)) p.ink(deck[3], 'road', 0.14, -0.78).rect(u + 2, y + R.int(2, 4), 3, 1)
          u += d
        }
      }
      for (const d of [-1, 1]) p.ink(gold[3], 'road', 0, -0.72).rect(l, 9 * d, w, 1)
      p.ink(deck[2], 'road', 0, -0.73).oval(0, 0, 15, 7)
      p.ink(deck[4], 'road', 0, -0.7).oval(0, 0, 13, 6)
      p.ink(gold[4], 'gold', 0, -0.77).poly([
        [-9, 0],
        [0, -4],
        [9, 0],
        [0, 5],
      ])
      for (let i = 0; i < w * 0.38; i++) {
        const x = R.int(l + 1, r - 3),
          y = R.int(-13, 12)
        if (Math.abs(y) < 7 && R.chance(0.8)) continue
        p.ink(deck[R.int(2, 4)], 'road', R.signed() * 0.31, -0.77).rect(x, y, R.int(1, 4), 1)
        if (R.chance(0.28)) p.ink(deck[2], 'stone', 0.13, 0.22, 0.82).line(x, y, x - 3, y + 2)
        if (Math.abs(y) > 9 && R.chance(0.65)) ivy(x, y, R.int(1, 4), 3)
      }
      for (const b of [-18, 15]) {
        for (let u = l; u < r; u += 11) {
          if (R.chance(0.14)) continue
          chipped(u, b, Math.min(12, r - u + 1), 5, 3, 3)
          if (R.chance(0.39)) ivy(u, b - 2, 8, b > 0 ? 14 : 4)
        }
        for (const x of [l + 3, r - 5]) {
          chipped(x - 4, b - 6, 11, 11, 3, 3)
          chipped(x - 5, b - 9, 13, 4, 4, 3)
          p.ink(gold[4], 'gold').rect(x, b - 6, 3, 4)
          if (b > 0) ivy(x - 4, b + 5, 11, 14)
        }
      }
      for (const d of [-1, 1]) {
        const x = d * (throat + round(((spans - 1) * w) / (2 * spans)))
        p.ink(0xc4f4df, 'foam').oval(x, 40, 7, 1)
        p.ink(0x60d2c9, 'foam').rect(x - 7, 43, 8, 1)
      }
      if (o.aqueduct) {
        for (const d of [-1, 1]) {
          const x = round((d * w) / 6)
          column(x, 42, 11, 25)
          chipped(x - 9, -25, 19, 9, 3, 2)
          arc(x, -29, 5, 7, 4, 9)
          flag(x, 16, 22, 9)
          ivy(x - 8, 13, 18, 13)
          p.ink(0x83d6cb, 'foam').oval(x, 42, 14, 2)
        }
      }
      if (spans === 2) {
        column(0, 41, 13, 25)
        ivy(-9, 10, 18, 12)
        flag(0, 16, 22, 9)
        chipped(-8, -29, 17, 11, 3, 3)
        disk(0, -34, 8)
        p.ink(0x90f7dd, 'foam').oval(0, 43, 12, 1)
      }
      break
    }
  }
}

// Broken strata grow up from a contact line, with consistent sediment bands.
export function geology(p, o) {
  const R = makeRng(o.seed),
    s = ramps[o.biome]
  const w = 26 * o.size,
    h = 16 * o.size
  const n = R.int(1, 3)
  const moss = o.biome === 'forest' ? ramps.moss : s
  for (let i = 0; i < n; i++) {
    const x = round(-w / 2 + (i * w) / n),
      r = round(w / n) + R.int(2, 6)
    const y = R.int(-2, 2),
      a = h * R.range(0.53, 1.05)
    const top = y - a,
      d = Math.min(7, a * 0.42),
      f = R.int(1, 4)
    p.ink(s[0], 'stone', 0.3, 0.42, 0.71).poly([
      [x, y],
      [x - 2, top + d],
      [x + f, top],
      [x + r - 2, top + 1],
      [x + r, y - 3],
      [x + r * 0.6, y + 1],
    ])
    p.ink(s[2], 'stone', -0.54, 0.1).poly([
      [x, y - 2],
      [x - 1, top + d],
      [x + r * 0.47, top + 1],
      [x + r * 0.37, y],
    ])
    p.ink(s[1], 'stone', 0.32, 0.05).poly([
      [x + r * 0.4, y],
      [x + r * 0.52, top + d],
      [x + r - 2, top + d - 1],
      [x + r - 1, y - 4],
    ])
    for (let j = top + 7; j < y - 1; j += R.int(4, 9)) {
      const u = x + R.int(0, 4)
      p.ink(s[1], 'stone', 0.3, 0.45, 0.78).line(u, j, x + r * 0.7, j + 1)
      p.ink(s[3], 'stone', -0.6, -0.5).line(u, j - 1, u + R.int(2, 5), j - 1)
    }
    p.ink(s[3], 'stone', -0.2, -0.83).poly([
      [x - 1, top + d],
      [x + f, top],
      [x + r - 5, top - 1],
      [x + r, top + d - 2],
      [x + r * 0.65, top + d + 2],
    ])
    p.ink(s[4], 'stone', -0.5, -0.7).line(x, top + d, x + f + 3, top)
    if (o.wet > 0.38 || R.chance(0.36)) {
      for (let j = 0; j < r * 0.6; j += 3) {
        p.ink(moss[2], 'moss', 0.1, -0.6).oval(x + j + 3, top + 2, 3, 2)
        p.ink(moss[3], 'moss', -0.4, -0.8).oval(x + j + 3, top, 2, 1)
      }
    }
  }
}

// The overhang splits the river into uneven curtains and downstream wakes.
export function cascade(p, o) {
  const R = makeRng(o.seed)
  const w = round(o.width / 2),
    h = o.height
  const lip = [0x1c576c, 0x147b8e, 0x239fac, 0x5fd6d2, 0xacfae9, 0xe9fff7]
  const falls = o.biome === 'grotto' ? [0x142045, 0x203767, 0x236391, 0x2295b5, 0x66e4eb, 0xc7fff6] : lip
  for (let x = -w; x < w;) {
    const u = R.int(3, 10),
      crest = R.int(-2, 1) - h + round(sin(x * 0.13) * 1.6)
    const k = R.int(0, 3)
    for (let i = x; i < x + u; i++) {
      const a = k + (i === x ? 1 : 0),
        d = R.int(0, 2)
      p.ink(falls[a], 'foam', 0, 0.08).rect(i, crest, 1, -crest + d)
      p.ink(falls[4], 'foam', -0.2, -0.72).rect(i, crest, 1, R.int(1, 4))
      p.ink(falls[a + 1], 'foam', -0.2, 0.24).rect(i, crest + 3, 1, R.int(2, h * 0.7))
      if (R.chance(0.34)) p.ink(falls[4], 'foam', 0, 0.04).rect(i, crest, 1, R.int(3, h))
    }
    p.ink(falls[3], 'foam').oval(x, 1, u + 1, 4)
    p.ink(falls[5], 'foam').oval(x, -1, u, 2)
    p.ink(falls[4], 'foam').rect(x - 1, R.int(4, 10), u, 1)
    x += u
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = sign * (w + R.int(-9, 4)),
        y = R.int(-h + 2, 5)
      p.ax += x
      p.ay += y
      geology(p, { ...o, seed: o.seed + i + sign * 9, type: 'rock', size: R.range(0.44, 0.89), wet: 1 })
      p.ax -= x
      p.ay -= y
    }
}

// Split sediment into ragged shelves. Fractures continue across neighboring
// strata. Mineral teeth grow below overhangs only where the sky is sealed.
export function escarpment(p, o) {
  if (o.formation) return landform(p, o)
  const R = makeRng(o.seed),
    s = ramps[o.biome],
    cave = o.biome === 'grotto'
  const w = round(o.width / 2),
    h = o.height,
    lean = R.pick([-1, 1])
  const spans = R.int(3, 5),
    slope = R.signed() * 0.13
  const edge = (x, k) => {
    const split = floor((x + 100) / 19)
    const bed = k * h * (0.79 + 0.23 * valueNoise(x / 36, k, o.seed))
    const fault = 6 * valueNoise(split, k * 3, o.seed + 3) + slope * x
    return round(bed + fault + valueNoise(x / 5, k * 4, o.seed + 7) * 3)
  }
  for (let j = 0; j < spans; j++) {
    const bottom = j / spans,
      top = (j + 1) / spans
    const offset = round((j - spans / 2) * lean * 1.5),
      r = w - R.int(0, 7)
    for (let i = -r; i < r;) {
      const n = R.int(6, 21),
        k = R.int(1, 2),
        crack = R.range(0.1, 0.55)
      for (let x = i; x < Math.min(i + n, r); x++) {
        const a = x + offset,
          u = (x - i) / n
        const lip = round(1.2 + 2 * valueNoise(i, j, o.seed + 1)),
          y = -edge(x, top)
        const face = -edge(x, bottom) - y
        const seam = u < 0.07 || u > 0.87
        p.ink(s[seam ? 0 : k], 'stone', u - 0.41, 0.22, seam ? 0.74 : 0.97).rect(a, y, 1, face + 3)
        if (u < crack) p.ink(s[k + 1], 'stone', -0.54, 0.05).rect(a, y, 1, face * 0.61)
        p.ink(s[0], 'stone', 0.2, 0.61, 0.74).rect(a, y + lip + 1, 1, 2)
        p.ink(s[j === spans - 1 ? 3 : 2], 'stone', -0.12, -0.86).rect(a, y - 1, 1, lip + 2)
        if (!seam && (j === spans - 1 || u < crack))
          p.ink(s[j === spans - 1 ? 4 : 3], 'stone', -0.4, -0.78).dot(a, y + lip)
      }
      i += n
    }
    if (j > 0 && cave)
      for (let i = -r + 3; i < r - 4; i += R.int(5, 14)) {
        const x = i + offset,
          y = -edge(i, top) + 2
        const len = R.int(6, round(6 + j * 4))
        p.ink(s[0], 'stone', 0.6, 0.35, 0.58).poly([
          [x - 4, y],
          [x + 3, y],
          [x, y + len],
        ])
        p.ink(s[2], 'crystal', -0.62, 0.17, 0.82).poly([
          [x - 3, y],
          [x, y],
          [x, y + len - 2],
        ])
        if (R.chance(0.26)) p.ink(0x41d5df, 'glow', 0, 0.4, 1, 0.61).rect(x, y + len, 1, 2)
      }
  }
  if (o.biome === 'forest') {
    for (let i = -w + 4; i < w - 3; i += R.int(6, 13)) {
      const y = -edge(i, 1)
      if (R.chance(0.21)) continue
      const len = R.int(3, round(h * 0.78))
      for (let j = -2; j < 4; j++) {
        const u = i + j * 2,
          depth = R.int(1, 6) + (j === 0 ? len : 0)
        p.ink(ramps.moss[0], 'moss', 0.22, 0.33, 0.76).line(u, y, u + 1, y + depth)
        for (let k = 0; k < depth; k += 3)
          p.ink(ramps.moss[R.int(1, 3)], 'leaf', R.signed() * 0.6, -0.45).oval(u + sin(k) * 1.4, y + k, 1, 2)
        p.ink(ramps.moss[3], 'moss', 0, -0.79).oval(u, y - 1, 2, 2)
        p.ink(ramps.moss[4], 'moss', -0.3, -0.8).rect(u - 1, y - 2, 3, 1)
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = R.int(-w, w),
      y = R.int(-6, 0)
    p.ax += x
    p.ay += y
    geology(p, { ...o, type: 'rock', size: R.range(0.32, 0.75), seed: o.seed + i })
    p.ax -= x
    p.ay -= y
  }
}

// The opening is a cut through the same layered rock as the shoulders.
// Narrow calcite teeth and gold seams pick up what little light gets in.
export function cavern(p, o) {
  const g = o.gap,
    r = round(o.width / 2),
    R = makeRng(o.seed)
  const s = [0x0b1023, 0x171a34, 0x292946, 0x413753, 0x5c4e65, 0x987060]
  const top = (x) => round(-67 + 9 * sin(x * 0.08) + 5 * sin(x * 0.23) + 3 * sin(x * 0.51))
  const lip = (x) => round(-47 * Math.sqrt(Math.max(0, 1 - (x / g) ** 2)) + 3 * sin(x * 0.17) + 1.5 * sin(x * 0.76))
  for (let x = -r; x <= r; x++) {
    const side = Math.abs(x) > g
    const y = top(x),
      b = side ? round(sin(x * 0.22) * 3) : lip(x)
    p.ink(s[0], 'stone', 0.2, 0.41, 0.54).rect(x, y, 1, b - y)
    const h = side ? b - 9 : b - 8
    for (let j = 0; j < 3; j++) {
      const k = y + ((h - y) * j) / 3 + 2 * sin(x * 0.2 + j * 0.77)
      const d = round((h - y) / 3)
      const slope = sin((x + j) * 0.28)
      p.ink(s[slope > 0.32 ? 1 : 2], 'stone', slope * 0.62, 0.11, 0.87).rect(x, k, 1, d)
      p.ink(s[j === 0 ? 4 : 3], 'stone', -0.23, -0.71).rect(x, k - 1, 1, Math.min(4, d))
      p.ink(s[0], 'stone', 0, 0.42, 0.65).dot(x, k + 3)
    }
    if (!side) {
      if (x % 4 === 0) {
        const n = R.int(3, 14)
        p.ink(0x0a1022, 'stone', 0.35, 0.55, 0.56).poly([
          [x - 4, b - 6],
          [x + 3, b - 4],
          [x, b + n],
        ])
        p.ink(0x314563, 'crystal', -0.51, -0.12, 0.73).line(x - 3, b - 3, x, b + n - 2)
        if (R.chance(0.3)) p.ink(0x71eadf, 'glow', 0, 0, 1, 0.85).rect(x, b + n, 1, 2)
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = R.int(-r + 8, r - 8),
      y = top(x)
    p.ax += x
    p.ay += y
    geology(p, { ...o, biome: R.chance(0.3) ? 'ridge' : 'grotto', size: R.range(0.5, 0.96), seed: o.seed + i })
    p.ax -= x
    p.ay -= y
  }
  for (const d of [-1, 1]) {
    p.ax += d * (g + 17)
    escarpment(p, { ...o, width: 42, height: 62, seed: o.seed + d })
    for (let i = 0; i < 3; i++) {
      const x = R.int(-11, 10),
        y = R.int(-32, -6),
        h = R.int(9, 30)
      p.ink(0x176797, 'crystal', 0.6, 0.1).poly([
        [x - 4, y],
        [x + 3, y],
        [x + 2 * d, y - h],
      ])
      p.ink(0x76eee2, 'crystal', -0.49, -0.5, 0.92, 0.55).line(x - 4, y, x + 2 * d, y - h)
    }
    p.ax -= d * (g + 17)
  }

  if (o.id === 'breach') {
    // The fault exposes an older arcade. Its gold conduit still burns
    // through the split between the inclined ribs.
    for (const d of [-1, 1]) {
      const x = d * (g + 8),
        y = -4,
        lean = d * R.int(5, 14)
      const edge = (u, h) => [x + u + (lean * h) / 65, y - h]
      for (let i = 0; i < (d < 0 ? 8 : 5); i++) {
        const a = 8 * i,
          b = a + 7
        p.ink(0x152334, 'stone', 0.35, 0.1, 0.62).poly([edge(-9, a), edge(10, a), edge(10, b + 1), edge(-9, b + 1)])
        for (let j = -7; j <= 7; j += 3) {
          p.ink([0x64798a, 0x38465f, 0x9da494][((j + 7) / 3) % 3], 'stone', j * 0.1, -0.13).line(
            ...edge(j, a),
            ...edge(j, b),
            3
          )
        }
        p.ink(0xdda347, 'gold', -0.42, -0.56).line(...edge(-7, b), ...edge(6, b))
      }
    }
    let x = -14
    for (let i = 0; i < 7; i++) {
      const a = -88 + 6 * i,
        b = a + 6,
        u = x + R.int(-6, 10)
      p.ink(0x5c384a, 'stone').line(x, a, u, b, 5)
      p.ink(0xfa802b, 'glow', 0, -0.15, 1, 0.84).line(x, a, u, b, 2)
      p.ink(0xffed94, 'glow', 0, -0.55, 1, 0.95).line(x, a, u, b)
      x = u
    }
    for (let i = 0; i < 5; i++) {
      const u = x + R.int(-14, 11),
        y = R.int(-43, -27)
      p.ink(0xffbc44, 'glow', 0, -0.13, 1, 0.93).poly([
        [u - 2, y],
        [u, y - 4],
        [u + 2, y],
        [u, y + 3],
      ])
    }
  }
}
