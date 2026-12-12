import { makeRng } from './vendor/rng.js'

// The builders repeat the same profile at three scales: pitched copper roof,
// pointed lantern and pot-bellied crown. On the horizon the last two collapse
// into the round sun on top of the highest tower.
export function settlement(p, o, { arc, ivy, flag, steps, chipped, disk, gold }) {
  const r = makeRng(o.seed),
    { round, sin, cos, PI } = Math
  const sky = [0x141732, 0x242442, 0x36355a, 0x504570, 0x77749b, 0x929ec1, 0xc1cfcc]
  const patina = [0x101e38, 0x253455, 0x414763, 0x5b7581, 0x96b9b0, 0xced2b6]
  const brick = o.biome === 'ridge' ? [0x281c39, 0x523146, 0x794753, 0x956054, 0xc79472, 0xf4ce92] : patina
  const glass = o.biome === 'grotto' ? 0x78fff6 : 0xffcb78
  const flood = o.cause === 'flood',
    empty = o.cause === 'exodus'
  const fallen = o.cause === 'landslide' ? Math.sign(cos(o.breakAngle ?? 1)) : 0
  const joints = (x, y, w, h, ramp = sky) => {
    p.ink(ramp[0], 'stone', 0.5, 0.24, 0.82).rect(x - w, y - h, w * 2 + 1, h)
    p.ink(ramp[2], 'stone', -0.14, 0.07).rect(x - w + 1, y - h, w * 2 - 2, h - 1)
    p.ink(ramp[1], 'stone', 0.7, 0.08).rect(x + w * 0.4, y - h, w * 0.6, h - 2)
    p.ink(ramp[4], 'stone', -0.69, 0.01).rect(x - w + 1, y - h, 2, h - 1)
    for (let k = y - 4; k > y - h + 1; k -= r.int(5, 9)) {
      p.ink(ramp[1], 'stone', 0.15, 0.33, 0.88).rect(x - w + 1, k, 2 * w - 2, 1)
      const u = r.int(x - w + 2, x + w - 4)
      p.line(u, k, u, k - 4)
      p.ink(ramp[3], 'stone', -0.37, -0.42).rect(u + 1, k - 1, 3, 1)
    }
  }
  const window = (x, y, w, h, on) => {
    p.ink(sky[0], 'stone', 0, 0.23, 0.58).rect(x - w - 1, y - h, w * 2 + 3, h + 1)
    p.poly([
      [x - w - 1, y - h],
      [x, y - h - w - 3],
      [x + w + 1, y - h + 1],
    ])
    if (on) {
      p.ink(glass, 'glow', 0, -0.55, 1, 0.78).rect(x - w + 1, y - h, w * 2 - 1, h - 1)
      p.ink(0xfff4ad, 'glow', 0, 0, 1, 0.9).rect(x, y - h - 2, 1, h)
    }
    if (w > 2) p.ink(gold[2], 'gold', 0.43, 0).line(x, y - h - 1, x, y)
    p.ink(gold[3], 'gold', 0, -0.71).rect(x - w - 1, y, 2 * w + 3, 1)
  }
  const roof = (x, y, w, h, pal = sky) => {
    const left = x - w,
      right = x + w
    for (const d of [-1, 1]) {
      const k = d === 1 ? 1 : 3
      p.ink(pal[k], 'stone', d * 0.63, -0.36).poly([
        [x, y - h],
        [x + d * w, y + 1],
        [x, y + 3],
      ])
      for (let j = 0; j < 5; j++) {
        const end = x + d * w * (0.12 + j * 0.21)
        p.ink(pal[k + 1], 'stone', d * 0.5, -0.45).line(x, y - h + 3, end, y)
      }
      p.ink(gold[3], 'gold', d * 0.45, -0.4).line(x, y - h, x + d * w, y)
      p.ink(gold[5], 'gold', -0.62, -0.48).line(x, y - h - 1, x + d * w * 0.48, y - h * 0.52)
    }
    p.ink(pal[0], 'stone', 0, 0.28, 0.61).rect(left, y, 2 * w + 1, 4)
    p.ink(pal[5], 'stone', 0, -0.85).line(left - 1, y, right + 1, y, 2)
    for (let j = left + 2; j < right; j += 4) p.ink(gold[3], 'gold', 0.1, -0.15).rect(j, y + 1, 2, 2)
  }
  function turret(x, y, w, h, dome = false) {
    const up = y - h
    joints(x, y, w, h)
    for (let v = y - 6; v > up + 10; v -= 17) {
      const on = !empty && r.chance(flood ? 0.68 : 0.43)
      for (let u = x - w + 4; u <= x + w - 3; u += 6) window(u, v, 1, r.int(4, 8), on && r.chance(0.72))
      chipped(x - w - 2, v - 12, w * 2 + 5, 3, 2, 1, sky)
    }
    if (dome) {
      const top = up - w - 4
      for (let j = -w - 2; j <= w + 2; j++) {
        const dx = j / (w + 2),
          e = round(Math.sqrt(Math.max(0, 1 - dx * dx)) * (w + 3))
        p.ink(sky[2 + round(sin(j * 0.65))], 'stone', dx, -0.77).rect(x + j, up - e, 1, e + 2)
        if (j % 4 === 0) p.ink(gold[3], 'gold', dx, -0.52).rect(x + j, up - e, 1, e)
        p.ink(gold[4], 'gold', dx, -0.7).dot(x + j, up - e)
      }
      p.ink(gold[3], 'gold').line(x, top + 3, x, top - 16, 2)
      p.ink(gold[5], 'gold', 0, -0.7).oval(x, top - 10, 5, 5)
      p.ink(sky[0], 'stone').oval(x, top - 10, 3, 3)
      p.ink(glass, 'glow', 0, 0, 1, 0.95).dot(x, top - 10)
      chipped(x - w - 4, up, 2 * w + 9, 4, 3, 1, patina)
    } else roof(x, up, w + 3, w * 2 + 5)
  }
  if (o.type === 'house') {
    const side = r.pick([1, -1]),
      h = r.int(23, 34),
      w = r.int(21, 30)
    const damage = r.chance(o.age ?? 0.5)
    joints(0, -3, w, h, brick)
    chipped(-w - 2, -5, w * 2 + 5, 6, 2, 2, brick)
    for (const d of [-1, 1]) {
      window(d * 14, -12, 3, 9, false)
      p.ink(brick[1], 'bark').line(d * (w - 3), -5, d * (w - 3), -h, 3)
      p.line(d * 7, -5, d * 7, -h, 2)
    }
    window(0, -4, 5, 15, false)
    steps(4, 24, 2)
    roof(0, -h - 4, w + 5, r.int(15, 22), brick)
    if (damage) {
      p.ink(brick[0], 'stone', 0.48, 0.31, 0.62).poly([
        [w * side, -h - 4],
        [side * 12, -h - 2],
        [side * 6, -h - 15],
        [side * 15, -h - 10],
      ])
      ivy(side === 1 ? 11 : -w, -h - 5, w - 13, 16)
    } else turret(side * (w - 5), -h + 1, 5, 18)
    p.ink(gold[2], 'gold', 0, -0.43).oval(0, -h - 2, 4, 4)
    p.ink(brick[1], 'stone').oval(0, -h - 2, 2, 2)
    flag(-side * (w - 2), -h + 2, 18, 6)
    ivy(-w - 1, -6, 12, 6)
    return
  }
  // The same crescent ramparts, gold-ringed dome and falling water as
  // the western city in the sky. Keep the foot on a narrow bedrock spur.
  for (const d of [-1, 1]) {
    for (let j = 4; j >= 1; j--) {
      const x = d * j * 18,
        y = -27 - j * 5,
        w = r.int(9, 15)
      if (d === fallen && j > 1) {
        const height = r.int(29, 43)
        joints(x, y, w, height)
        for (let k = -w; k < w; k += 6) {
          const h = r.int(3, 17)
          chipped(x + k, y - height - h, 7, h + 1, 2, 2, sky)
          if (k % 2) ivy(x + k, y - height - h - 1, 5, r.int(8, 25))
        }
      } else turret(x, y, w, round((5 - j) * (flood ? 9 : 13) + r.int(32, 55)), flood ? j % 2 === 0 : j === 2)
    }
  }
  turret(0, -19, 18, 122, true)
  for (const d of [-1, 1]) {
    const a = d * 42
    p.ink(sky[0], 'stone', d * 0.58, 0.36, 0.65).poly([
      [d * 25, -1],
      [d * 75, -23],
      [d * 81, -51],
      [d * 28, -50],
    ])
    for (let j = 0; j < 5; j++) {
      const x = d * (23 + j * 10)
      chipped(x - 8, -26 - j * 4, 17, 11, 2, 1, sky)
      p.ink(patina[2], 'stone', d * 0.38, 0.19).line(x + 3, -21 - j * 4, x + 1, -15 - j * 4)
    }
    arc(a, -37, 17, 23, 7, 13, patina)
    if (d === fallen) {
      // Loose voussoirs hang along the same diagonal as the valley fault.
      for (let i = 0; i < 6; i++) {
        const x = d * (44 + 5 * i),
          y = -89 + i * 10
        p.ink(sky[1], 'stone', d * 0.45, 0.08).poly([
          [x - 7, y - 3],
          [x + 8, y],
          [x + 11, y + 15],
          [x - 4, y + 10],
        ])
        p.ink(sky[4], 'stone', -0.52, -0.67).line(x - 7, y - 3, x + 8, y, 2)
        p.ink(gold[4], 'glow', 0, -0.23, 1, 0.63).line(x, y, x + 4 * d, y + 9)
      }
    } else turret(d * 58, -25, 10, empty ? 78 : 49)
    turret(d * 29, -9, 12, 66, true)
    for (let k = 0; k < (empty ? 0 : flood ? 13 : 6); k++) {
      const x = d * (43 + k)
      p.ink([0x276f89, 0x66c7d1, 0x427e9a, 0x78dece][k % 4], 'foam', d * 0.3, 0.07, 1, 0.19).rect(
        x,
        -35,
        1,
        42 - k * 0.8
      )
      p.ink(0x9aecf1, 'foam').oval(x, 5, 5, 2)
    }
    if (flood) {
      // The water wheels sit under the surviving spill channels.
      const u = 61 * d,
        v = -39
      p.ink(sky[1], 'stone').oval(u, v, 16, 16)
      arc(u, v, 13, 13, 3, 16, gold, 0, 2 * PI)
      for (let k = 0; k < 8; k++) {
        const angle = (PI * k) / 4
        p.ink(gold[3], 'gold', -0.27, -0.39).line(u, v, u + 13 * cos(angle), v + 13 * sin(angle), 2)
      }
      p.ink(gold[5], 'gold').oval(u, v, 3, 3)
    }
    if (empty) {
      for (let i = 0; i < 45; i++) {
        const x = d * (18 + i),
          y = -126 + round(29 * sin((PI * i) / 44) + i * 0.39)
        p.ink(0x831c3b, 'silk', -0.16, 0.3).rect(x, y, 1, 7)
        p.ink(0xf64837, 'silk', -0.22, -0.57).rect(x, y, 1, 4)
        p.ink(gold[4], 'gold').dot(x, y + 6)
      }
      flag(60 * d, -91, 55, 10)
    }
    ivy(d * 53 - 8, -25, 15, 16)
    flag(d * 29, -61, 34, 11)
    chipped(d * 29 - 15, -10, 31, 12, 3, 3, patina)
  }
  joints(0, -6, 20, 66)
  steps(9, 81, 6)
  arc(0, -36, 14, 24, 5, 17, patina)
  window(0, -15, 8, 21, true)
  arc(0, -72, 23, 23, 4, 24, patina, 0, 2 * PI)
  p.ink(sky[0], 'stone', 0, 0.22, 0.6).oval(0, -72, 23, 23)
  disk(0, -72, 18)
  for (let i = 0; i < 3; i++) {
    p.ink([gold[0], gold[5], 0xffefbd][i], 'gold', -0.3, -0.33, 1, 0.41)
    const r = 8 - 3 * i
    p.poly([
      [0, -72 - r * 1.45],
      [r, -72],
      [0, -72 + r * 1.45],
      [-r, -72],
    ])
  }
}
