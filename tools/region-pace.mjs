// Usage: node tools/region-pace.mjs REPORT.json [seed]
// Walk each complete approach at one game tick per animation callback.
// Keep cold scene preparation separate from frame-to-frame pacing.
import { writeFileSync } from 'node:fs'
import { cpus, platform, release, totalmem } from 'node:os'
import { withGame } from './driver.mjs'
import { createWorld } from '../src/world.js'
import { trail } from '../src/play/path.js'

if (!process.argv[2]) throw Error('Pass an output file')
const world = createWorld(process.argv[3] || 'solstice')
const report = {
  seed: world.seed,
  host: { cpu: cpus()[0].model, platform: platform(), release: release(), bytes: totalmem() },
  method:
    'Development browser. Quiet mode, 480 × 288, HUD off. Fresh world per leg, one movement tick and render per animation callback. Two settling callbacks after the cold scene build. Intervals measure browser callbacks. CPU times stop at WebGL submission.',
  memory:
    'Cache numbers count only buffers reported by the base scene. The cloud panorama separately retains at most one 1632 × 704 RGBA plate (two during generation). Browser JS heap is a sample, not GPU residency.',
  visits: [],
}
await withGame(async ({ page }) => {
  report.renderer = await page.evaluate(() => {
    const gl = document.querySelector('#world').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      agent: navigator.userAgent,
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    }
  })
  for (const e of world.expeditions) {
    const points = trail(world, world.spawn, e.key)
    const run = await page.evaluate(
      async ({ seed, points, site }) => {
        const g = window.wilds
        const coldStart = performance.now()
        g.reset(seed)
        g.quiet(true)
        g.hud(false)
        g.render()
        const cold = performance.now() - coldStart
        const next = () => new Promise(requestAnimationFrame)
        await next()
        let previous = await next()
        const ms = [],
          cpu = [],
          jsHeap = []
        let cache = 0,
          subjects = 0
        for (const p of points) {
          for (let count = 0; count < 32; count++) {
            const s = g.stats()
            const dx = (p.x - s.x) / 1.43,
              dy = (p.y - s.y) / (1.43 * 0.78)
            if (Math.hypot(dx, dy) < 0.01) break
            if (count === 31) throw Error('Path stopped at ' + s.x + ',' + s.y)
            const now = await next()
            const start = performance.now()
            g.move(dx, dy)
            g.render()
            cpu.push(performance.now() - start)
            ms.push(now - previous)
            previous = now
            if (ms.length % 60 === 0 && performance.memory) jsHeap.push(performance.memory.usedJSHeapSize)
            cache = Math.max(cache, s.cacheBytes)
            subjects = Math.max(subjects, s.objects)
          }
        }
        const final = g.stats()
        if (Math.hypot(final.x - site.x, final.y - site.y) > 0.02) throw Error('Missed ' + site.name)
        function summary(samples) {
          const s = samples.slice().sort((a, b) => a - b)
          const at = (n) => Number(s[Math.floor((s.length - 1) * n)].toFixed(3))
          return { p50: at(0.5), p95: at(0.95), p99: at(0.99), max: at(1) }
        }
        return {
          site: site.name,
          frames: ms.length,
          coldMs: Number(cold.toFixed(3)),
          callbackMs: summary(ms),
          cpuMs: summary(cpu),
          intervalsOver25ms: ms.filter((v) => v > 25).length,
          peakCacheBytes: cache,
          peakObjects: subjects,
          peakSampledHeapBytes: jsHeap.length ? Math.max(...jsHeap) : null,
        }
      },
      { seed: world.seed, points, site: e }
    )
    report.visits.push(run)
    console.log(
      run.site,
      run.frames,
      'frames',
      run.callbackMs.p95,
      'ms callback p95',
      run.cpuMs.p95,
      'ms CPU p95'
    )
  }
})
writeFileSync(process.argv[2], JSON.stringify(report, null, 2) + '\n')
