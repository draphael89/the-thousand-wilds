// node tools/playtest/plates.mjs /absolute/output/directory
// Isolated, real-key demonstrations of the dial stone, pearl and furrow.
// Advance display time at 60 Hz. Never write to the fight or skip a frame.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { withGame } from '../driver.mjs'
import { controlFrame, keyboard } from '../replays/keyboard.mjs'

if (!process.argv[2]) throw Error('Pass a directory for captures')
const out = resolve(process.argv[2])
mkdirSync(out, {recursive:true})
const runs = []
await withGame(async ({page,open}) => {
  await controlFrame(page)
  for (const key of ['ridge','grotto','grove']) {
    await open('?seed=solstice&trial=' + key)
    const press = keyboard(page)
    const events = []
    const advance = async (keys, ticks = 1) => {
      await press(keys,ticks)
      const state = await page.evaluate(() => {
        const info = wilds.info(), {tick,x,y} = wilds.stats()
        const {hp,events,enemies:[boss]} = info
        return {tick,x,y,hp,boss,events}
      })
      events.push({...state,keys})
      return state
    }
    const capture = name => page.screenshot({path:join(out,key + '-' + name + '.png')})
    const until = async (keys, test) => {
      for (let f = 0; f < 360; f++) {
        const state = await advance(keys)
        if (test(state)) return state
      }
      throw Error('Cue never arrived for ' + key)
    }
    if (key === 'ridge') await advance('W',31)
    const move = {ridge:'fist',grotto:'flight',grove:'charge'}[key]
    const planted = await until('',({boss:m}) =>
      m.move === move && m.state === 'tell' && m.time >= m.tell * .5)
    await capture('aim')
    if (key === 'grove') {
      await until('',({boss}) => boss.state === 'rush' && boss.time === 7)
      await advance('k')
      await until('',v => v.events.includes('parry'))
      await capture('mirror')
      const clear = await advance('D',38)
      await capture('clear')
      assert.equal(clear.hp,planted.hp)
    } else {
      await until('D',v => v.events.includes('warning'))
      await capture('exit')
      await until('D',v => v.events.includes('seal'))
      await capture('contact')
      const clear = await until('',v => v.boss.state === 'stunned')
      await capture('spent')
      assert.equal(clear.hp,planted.hp)
    }
    await press('',0)
    runs.push({key,events})
    console.log(key,'at lock',planted.hp,'hearts, after response',events.at(-1).hp)
  }
})
writeFileSync(join(out,'keys.json'),JSON.stringify(runs,null,2) + '\n')
