// node tools/encounter.mjs OUTPUT_DIR
// Capture the actual game canvas. The offline sound pass replays the same
// controls at 60 Hz, so cues have no dependency on browser or encoder speed.
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { withGame, decode } from './driver.mjs'

if (!process.argv[2]) throw Error('Usage: node tools/encounter.mjs OUTPUT_DIR')
const out = resolve(process.argv[2])
mkdirSync(out, { recursive: true })
const movie = join(out, 'shadow.mp4')
const seed = 'solstice',
  fps = 30,
  rate = 48000

await withGame(async ({ page }) => {
  const { pcm, peak, trace, events, target, version } = await page.evaluate(
    async ({ seed, rate, fps }) => {
      const [{ createWorld }, { simulate }, { followShadow }, { ambience }] = await Promise.all(
        ['world', 'sim', 'ford', 'sound'].map((name) => import('/src/' + name + '.js'))
      )
      const world = createWorld(seed),
        s = simulate(world),
        f = s.ford
      const ctx = new OfflineAudioContext(1, rate * 24, rate)
      const sound = ambience(ctx)
      sound.toggle(true)
      followShadow(s)
      const trace = [],
        events = {},
        target = world.places.citadel
      const mark = (id) => {
        events[id] ??= s.tick
      }
      while (s.tick < 60 * 23) {
        // Let the wing beat, hatchling and light reach the distant spire. Take
        // over the guided walk while it is still waiting beside the empty nest.
        const right = f.ledge && f.friend && s.tick >= f.hatched + 108
        if (right) mark('takeover')
        for (let i = 0; i < 2; i++) {
          s.step(right ? 1 : 0, 0)
          sound.tick(s,world)
          if (f.phase === 155) mark('shadow')
          if (f.crossing) mark('crossing')
          if (f.ledge) mark('overlook')
          if (f.friend) mark('hatch')
        }
        if (f.friend && !f.ledge) {
          if (Math.hypot(s.x - target.x, s.y - target.y) > 2) throw Error('Did not reach the citadel')
          mark('citadel')
        }
        trace.push({ tick: s.tick, x: s.x, y: s.y, right, ledge: f.ledge, friend: f.friend })
        if (events.citadel && s.tick >= events.citadel + 108) break
      }
      if (!events.citadel || !events.hatch || !events.overlook || !events.crossing || !events.shadow)
        throw Error('Incomplete encounter')
      const samples = (await ctx.startRendering()).getChannelData(0).subarray(0, (trace.length * rate) / fps)
      let peak = 0
      for (const v of samples) peak = Math.max(peak, Math.abs(v))
      if (!(peak > 0.001 && peak < 1)) throw Error('Silent or clipped sound pass')
      const raw = new Uint8Array(samples.buffer, 0, samples.byteLength)
      let bytes = ''
      for (let i = 0; i < raw.length; i += 16384) bytes += String.fromCharCode(...raw.subarray(i, i + 16384))
      return { pcm: btoa(bytes), peak, trace, events, target, version: world.version }
    },
    { seed, rate, fps }
  )

  await page.evaluate((seed) => {
    wilds.reset(seed)
    wilds.encounter()
  }, seed)
  const seconds = trace.length / fps
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'png',
      '-i',
      'pipe:0',
      '-f',
      'f32le',
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-i',
      'pipe:3',
      '-vf',
      'scale=iw*3:ih*3:flags=neighbor',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-threads',
      '4',
      '-preset',
      'fast',
      '-crf',
      '12',
      '-af',
      'volume=' + Math.min(4, 0.7 / peak) + ',afade=t=out:st=' + (seconds - 0.65) + ':d=0.65',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      movie,
    ],
    { stdio: ['pipe', 'ignore', 'inherit', 'pipe'] }
  )
  await once(ff, 'spawn')
  const done = once(ff, 'close')
  let failure
  for (const stream of [ff.stdin, ff.stdio[3]])
    stream.on('error', (e) => {
      failure = e
    })
  ff.stdio[3].end(Buffer.from(pcm, 'base64'))
  try {
    for (const expected of trace) {
      const src = await page.evaluate((e) => {
        if (e.right) wilds.move(1, 0, 2)
        else wilds.tick(2)
        wilds.render()
        const s = wilds.stats()
        for (const key of ['tick', 'x', 'y', 'ledge', 'friend']) {
          if (s[key] !== e[key]) throw Error('Replay diverged at tick ' + e.tick + ' on ' + key)
        }
        return document.querySelector('#world').toDataURL()
      }, expected)
      if (failure) throw failure
      if (!ff.stdin.write(decode(src))) await once(ff.stdin, 'drain')
    }
  } finally {
    ff.stdin.end()
    const [code] = await done
    if (code !== 0 || failure) throw failure || Error('ffmpeg exited ' + code)
  }
  // Decode both streams before publishing the verification record.
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-xerror',
    '-i',
    movie,
    '-map',
    '0:v:0',
    '-map',
    '0:a:0',
    '-f',
    'null',
    '-',
  ])
  const report = {
    seed,
    version,
    frames: trace.length,
    fps,
    seconds,
    resolution: [1440, 864],
    rate,
    sourceAudioPeak: peak,
    eventTicks: events,
    target,
    matchedFrames: trace.length,
    decoded: true,
    checkpoints: trace.filter((s, i) => i % fps === 0 || i === trace.length - 1),
  }
  writeFileSync(join(out, 'shadow.json'), JSON.stringify(report, null, 2) + '\n')
  console.log({ movie, frames: trace.length, seconds, events, peak })
})
