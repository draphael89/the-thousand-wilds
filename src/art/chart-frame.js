// The needle sits on the side opposite the Inverted Sky, well clear of
// every journey. The missing wedge belongs to this dynasty's actual dial.
import { letters } from './letters.js'
import { colorWord, MAT } from '../brush.js'
import { W, H } from './chart-ground.js'

const { round, min, max, cos, sin, PI } = Math
const pen = (p, c) => p.ink(c, 'magic')
const night = 0x101329,
  slate = 0x212341,
  deep = 0x3b2a3b,
  shade = 0x584052,
  brass = 0xaa6d48,
  gold = 0xd49950,
  silk = 0xa82842,
  gleam = 0xf7d78b,
  ivory = 0xffefba
const tau = 2 * PI

// Relief falls into colder shadow at the edge of the indigo cloth. A
// small ink table keeps an identical colour on a whole cut of a hill.
export function pigment(p) {
  const inks = new Map()
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        pixel = p.color[i]
      let ramp = inks.get(pixel)
      if (!ramp) {
        ramp = []
        for (let j = 0; j < 9; j++) {
          const v = 0.87 - j * 0.086
          const r = round((pixel & 255) * v + 15 * (1 - v))
          const g = round(((pixel >> 8) & 255) * v + 19 * (1 - v))
          const b = round(((pixel >> 16) & 255) * v + 48 * (1 - v))
          ramp.push(colorWord((r << 16) | (g << 8) | b, MAT.magic))
        }
        inks.set(pixel, ramp)
      }
      const outside = min(x, W - 1 - x, y, H - 1 - y)
      const shade = max(0, 1 - outside / 30)
      const border = ((x - 240) / 240) ** 4 + ((y - 144) / 144) ** 4
      p.color[i] = ramp[min(8, round(shade * shade * 5 + border * 2))]
    }
}

function dial(p, cx, cy, angle) {
  const edge = (a, r) => [cx + round(r * cos(a)), cy + round(r * sin(a))]
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    pen(p, i % 3 ? shade : gold).line(...edge(a, 16), ...edge(a, i % 3 ? 17 : 19))
  }
  pen(p, night).oval(cx, cy, 15, 15)
  pen(p, brass).oval(cx, cy, 14, 14)
  pen(p, slate).oval(cx, cy, 13, 13)
  for (let i = 0; i < 100; i++) {
    const a = angle + 0.2 + (i * (tau - 0.4)) / 99
    pen(p, i % 7 ? gold : gleam).dot(...edge(a, 11))
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      r = i % 2 ? 12 : i === 6 ? 21 : 18
    const left = edge(a - 0.52, 4),
      right = edge(a + 0.52, 4),
      tip = edge(a, r)
    pen(p, night).poly([left, tip, right])
    pen(p, i % 2 ? brass : i === 6 ? silk : gold).poly([[cx, cy], left, tip])
    pen(p, i % 2 ? gold : i === 6 ? ivory : brass).poly([[cx, cy], right, tip])
    if (i % 2 === 0) pen(p, gleam).dot(...tip)
  }
  pen(p, night).oval(cx, cy, 5, 5)
  pen(p, brass).oval(cx, cy, 4, 4)
  pen(p, gold).oval(cx, cy, 3, 3)
  pen(p, gleam).oval(cx - 1, cy - 1, 2, 2)
  pen(p, night).line(cx, cy, ...edge(angle, 5), 2)
  letters(p, cx, cy - 30, 'N', gleam)
}

function corner(p, west, north) {
  const X = (x) => (west ? x : W - 1 - x),
    Y = (y) => (north ? y : H - 1 - y)
  const stroke = (c, x, y, u, v, w = 1) => pen(p, c).line(X(x), Y(y), X(u), Y(v), w)
  const stud = (u, v, c) => pen(p, c).dot(X(u), Y(v))
  for (const flip of [false, true]) {
    const rail = (c, x, y, u, v, w) => (flip ? stroke(c, y, x, v, u, w) : stroke(c, x, y, u, v, w))
    rail(night, 4, 5, 43, 5, 5)
    rail(night, 7, 8, 26, 8, 5)
    rail(night, 7, 12, 15, 12, 7)
    rail(brass, 6, 5, 43, 5)
    rail(gold, 8, 7, 26, 7)
    rail(shade, 12, 9, 19, 9)
    rail(brass, 22, 9, 27, 9)
    rail(brass, 29, 8, 34, 8)
    rail(gold, 37, 7, 40, 7)
    rail(gold, 43, 5, 46, 2)
    rail(gleam, 18, 7, 20, 7)
    rail(gold, 10, 9, 16, 9)
    rail(gold, 17, 10, 20, 13)
    rail(brass, 20, 14, 18, 16)
    rail(gold, 18, 16, 16, 16)
    rail(gleam, 16, 15, 17, 14)
    for (let j = 0; j < 3; j++) rail(j ? brass : gleam, 23 + j * 4, 11, 22 + j * 4, 12)
  }
  for (const [r, c] of [
    [7, night],
    [5, brass],
    [4, deep],
    [3, gold],
    [2, silk],
    [1, 0xff805f],
  ]) {
    for (let i = -r; i <= r; i++) stroke(c, 10 - r + Math.abs(i), 10 + i, 10 + r - Math.abs(i), 10 + i)
  }
  stud(9, 9, ivory)
  stroke(gold, 14, 14, 16, 16)
  stud(18, 18, gleam)
  stud(20, 20, brass)
}

export function frame(p, world) {
  const rim = (n, c) => {
    pen(p, c).line(n, n, W - 1 - n, n)
    p.line(n, n, n, H - n - 1)
    p.line(W - n - 1, n, W - 1 - n, H - 1 - n)
    p.line(n, H - n - 1, W - 1 - n, H - 1 - n)
  }
  rim(0, night)
  rim(1, deep)
  rim(2, brass)
  rim(3, night)
  for (const west of [true, false]) for (const north of [true, false]) corner(p, west, north)
  const cx = world.expeditions[0].dir < 0 ? W - 42 : 41
  dial(p, cx, H - 41, world.era.breakAngle)
}
