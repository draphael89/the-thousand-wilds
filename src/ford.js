// Adapted from the supplied Missing Hour study.
// Sweep from the first bridge to the next upstream cascade. A fork around a
// sun court follows the arm the player entered on. Distance is relative to
// the actual deck, including when the road reaches the temple before water.
import { wing } from './wing.js'
import { hatchling } from './hatchling.js'
import { hash2 } from './vendor/rng.js'
const { round, abs, sin, cos, min, max, floor, hypot } = Math
const deadline = 282
export const lowTide = 45

// The uprooted keepers carried their last clutch west. Change the position
// of the nest and the two paths without turning the sun or the horizon.
export function ledgeLayout(cause) {
  const direction = cause === 'exodus' ? -1 : 1
  return { cause, direction, nestX: 240 + 99 * direction }
}

function approach(route, bridge) {
  let best = Infinity,
    last = 1
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i],
      x = b.x - a.x,
      y = b.y - a.y
    const u = max(0, min(1, ((bridge.x - a.x) * x + (bridge.y - a.y) * y) / (x * x + y * y || 1)))
    const d = hypot(bridge.x - a.x - x * u, bridge.y - a.y - y * u)
    if (d < best) {
      best = d
      last = i
    }
  }
  return [...route.slice(1, last), bridge]
}

export function riverPath(world) {
  const bridge = world.bridges.find((b) => b.id === 'bridge:0')
  // A saved change may have removed the bridge.
  if (!bridge) return { disabled: true, guide: 0, phase: 0 }
  const fall = world.cascades.filter((c) => c.y < bridge.y - 40).sort((a, b) => b.y - a.y)[0]
  if (!fall) return { disabled: true, guide: 0, phase: 0 }
  const { x: start, y } = bridge
  const length = y - fall.y
  const head = world.waterAt(fall.y)
  const side = head.bar ? Math.sign(fall.x - head.x) : Math.sign(start - world.waterAt(y).x)
  // Work back from the falls so the route veers before the point of a new
  // island. Limit turn rate without ever cutting across the gravel bank.
  const curve = [start]
  curve[length] = fall.x
  for (let d = length - 1; d > 0; d--) {
    const r = world.waterAt(y - d)
    const mid = r.x + (r.bar ? (side * (r.half + r.bar)) / 2 : 0)
    const width = r.bar ? (r.half - r.bar) / 2 : r.half
    const target = min(curve[d + 1] + 2, max(curve[d + 1] - 2, mid))
    const room = max(0, width - 11)
    curve[d] = min(mid + room, max(mid - room, target))
  }
  for (let d = 1; d < length; d++) curve[d] = round(curve[d - 1] * 0.23 + curve[d] * 0.54 + curve[d + 1] * 0.23)
  const path = (d) => curve[min(length, max(0, round(d)))]
  return {
    ...ledgeLayout(world.era.cause),
    tide: 0,
    start,
    y,
    fall,
    path,
    length,
    approach: approach(world.route, bridge),
    phase: 0,
    guide: 0,
    crossing: false,
    revealed: false,
    age: 0,
    ledge: false,
    friend: false,
    missed: false,
    grace: 0,
    citadel: world.places.citadel,
  }
}

export function threat(s) {
  const f = s.ford
  if (!f || f.disabled || f.ledge || hypot(s.x - f.start, s.y - f.y) > 340) return 0
  return max(0, 1 - abs(f.phase - 155) / 112)
}

export function shadow(s) {
  const f = s.ford
  if (!f || f.disabled || f.ledge) return
  const p = f.phase / 60
  if (p < 0.35 || p > 4.85) return
  const u = round(412 - (824 * (p - 0.35)) / 4.5)
  return { x: f.start + u, y: f.y - 44 + round(u * 0.165), mask: wing(p, -1) }
}

export function resetFord(s) {
  Object.assign(s.ford, {
    phase: 0,
    ledge: false,
    crossing: false,
    age: 0,
    grace: 0,
    missed: false,
    guide: 0,
    returned: null,
  })
}

export function enterLedge(s) {
  if (!s.ford || s.ford.disabled) return false
  s.tour = false
  s.beacon = null
  Object.assign(s.ford, { crossing: false, ledge: true, arrived: s.tick })
  if (!s.ford.friend) s.ford.tide = 0
  Object.assign(s, { x: 240 - 129 * s.ford.direction, y: 244, dx: 0, dy: -1, moving: false })
  return true
}

export function leave(s) {
  const f = s.ford
  if (!f.ledge) return
  Object.assign(f, { ledge: false, guide: 0, grace: 32, returned: s.tick })
  Object.assign(s, { x: f.start, y: f.y + 1, moving: false, dx: 0, dy: 1 })
}

export function moveFord(s, dx, dy, fast) {
  const f = s.ford
  if (!f || f.disabled) return false
  if (f.ledge) {
    const speed = (fast ? 2.1 : 1.28) / max(1, hypot(dx, dy))
    const x = min(419, max(60, s.x + speed * dx)),
      y = max(222, min(262, s.y + speed * dy * 0.78))
    const dist = hypot(x - s.x, y - s.y)
    if (dist > 0) {
      s.dx = (x - s.x) / dist
      s.dy = (y - s.y) / dist
      s.stride += dist
      s.moving = true
      s.x = x
      s.y = y
    }
    const reach = (x - 240) * f.direction
    const flooded = f.cause === 'flood'
    if (!f.friend && flooded) {
      f.tide = abs(x - f.nestX) <= 34 && !dist ? f.tide + 1 : 0
    }
    if (!f.friend && (flooded ? f.tide >= lowTide : reach > 59)) {
      f.friend = true
      f.hatched = s.tick
    }
    if (reach < -162 && dx * f.direction < 0) leave(s)
    if (reach > 170 && dx * f.direction > 0 && f.friend && f.citadel) s.jump('citadel')
    return true
  }
  // The omen waits for the player to arrive within sight of this crossing.
  const near = abs(s.x - f.start) < 215 && abs(s.y - f.y) < 112
  const onDeck = abs(s.x-f.start)<41 && abs(s.y-f.y)<29
  // Let the first phrase play. In free play the great wing is disturbed by
  // a foot near the bridge. A guided walk frames its approach from farther off.
  if (f.phase || onDeck || (s.tour||f.guide)&&near) f.phase = (f.phase + 1) % 1260
  if (f.phase > 170 && !f.revealed) {
    f.revealed = true
    f.opening = s.tick
  }
  if (f.grace > 0) f.grace--
  if (!f.grace) f.missed = false
  const d = f.y - s.y
  if (
    f.revealed &&
    !s.tour &&
    !f.crossing &&
    !f.grace &&
    dy < -0.15 &&
    abs(s.x - f.start) < 18 &&
    d >= 7 &&
    d <= 14
  ) {
    f.crossing = true
    f.missed = false
    f.age = 0
    f.startX = s.x
  }
  if (!f.crossing) return false
  f.age++
  if (!f.friend && (f.age >= deadline || (d > 19 && d + 7 < (f.age / deadline) * (f.length + 14)))) {
    f.crossing = false
    f.missed = true
    f.grace = 74
    s.y = f.y + 1
    s.x = f.start
    return true
  }
  if (abs(dy) > 0.15) {
    const next = d - max(-1, min(1, dy)) * (fast ? 1.08 : 0.63)
    const x = f.path(next) + (f.startX - f.start) * max(0, 1 - (next - 7) / 19)
    s.stride += hypot(s.x - x, d - next)
    s.dx = (x - s.x) * 0.32
    s.dy = Math.sign(dy)
    s.moving = true
    s.x = x
    s.y = f.y - next
    if (next < 7) {
      f.crossing = false
      f.grace = 8
    }
    if (next >= f.length - 6) enterLedge(s)
  }
  return true
}

export function followShadow(s) {
  if (s.ford.disabled || !s.jump('forest')) return false
  Object.assign(s.ford, { guide: 1, node: 0, revealed: s.ford.friend, wait: s.tick + 65 })
  return true
}

export function shadowInput(s, dx = 0, dy = 0, run = false) {
  const f = s.ford
  if (dx || dy) f.guide = 0
  if (!f.guide) return [dx, dy, run]
  if (s.tick < f.wait) return [0, 0, false]
  if (f.guide === 1) {
    let goal = f.approach[f.node]
    while (goal && hypot(goal.x - s.x, (goal.y - s.y) / 0.78) < 1.5) goal = f.approach[++f.node]
    if (goal) return [goal.x - s.x, (goal.y - s.y) / 0.78, false]
    f.guide = 2
    f.wait = s.tick + 65
  } else if (f.guide === 2) {
    if (!f.ledge) return [0, f.revealed && f.phase >= 246 ? -1 : 0, false]
    f.guide = 3
    f.wait = s.tick + 90
  } else if (f.guide === 3) {
    if ((f.nestX - s.x) * f.direction > 22) return [f.direction, 0, false]
    if (!f.friend) return [0, 0, false]
    f.guide = 4
    f.wait = s.tick + 134
  } else if (f.guide === 4) {
    if (f.ledge) return [-f.direction, 0, false]
    f.guide = 0
  }
  return [0, 0, false]
}

export function shadowCue(s) {
  const f = s.ford
  if (!f || f.disabled || s.tour) return ''
  if (f.ledge) {
    const [out, home] = f.direction > 0 ? ['right', 'left'] : ['left', 'right']
    if (!f.friend && f.cause === 'flood') {
      if (abs(s.x - f.nestX) <= 34) return 'Stand still by the nest. Let the tide recede.'
      const way = s.x < f.nestX ? 'right' : 'left'
      return `Something glows beneath the water. Walk ${way} to the ripples and stop.`
    }
    if (!f.friend) return `Something stirs in the nest to the ${out}.`
    if (f.citadel) return `The hatchling opened a path. Walk ${out} to the citadel or ${home} to the valley.`
    return `The hatchling follows you. Walk ${home} to the valley.`
  }
  if (f.missed && f.grace) return 'Swept back to the bridge. Wait for the gold to return.'
  if (f.crossing) {
    if (f.friend) return 'The hatchling keeps the stones above water.'
    return f.age > 144 ? 'The stones are sinking. Keep moving!' : 'Keep walking north. The river is rising.'
  }
  if (f.friend && f.returned != null && s.tick - f.returned < 156)
    return 'The hatchling follows you. Your steps across the water will hold.'
  if (abs(f.start - s.x) < 19 && abs(f.y - s.y) < 15 && f.revealed)
    return 'Walk upstream from the middle of the bridge. Hold ↑ or W.'
  if (f.guide && f.phase === 0) return 'The road beyond the gate leads to a river crossing.'
  if (abs(f.start - s.x) > 210 || abs(s.y - f.y) > 127) return ''
  if (!f.revealed) return f.phase < 85 ? 'The birds have gone quiet.' : 'Watch the water behind the shadow.'
  if (f.friend) return ''
  return 'Gold glimmers upstream. Step onto the middle of the bridge.'
}

export function steps(frame, s, X, Y, t) {
  const f = s.ford
  if (!f || !f.revealed || f.ledge || Y > f.y + 30 || Y + 288 < f.fall.y - 30) return
  const end = f.length - 3
  const active = f.friend
    ? end
    : f.missed
      ? max(0, end - f.grace * 1.5)
      : min(end, (s.tick - f.opening + 3) * 1.55)
  for (let d = 21; d < active; d += 10) {
    const x = f.path(d) - X,
      y = f.y - d - Y
    const pulse = sin(t * 5 - d * 0.12)
    const wake = f.crossing && !f.friend ? (f.age / deadline) * (end + 17) - d : -99
    if (wake > 5) {
      if (wake < 16) {
        const size = round(wake * 0.7)
        frame.ink(0xcaffee, 'foam', 0, -0.35, 1, 0.52).line(x - 4 - size, y + 2, x - size, y + 2)
        frame.line(x + size, y, x + size + 4, y)
        frame.rect(x - 2, y - round(wake * 0.45), 2, 2)
      }
      continue
    }
    const danger = wake > -11
    const col = danger ? 0xff4624 : pulse > 0.38 ? 0xffed96 : 0xffae36
    frame.ink(0x133044, 'stone', 0.14, 0.29, 0.66).oval(x, y + 2, 8, 3)
    frame.ink(danger ? 0xa83539 : 0x368587, 'stone', 0, -0.64).oval(x, y, 8, 3)
    frame.ink(0x91ead1, 'water', 0, -0.72).line(x - 6, y + 3, x, y + 3)
    // The inlay reads as a chain of raised, glowing chevrons against the
    // blue bed. Its worn bronze lip goes red just before a stone sinks.
    frame.ink(danger ? 0x791e34 : 0x764128, 'stone').oval(x, y, 6, 2)
    frame.ink(col, 'glow', 0, -0.57, 1, 0.85).line(x - 5, y + 1, x, y - 2, 2)
    frame.line(x, y - 2, x + 5, y + 1, 2)
    frame.ink(danger ? 0xff4725 : 0xfffcc3, 'glow', 0, -0.68, 1, 0.95).rect(x - 1, y - 3, 3, 2)
    if (pulse > 0.55) frame.rect(x - 1, y - 5 - round(2 * pulse), 2, 2)
  }
}

function imprint(frame, p, x, y) {
  for (let j = 0; j < p.h; j++)
    for (let k = 0; k < p.w; k++) {
      const a = k + j * p.w
      if (!p.color[a]) continue
      const u = x + k - p.ax,
        v = y + j - p.ay
      if (u < 0 || u >= frame.w || v < 0 || v >= frame.h) continue
      const i = u + v * frame.w
      frame.color[i] = p.color[a]
      frame.form[i] = p.form[a]
    }
}
export function flight(frame, s, X, Y) {
  if (!s.ford?.friend) return
  const t = s.tick / 60
  const side = s.ford.ledge ? s.ford.direction : 1
  let x = round(s.x - X - 22 * side + sin(t * 2) * 4),
    y = round(s.y - Y - 23 + 5 * cos(t * 3))
  if (s.ford.ledge) {
    const progress = (s.tick - s.ford.hatched) / 45
    if (progress < 1) {
      for (let i = 0; i < 16; i++) {
        const angle = i * 2.399,
          rad = (13 + (i % 5) * 4) * progress
        frame
          .ink(i % 3 ? 0xffe795 : 0xffffec, 'coat')
          .rect(s.ford.nestX + cos(angle) * rad, 214 + sin(angle) * rad - progress * 32, 2, 1)
      }
    }
    const a = max(0, 1 - (s.tick - s.ford.hatched) / 67)
    x = round(x * (1 - a) + s.ford.nestX * a)
    y = round(y * (1 - a) + 223 * a - sin(a * 3.14) * 22)
  }
  imprint(frame, hatchling(t, s.dx < -0.25 ? -1 : 1), x, y)
}
export function omen(frame, contact, s, X, Y, pass) {
  if (!pass) return
  const { mask, x, y } = pass
  for (let j = 0; j < mask.h; j++) {
    const v = y + j - mask.ay - Y
    if (v < 0 || v >= frame.h) continue
    for (let k = 0; k < mask.w; k++) {
      const u = x + k - mask.ax - X
      if (u < 0 || u >= frame.w || !mask.color[j * mask.w + k]) continue
      const i = u + v * frame.w
      contact[i] = (contact[i] & 0xffffff) | 0xfe000000
    }
  }
}
export function breeze(frame, s, X, Y, t, world) {
  // A few leaves travel horizontally between boughs, then rest briefly.
  // Include the complete trajectory outside the frame, including leaf tips.
  for (let j = floor((Y - 200) / 76); j <= floor((Y + frame.h + 8) / 76); j++)
    for (let i = floor((X - 162) / 78); i <= floor((X + frame.w + 24) / 78); i++) {
      const q = hash2(i, j, 1138)
      if (q > 0.49) continue
      const age = (t * (0.065 + 0.036 * q) + q * 51) % 1
      const x = round(i * 78 + q * 100 + sin(8 * age + q * 35) * 19 + age * 38) - X,
        y = round(j * 76 + q * 120 + age * 71 + sin(17 * age) * 4) - Y
      if (x < -3 || x > frame.w + 3 || y < -3 || y > frame.h + 3 || age > 0.89) continue
      const b = world.sample(X + x, Y + y)
      if (b.grotto > 0.6) continue
      const k = round(sin(34 * age + q * 17))
      const red = b.ridge > 0.4 || q > 0.27
      if ((x + X - s.x) ** 2 + (y + Y - s.y + 12) ** 2 < 225) continue
      frame.ink(red ? 0xff8040 : 0xf6e15e, 'petal', 0, -0.8, 1, 0.29).line(x - 1, y - k, x + 1, y + k, 2)
      frame.ink(red ? 0xffb557 : 0xfff988, 'petal', 0, -1, 1, 0.71).rect(x - 1, y - k - 1, 2, 1)
    }
}
