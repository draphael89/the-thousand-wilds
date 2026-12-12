// node tools/music-composition.mjs OUTPUT_DIR
// Print an instrumental suite. The game never reads these files. Each
// chapter uses the same note selection, instrument bank and room as play.
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { compose } from '../src/music/composition.js'
import { withGame } from './driver.mjs'

if (!process.argv[2]) throw Error('Usage: node tools/music-composition.mjs OUTPUT_DIR')
const dest = resolve(process.argv[2])
const rate = 48000
mkdirSync(dest, {recursive:true})

// Keep the same world tuning across all movements. Repeat the woodwind
// solo in the final movement, this time with the major third restored.
const suite = [
  ['forest','forest',8],
  ['river','ford',4],
  ['sky','aerie',4],
  ['salt','watch:0',4],
  ['bower','watch:1',4],
  ['hart','trial:grove',12],
  ['basalt','watch:2',4],
  ['ridge','ridge',4],
  ['saint','trial:ridge',8],
  ['grotto','grotto',4],
  ['silk','trial:grotto',8],
  ['abyss','watch:3',4],
  ['citadel','citadel',4],
  ['vesper','trial:citadel',16],
  ['dawn','freed:citadel',4],
]
const home = {seed:'solstice',cause:'landslide',site:'forest',region:'forest'}
const opening = [
  ['solstice','landslide'],
  ['wild-05','flood'],
  ['wild-03','exodus'],
].map(([seed,cause]) => ({...home,seed,cause,bars:4}))

// Each chapter begins on an integer sample. Let the previous chord and
// room decay naturally across that boundary. No crossfade is baked in.
async function render(page, layout) {
  const chapters = []
  let frames = 0
  const notes = []
  for (const config of layout) {
    const song = compose(config)
    const { bpm, beats, title, tonic } = song
    const { bars, site, region } = config
    const trial = site.startsWith('trial:')
    const start = frames / rate
    const chapter = { ...config, title, bpm, beats, tonic, start }
    if (trial) chapter.phaseTwo = start + 4 * beats * 60 / bpm
    chapters.push(chapter)
    for (let i = 0; i < bars; i++) {
      const phase = trial && i >= 4 ? 2 : 1
      for (const note of song.bar(i, +trial, phase)) {
        notes.push({ ...note, at:start + (i * beats + note.at) * 60 / bpm, len:note.len * 60 / bpm })
      }
    }
    frames += Math.round((bars * beats * 60 / bpm + (region === 'vesper' ? 0 : 0.27)) * rate)
  }
  const samples = frames + 2 * rate
  const result = await page.evaluate(async ({notes, rate, samples}) => {
    const { orchestra } = await import('/src/music/instruments.js')
    const ctx = new OfflineAudioContext(2, samples, rate)
    const { music } = orchestra(ctx, ctx.destination)
    // Avoid keeping thousands of future voices alive across every render
    // quantum. Four seconds at 48 kHz lies exactly on a quantum boundary.
    let i = 0, boundary = 0
    function schedule() {
      boundary += 4
      while (i < notes.length && notes[i].at < boundary) {
        const n = notes[i++]
        music(n.id, n.at, n.midi, n.gain, n.len, n.pan,n)
      }
      return i < notes.length ? ctx.suspend(boundary) : null
    }
    let next = schedule()
    const rendering = ctx.startRendering()
    while (next) {
      await next
      next = schedule()
      await ctx.resume()
    }
    const audio = await rendering
    const l = audio.getChannelData(0), r = audio.getChannelData(1)
    let peak = 0, power = 0
    for (let i = 0; i < samples; i++) {
      peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
      power += l[i] ** 2 + r[i] ** 2
    }
    if (!(peak > 0.001 && peak < 1)) throw Error('Unusable source peak ' + peak)
    // One constant delivery gain. No sectional normalisation or limiting.
    const gain = Math.min(4.5, 0.78 / peak)
    const stereo = new Int16Array(samples * 2)
    for (let i = 0; i < samples; i++) {
      stereo[2 * i] = Math.round(l[i] * gain * 32767)
      stereo[2 * i + 1] = Math.round(r[i] * gain * 32767)
    }
    const bytes = new Uint8Array(stereo.buffer)
    const blocks = []
    for (let i = 0; i < bytes.length; i += 24000) blocks.push(String.fromCharCode(...bytes.subarray(i,i+24000)))
    return { data:btoa(blocks.join('')), peak, gain, rms:Math.sqrt(power / (samples * 2)) }
  }, {notes,rate,samples})
  const pcm = Buffer.from(result.data, 'base64')
  delete result.data
  assert.equal(pcm.length, samples * 4)
  const seconds = samples / rate
  return { pcm, report:{...result, rate, seconds, notes:notes.length, chapters} }
}

async function save(name, title, {pcm, report}) {
  const path = join(dest, name + '.m4a')
  const {seconds,chapters} = report
  const meta = [';FFMETADATA1', 'title=' + title, 'album=The Thousand Wilds']
  for (const [i, c] of chapters.entries()) {
    const next = chapters[i+1]?.start ?? seconds
    meta.push('[CHAPTER]', 'TIMEBASE=1/1000', 'START=' + Math.round(1000*c.start), 'END=' + Math.round(1000*next),
      'title=' + (name === 'variations' ? c.seed + ' · ' + c.cause : c.title))
  }
  const ff = spawn('ffmpeg', ['-loglevel','error','-y','-f','s16le','-ar',String(rate),'-ac','2','-i','pipe:0',
    '-f','ffmetadata','-i','pipe:3','-map','0:a:0','-map_metadata','1','-map_chapters','1',
    '-c:a','aac','-b:a','256k','-movflags','+faststart',path],
    {stdio:['pipe','ignore','inherit','pipe']})
  const done = once(ff,'close')
  ff.stdin.end(pcm)
  ff.stdio[3].end(meta.join('\n') + '\n')
  assert.equal((await done)[0],0)
  const probe = JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_chapters','-show_streams','-of','json',path]))
  assert.equal(probe.chapters.length,chapters.length)
  assert.equal(probe.streams[0].channels,2)
  assert.equal(+probe.streams[0].sample_rate,rate)
  assert.ok(Math.abs(probe.format.duration - seconds) < 0.06)
  execFileSync('ffmpeg',['-v','error','-xerror','-i',path,'-map','0:a:0','-f','null','-'])
  console.log(name, chapters.length, 'chapters', seconds.toFixed(1), 'seconds', report.notes, 'notes')
  return report
}

function compare(key) {
  const count = 1024
  const firstBars = new Set(), arrangements = new Set(), tunes = new Set(), pitches = new Set()
  for (let i = 0; i < count; i++) {
    const id = key === 'site' ? 'wild:' + (i%32) + ':' + Math.floor(i/32) : 'valley-' + i
    const song = compose({...home,[key]:id})
    const bars = Array.from({length:4},(_,i) => song.bar(i))
    const sequence = notes => notes.map(n => [Math.round(n.at*4),Math.round(n.midi)-song.tonic])
      .sort(([a,b],[c,d]) => a-c || b-d)
    const events = bars.map(bar => sequence(bar.filter(n => !['seed','drum'].includes(n.id))))
    firstBars.add(JSON.stringify(events[0]))
    arrangements.add(JSON.stringify(events))
    if (key === 'seed') {
      const line = bars.map(bar => sequence(bar.filter(n => n.id === 'reed')))
      tunes.add(JSON.stringify(line))
      pitches.add(JSON.stringify(line.flat().map(n => n[1])))
    }
  }
  const counts = {count,firstBars:firstBars.size,arrangements:arrangements.size}
  if (key === 'seed') Object.assign(counts,{reedLines:tunes.size,reedPitches:pitches.size})
  return counts
}

await withGame(async ({page}) => {
  // Verify the reference worlds still tell the histories heard in the suite.
  const histories = await page.evaluate(async entries => {
    const {createWorld} = await import('/src/world.js')
    return entries.map(c => createWorld(c.seed).era.cause)
  },opening)
  assert.deepEqual(histories,opening.map(c => c.cause))
  const pieces = suite.map(([region,site,bars]) => ({...home,region,site,bars}))
  const album = await save('the-missing-hour','The Missing Hour',await render(page,pieces))
  const variants = await save('variations','Three Forest Entrances',await render(page,opening))
  const comparison = {
    method:'Compare pitched notes from four bars of forest music, relative to the world tonic. Round attacks to sixteenths. Ignore pan, touch, length and instrument in arrangement counts. Count the forest reed pitches separately, omitting rhythm.',
    sites:'Solstice, landslide. A synthetic 32 by 32 grid of wild:x:y addresses, x and y from 0 through 31.',
    worlds:'Seeds valley-0 through valley-1023. Hold the forest site and landslide history constant to isolate the seed.',
    bySite:compare('site'), bySeed:compare('seed'),
  }
  console.log(comparison)
  writeFileSync(join(dest,'score.json'),JSON.stringify({album,variants,comparison},null,2)+'\n')
})
