// Run with an output directory. The reel is an audition of the actual
// browser instruments, never an input to the game or the standalone build.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join, resolve } from 'node:path'
import { withGame } from './driver.mjs'

if (!process.argv[2]) throw Error('Usage: node tools/music-instruments.mjs OUTPUT_DIRECTORY')
const dir = resolve(process.argv[2])
mkdirSync(dir, { recursive: true })

const events = []
function part(id, pan, notes) {
  for (const [at, midi, length, gain] of notes) events.push([id, at, midi, gain, length, pan])
}
part('lute', -.27, [
  [.08, 50, 2.1, .31], [.48, 57, 1.9, .25], [.89, 64, 1.8, .23],
  [1.31, 72, 1.34, .29], [1.9, 69, 1.26, .32], [2.34, 74, 1.62, .39],
])
part('bow', .19, [
  [4.03, 45, 1.42, .27], [5.4, 52, .74, .24], [6.08, 55, .34, .27],
  [6.39, 60, .97, .26], [7.31, 59, .2, .25], [7.54, 57, .43, .24], [7.93, 62, 1.35, .27],
])
part('reed', -.18, [
  [9.41, 64, .48, .21], [9.86, 72, .78, .2], [10.59, 69, .42, .17],
  [10.98, 74, .71, .20], [11.67, 76, .27, .19], [11.93, 74, 1.13, .21],
])
for (let i = 0; i < 12; i++) {
  const beat = 13.46 + i * .251
  if (i % 6 !== 1) part('drum', i % 3 ? .16 : -.09, [[beat, [38, 44, 50, 45, 52, 47][i % 6], .65, i % 3 ? .22 : .33]])
  if (i > 2) part('seed', .4, [[beat + .127, i % 2 ? 65 : 59, .18, i % 2 ? .144 : .107]])
}
part('hoof', -.22, [[17, 50, .34, .34], [17.16, 55, .36, .29], [17.7, 52, .34, .27]])
part('flock', .44, [[18.25, 88, .21, .11], [18.42, 91, .2, .086], [18.63, 87, .2, .104]])
part('deep', -.12, [[19.18, 38, 3.28, .19], [22.29, 34, 2.89, .17]])
part('veil', .27, [[20.23, 57, 3.7, .16], [21, 64, 3.16, .19], [22.16, 65, 3.71, .13], [23.46, 74, 3.34, .19]])

// Measure only the main-thread cost of scheduling notes due in the same
// 60 Hz interval. No time spent rendering the score is included here.
async function benchmark() {
  const { orchestra } = await import('/src/music/instruments.js')
  const { compose } = await import('/src/music/composition.js')
  const settings = { seed: 'solstice', cause: 'landslide' }
  const courts = { hart: 'grove', saint: 'ridge', silk: 'grotto', vesper: 'citadel' }
  const sites = ['forest', 'hart', 'river', 'ridge', 'grotto', 'citadel', 'sky', 'salt', 'bower',
    'basalt', 'abyss', 'saint', 'silk', 'vesper', 'dawn']
  const groups = new Map()
  let time = 1, notes = 0
  for (const region of sites) {
    const court = courts[region], site = court ? 'trial:' + court : region
    const song = compose({ ...settings, region, site }), beat = 60 / song.bpm
    for (let i = 2; i < 6; i++) {
      for (const { id, at, midi, gain, len, pan } of song.bar(i, court ? 1 : 0, court ? 2 : 1)) {
        const t = time + at * beat, frame = Math.floor(t * 60)
        if (!groups.has(frame)) groups.set(frame, [])
        groups.get(frame).push([id, t, midi, gain, len * beat, pan])
        notes++
      }
      time += song.beats * beat
    }
  }
  const ctx = new OfflineAudioContext(2, 128, 48000), create = ctx.createBuffer.bind(ctx)
  let bytes = 0, buffers = 0
  ctx.createBuffer = (channels, frames, rate) => {
    bytes += channels * frames * 4
    buffers++
    return create(channels, frames, rate)
  }
  const start = performance.now(), band = orchestra(ctx, ctx.destination)
  const setupMs = performance.now() - start
  function run(offset) {
    band.reset()
    const times = []
    for (const group of groups.values()) {
      const t = performance.now()
      for (const [id, at, ...args] of group) band.music(id, at + offset, ...args)
      times.push(+(performance.now() - t).toFixed(3))
    }
    times.sort((a, b) => a - b)
    const quantile = p => times[Math.floor(times.length * p)]
    return { bytes, buffers, p50Ms: quantile(.5), p95Ms: quantile(.95), p99Ms: quantile(.99), maxMs: times.at(-1) }
  }
  const first = run(0), replay = run(time)
  if (first.bytes !== replay.bytes) throw Error('Cached voice bank grew on repeat')
  await ctx.startRendering()
  return { ...settings, browser: navigator.userAgent, sites, notes, occupiedFrames: groups.size,
    setupMs, first, replay, method: 'Scheduling only at 48 kHz. Four bars per site in 60 Hz groups, combat phase two. Bytes count explicit PCM buffers and the room impulse.' }
}

await withGame(async ({ page }) => {
  const scheduling = await page.evaluate(benchmark)
  scheduling.hardware = cpus()[0].model
  console.log(scheduling)
  const report = await page.evaluate(async events => {
    const { orchestra } = await import('/src/music/instruments.js')
    const check = (value, message) => { if (!value) throw Error(message) }
    const inspect = (a, start = 0, end = a.length) => {
      let peak = 0, energy = 0
      for (let i = start; i < end; i++) {
        peak = Math.max(peak, Math.abs(a[i]))
        energy += a[i] ** 2
      }
      return { peak, rms: Math.sqrt(energy / (end - start)) }
    }
    const tests = []
    for (const rate of [32000, 44100, 48000]) {
      // Two takes separated by enough silence for the room to empty.
      const frames = 128 * Math.ceil(5.2 * rate / 128)
      const ctx = new OfflineAudioContext(2, 2 * frames, rate)
      const create = ctx.createBuffer.bind(ctx)
      let bytes = 0
      ctx.createBuffer = (channels, size, hz) => {
        bytes += channels * size * 4
        return create(channels, size, hz)
      }
      const begin = performance.now()
      const band = orchestra(ctx, ctx.destination)
      const setupMs = performance.now() - begin
      function take(t) {
        const start = performance.now()
        band.music('deep', t + .03, 38, .11, 1.6)
        band.music('bow', t + .04, 45, .082, 2.1, -.24)
        band.music('lute', t + .11, 62, .1, 1.61, .29)
        band.music('drum', t + .42, 38, .124, .67)
        band.music('seed', t + .72, 64, .04, .17, .32)
        band.music('reed', t + .93, 74, .08, 1.46, -.34)
        band.music('veil', t + 1.25, 69.14, .067, 1.89, .43)
        band.play('hoof', t + 1.88, 52, .12, .32, -.4)
        band.play('flock', t + 2.57, 88, .03, .21, .5)
        return performance.now() - start
      }
      const coldMs = take(0), allocated = bytes
      band.reset()
      // The cancelled effect must not alter the musician's stroke selection.
      const at = frames / rate
      band.play('lute', at + .08, 62, .25, .61).stop(at + .01)
      const warmMs = take(at)
      check(bytes === allocated, 'Replaying rebuilt a voice buffer')
      const buffer = await ctx.startRendering()
      let sum = 0, error = 0
      for (let ch = 0; ch < 2; ch++) {
        const a = buffer.getChannelData(ch)
        for (let i = 0; i < frames; i++) {
          sum += a[i] ** 2
          error += (a[i] - a[i + frames]) ** 2
        }
      }
      const relativeError = Math.sqrt(error / sum)
      check(relativeError < .002, 'Performance changed on reset at ' + rate + ' Hz, error ' + relativeError)
      // A pre-room reference at left and an identical note at right.
      // A second cut must preserve the slope of the existing fade.
      const solo = new OfflineAudioContext(2, Math.ceil(1.5 * rate), rate)
      const dry = orchestra(solo, solo.createGain())
      dry.musicBus.connect(solo.destination)
      dry.music('deep', .02, 38, .26, 1.25, -1)
      dry.reset()
      const note = dry.music('deep', .02, 38, .26, 1.25, 1)
      note.fade(.29, .48)
      note.stop(.53)
      dry.music('bow', .81, 64, .21, .45, 1).fade(.75, .3)
      const held = await solo.startRendering(), l = held.getChannelData(0), r = held.getChannelData(1)
      const window = a => inspect(a, Math.round(.49 * rate), Math.round(.52 * rate)).rms
      const ratio = window(r) / window(l), silence = inspect(r, Math.round(.56 * rate)).peak
      check(ratio > .49 && ratio < .61 && silence < 1e-6, 'Fade or future-note cancellation failed')
      tests.push({ rate, setupMs, coldMs, warmMs, allocated, relativeError, ratio, silence })
    }

    // Use the live clock and read the signal before a silent output stage.
    // This exercises playback without making sound on the user's machine.
    const live = new AudioContext({ latencyHint: 'interactive' })
    const playback = { rate: live.sampleRate, peak: 0, active: 0, frames: 0 }
    try {
      await live.resume()
      const tap = live.createAnalyser(), mute = live.createGain()
      mute.gain.value = 0
      tap.connect(mute)
      mute.connect(live.destination)
      const band = orchestra(live, tap)
      const start = live.currentTime + .08
      for (const [id, , midi, , , pan] of events.filter(([k], i) => events.findIndex(([a]) => a === k) === i)) {
        band.music(id, start, midi, .048, 1.28, pan)
      }
      const a = new Float32Array(tap.fftSize)
      const deadline = performance.now() + 5000
      while (live.currentTime < start + 1.45 && performance.now() < deadline) {
        await new Promise(requestAnimationFrame)
        tap.getFloatTimeDomainData(a)
        const { peak } = inspect(a)
        playback.peak = Math.max(playback.peak, peak)
        if (peak > .001) playback.active++
        playback.frames++
      }
      playback.elapsed = live.currentTime - start
      check(playback.elapsed >= 1.4 && playback.active > 2 && playback.peak < 1, 'Silent or stalled live playback')
    } finally {
      await live.close()
    }
    const rate = 48000, reel = new OfflineAudioContext(2, rate * 28, rate)
    const band = orchestra(reel, reel.destination)
    for (const event of events) band.music(...event)
    const start = performance.now()
    const mix = await reel.startRendering()
    const renderMs = performance.now() - start
    const data = new Float32Array(mix.length * 2)
    for (let side = 0; side < 2; side++) {
      const a = mix.getChannelData(side)
      for (let i = 0; i < a.length; i++) data[2 * i + side] = a[i]
    }
    const level = inspect(data)
    check(level.peak < 1 && level.rms > .01, 'Invalid showcase level')
    const bytes = new Uint8Array(data.buffer), blocks = []
    for (let i = 0; i < bytes.length; i += 24576) blocks.push(String.fromCharCode(...bytes.subarray(i, i + 24576)))
    return { tests, playback, renderMs, level, rate, pcm: btoa(blocks.join('')) }
  }, events)
  const audio = Buffer.from(report.pcm, 'base64')
  delete report.pcm
  report.scheduling = scheduling
  report.auditionGain = .8 / report.level.peak
  report.events = events
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(report.rate), '-ac', '2', '-i', 'pipe:0',
    '-af', 'volume=' + report.auditionGain, '-c:a', 'aac', '-b:a', '240k', join(dir, 'Instruments.m4a'),
  ], { input: audio })
  writeFileSync(join(dir, 'instruments.json'), JSON.stringify(report, null, 2) + '\n')
  console.log({ tests: report.tests, playback: report.playback, renderMs: report.renderMs, level: report.level })
})
