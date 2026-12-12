// node tools/compat.mjs BUILD_DIRECTORY [webkit|firefox]
// Uses only Playwright's bundled engines. Supply PLAYWRIGHT_BROWSERS_PATH
// and TMPDIR to keep the download and disposable profiles in scratch.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { webkit, firefox } from 'playwright'
import { at, controlFrame, keyboard } from './replays/keyboard.mjs'
import { read, stand } from './replays/hart.js'
import { movements } from './songbook/catalogue.js'

const [, , directory, engine = 'webkit'] = process.argv
if (!directory || !['webkit', 'firefox'].includes(engine)) {
  throw Error('Pass a directory containing both HTML files, then webkit or firefox')
}
const root = resolve(directory)
const out = join(root, 'evidence', 'compatibility')
mkdirSync(out, { recursive: true })
const game = 'The Thousand Wilds.html', player = 'Songs of the Wilds.html'
const url = file => pathToFileURL(join(root, file)).href
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const results = {
  engine, platform: process.platform + '-' + process.arch, started: new Date().toISOString(),
  sha256: Object.fromEntries([game, player].map(f => [f, hash(readFileSync(join(root, f)))])),
  method: [
    'Headless Playwright build, fresh contexts, file URLs, browser networking disabled.',
    'The final mix feeds an analyser and then a zero-gain output in this tab. Onset in ms runs from the first trusted key or pointer event until a 20 ms poll sees RMS above 0.001. No speaker latency or listening judgment.',
    'Desktop and emulated touch checks use the normal animation clock. Hart comparisons alone use a scripted 60 Hz display clock with sound disabled in the built-in grove rehearsal.',
    'The playlist samples the opening of each movement. The fallback test hides OffscreenCanvas before loading the same file.',
    'Isolated voices run in a separate OfflineAudioContext test built from the instrument source.',
  ],
  cases: {}, errors: [], warnings: [], external: [], screens: [],
}
const desktop = {width:1152, height:768}, portrait = {width:390, height:844}
const landscape = {width:844, height:390}
let browser

function meter() {
  const status = window.mixCheck = {outputs:0, peak:0, rms:0, silent:0}
  const connect = AudioNode.prototype.connect
  const began = event => {
    if (!event.isTrusted || status.first) return
    status.first = event.key || event.pointerType
    status.at = performance.now()
  }
  window.addEventListener('keydown', began, true)
  window.addEventListener('pointerdown', began, true)
  AudioNode.prototype.connect = function (node, ...args) {
    if (node !== this.context.destination) return connect.call(this, node, ...args)
    const tap = this.context.createAnalyser(), mute = this.context.createGain()
    mute.gain.value = 0
    connect.call(tap, mute)
    connect.call(mute, node)
    status.outputs++
    status.rate = tap.context.sampleRate
    const data = new Float32Array(tap.fftSize)
    setInterval(() => {
      tap.getFloatTimeDomainData(data)
      let sum = 0
      for (const x of data) {
        sum += x*x
        status.peak = Math.max(status.peak, Math.abs(x))
      }
      status.state = tap.context.state
      status.rms = Math.sqrt(sum/data.length)
      status.silent = status.rms < .0001 ? status.silent+1 : 0
      if (status.rms > .001 && status.onsetMs == null) status.onsetMs = performance.now() - status.at
    }, 20)
    return connect.call(this, tap, ...args)
  }
}

async function signal(page) {
  const live = await page.waitForFunction(() => mixCheck.rms > .001 && mixCheck.state === 'running' && {...mixCheck})
  const level = await live.jsonValue()
  await live.dispose()
  assert.equal(level.outputs, 1)
  assert(Number.isFinite(level.onsetMs) && level.onsetMs >= 0)
  return level
}

async function muteCheck(page) {
  await page.keyboard.press('m')
  await page.waitForFunction(() => mixCheck.silent >= 5)
  const muted = await page.evaluate(() => mixCheck.rms)
  await page.keyboard.press('m')
  return {muted, restored:(await signal(page)).rms}
}

async function capture(page, name) {
  const file = engine + '-' + name + '.png'
  await page.screenshot({path:join(out, file)})
  results.screens.push(file)
}

async function visit(name, file, run, {touch = false, init, rehearsal = false} = {}) {
  const record = results.cases[name] = {}
  const context = await browser.newContext({offline:true, viewport:touch ? portrait : desktop, hasTouch:touch})
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', e => results.errors.push([name, e.message]))
    page.on('console', msg => {
      if (['error','warning'].includes(msg.type())) {
        const dest = msg.type() === 'error' ? results.errors : results.warnings
        dest.push([name, msg.text().slice(0,300)])
      }
    })
    page.on('requestfailed', req => results.errors.push([name, req.failure()?.errorText]))
    page.on('request', req => {
      if (!/^(file|blob|data):/.test(req.url())) results.external.push([name, req.url()])
    })
    if (file) {
      await page.addInitScript(meter)
      if (init) await page.addInitScript(init)
      if (rehearsal) await controlFrame(page)
      await page.goto(url(file) + (rehearsal ? '?trial=grove&seed=solstice&mute=1' : ''))
      record.offline = await page.evaluate(() => !navigator.onLine && location.protocol === 'file:' && !!window.mixCheck)
      assert(record.offline)
    }
    await run(page, record)
    if (file?.startsWith(game)) {
      record.webgl = await page.evaluate(() => {
        const gl = document.querySelector('#world').getContext('webgl2')
        return gl && !gl.isContextLost() && gl.getError() === 0 && gl.getParameter(gl.VERSION)
      })
      assert(record.webgl)
    }
    record.completed = true
    console.log(name, 'completed')
  } catch (error) {
    results.errors.push([name, error.message])
    console.error(name, error)
  } finally { await context.close() }
}

async function resized(page, viewport, selector) {
  await page.setViewportSize(viewport)
  await page.waitForFunction(({width,height,selector}) => {
    const box = document.querySelector(selector).getBoundingClientRect()
    return innerWidth === width && innerHeight === height && box.width > 0 && box.height > 0 &&
      box.x >= -1 && box.y >= -1 && box.right <= width+1 && box.bottom <= height+1 &&
      document.documentElement.scrollWidth <= width+1
  }, {...viewport,selector})
}

async function gamePlay(page, record) {
  await page.waitForFunction(() => window.wilds && wilds.stats().tick > 3)
  assert.equal(await page.evaluate(() => mixCheck.outputs), 0)
  await capture(page, 'opening')
  const x = await page.evaluate(() => wilds.stats().x)
  await page.keyboard.down('d')
  await page.waitForFunction(x => wilds.stats().x > x+3, x)
  await page.keyboard.up('d')
  record.moved = await page.evaluate(x => wilds.stats().x - x, x)
  record.start = await signal(page)
  record.score = await page.evaluate(() => wilds.music())
  assert.equal(record.score.region, 'forest')
  record.mute = await muteCheck(page)
  await page.keyboard.press('p')
  const paused = await page.evaluate(() => wilds.stats().tick)
  await page.waitForFunction(() => mixCheck.silent >= 5)
  assert.equal(await page.evaluate(() => wilds.stats().tick), paused)
  await page.keyboard.press('p')
  await page.waitForFunction(t => wilds.stats().tick > t, paused)
  await signal(page)
  await page.keyboard.press('g')
  await page.locator('#atlas').waitFor()
  const first = await page.inputValue('#mapKey')
  await page.keyboard.press('ArrowRight')
  record.chart = {first, right:await page.inputValue('#mapKey')}
  assert.notEqual(record.chart.right, first)
  await page.selectOption('#mapKey', 'grove')
  await capture(page, 'chart')
  await resized(page, portrait, '#chart')
  await page.click('#mapGo')
  await page.waitForFunction(() => wilds.info().objective === 'grove' && document.querySelector('#atlas').hidden)
  record.chart.selected = await page.evaluate(() => wilds.info().objective)
  await resized(page, desktop, '#world')
  // Take the visible field guide shortcut to exercise a real-time combat
  // score transition without simulating the entire overland journey.
  await page.click('#menu')
  await page.selectOption('#place', 'grove')
  await page.click('#resume')
  await page.keyboard.press('e')
  await page.waitForFunction(() => wilds.music()?.region === 'hart' && wilds.info().phase === 'duel')
  await page.mouse.move(600,360)
  await page.mouse.down()
  await page.waitForFunction(() => wilds.info().action === 'cut')
  await page.mouse.up()
  record.hart = {score:await page.evaluate(() => wilds.music()), rms:(await signal(page)).rms}
}

async function saveAndResume(page, record) {
  // Entirely through the ordinary file URL. No injected save or jump.
  const progress = () => page.evaluate(() => {
    const {seed,kills,cleared} = wilds.info().run
    return {seed,kills,cleared}
  })
  await page.waitForFunction(() => window.wilds && wilds.stats().tick > 3)
  await page.keyboard.down('j')
  await page.waitForFunction(() => wilds.info().run.kills > 0)
  await page.keyboard.up('j')
  record.before = await progress()
  assert(record.before.cleared.length > 0)
  await page.reload()
  await page.locator('#resumeSaved').waitFor()
  assert.equal((await progress()).kills, 0)
  await page.click('#resumeSaved')
  record.restored = await progress()
  assert.deepEqual(record.restored, record.before)
}

async function touchPlay(page, record) {
  await page.waitForFunction(() => window.wilds && wilds.stats().tick > 3)
  await page.tap('[data-act=strike]')
  await page.waitForFunction(() => wilds.info().action === 'cut')
  record.start = await signal(page)
  assert.equal(record.start.first, 'touch')
  await page.tap('#book')
  await resized(page, portrait, '#chart')
  await page.tap('#mapNext')
  await resized(page, portrait, '#mapGo')
  record.mapLabel = await page.textContent('#mapPlace')
  await capture(page, 'touch-chart')
  await page.tap('#mapGo')
  await resized(page, landscape, '#world')
  await page.tap('[data-act=dash]')
  await page.waitForFunction(() => wilds.info().action === 'dash')
  await capture(page, 'touch-landscape')
}

async function listen(page, record) {
  const view = (region, seed) => page.waitForFunction(([region,seed]) => {
    const canvas = document.querySelector('#world')
    return canvas.dataset.landscape === region && canvas.dataset.seed === seed &&
      canvas.closest('figure').getAttribute('aria-busy') === 'false' && document.querySelector('#visual-error').hidden
  }, [region,seed])
  await view('forest', 'solstice')
  assert.equal(await page.evaluate(() => mixCheck.outputs), 0)
  await page.click('#play')
  record.start = await signal(page)
  await page.waitForFunction(() => document.querySelector('#time').textContent !== '0:00')
  await capture(page, 'songs')
  record.mute = await muteCheck(page)
  await page.keyboard.press('Space')
  await page.waitForFunction(() => mixCheck.state === 'suspended')
  await page.keyboard.press('Space')
  await signal(page)
  await page.click('#movement')
  await page.click('#tracks button:nth-child(6)')
  await page.click('#tension')
  await page.click('#worldB')
  await view('hart', 'wild-05')
  await page.waitForFunction(() => document.querySelector('#time').textContent !== '0:00')
  assert.equal(await page.getAttribute('#tension','aria-pressed'), 'true')
  record.hart = {title:await page.textContent('#title'), rms:(await signal(page)).rms}
  await resized(page, portrait, '#world')
  await page.click('#volume')
  await page.click('#solo')
  assert.equal(await page.getAttribute('#solo','aria-pressed'), 'true')
  await page.keyboard.press('Escape')
  await page.click('#restart')
  await page.waitForFunction(() => document.querySelector('#time').textContent === '0:00')
  await page.waitForFunction(() => document.querySelector('#time').textContent !== '0:00' && document.querySelector('#toast').hidden)
  record.melodyRms = (await signal(page)).rms
  await capture(page, 'songs-portrait')
  await resized(page, landscape, '#world')
  await page.click('#next')
  await view('basalt', 'wild-05')
  await page.click('#play')
  await page.waitForFunction(() => mixCheck.state === 'suspended')
}

async function playlist(page, record) {
  await page.keyboard.press('Space')
  record.start = await signal(page)
  record.offscreenCanvas = await page.evaluate(() => !!window.OffscreenCanvas)
  record.movements = []
  for (const {region} of movements) {
    if (record.movements.length) await page.keyboard.press('ArrowRight')
    await page.waitForFunction(region => document.querySelector('#world').dataset.landscape === region &&
      document.querySelector('figure').getAttribute('aria-busy') === 'false' &&
      document.querySelector('#time').textContent !== '0:00', region)
    const view = await page.evaluate(() => {
      const canvas = document.querySelector('#world')
      const frame = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
      return {title:document.querySelector('#title').textContent, colors:new Set(new Uint32Array(frame.data.buffer)).size}
    })
    assert(view.colors > 80, region)
    record.movements.push({region,...view,rms:(await signal(page)).rms})
  }
  await page.click('#tour')
  const bar = await page.locator('#seek').boundingBox()
  await page.mouse.click(bar.x + .94*bar.width, bar.y + bar.height/2)
  await page.waitForFunction(() => document.querySelector('#bar').textContent === 'Bar 16')
  await page.waitForFunction(() => document.querySelector('#world').dataset.landscape === 'forest')
  record.tourRms = (await signal(page)).rms
}

function rehearsal(script) {
  return async (page, record) => {
    const press = keyboard(page)
    const stats = () => page.evaluate(() => {
      const s = wilds.info()
      return {tick:wilds.stats().tick, seed:s.run.seed, hp:s.hp, light:s.light, gifts:s.run.gifts,
        phase:s.phase, hart:s.enemies[0]?.hp ?? 0, roots:s.run.roots, mirrors:s.run.parries}
    })
    record.initial = await stats()
    record.holds = script
    assert.deepEqual(record.initial, {tick:0, seed:'solstice', hp:6, light:2, gifts:[],
      phase:'awaken', hart:140, roots:0, mirrors:0})
    // The entry fade has its own CSS clock. Let it settle before sampling.
    await page.evaluate(() => Promise.all(document.querySelector('#world').getAnimations().map(a => a.finished)))
    record.events = []
    const stops = new Set([132, 182, 352])
    for (let i = 1; i <= 2100;) {
      const keys = at(script,i)
      let end = i
      while (end-i < 11 && !stops.has(end) && at(script,end+1) === keys) end++
      await press(keys,0)
      const step = await page.evaluate(count => {
        const events = []
        for (let n=0; n<count; n++) {
          advanceDisplay()
          const s = wilds.info()
          if (s.events.length) events.push([wilds.stats().tick, ...s.events])
          if (s.phase === 'choice' || s.phase === 'down') return {events, done:true}
        }
        return {events, tick:wilds.stats().tick}
      }, end - i + 1)
      record.events.push(...step.events)
      if (step.done) break
      assert.equal(step.tick, end)
      if (script === read && stops.has(end)) await capture(page, 'hart-' + end)
      i = end + 1
    }
    await press('',0)
    record.final = await stats()
    const s = record.final
    if (script === stand) assert(s.phase === 'down' && !s.hp && s.hart > 0)
    else assert(s.phase === 'choice' && s.hp === 6 && !s.hart && s.roots && s.mirrors >= 2)
    await capture(page, script === stand ? 'defeat' : 'choice')
    await page.keyboard.press('1')
    assert.equal((await stats()).phase, script === stand ? 'awaken' : 'road')
  }
}

async function instruments(page, record) {
  const {outputFiles} = await build({entryPoints:['src/music/instruments.js'], bundle:true,
    write:false, format:'iife', globalName:'voices', target:'es2022'})
  record.bundleSha256 = hash(outputFiles[0].contents)
  await page.addScriptTag({content:outputFiles[0].text})
  record.rendered = await page.evaluate(async () => {
    const rows = []
    const notes = {lute:60, bow:57, reed:68, drum:43, seed:62, hoof:52, flock:88, deep:38, veil:57}
    for (const rate of [44100,48000]) {
      for (const [voice,pitch] of Object.entries(notes)) {
        const ctx = new OfflineAudioContext(2, Math.round(rate*1.25), rate)
        const band = voices.orchestra(ctx,ctx.destination)
        band.music(voice,.01,pitch,.28,1,-.1)
        const render = await ctx.startRendering()
        const rms = [0,1].map(k => {
          const data = render.getChannelData(k)
          return Math.sqrt(data.reduce((sum,x) => sum+x*x, 0)/data.length)
        })
        rows.push({rate, voice, rms})
      }
    }
    return rows
  })
  for (const row of record.rendered) {
    assert(row.rms.every(x => Number.isFinite(x) && x > .00001), row.voice + ' at ' + row.rate)
  }
}

try {
  browser = await ({webkit,firefox})[engine].launch({headless:true})
  results.version = browser.version()
  await visit('game', game, gamePlay)
  await visit('reload', game, saveAndResume)
  await visit('touch', game, touchPlay, {touch:true})
  await visit('player', player, listen)
  await visit('playlist', player, playlist)
  await visit('fallback', player, async (page, record) => {
    await page.keyboard.press('Space')
    await page.waitForFunction(() => document.querySelector('#world').dataset.landscape === 'forest')
    record.start = await signal(page)
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => document.querySelector('#world').dataset.landscape === 'river')
    record.offscreenCanvas = await page.evaluate(() => !!window.OffscreenCanvas)
    assert.equal(record.offscreenCanvas, false)
  }, {init:() => Object.defineProperty(window,'OffscreenCanvas',{value:undefined})})
  await visit('instruments', null, instruments)
  await visit('holding', game, rehearsal(stand), {rehearsal:true})
  await visit('timed', game, rehearsal(read), {rehearsal:true})
  results.passed = !results.errors.length && !results.external.length
  if (!results.passed) { console.error(results.errors,results.external); process.exitCode = 1 }
} finally {
  await browser?.close()
  if (results.version) writeFileSync(join(out, engine + '.json'), JSON.stringify(results,null,2)+'\n')
}
