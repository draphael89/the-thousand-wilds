// Inked chart of the generated valley. All pixels are kept in the same
// material as the HUD so the browser can present them at native size.
import { Brush } from '../brush.js'
import { guidance, visibleRoads } from '../play/path.js'
import { W, H, surveyValley, miniatures } from './chart-ground.js'
import { pigment, frame } from './chart-frame.js'
import { locate, landmark, traveller, messenger } from './chart-icons.js'

const surveys = new WeakMap()
const { abs, min, max, round, floor, PI, sin, cos } = Math
const pen = (p, c) => p.ink(c, 'magic')
const night = 0x1a1428,
  gold = 0xffc044,
  cream = 0xffffb1

export function chartHit(marks, x, y, pad = 0) {
  let best,
    shortest = Infinity
  for (const m of marks) {
    const icon = (m.x - x) ** 2 + (m.y - y) ** 2
    const pin = (m.pinX - x) ** 2 + (m.pinY - y) ** 2
    const d = pin <= 16 ? min(icon, pin) : icon
    if (d <= (m.r + pad) ** 2 && d < shortest) {
      best = m
      shortest = d
    }
  }
  return best
}

function stroke(p, path, c, w = 1) {
  pen(p, c)
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    p.line(a.x, a.y, b.x, b.y, w)
  }
}

function drawRoads(world, p, project, roads) {
  // A deleted crossing leaves two shoulders, never a gold line
  // crossing an impassable stretch of river.
  const holes = []
  for (const b of world.journey.crossings) {
    if (world.bridges.some((q) => q.id === b.id)) continue
    const left = project({ x: b.x - b.width / 2 + 20, y: b.y })
    const right = project({ x: b.x + b.width / 2 - 20, y: b.y })
    for (let y = left.y - 1; y <= left.y + 1; y++) {
      const i = y * W + left.x
      holes.push([i, p.color.slice(i, y * W + right.x + 1)])
    }
  }
  for (const w of [3, 1])
    for (const t of roads) {
      stroke(p, t.points.map(project), w === 3 ? 0x36283b : t.radius >= 11 ? 0xffde81 : 0xe0b671, w)
    }
  for (const [i, bank] of holes) p.color.set(bank, i)
  for (const b of world.bridges) {
    const { x, y } = project({ x: b.x - b.width / 2, y: b.y }),
      right = project({ x: b.x + b.width / 2, y: b.y }).x
    for (const d of [-1, 1]) {
      pen(p, night).rect(x, y + 2 * d, right - x + 1, 1)
      pen(p, d < 0 ? 0xe6d398 : 0x99705e).rect(x, y + d, right - x + 1, 1)
    }
    for (const x0 of [x, right]) {
      pen(p, night).rect(x0 - 1, y - 3, 3, 7)
      pen(p, 0xb47a4a).rect(x0, y - 2, 1, 5)
      pen(p, 0xf1cd77).dot(x0, y - 2)
    }
    pen(p, 0xe7ad60).rect(x - 1, y, right - x + 3, 1)
  }
}

function trace(path) {
  const points = []
  for (let j = 1; j < path.length; j++) {
    const a = path[j - 1],
      b = path[j]
    const n = max(abs(a.x - b.x), abs(a.y - b.y))
    for (let i = 0; i < n; i++) {
      const x = round(a.x + ((b.x - a.x) * i) / n),
        y = round(a.y + ((b.y - a.y) * i) / n)
      points.push({ x, y })
    }
  }
  return points
}

function route(p, path, points, tick) {
  stroke(p, path, 0x412238, 5)
  stroke(p, path, 0xdf6c24, 3)
  stroke(p, path, 0xffc639, 2)
  stroke(p, path, 0xfffb99, 1)
  for (let j = floor(tick / 4) % 18; j < points.length; j += 18) {
    const { x, y } = points[j]
    pen(p, cream).rect(x - 1, y, 3, 1)
    pen(p, cream).rect(x, y - 1, 1, 3)
  }
  messenger(p, points, tick)
}
function focus(p, m, tick) {
  const { x, y, r } = m
  const radius = r + 3 + round(sin(tick * 0.085))
  for (let k = 0; k < 4; k++) {
    const phi = (PI * k) / 2
    for (const [w, c] of [
      [3, night],
      [1, gold],
    ]) {
      pen(p, c)
      for (let t = 0; t <= radius; t++) {
        const a = phi + 0.29 + t / radius
        p.dot(x + radius * cos(a), y + radius * sin(a))
        if (w === 3) p.rect(round(x + radius * cos(a)) - 1, round(y + radius * sin(a)) - 1, w, w)
      }
    }
    const u = x + radius * round(cos(phi)),
      v = y + radius * round(sin(phi))
    pen(p, night).oval(u, v, 3, 3)
    pen(p, gold).oval(u, v, 2, 2)
    pen(p, cream).dot(u, v)
  }
}

function layout(world, survey, known, revealed) {
  const { project, ground, veil, mask } = survey
  const graph = visibleRoads(world, revealed)
  const p = new Brush(W, H)
  // Newly read watches should not push an existing mark off its pin.
  if (!survey.sites) {
    for (const t of world.trails) if (!t.hidden) stroke(p, t.points.map(project), 1)
    survey.sites = locate(world, project, p.color)
  }
  const sites = survey.sites
  for (let i = 0; i < ground.length; i++) p.color[i] = mask[i] && !(known & mask[i]) ? veil[i] : ground[i]
  miniatures(p, world, project, known, sites)
  pigment(p)
  frame(p, world)
  drawRoads(world, p, project, graph.trails)
  return { terrain: p.color, sites, known, graph }
}

// Pass revealed and visited as sets of place keys. A supplied Brush is a
// scratch page for successive frames. Mark centers and pins are both valid
// at the native 480 by 288 scale regardless of the browser display size.
export function chart(world, sim, options = {}) {
  if (!surveys.has(world)) surveys.set(world, surveyValley(world))
  const survey = surveys.get(world),
    { project } = survey
  const {
    revealed = sim.hunt?.run?.revealed ||
      new Set(Object.keys(world.places).filter((k) => !k.startsWith('watch'))),
    visited = new Set(),
    selected = sim.hunt?.target,
    tick = sim.tick || 0,
  } = options
  const p = options.p || new Brush(W, H)
  if (p.w !== W || p.h !== H || p.ax || p.ay) throw Error('Expected a 480 by 288 chart brush with no offset')
  const known = world.expeditions.reduce((bits, e, j) => (revealed.has(e.key) ? bits | (1 << j) : bits), 0)
  if (survey.layout?.known !== known) survey.layout = layout(world, survey, known, revealed)
  const sheet = survey.layout
  p.ink(0, 'magic')
  p.form.fill(p.f)
  p.color.set(sheet.terrain)
  const sites = sheet.sites.filter((m) => revealed.has(m.key))
  const active = sites.find((m) => m.key === selected)
  const player = project(sim)
  if (active) {
    if (sheet.to !== selected || sheet.x !== sim.x || sheet.y !== sim.y) {
      const line = guidance(sheet.graph, sim, selected)
      sheet.path = line.points.slice(line.hiddenUntil || 0).map(project)
      sheet.trace = trace(sheet.path)
      sheet.x = sim.x
      sheet.y = sim.y
      sheet.to = selected
    }
    route(p, sheet.path, sheet.trace, tick)
  }
  for (const m of sites) {
    const { x, y, pinX, pinY } = m
    pen(p, night).line(pinX, pinY, x, y, 3)
    pen(p, m === active ? cream : 0xeebd6a).line(pinX, pinY, x, y)
  }
  if (active) focus(p, active, tick)
  for (const m of sites) landmark(p, m, sim, visited, tick)
  const hood = traveller(p, player, sites, sim)
  const marks = sites.map(({ key, x, y, r, pinX, pinY }) => ({ key, x, y, r, pinX, pinY }))
  return { p, marks, player, hood }
}
