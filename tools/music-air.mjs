// The same visit, first heard through the entire game sound engine, then
// through a separate instance of the environmental part alone.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { withGame } from './driver.mjs'

if (!process.argv[2]) throw Error('Usage: node tools/music-air.mjs OUTPUT_DIRECTORY')
const out = resolve(process.argv[2])
mkdirSync(out, { recursive: true })
const rate = 48000
const scenes = [
  ['forest', 'Forest crossing', 5.5], ['watch0', 'The Salt Mirror', 6],
  ['watch1', 'The Walking Wood', 5], ['watch2', 'The Red Stair', 5],
  ['grotto', 'The grotto', 5.5], ['watch3', 'The Inverted Sky', 7],
  ['wing', 'Under the wing', 5.5], ['sky', 'The ledge', 5.5],
]

async function visit({ place, seconds, rate }) {
  const [{ createWorld }, { simulate }, { ambience }, { landscape }, { enterLedge }] =
    await Promise.all(['world', 'sim', 'sound', 'music/air', 'ford'].map(name => import('/src/' + name + '.js')))
  const world = createWorld('solstice'), s = simulate(world)
  if (place === 'sky') enterLedge(s)
  else if (place === 'wing') Object.assign(s, { x: s.ford.start, y: s.ford.y })
  else if (!s.jump(place)) throw Error('Unavailable place ' + place)
  const room = new OfflineAudioContext(2, seconds * rate, rate)
  const monitor = new OfflineAudioContext(2, seconds * rate, rate)
  const sound = ambience(room), field = landscape(monitor, monitor.destination)
  sound.setWorld(world)
  sound.toggle(true)
  const stamps = []
  for (let tick = 0; tick < seconds * 60; tick++) {
    if (tick) s.step(0, 0)
    sound.tick(s)
    const f = s.ford, region = sound.info().region
    const near = !f.disabled && !f.ledge && Math.hypot(s.x - f.start, s.y - f.y) < 265
    const shadow = near ? Math.max(0, 1 - Math.abs(f.phase - 155) / 112) : 0
    const quiet = near && f.phase > 47 && f.phase < 150
    const start = performance.now()
    field.tick(world, s, s.tick / 60, { quiet, near, shadow, region })
    stamps.push(performance.now() - start)
  }
  async function encode(ctx) {
    const buffer = await ctx.startRendering()
    const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
    const pcm = new Float32Array(2 * l.length)
    let peak = 0, power = 0, width = 0
    for (let i = 0; i < l.length; i++) {
      const fade = Math.min(1, i / (rate * .045), (l.length - i - 1) / (rate * .27))
      pcm[i * 2] = l[i] * fade
      pcm[i * 2 + 1] = r[i] * fade
      peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
      power += l[i] ** 2 + r[i] ** 2
      width += (l[i] - r[i]) ** 2
    }
    if (!(peak > .001 && peak < 1 && width > 0)) throw Error('Invalid stereo output at ' + place)
    const bytes = new Uint8Array(pcm.buffer), blocks = []
    for (let i = 0; i < bytes.length; i += 24576) blocks.push(String.fromCharCode(...bytes.subarray(i, i + 24576)))
    return { data: btoa(blocks.join('')), peak, rms: Math.sqrt(power / pcm.length), stereo: Math.sqrt(width / power) }
  }
  const mix = await encode(room), air = await encode(monitor)
  const firstMs = stamps.shift()
  return { mix, air, firstMs, maxTickMs: Math.max(...stamps) }
}

async function verify() {
  const [{ createWorld }, { simulate }, { landscape }] =
    await Promise.all(['world', 'sim', 'music/air'].map(name => import('/src/' + name + '.js')))
  const w = createWorld('solstice'), rate = 32000
  const ctx = new OfflineAudioContext(2, rate * 30, rate)
  const field = landscape(ctx, ctx.destination), create = ctx.createBufferSource.bind(ctx)
  let knock = null, replies = 0
  ctx.createBufferSource = () => {
    const src = create(), start = src.start.bind(src)
    src.start = (n, ...args) => {
      if (!src.loop && n < 6) {
        knock ??= n
        if (n > knock + .5 && n < knock + 1.35) replies++
      }
      return start(n, ...args)
    }
    return src
  }
  function take(place, t, length, pact) {
    const s = simulate(w)
    s.jump(place)
    if (pact) s.read()
    for (let i = 0; i < length * 60; i++) {
      s.tick = i
      // The delayed answer is only scheduled for the first cedar take.
      // Move away before it can sound, then compare with the unbound tree.
      if (place === 'watch1' && knock && i === Math.ceil(60 * knock) + 10) s.jump('forest')
      field.tick(w, s, t + i / 60, { region: 'forest' })
    }
    field.reset(t + length)
  }
  take('watch1', 0, 5.5, true)
  take('watch1', 6, 5.5, false)
  take('watch3', 12, 7, false)
  take('watch3', 20, 7, true)
  // Opening the chart can keep the audio clock running but suspend tick().
  const pause = simulate(w)
  pause.jump('watch3')
  pause.tick = Math.round(60 * (7.08 - w.expeditions[3].seed % 12))
  field.tick(w, pause, 28, { region: 'abyss' })
  field.reset(29.8)
  const audio = await ctx.startRendering()
  function rms(from, to, shift = 0) {
    let power = 0, count = 0
    for (let j = 0; j < 2; j++) {
      const a = audio.getChannelData(j)
      for (let i = Math.round(from * rate); i < Math.round(to * rate); i++) {
        power += (a[i] - (shift ? a[i + rate * shift] : 0)) ** 2
        count++
      }
    }
    return Math.sqrt(power / count)
  }
  const retired = rms(27.2, 28)
  const leakage = rms(knock + .64, knock + 1.35, 6) / rms(knock + .64, knock + 1.35)
  const waking = rms(16.64, 17.29), sleeping = rms(24.64, 25.29)
  const held = rms(28.1, 28.25), settled = rms(29.12, 29.7)
  const result = { rate, retired, knock, replies, leakage, waking, sleeping, held, settled }
  if (retired || replies !== 1 || !(leakage < .005 && waking > 4 * sleeping && held > 4 * settled)) {
    throw Error(JSON.stringify(result))
  }
  return result
}

await withGame(async ({ page }) => {
  const checks = await page.evaluate(verify)
  const report = { seed: 'solstice', rate, checks, scenes: [], gain: {} }
  const audio = { mix: [], air: [] }
  let start = 0
  for (const [place, name, seconds] of scenes) {
    const data = await page.evaluate(visit, { place, seconds, rate })
    for (const track of ['mix', 'air']) {
      audio[track].push(Buffer.from(data[track].data, 'base64'))
      delete data[track].data
    }
    report.scenes.push({ name, place, start, seconds, ...data })
    start += seconds
    console.log(name, data.mix.peak.toFixed(4), data.air.rms.toFixed(5))
  }
  for (const [track, title] of [['mix', 'In the score'], ['air', 'The valley alone']]) {
    const peak = Math.max(...report.scenes.map(x => x[track].peak))
    report.gain[track] = .79 / peak
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(rate),
      '-ac', '2', '-i', 'pipe:0', '-af', 'volume=' + report.gain[track], '-c:a', 'aac',
      '-b:a', '240k', join(out, title + '.m4a')], { input: Buffer.concat(audio[track]) })
  }
  report.method = 'Two matching visits to each location, recorded in Chromium. Mix includes the score, effects and output dynamics. Air is the separate landscape before the game volume controls. One listening gain per reel. Metrics precede fades and gain.'
  writeFileSync(join(out, 'habitats.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(checks)
})
