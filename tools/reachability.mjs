// Run after npm test, which checks that the trails connect to spawn. Flood
// from the closest trail vertex to the middle of each unmarked forecourt.
import { createWorld } from '../src/world.js'

const seeds = ['solstice', ...Array.from({ length: 31 }, (_, i) => 'wild-' + String(i + 1).padStart(2, '0'))]
const key = (x, y) => (x << 16) ^ (y & 65535)

function connected(world, site) {
  const tx = site.x,
    ty = site.y + 32
  const distance = (p) => Math.abs(p.x - tx) + Math.abs(p.y - ty)
  const start = world.trails.flatMap((t) => t.points).reduce((p, q) => (distance(p) < distance(q) ? p : q))
  if (!world.canWalk(start.x, start.y)) return 0
  const stack = [start],
    seen = new Set()
  while (stack.length) {
    const { x, y } = stack.pop()
    if (seen.has(key(x, y))) continue
    seen.add(key(x, y))
    if (Math.abs(x - tx) <= 4 && Math.abs(y - ty) <= 4) return seen.size
    const neighbors = [
      { x: x + 8, y },
      { x: x - 8, y },
      { x, y: y + 8 },
      { x, y: y - 8 },
    ]
    // Prefer the nearest option, retaining every alternative for backtracking.
    neighbors.sort((p, q) => distance(q) - distance(p))
    for (const n of neighbors) {
      if (seen.has(key(n.x, n.y))) continue
      // Pass every intermediate pixel, even though the search grid is coarser.
      let open = true
      for (let t = 8; t >= 1; t--) {
        if (!world.canWalk(x + ((n.x - x) * t) / 8, y + ((n.y - y) * t) / 8)) {
          open = false
          break
        }
      }
      if (open) stack.push(n)
    }
  }
  return 0
}

let sites = 0,
  visited = 0,
  largest = 0
const failures = []
for (const seed of seeds) {
  const world = createWorld(seed)
  for (let i = 0; i < 4; i++) {
    const id = 'watch:' + i
    const site = world.relics.find((o) => o.id === id)
    const count = site ? connected(world, site) : 0
    if (!count) failures.push({ seed, id, reason: site ? 'unreachable' : 'missing' })
    largest = Math.max(largest, count)
    visited += count
    sites++
  }
}
console.log(JSON.stringify({ seeds: seeds.length, sites, visited, largest, failures }, null, 2))
if (failures.length) process.exitCode = 1
