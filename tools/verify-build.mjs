// Run the actual file:// distribution with the browser network disabled.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { withGame, frame } from './driver.mjs'
const folder = resolve(process.argv[2] || 'dist')
const output = join(folder, 'evidence')
const file = pathToFileURL(join(folder, 'The Thousand Wilds.html')).href
mkdirSync(output, { recursive: true })
await withGame(async ({ page }) => {
  const controls = [
    { seed: 'solstice' },
    { place: 'grotto' },
    { seed: 'wild-09' },
    { seed: 'wild-04' },
    { seed: 'wild-21' },
    { seed: 'wild-03', place: 'village' },
    { seed: 'wild-05', place: 'aqueduct' },
    { seed: 'solstice', place: 'citadel' },
    { seed: 'solstice', place: 'grove' },
    { seed: 'solstice', gallery: 'watch' },
  ]
  const expected = []
  for (const o of controls) expected.push((await frame(page, o)).png)
  await page.context().setOffline(true)
  await page.goto(file + '?lab=1')
  for (const [i, o] of controls.entries()) {
    assert.ok(expected[i].equals((await frame(page, o)).png), 'Bundle and source differ at ' + JSON.stringify(o))
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(file)
  const shot = (path) => page.screenshot({ path: join(output, path + '.png') })
  await page.waitForFunction(() => wilds.stats().tick > 3)
  await shot('play')
  await page.keyboard.press('l')
  await page.selectOption('#place', 'gate')
  await page.click('#resume')
  await page.keyboard.press('e')
  await page.waitForFunction(() => wilds.stats().beacon === 'watch:1')
  await shot('inscription')
  await page.click('#menu')
  await page.selectOption('#gallery', 'watch')
  await page.selectOption('#view', 'albedo')
  await page.fill('#seed', 'wild-04')
  await page.click('form button')
  assert.equal(await page.inputValue('#gallery'), 'watch')
  assert.equal(await page.inputValue('#view'), 'albedo')
  await shot('guide')
  await page.keyboard.press('Escape')
  await page.keyboard.press('t')
  await page.waitForFunction(() => wilds.stats().tour)
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => !wilds.stats().tour)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.press('p')
  const stopped = await page.evaluate(() => wilds.stats().tick)
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  assert.equal(stopped, await page.evaluate(() => wilds.stats().tick))
  await page.keyboard.press('p')
  await page.goto(file)
  await page.keyboard.press('m')
  await page.keyboard.press('h')
  await page.waitForFunction(() => wilds.stats().crossing)
  await shot('golden-steps')
  await page.waitForFunction(() => wilds.stats().friend)
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => !wilds.stats().ledge)
  const landed = await page.evaluate(() => wilds.stats())
  await page.waitForFunction((t) => wilds.stats().tick >= t + 50, landed.tick)
  await page.keyboard.up('ArrowRight')
  const citadel = await page.evaluate(() => wilds.stats())
  assert.equal(citadel.x, landed.x)
  assert.equal(citadel.y, landed.y)
  assert.equal(citadel.passage, 'breach')
  assert(await page.isVisible('#fly'))
  assert(citadel.friend && !citadel.guide)
  await page.waitForFunction(() => document.querySelector('#world').getAnimations().length === 0)
  await shot('companion')
  await page.keyboard.press('q')
  await page.waitForFunction(() => wilds.stats().passage === 'citadel')
  await page.keyboard.press('q')
  await page.waitForFunction(() => wilds.stats().passage === 'breach')
  await page.keyboard.press('e')
  await page.waitForFunction(() => wilds.stats().ledge)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !wilds.stats().ledge && wilds.stats().friend)
  await page.keyboard.press('m')
  await page.setViewportSize({ width: 390, height: 844 })
  const x = await page.evaluate(() => wilds.stats().x)
  await page.mouse.move(100, 620)
  await page.mouse.down()
  await page.mouse.move(195, 619)
  await page.waitForFunction((x) => Math.abs(wilds.stats().x - x) > 3, x)
  await page.mouse.up()
  await shot('portrait')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.click('#menu')
  await page.selectOption('#gallery', 'tree')
  await shot('landscape')
  await page.click('#close')
  assert.deepEqual(
    await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((e) => e.name.startsWith('http'))
        .map((e) => e.name)
    ),
    []
  )
  writeFileSync(
    join(output, 'offline.json'),
    JSON.stringify(
      {
        sameNativeFrame: controls,
        offline: true,
        inscription: 'watch:1',
        tourTakeover: true,
        companionCitadelReturn: true,
        recoveredFlight: true,
        heldArrivalTicks: 50,
        pause: true,
        pointer: true,
      },
      null,
      2
    )
  )
})
console.log('Offline build matched source. Guide, inscription, tour takeover, pause and pointer passed.')
