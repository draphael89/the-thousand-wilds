// node tools/songbook/verify.mjs OUTPUT_DIR [--corpus]
// Exercise the actual standalone player with the browser network disabled.
// This creates evidence only, never resources used by the listening room.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { withGame } from '../driver.mjs'
import { movements, preset, arrangement } from './catalogue.js'
import { study } from './landscape.js'
import { compose } from '../../src/music/composition.js'
import { createWorld } from '../../src/world.js'

if (!process.argv[2]) throw Error('Pass a directory containing Songs of the Wilds.html')
const folder = resolve(process.argv[2])
const path = join(folder,'Songs of the Wilds.html')
assert(existsSync(path))
const out = join(folder,'evidence/music/songbook')
mkdirSync(out,{recursive:true})
const url = pathToFileURL(path).href
const report = {offline:true,external:[],errors:[],screens:[],studies:[]}

async function check(browser, mobile) {
  const context = await browser.newContext({
    offline:true,viewport:mobile ? {width:390,height:844} : {width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile ? 2 : 1,
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    page.on('request',r => { if (!/^(blob:|file:|data:)/.test(r.url())) report.external.push(r.url()) })
    page.on('pageerror',e => report.errors.push(e.message))
    page.on('console',m => { if (m.type()==='error') report.errors.push(m.text().slice(0,250)) })
    const action = q => mobile ? page.tap(q) : page.click(q)
    const state = () => page.evaluate(() => songbook())
    const settled = async () => {
      await page.waitForFunction(() => {
        if (!window.songbook) return false
        const canvas = document.getElementById('world')
        const s = songbook()
        return document.querySelector('figure').getAttribute('aria-busy') === 'false' &&
          canvas.dataset.landscape===s.region && canvas.dataset.seed===s.seed
      },null,{timeout:25000})
      const bounds = await page.evaluate(() => {
        const {x,y,width,height} = document.querySelector('#world').getBoundingClientRect()
        return {x,y,width,height,innerWidth,innerHeight,scroll:document.documentElement.scrollWidth}
      })
      assert(bounds.x >= 0 && bounds.x+bounds.width <= bounds.innerWidth + 1)
      assert(bounds.scroll <= bounds.innerWidth + 1)
    }
    async function capture(name) {
      await settled()
      if (!mobile && !(await page.locator('dialog[open]').count())) await page.click('#world')
      await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(()=>{}))))
      await page.screenshot({path:join(out,name+'.png')})
      report.screens.push({name,...page.viewportSize()})
    }
    async function sound() {
      await page.waitForFunction(() => {
        const s = songbook()
        return s.running && s.performed > 0 && s.audio==='running' && s.rms > 0.0006
      })
    }
    async function signature() {
      return page.evaluate(() => {
        const p = document.getElementById('world').getContext('2d').getImageData(0,0,480,288)
        const a = new Uint32Array(p.data.buffer)
        let hash=1
        for (let i=0; i<a.length; i+=5) hash=Math.imul(hash ^ a[i],16777619)
        return {hash:hash>>>0,colors:new Set(a).size}
      })
    }
    await page.goto(url+'?verify=1')
    await settled()
    assert.equal((await state()).running,false)
    if (mobile) {
      await capture('portrait')
      await action('#play')
      await sound()
      await action('#movement')
      await action('#tracks button:nth-child(6)')
      await settled()
      assert.equal((await state()).region,'hart')
      await action('#tension')
      assert((await state()).tension)
      await action('#worldB')
      await settled()
      assert.equal((await state()).seed,'wild-05')
      await capture('portrait-hart')
      await action('#movement')
      await action('#tracks button:nth-child(12)')
      await capture('portrait-abyss')
      await action('#movement')
      await action('#tracks button:nth-child(6)')
      await action('#tension')
      await page.setViewportSize({width:844,height:390})
      await capture('landscape-hart')
      await action('#play')
      await page.waitForFunction(() => songbook().audio === 'suspended')
      report.phone = await state()
      return
    }
    await capture('opening')
    await page.keyboard.press('Space')
    await sound()
    report.firstSound = await state()
    const first = await signature()
    await page.waitForFunction(() => songbook().bar > 0.42)
    assert.notEqual(first.hash,(await signature()).hash)
    await page.keyboard.press('Space')
    await page.waitForFunction(() => songbook().audio === 'suspended')
    const a = await state()
    await page.keyboard.press('b')
    await settled()
    const b = await state()
    assert.equal(a.bar,b.bar)
    assert.equal(b.seed,'wild-05')
    assert.notEqual(a.bpm,b.bpm)
    report.pausedComparison = [a,b]
    await page.keyboard.press('a')
    await settled()
    assert.equal((await state()).bar,a.bar)
    await action('#play')
    await sound()
    const before = await state()
    await action('#worldB')
    await settled()
    const after = await state()
    assert(after.bar>=before.bar && after.running)
    report.playingComparison = [before,after]
    await page.keyboard.press('a')
    await settled()
    await action('#add')
    assert.equal((await state()).cycle,1)
    await page.keyboard.press('-')
    assert.equal((await state()).cycle,0)
    await page.keyboard.press('c')
    assert((await state()).tension)
    await action('#quiet')
    assert(!(await state()).tension)
    await action('#volume')
    await action('#muteButton')
    await page.waitForFunction(() => songbook().rms < 0.0001)
    await action('#muteButton')
    await sound()
    await action('#solo')
    await page.waitForFunction(() => songbook().rms > 0.001 && songbook().voices > 0)
    report.solo = await state()
    assert(report.solo.solo)
    assert.equal(report.solo.accompaniment,0)
    await page.keyboard.press('s')
    await page.waitForFunction(() => songbook().accompaniment > 0)
    await page.keyboard.press('Escape')
    await action('#movement')
    assert.equal(await page.locator('#tracks button').count(),15)
    await capture('movements')
    await page.keyboard.press('Escape')
    for (let i=0;i<movements.length;i++) {
      if (i) await page.keyboard.press('ArrowRight')
      await settled()
      const s = await state(), image = await signature()
      assert.equal(s.region,movements[i].region)
      assert(image.colors>80)
      report.studies.push({region:s.region,...image})
      if (i===2 || i===5 || i===11 || i===13) await capture(s.region)
    }
    const endpoint = await state()
    assert.equal(endpoint.overdue,0)
    assert.equal(new Set(report.studies.map(e=>e.hash)).size,movements.length)
    await action('#next')
    await settled()
    assert.equal((await state()).index,0)
    await action('#prev')
    await settled()
    assert.equal((await state()).index,14)
    await page.keyboard.press('l')
    await action('#tracks button:nth-child(6)')
    await settled()
    assert.equal(await page.textContent('#tension'),'Phase II')
    await action('#tension')
    assert((await state()).tension)
    await page.keyboard.press('Home')
    assert((await state()).bar < 0.25)
    await action('#tour')
    const seek = await page.locator('#seek').boundingBox()
    await page.mouse.click(seek.x + seek.width*0.968,seek.y + seek.height/2)
    await page.waitForFunction(() => songbook().bar > 14)
    await page.waitForFunction(() => songbook().index === 6)
    await settled()
    report.tour = await state()
    await page.keyboard.press('t')
    assert(!(await state()).tour)
    await action('.slot[data-slot="1"] .edit')
    assert.equal(await page.locator('#seeds button').count(),128)
    await page.fill('#seed','Nightwood & Sea')
    await page.press('#seed','Enter')
    await settled()
    assert.equal((await state()).seed,'Nightwood & Sea')
    await action('#worldB')
    await action('#seeds button:last-child')
    await settled()
    assert.equal((await state()).seed,'wild-127')
    await page.keyboard.press(']')
    await settled()
    assert.equal((await state()).seed,'solstice')
    report.desktop = await state()
    await action('#play')
    await page.waitForFunction(() => songbook().audio === 'suspended')
    // Confirm the ordinary link, without verification hooks, works too.
    await page.goto(url)
    await page.waitForFunction(()=>document.getElementById('world').dataset.seed==='solstice')
    assert.equal(await page.evaluate(()=>typeof window.songbook),'undefined')
    await action('#play')
    await page.waitForFunction(()=>document.querySelector('#time').textContent!=='0:00')
    await action('#play')
  } finally { await context.close() }
}

try {
  await withGame(async ({page}) => {
    const browser = page.context().browser()
    await check(browser,false)
    await check(browser,true)
  })
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.external,[])
  if (process.argv.includes('--corpus')) {
    const summary = report.corpus = {presets:preset.length,contexts:0,history:{},firstBarNotes:0}
    for (const seed of preset) {
      const w = createWorld(seed)
      const cause = w.era.cause
      summary.history[cause] = (summary.history[cause] || 0) + 1
      for (const item of movements) {
        const where = study(w,item)
        const song = compose({...item,seed,cause})
        for (const tension of [false,true]) {
          const [,s,opt] = where({tick:84,tension,reduce:false})
          if (item.trial) assert.equal(s.hunt.foes[0].kind,item.region)
          assert(Number.isFinite(opt.camX+opt.camY))
          const notes = arrangement(song,0,item.trial,tension)
          assert(notes.every(n => Number.isFinite(n.at+n.len+n.gain+n.midi)))
          summary.firstBarNotes += notes.length
        }
        summary.contexts++
      }
    }
  }
  report.passed = true
} finally {
  writeFileSync(join(out,'verification.json'),JSON.stringify(report,null,2)+'\n')
  console.log(report)
}
