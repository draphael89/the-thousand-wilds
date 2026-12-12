import { orchestra } from '../../src/music/instruments.js'
import { arrangement, book, scoreLength } from './catalogue.js'

// The playhead is a fraction of a musical bar. Two worlds may have
// different tempi. Comparing them preserves the bar and the beat, even
// during a pause. Note starts are always scheduled in AudioContext time.
export function transport(advance, fail) {
  let ctx, band, output, meter, samples, score, running = false
  let volume = 0.8, tour = false, lastBar = Infinity, origin = 0, stopped = 0
  let next = 0, queue = [], voices = [], timer, sleep, solo = false, overdue = 0, performed = 0
  const clock = () => ctx?.currentTime ?? 0
  const position = (at = clock()) => running && score ? Math.max(stopped,(at-origin)/score.width) : stopped
  const limit = (where = position()) => { lastBar = tour ? (Math.floor(where/book)+1)*book : Infinity }
  const level = () => 4.25 * volume ** 1.28
  function prepare() {
    const audio = new AudioContext({latencyHint:'interactive'})
    const ceiling = audio.createDynamicsCompressor()
    ceiling.threshold.value = -5
    ceiling.knee.value = 5
    ceiling.ratio.value = 9
    ceiling.attack.value = 0.005
    ceiling.release.value = 0.18
    meter = audio.createAnalyser()
    meter.fftSize = 1024
    samples = new Float32Array(meter.fftSize)
    output = audio.createGain()
    output.gain.value = level()
    band = orchestra(audio,output)
    output.connect(ceiling).connect(meter).connect(audio.destination)
    ctx = audio
  }
  function silence(at) {
    for (const v of voices) if (v.end > at) v.note.fade(at, running ? 0.147 : 0.008)
    queue = []
    voices = []
    band?.reset()
  }
  function measure(index, start, resume = false) {
    const {song,trial,tension} = score
    const unit = 60 / song.bpm
    for (const n of arrangement(song,index,trial,tension)) {
      if (solo && !n.line) continue
      const at = origin + index*score.width + n.at*unit
      const end = at + n.len*unit
      if (at >= start) queue.push({n,at,end})
      else if (resume && end - start > 0.13 && ['bow','reed','veil','deep'].includes(n.id)) {
        // Restore the sustained harmony under a seek. Do not replay
        // drum attacks or pick noise that already belong to the past.
        queue.push({n,at:start,end})
      }
    }
  }
  function pump() {
    if (!running || !score) return
    const now = clock()
    const through = now + (document.hidden ? 1.65 : 0.225)
    if (position(now) >= lastBar) {
      advance()
      return
    }
    // Recover from a sleeping machine without playing a burst of old bars.
    if (next + 1 < position(now)) {
      queue = []
      next = Math.floor(position(now))
    }
    while (next < lastBar && origin + next*score.width <= through) measure(next++, now - 0.055)
    voices = voices.filter(v => v.end > now)
    while (queue.length && queue[0].at <= through) {
      const {n,at,end} = queue.shift()
      const t = Math.max(clock(), at)
      if (t - at > 0.065 || end <= t + 0.006) { overdue++; continue }
      const note = band.music(n.id,t,n.midi,n.gain,end - t,n.pan,n)
      if (note) { voices.push({note,end,line:n.line}); performed++ }
    }
  }
  function change(song,trial,tension,bar) {
    const at = clock() + (running ? 0.04 : 0)
    const here = bar ?? position(at)
    silence(at)
    score = {song,trial,tension,width:scoreLength(song)}
    stopped = here
    origin = at - here*score.width
    next = Math.floor(here)
    limit(here)
    if (next > 0) measure(next-1, at, true)
    measure(next++, at - 0.00001, true)
    pump()
  }
  function seek(bar) {
    if (score) change(score.song,score.trial,score.tension,Math.max(bar,0))
  }
  async function play() {
    if (running) return
    try {
      clearTimeout(sleep)
      if (!ctx) prepare()
      await ctx.resume()
      if (running) return
      const now = clock()
      output.gain.setTargetAtTime(level(),now,0.012)
      running = true
      if (score) change(score.song,score.trial,score.tension,stopped)
      else origin = now
      timer = setInterval(pump,38)
    } catch (error) { running = false; fail(error) }
  }
  function pause() {
    if (!running) return
    stopped = position()
    running = false
    clearInterval(timer)
    output.gain.setTargetAtTime(0,clock(),0.006)
    silence(clock())
    sleep = setTimeout(() => ctx.suspend().catch(fail),38)
  }
  function listen() {
    if (!running || !meter) return 0
    meter.getFloatTimeDomainData(samples)
    let power = 0
    for (const v of samples) power += v*v
    return Math.sqrt(power / samples.length)
  }
  function close() {
    clearInterval(timer)
    clearTimeout(sleep)
    running = false
    if (ctx && ctx.state !== 'closed') ctx.close()
  }
  return {
    change, play, pause, seek, close, position, listen, pump,
    get playing() { return running },
    get solo() { return solo },
    set solo(value) {
      if (value === solo) return
      solo = value
      if (score) change(score.song,score.trial,score.tension)
    },
    get volume() { return volume },
    set volume(v) {
      volume = Math.max(0,Math.min(1,v))
      if (running) output.gain.setTargetAtTime(level(),clock(),0.021)
    },
    get tour() { return tour },
    set tour(v) { tour = v; limit() },
    status() {
      return {running,bar:position(),rms:listen(),audio:ctx?.state,performed,overdue,solo,
        voices:voices.length,accompaniment:voices.filter(v=>!v.line).length}
    },
  }
}
