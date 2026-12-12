// node tools/soak.mjs [OUTPUT_DIR]
// Accelerated camera stress at a fixed tick. Use inspect.mjs perf for real-time pacing.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withGame } from './driver.mjs'
import { TILE } from '../src/terrain.js'
import { SIZE, VERSION } from '../src/world.js'

const ring = [
  [960, 0],
  [960, -1152],
  [0, -1152],
  [-960, -1152],
  [-960, 0],
  [-960, 768],
  [0, 768],
  [960, 768],
]
const limits = { patches: 112, artCache: 820 }
const report = { version: VERSION, limits, step: 48, ring, runs: [] }
const failures = []
await withGame(async ({ page }) => {
  const cdp = await page.context().newCDPSession(page)
  async function memory() {
    try {
      await cdp.send('HeapProfiler.collectGarbage')
      return await cdp.send('Runtime.getHeapUsage')
    } catch {
      return null
    }
  }
  for (const seed of ['solstice', 'wild-04']) {
    const run = { seed, rounds: [] }
    report.runs.push(run)
    // Reverse and rotate the path, then repeat the first order for comparable end states.
    const expected = {}
    for (const order of ['01234567', '76543210', '45670123', '01234567']) {
      const first = !run.rounds.length
      const result = await page.evaluate(
        async ({ seed, first, order, ring, step, tile, chunk }) => {
          const g = window.wilds,
            gl = document.querySelector('#world').getContext('webgl2')
          if (first) {
            g.reset(seed)
            g.render()
          }
          const start = g.stats(),
            times = [],
            hashes = {},
            remote = new Set()
          const chunks = new Set()
          const peak = { patches: 0, artCache: 0, cacheBytes: 0, objects: 0, lights: 0 }
          const advance = (d) => Math.sign(d) * Math.min(step, Math.abs(d))
          const read = async () => {
            const rgba = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4)
            gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
            return new Uint8Array(await crypto.subtle.digest('SHA-256', rgba)).toHex()
          }
          const original = await read()
          let x = 0,
            y = 0
          for (const id of order + 'H') {
            const [u, v] = id === 'H' ? [0, 0] : ring[id]
            while (x !== u || y !== v) {
              const dx = advance(u - x),
                dy = advance(v - y)
              x += dx
              y += dy
              const t = performance.now()
              g.pan(dx, dy)
              g.render()
              times.push(performance.now() - t)
              const s = g.stats()
              for (const key in peak) peak[key] = Math.max(peak[key], s[key])
              for (let j = Math.floor(s.camY / chunk); j * chunk < s.camY + gl.drawingBufferHeight; j++) {
                for (let i = Math.floor(s.camX / chunk); i * chunk < s.camX + gl.drawingBufferWidth; i++)
                  chunks.add(i + ',' + j)
              }
            }
            const { camX, camY, tick } = g.stats()
            if (tick !== 0 || camX !== start.camX + x || camY !== start.camY + y)
              throw Error('Camera or clock drift')
            // Eight disjoint views outside the home view force eviction before every return.
            if (id !== 'H') {
              for (let j = Math.floor(camY / tile); j * tile < camY + gl.drawingBufferHeight; j++) {
                for (let i = Math.floor(camX / tile); i * tile < camX + gl.drawingBufferWidth; i++)
                  remote.add(i + ',' + j)
              }
            }
            hashes[id] = await read()
          }
          const elapsed = times.reduce((sum, t) => sum + t, 0)
          times.sort((a, b) => a - b)
          const q = (p) => +times[Math.ceil(p * times.length) - 1].toFixed(2)
          return {
            order,
            original,
            hashes,
            glError: gl.getError(),
            remotePatches: remote.size,
            peak,
            visibleChunks: chunks.size,
            endCacheBytes: g.stats().cacheBytes,
            renders: times.length,
            cpuSubmitMs: {
              mean: +(elapsed / times.length).toFixed(2),
              p50: q(0.5),
              p95: q(0.95),
              p99: q(0.99),
              max: q(1),
            },
          }
        },
        { seed, first, order, ring, step: report.step, tile: TILE, chunk: SIZE }
      )
      if (first) expected.H = result.original
      const mismatch = Object.keys(result.hashes).filter((id) => {
        expected[id] ??= result.hashes[id]
        return expected[id] !== result.hashes[id]
      })
      const { hashes, original, ...stats } = result
      run.rounds.push({ ...stats, mismatch, postGcBytes: await memory() })
      if (
        original !== expected.H ||
        mismatch.length ||
        result.glError ||
        result.remotePatches <= limits.patches ||
        Object.keys(limits).some((k) => result.peak[k] !== limits[k])
      )
        failures.push({ seed, order, mismatch })
    }
    run.sha256 = expected
    const a = run.rounds[0],
      b = run.rounds.at(-1)
    if (a.endCacheBytes !== b.endCacheBytes)
      failures.push({ seed, reason: 'Cache bytes differ for repeated order' })
  }
  await cdp.detach()
})
report.failures = failures
const output = JSON.stringify(report, null, 2)
if (process.argv[2]) {
  mkdirSync(process.argv[2], { recursive: true })
  writeFileSync(join(process.argv[2], 'soak.json'), output + '\n')
}
console.log(output)
if (failures.length) process.exitCode = 1
