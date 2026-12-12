// The sunbird and moths follow the paths the builders left behind. Only
// adjacent points on a known trail form an edge. A river or a narrow
// ledge can separate two paths that look close on the screen.
import { distance, visible, direction, offset, PITCH } from './space.js'

const plans = new WeakMap()
const views = new WeakMap()
const lineSources = new WeakMap()
const omitted = new WeakMap()

// A bypass rejoins the public road. Keeping it in the graph before its
// watch house is found can send the bird down an unmarked shortcut.
// The discovery set changes in place, so key the cached view by its bits.
export function visibleRoads(world, revealed) {
  if (!revealed || !world.expeditions?.length) return world
  let known = 0
  for (let i = 0; i < world.expeditions.length; i++)
    if (revealed.has(world.expeditions[i].key)) known |= 1 << i
  if (known === (1 << world.expeditions.length) - 1) return world
  const cached = views.get(world)
  if (cached?.known === known) return cached.view
  const allowed = new Set(world.expeditions.filter((e) => revealed.has(e.key)).map((e) => e.id))
  const trails = world.trails.filter((t) => !t.hidden || allowed.has(t.watch))
  const view = { ...world, trails }
  omitted.set(
    view,
    world.trails.filter((t) => t.hidden && !allowed.has(t.watch)),
  )
  views.set(world, { known, view })
  return view
}

// A walker can follow an unmarked causeway out over a gorge before
// learning the dial. Retrace only the spur underfoot. Its first point is
// always a public junction. Hold the branch at a crossing until the player
// has moved a full stride off it or the guide can reverse every few ticks.
function retrace(world, s, key, spur, bypass) {
  if (!spur || !omitted.has(world)) return
  // An unmarked path can share the same bank as a known road well past
  // their junction. Once the walker reaches it, stay on the public road.
  const road = chart(world, key)
  if (!road) return
  for (const n of road.nodes) {
    if (Math.abs(n.x - s.x) > 22 || Math.abs(n.y - s.y) > 18) continue
    if (road.via.has(n) && distance(s, n) < 22 && visible(s, n, world.canWalk)) return
  }
  let best = Infinity,
    join
  for (const t of omitted.get(world)) {
    if (t.watch !== spur) continue
    for (let i = 1; i < t.points.length; i++) {
      const a = t.points[i - 1],
        b = t.points[i]
      const dx = b.x - a.x,
        dy = (b.y - a.y) / PITCH
      const f = ((s.x - a.x) * dx + ((s.y - a.y) * dy) / PITCH) / (dx * dx + dy * dy || 1)
      const u = Math.min(1, Math.max(0, f))
      const p = { x: a.x + u * dx, y: a.y + u * (b.y - a.y) }
      const d = distance(s, p) + (bypass != null && bypass !== !!t.bypass ? 16 : 0)
      if (d >= best || !world.canWalk(p.x, p.y) || !visible(s, p, world.canWalk)) continue
      best = d
      join = { points: t.points, i, p, bypass: !!t.bypass }
    }
  }
  if (!join || distance(s, join.points[0]) < 16) return
  const publicPath = trail(world, join.points[0], key)
  if (!publicPath.length) return
  const prefix = [{ x: s.x, y: s.y }]
  if (distance(s, join.p) > 1) prefix.push(join.p)
  for (let i = join.i - 1; i > 0; i--) prefix.push({ ...join.points[i] })
  return { points: prefix.concat(publicPath), hiddenUntil: prefix.length, bypass: join.bypass }
}

function network(world) {
  const points = new Map(),
    nodes = []
  const intern = (p) => {
    const key = p.x + ',' + p.y
    if (!points.has(key)) {
      const node = { x: p.x, y: p.y, links: [] }
      points.set(key, node)
      nodes.push(node)
    }
    return points.get(key)
  }
  for (const t of world.trails)
    for (let i = 1; i < t.points.length; i++) {
      const a = t.points[i - 1],
        b = t.points[i],
        length = distance(a, b)
      let u = intern(a)
      const count = Math.ceil(length / 17)
      for (let j = 1; j <= count; j++) {
        const v = intern(
          j === count ? b : { x: a.x + ((b.x - a.x) * j) / count, y: a.y + ((b.y - a.y) * j) / count },
        )
        const d = distance(u, v)
        // A removed crossing is respected by the guide too.
        if (world.canWalk(u.x, u.y) && world.canWalk(v.x, v.y) && visible(u, v, world.canWalk)) {
          u.links.push({ node: v, d })
          v.links.push({ node: u, d })
        }
        u = v
      }
    }
  return { nodes, points, goals: {} }
}
function chart(world, destination) {
  if (!plans.has(world)) plans.set(world, network(world))
  const { nodes, points, goals } = plans.get(world)
  if (!goals[destination]) {
    const src = world.places[destination],
      end = points.get(src.x + ',' + src.y)
    if (!end) return
    const via = new Map([[end, { d: 0, next: null }]])
    const q = [end]
    while (q.length) {
      const u = q.shift(),
        f = via.get(u).d
      for (const { node, d } of u.links) {
        if (via.has(node) && via.get(node).d <= f + d) continue
        via.set(node, { d: f + d, next: u })
        q.push(node)
      }
    }
    goals[destination] = { nodes, via }
  }
  return goals[destination]
}
// A player can leave the trail on either side of a large ruin. The nearest
// road may be behind the wall. Search a small patch of actual ground only
// when a direct return is blocked or distant. Drop the search as
// soon as a visible trail link is recovered, never build a world-size grid.
function rejoin(s, choices, walk) {
  const targets = []
  for (const [n] of choices.sort((a, b) => a[1] - b[1])) {
    if (targets.some((a) => distance(a, n) < 16)) continue
    targets.push(n)
    if (targets.length === 24) break
  }
  if (!targets.length) return
  const step = 15.5,
    open = [{ x: s.x, y: s.y, g: 0, f: 0 }],
    costs = new Map([[0, 0]])
  for (let count = 0; count < 260 && open.length; count++) {
    let k = 0
    for (let i = 1; i < open.length; i++) if (open[i].f < open[k].f) k = i
    const [u] = open.splice(k, 1)
    if (u.parent) {
      const join = targets.find((a) => distance(u, a) < 24 && visible(u, a, walk))
      if (join) {
        const bends = []
        for (let p = u; p.parent; p = p.parent) bends.push({ x: p.x, y: p.y })
        return { join, bends: bends.reverse() }
      }
    }
    // Equal ground strides, including diagonals. A square grid's diagonal
    // is 41% longer and can leave keyboard followers short of a corner.
    for (let heading = 0; heading < 8; heading++) {
      const q = offset(u, heading * eighth, step)
      const i = Math.round((q.x - s.x) / 8),
        j = Math.round((q.y - s.y) / (8 * PITCH))
      const id = (i << 16) ^ (j & 65535)
      const g = u.g + step
      if ((costs.get(id) ?? Infinity) <= g) continue
      if (!stride(u, walk, heading * eighth, step)) continue
      costs.set(id, g)
      let nearest = Infinity
      for (const a of targets) nearest = Math.min(nearest, distance(q, a))
      open.push({ ...q, g, f: g + nearest, parent: u })
    }
  }
}

export function trail(world, s, destination, returning = false) {
  const p = world.places[destination]
  if (!p) return []
  const graph = chart(world, destination)
  if (!graph) return []
  const { nodes, via } = graph
  const candidates = []
  let shortest = Infinity
  for (const n of nodes) {
    if (!via.has(n)) continue
    const d = distance(s, n)
    if (d > shortest + (returning ? 230 : 54)) continue
    shortest = Math.min(shortest, d)
    candidates.push([n, d])
  }
  const close = candidates.filter((a) => a[1] <= shortest + 42)
  close.sort((a, b) => (a[1] - b[1]) * 0.96 + via.get(a[0]).d - via.get(b[0]).d)
  const link = close.find(([n]) => visible(s, n, world.canWalk))
  const path = [{ x: s.x, y: s.y }]
  let n = link?.[0]
  if (!n || (returning && link[1] > 30)) {
    const turn = rejoin(s, candidates, world.canWalk)
    if (turn) {
      path.push(...turn.bends)
      n = turn.join
    } else if (!n) return []
  }
  while (n) {
    path.push({ x: n.x, y: n.y })
    n = via.get(n).next
  }
  return path
}

export function routePoint(path, offsetPx) {
  let d = offsetPx
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      l = distance(a, b)
    if (l >= d) return offset(a, direction(a, b), d)
    d -= l
  }
  return path.at(-1)
}
export function routeLength(path) {
  let l = 0
  for (let j = 1; j < path.length; j++) l += distance(path[j - 1], path[j])
  return Math.round(l)
}

export function guidePath(world, s) {
  const c = s.hunt
  if (
    !c.target ||
    c.quiet ||
    c.court ||
    s.tour ||
    s.beacon ||
    s.ford.guide ||
    s.ford.ledge ||
    s.ford.crossing
  )
    return null
  c.line = guidance(visibleRoads(world, c.run?.revealed), s, c.target, c.line)
  return c.line
}

export function guidance(world, s, key, line) {
  if (line && lineSources.has(line) && lineSources.get(line) !== world) line = null
  if (line?.key === key && line.returning && distance(s, line.anchor) > 7) {
    const { points } = line
    if (points.length > 2 && distance(s, points[1]) < 8) points.splice(1, 1)
    if (
      points.length > 1 &&
      distance(s, points[1]) < 25 &&
      world.sample(s.x, s.y).path > 7 &&
      visible(s, points[1], world.canWalk)
    ) {
      line.anchor = { x: s.x, y: s.y }
      line.turn = null
      line.size = routeLength(points)
    }
  }
  if (!line || line.key !== key || distance(s, line.anchor) > 7) {
    // Give normal corner-cutting room. Do not send someone who is rounding
    // a bend straight back to the same road vertex they just passed.
    const margin = line?.key === key && line.returning ? 7 : 26
    const here = world.sample(s.x, s.y)
    const returning = here.path > margin
    const back = retrace(world, s, key, here.spur, line?.bypass)
    const points = back?.points || trail(world, s, key, returning)
    line = { points, key, returning, anchor: { x: s.x, y: s.y }, size: routeLength(points) }
    if (back) {
      line.hiddenUntil = back.hiddenUntil
      line.bypass = back.bypass
    }
    lineSources.set(line, world)
  }
  if (line.points.length > 1) {
    const u = line.points[1]
    line.size += distance(s, u) - distance(line.points[0], u)
    line.points[0] = { x: s.x, y: s.y }
  }
  return line
}

const eighth = Math.PI / 4
// Check the half step and the running footfall. A ray sampled every four
// pixels alone can miss a rock when standing against its edge.
function stride(s, walk, a, d) {
  const q = offset(s, a, d)
  const first = offset(s, a, Math.min(d, 1.29))
  const run = offset(s, a, Math.min(d, 2.55))
  return walk(first.x, first.y) && walk(run.x, run.y) && walk(q.x, q.y) && visible(s, q, walk) ? q : null
}

// A visible destination can round into a blocked cardinal direction. Probe
// actual keyboard headings and prefer the one with a clear onward connection.
// The marker and its tail then describe the same short turn back to the road.
function bend(world, s, line, ray) {
  const path = line.points,
    walk = world.canWalk
  const lead = routePoint(path, ray)
  const base = Math.round(direction(s, lead) / eighth)
  let best = null,
    score = -Infinity
  for (const length of [23, 16, 9, 5]) {
    for (const k of [0, -1, 1, -2, 2, -3, 3, 4]) {
      const q = stride(s, walk, (base + k) * eighth, length)
      if (!q) continue
      const away = Math.max(0, world.sample(q.x, q.y).path)
      let traveled = 0
      for (let i = 1; i < path.length; i++) {
        traveled += distance(path[i - 1], path[i])
        const value = traveled - distance(q, path[i]) - away * 0.44
        if (value > score && visible(q, path[i], walk)) {
          best = { q, i }
          score = value
        }
        if (traveled > 86) break
      }
    }
    if (best) break
  }
  if (!best) {
    // Do not display a marker behind a wall when the route is severed.
    // Walking away will try a fresh connection from the new footing.
    path.length = 0
    line.size = 0
    return 0
  }
  path.splice(1, best.i - 1, best.q)
  line.size = routeLength(path)
  line.turn = best.q
  return distance(s, best.q)
}

// Keep sight of the guide when a trail folds round an inlet or a wall.
// The player steers toward the bird itself, without seeing the path graph.
export function lookAhead(world, s, line, want = 52) {
  if (!line?.points.length) return 0
  const ray = Math.min(want, line.size)
  if (ray <= 6) return Math.max(0, ray)
  if (line.turn) {
    const d = distance(s, line.turn)
    const a = Math.round(direction(s, line.turn) / eighth) * eighth
    if (d > 4 && stride(s, world.canWalk, a, Math.min(d, 16))) return Math.min(ray, d)
    line.turn = null
  }
  if (line.returning && line.points.length > 1) {
    const q = line.points[1],
      d = distance(s, q),
      angle = Math.round(direction(s, q) / eighth) * eighth
    if (d >= 8 && stride(s, world.canWalk, angle, Math.min(15, d))) return Math.min(ray, d)
  }
  let blocked = -10
  for (let r = ray; r > 6; r -= 6) {
    const q = routePoint(line.points, r)
    if (!world.canWalk(q.x, q.y) || !visible(s, q, world.canWalk)) continue
    // On eight-way input a target a little west of south becomes
    // south. Lead round the inside of a bend before that would strand us.
    const heading = Math.round(direction(s, q) / eighth)
    if (heading === blocked) continue
    if (stride(s, world.canWalk, heading * eighth, Math.min(16, line.size))) return r
    blocked = heading
  }
  return bend(world, s, line, ray)
}
