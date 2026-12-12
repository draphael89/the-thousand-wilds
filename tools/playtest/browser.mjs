// node tools/playtest/browser.mjs --output /path/to/proof [--seed solstice] [--full]
// Ordinary keyboard input only. Use the game's read-only telemetry as an
// observer, never to move, change save state, call a game tick or grant gifts.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { withGame } from '../driver.mjs'
import { controlFrame, keyboard } from '../replays/keyboard.mjs'
import { observe, reader, steer } from './tactics.mjs'
import { direction } from '../../src/play/space.js'

const {values} = parseArgs({options:{
  seed:{type:'string',default:'solstice'}, output:{type:'string'}, full:{type:'boolean'},
}})
if (!values.output) throw Error('Pass an output directory with --output')
const out = resolve(values.output)
mkdirSync(out, {recursive:true})
const report = {
  seed: values.seed, started:new Date().toISOString(),
  method:'Browser input from spawn. Display callbacks at 60 Hz with web audio on its own clock. Public sunbird telemetry for travel, attack progress quantised to thirds for defense. These are proxy cues. No pixel recognition or human judgement of controller feel.',
  audio:{}, shots:[], legs:[],
}

// Attach a passive monitor to the final bus. No modification of its gain or
// destination. This checks signal and muting, not device output or mix quality.
function monitor() {
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function(target, ...args) {
    const result = connect.call(this, target, ...args)
    if (target instanceof AudioDestinationNode && !window.readBus) {
      const analyzer = this.context.createAnalyser()
      connect.call(this, analyzer)
      const wave = new Float32Array(analyzer.fftSize)
      window.readBus = () => {
        analyzer.getFloatTimeDomainData(wave)
        let sum = 0
        for (const v of wave) sum += v * v
        return Math.sqrt(sum / wave.length)
      }
    }
    return result
  }
}

try {
  await withGame(async ({page, open}) => {
    await controlFrame(page)
    await page.addInitScript(monitor)
    await open('?seed=' + encodeURIComponent(values.seed))
    const press = keyboard(page)
    const state = () => page.evaluate(() => {
      const s = wilds.stats(), c = wilds.info()
      return {
        tick:s.tick, x:s.x, y:s.y, hp:c.hp, light:c.light, phase:c.phase, action:c.action,
        events:c.events, target:c.objective, guardian:c.guardian, guide:c.guide,
        foe:c.court && c.enemies[0], run:c.run, music:wilds.music(), rms:window.readBus?.(),
      }
    })
    const shot = async (name, s) => {
      const file = String(report.shots.length).padStart(2,'0') + '-' + name + '.png'
      await page.screenshot({path:join(out,file)})
      report.shots.push({file,tick:s.tick,phase:s.phase,music:s.music?.site,events:s.events})
    }
    let s = await state()
    await shot('arrival',s)
    const levels = report.audio
    const measure = async () => {
      await page.waitForTimeout(350)
      return page.evaluate(() => window.readBus?.())
    }
    const pauseTest = async () => {
      // Display callbacks are manually advanced, but Web Audio opens its
      // output asynchronously and continues while the display is still.
      await page.waitForFunction(() => window.readBus?.() > .00001, null, {polling:50,timeout:6000})
      levels.on = await measure()
      await page.keyboard.press('m')
      levels.off = await measure()
      await page.keyboard.press('m')
      levels.resumed = await measure()
      assert(levels.on > .00001 && levels.resumed > .00001 && levels.off < .00001,
        'Expected signal, mute, then signal from the final audio bus')
      for (const key of ['p','l']) {
        await page.keyboard.press(key)
        await press('',15)
        assert.equal((await state()).tick, s.tick, key + ' should stop simulation')
        await page.keyboard.press(key)
      }
    }
    for (const key of values.full ? ['grove','ridge','grotto','citadel'] : ['grove']) {
      const leg = {key,walk:[],duels:[]}
      report.legs.push(leg)
      let start = s.tick
      while (s.guardian !== key && s.hp && s.tick - start < 2400 && leg.walk.length < 400) {
        if (!s.guide) break
        const keys = steer(direction(s, s.guide)) + '+'
        leg.walk.push({tick:s.tick, x:s.x, y:s.y, guide:s.guide, keys, hp:s.hp})
        await press(keys,6)
        s = await state()
      }
      await press('',0)
      await shot(key + '-approach',s)
      assert.equal(s.guardian, key, 'Could not reach ' + key + ' on the sunbird heading')
      if (key === 'grove') await pauseTest()
      await page.keyboard.press('e')
      s = await state()
      assert.equal(s.phase, 'awaken')
      // Retry through the real loss dialog. The two grove attempts should
      // start with identical statistics despite the continuous session.
      const entry = () => ({hp:s.hp, light:s.light, gifts:s.run.gifts, bossHP:s.foe?.hp})
      if (key === 'grove') {
        const loadout = entry()
        start = s.tick
        for (let i = 0; i < 360 && s.phase !== 'down' && s.phase !== 'choice'; i++) {
          await press('j',6)
          s = await state()
        }
        await press('',0)
        leg.control = {loadout, framesToDialog:s.tick-start, remaining:s.foe?.hp, phase:s.phase}
        await shot('held-attack',s)
        assert.equal(s.phase, 'down', 'Standing attack reached ' + s.phase)
        await page.keyboard.press('1')
        s = await state()
        assert.deepEqual(entry(), loadout, 'Retry changed the starting loadout')
      }
      for (const defense of ['mixed','mirror','step']) {
        if (s.phase === 'down') {
          await page.keyboard.press('1')
          s = await state()
        }
        assert.equal(s.phase,'awaken')
        const player = reader({defense,lure:key === 'grove'})
        const duel = {defense,loadout:entry(),trace:[]}
        leg.duels.push(duel)
        const seek = new Set(['warning','uproot','parry','seal','shift','shatter','afterimage'])
        let before = ''
        for (let f = 0; f < 3600 && s.foe && s.hp; f++) {
          const keys = player(f,observe(s,s,s.foe))
          await press(keys,1)
          s = await state()
          if (keys !== before || s.events.length) {
            duel.trace.push({tick:s.tick,keys,events:s.events,hp:s.hp,bossHP:s.foe?.hp,
              x:s.x,y:s.y,move:s.foe?.move,pose:s.foe?.state,music:s.music?.site,rms:s.rms})
          }
          before = keys
          for (const e of s.events) if (seek.delete(e)) await shot(key + '-' + e,s)
          if (s.foe?.state === 'rest' && s.foe.time === 35 &&
            ['briars','blossoms','crushLine','fist','skyfall','torrent'].includes(s.foe.move) &&
            seek.delete('afterimage')) await shot(key + '-afterimage',s)
        }
        await press('',155)
        s = await state()
        duel.run = s.run
        duel.phase = s.phase
        if (s.phase !== 'down') break
      }
      await shot(key + '-outcome',s)
      console.log(key, s.phase, s.hp, 'hearts,', leg.duels.length, 'active attempts')
      assert.equal(s.phase, key === 'citadel' ? 'ending' : 'choice')
      await page.keyboard.press('1')
      s = await state()
      assert.equal(s.phase, 'road')
      leg.after = s.run
    }
    await shot('return', s)
    report.result = 'complete'
  })
} catch (error) {
  report.error = error.message
  throw error
} finally {
  report.finished = new Date().toISOString()
  writeFileSync(join(out, 'keyboard.json'), JSON.stringify(report, null, 2) + '\n')
}
