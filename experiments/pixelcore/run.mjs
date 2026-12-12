// Node 22+ and the pinned, unmodified Pixelcore checkout. No npm dependencies.
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync, mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const pin = 'd6ed15e496217985402e6ef0f6c37bb6d35d7b42'
const home = homedir()
const repo = resolve(process.env.PIXELCORE || join(home, 'ghq/github.com/xikhar/pixelcore'))
const skill = join(repo, 'skills/pixelcore')
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim()
assert.equal(git('rev-parse', 'HEAD'), pin, 'Pixelcore checkout must match the pin')
assert.equal(git('status', '--porcelain', '--', 'skills/pixelcore'), '', 'Unmodified engine and tools required')
const chromePath = realpathSync(process.env.WILDS_CHROMIUM || join(home,
  'Library/Caches/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-mac-arm64/chrome-headless-shell'))
assert.equal(basename(chromePath), 'chrome-headless-shell', 'Use the Playwright shell')
const { launch } = await import(pathToFileURL(join(skill, 'scripts/harness.mjs')))
const { decodePNG } = await import(pathToFileURL(join(skill, 'scripts/lib/png.mjs')))
const out = resolve(process.argv[2] || join(home, 'Scratch/codex/wilds-genesis/engine/results'))
mkdirSync(out, { recursive: true })
const base = join(home, 'Scratch/codex/wilds-genesis/engine')
mkdirSync(base, { recursive: true })
const tmp = mkdtempSync(join(base, 'run-'))
process.env.TMPDIR = tmp

// Narrow, ephemeral loopback server. No repository contents outside the JS modules.
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (path === '/') {
    res.setHeader('Content-Type', 'text/html')
    return res.end('<!doctype html><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas><script type="module" src="/main.js"></script>')
  }
  const file = path === '/main.js' ? join(import.meta.dirname, 'main.js') :
    /^\/engine\/[a-zA-Z0-9/_.-]+\.js$/.test(path) && !path.includes('..') ? join(skill, 'assets', path) : null
  if (file) {
    try {
      res.setHeader('Content-Type', 'text/javascript')
      return res.end(readFileSync(file))
    } catch {}
  }
  res.writeHead(404).end()
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port
const report = { pin }
let page

// Count changed RGB pixels for corresponding world samples. Exclude a 32px guard
// when comparing panned frames. Hold all clocks, lights and objects fixed.
function diff(a, b, dx = 0, dy = 0) {
  const pad = dx || dy ? 32 : 0
  let compared = 0, changed = 0, visible = 0, max = 0
  for (let y = pad + dy; y < a.height - pad; y++) {
    for (let x = pad + dx; x < a.width - pad; x++) {
      const i = (y * a.width + x) * 4, j = i - 4 * (dy * a.width + dx)
      const delta = Math.max(...[0, 1, 2].map(c => Math.abs(a.data[i+c] - b.data[j+c])))
      compared++
      if (delta) changed++
      if (delta > 10) visible++
      max = Math.max(max, delta)
    }
  }
  return { compared, changed, over10: visible, max }
}

try {
  page = await launch({ chromePath, width: 960, height: 576, autoServe: false, uncapped: true })
  report.gpu = page.gpu
  const js = expression => page.eval(expression)
  const capture = async (view, label) => decodePNG(await page.capture(view, label && join(out, label + '.png')))
  await page.goto(url + '/?paused=1')
  await page.waitFor('window.trial && window.__px?.ready', { timeout: 15000 })
  report.browser = await js('navigator.userAgent')
  report.scene = await js('trial.describe()')
  report.bake = await js('__px.bake()')
  for (const [label, t] of [['approach', 1.5], ['exit', 4.5], ['crossing', 2.5]]) {
    await js('__px.time(' + t + ')')
    await capture('final', label)
  }
  await page.capture('final', join(out, 'crossing-2x.png'), 2)
  const centre = [240, 102]
  const set = options => js('__px.set(' + JSON.stringify(options) + ')')
  await set({ cam: centre })
  const still = {}
  for (const view of ['albedo', 'normal', 'depth', 'light', 'occlusion', 'material', 'emissive', 'final']) {
    still[view] = await capture(view, 'test-' + view)
  }
  await set({ cam: [257, 113] })
  report.pan = {}
  for (const view of ['albedo', 'normal', 'light', 'final']) report.pan[view] = diff(still[view], await capture(view), 17, 11)
  await set({ cam: centre, lights: false })
  report.lightOff = diff(still.light, await capture('light'))
  await set({ lights: true })
  await js('trial.swap(false)')
  report.patch = diff(still.albedo, await capture('albedo', 'test-replacement'))
  await js('trial.swap(true)')
  report.restored = diff(still.albedo, await capture('albedo'))
  report.repeat = diff(still.final, await capture('final'))
  report.depthProbe = []
  const atBeam = image => {
    const index = ((141 - centre[1]) * 480 + (604 - centre[0])) * 4
    return Array.from(image.data.slice(index, index + 3)).join(',')
  }
  for (const row of [220, 240, 241, 242, 260]) {
    const sample = async sorted => {
      await set({ probe: row, sorted })
      const label = row === 240 ? sorted ? 'sorted' : 'unsorted' : undefined
      return atBeam(await capture('albedo', label)) !== atBeam(still.albedo)
    }
    report.depthProbe.push({ row, z: await js('trial.depthByte(' + row + ')'),
      shown: await sample(false), sorted: await sample(true), expected: row >= 241 })
  }
  await set({ cam: null, probe: null })
  await js('__px.pause(false)')
  for (const test of ['walk', 'stress']) {
    await set({ stress: test === 'stress' })
    await page.wait(300)
    const state = '({ ...__px.state(), draws:__px.app.frames })'
    const start = await js(state)
    const { stats, ...timing } = await page.perf(4)
    const end = await js(state)
    const { gpuBytes, lights, points, batchInstances, drawCalls, glErrors } = stats
    report[test] = { ...timing, gpuBytes, lights, points, batchInstances, drawCalls, glErrors,
      startCam: start.cam, endCam: end.cam, ticks: end.frame - start.frame, rendered: end.draws - start.draws }
  }
  await js('__px.pause(true)')
  report.limits = await js('trial.limits()')
  report.errors = page.errors
  report.failed = page.failedRequests
  report.console = page.console.filter(e => ['warning', 'error'].includes(e.type))
  const json = JSON.stringify(report, null, 2)
  writeFileSync(join(out, 'stock.json'), json + '\n')
  console.log(json)
  assert.ok(report.patch.changed && !report.restored.changed)
  assert.ok(report.depthProbe.every(x => x.sorted === x.expected))
  assert.ok(!report.pan.albedo.changed && !report.pan.normal.changed)
  assert.ok(report.lightOff.changed && report.limits.material && report.limits.palette)
  assert.equal(report.errors.length + report.failed.length, 0)
  assert.ok(!report.walk.glErrors && !report.stress.glErrors)
} catch (err) {
  console.error(page?.errors, page?.failedRequests, page?.console.slice(-4))
  throw err
} finally {
  try { await page?.close() } finally {
    server.close()
    rmSync(tmp, { recursive: true, force: true })
  }
}
