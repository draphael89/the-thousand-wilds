// From the supplied Missing Hour study.
import { Brush } from './brush.js'

// The shadow of the crown-wyrm, drawn from above. The shoulder leads each
// stroke. The outer fingers and tail vanes carry their own follow-through.
const frames = new Map()
const { sin, cos, PI, round } = Math
export function wing(t, dir = 1) {
  const tick = ((Math.floor(t * 12) % 72) + 72) % 72,
    key = tick * 2 + (dir < 0 ? 1 : 0)
  if (frames.has(key)) return frames.get(key)
  const p = new Brush(242, 228, 121, 114)
  p.ink(0x000000, 'shade')
  const cycle = (tick * PI) / 36,
    beat = cycle * 3,
    bank = sin(cycle)
  const at = ([x, y]) => [round((x + y * 0.165) * dir), round(y - x * 0.165)]
  function cut(...points) {
    const v = points.map(at)
    p.poly(v)
    for (let i = 0; i < v.length; i++) p.line(...v[i], ...v[(i + 1) % v.length])
  }
  function taper(pts) {
    for (let j = 1; j < pts.length; j++) {
      const [x, y, r] = pts[j - 1],
        [u, v, s] = pts[j]
      const angle = Math.atan2(v - y, u - x),
        a = sin(angle),
        b = -cos(angle)
      cut([x + r * a, y + r * b], [u + s * a, v + s * b], [u - s * a, v - s * b], [x - r * a, y - r * b])
      p.oval(...at([x, y]), r, r)
    }
  }
  for (const d of [-1, 1]) {
    const lift = sin(beat + d * 0.19),
      flex = sin(beat - 0.72 + d * 0.19)
    const sweep = cos(beat - 0.46) * 5 - 5 * bank * d
    const reach = 0.88 + 0.13 * lift - 0.065 * d * bank
    const tip = 0.76 + 0.23 * flex - 0.055 * d * bank
    // Leading edge, hooked thumb, long primary and four scalloped sails.
    const outline = [
      [12, 5],
      [6, 26],
      [11, 35],
      [25, 49],
      [29, 53],
      [38, 53],
      [33, 55],
      [30, 58],
      [32, 63],
      [27, 59],
      [22, 63],
      [12, 72],
      [-4, 80],
      [-23, 87],
      [-45, 93],
      [-66, 95],
      [-51, 88],
      [-44, 82],
      [-42, 77],
      [-45, 72],
      [-53, 69],
      [-39, 67],
      [-33, 64],
      [-31, 60],
      [-35, 56],
      [-44, 53],
      [-33, 52],
      [-27, 49],
      [-24, 45],
      [-26, 40],
      [-32, 37],
      [-23, 37],
      [-18, 34],
      [-16, 28],
      [-17, 23],
      [-20, 20],
      [-12, 23],
      [-8, 17],
      [-7, 8],
      [-7, 4],
    ]
    cut(
      ...outline.map(([x, y]) => {
        const finger = Math.max(0, (y - 54) / 41),
          arm = Math.min(1, y / 54)
        return [
          x + sweep * arm - 13 * finger * (1 - tip) + 7 * (1 - reach) * arm,
          d * (Math.min(54, y) * reach + Math.max(0, y - 54) * tip),
        ]
      })
    )
    // Hind claws trail the hips, leaving an opening between each and its sail.
    const back = -6 * bank * d
    cut(
      [-7, d * 3],
      [-16, d * 11],
      [-25, d * 13],
      [-31 + back, d * 19],
      [-35 + back, d * 20],
      [-43 + back, d * 18],
      [-38 + back, d * 17],
      [-45 + back, d * 15],
      [-38 + back, d * 14],
      [-42 + back, d * 12],
      [-34 + back, d * 13],
      [-27, d * 8],
      [-20, d * 6]
    )
    cut(
      [14, 2 * d],
      [23, 10 * d],
      [23, 15 * d],
      [20, 21 * d],
      [18, 26 * d],
      [17, 20 * d],
      [15, 23 * d],
      [15, 17 * d],
      [18, 14 * d],
      [16, 11 * d],
      [8, 7 * d]
    )
  }
  // Tail describes a travelling S. The tip points along its tangent.
  const tail = []
  for (let i = 0; i <= 30; i++) {
    const f = i / 30
    tail.push([
      -17 - 79 * f,
      f * (13 * sin(1.2 + f * 6.5 - cycle) + 5 * sin(beat - f * 3)),
      7.5 - 6.65 * Math.sqrt(f),
    ])
  }
  taper(tail)
  p.oval(...at([-23, 0]), 5, 5)
  p.oval(...at([-26, 6]), 3, 2)
  const [x, y] = tail[30],
    angle = Math.atan2(y - tail[27][1], x - tail[27][0])
  const vane = (a, b) => [x + a * cos(angle) - b * sin(angle), y + a * sin(angle) + b * cos(angle)]
  cut(vane(-6, 0), vane(1, 2), vane(-1, 5), vane(6, 3), vane(16, 0), vane(7, -2), vane(2, -5), vane(2, -2))
  taper([
    [-26, 1, 6],
    [-16, 0, 8],
    [-4, 0, 9],
    [7, 0, 11],
    [16, 0, 8],
    [29, -2, 5],
    [40, -4, 4],
    [51, -3, 5],
    [58, -1, 7],
  ])
  for (const d of [-1, 1]) {
    // Reverse tines distinguish the head from the hooked tips of the wings.
    cut(
      [60, 3 * d],
      [51, 8 * d],
      [43, 15 * d],
      [36, 20 * d],
      [29, 22 * d],
      [37, 17 * d],
      [33, 16 * d],
      [27, 17 * d],
      [34, 13 * d],
      [41, 14 * d],
      [47, 8 * d],
      [39, 10 * d],
      [32, 8 * d],
      [43, 7 * d],
      [52, 4 * d]
    )
    cut([55, d * 2], [49, d * 9], [45, d * 9], [51, d * 5])
    cut([55, d * 3], [48, d * 10], [45, d * 11], [51, d * 4])
    cut([63, d * 2], [57, d * 8], [49, d * 12], [53, d * 5])
    cut([49, 0], [59, 7 * d], [65, 7 * d], [67, 5 * d], [73, 4 * d], [76, 2 * d], [75, 0])
    cut([62, d * 5], [64, d * 8], [59, d * 6])
  }
  // Join the antler prongs at the base.
  p.line(...at([48, -11]), ...at([53, -6]), 2)
  p.line(...at([50, 10]), ...at([53, 4]), 2)
  // Only a few nearby instants are reused at the display refresh rate.
  if (frames.size === 3) frames.delete(frames.keys().next().value)
  frames.set(key, p)
  return p
}
