// A little travelling ensemble. Only wood, gut, air and skin are cached.
// Timing, touch, breath and intonation belong to each individual gesture.
import { hashString, makeRng } from '../vendor/rng.js'
import { cycle, hz, periodOf, rate, strike } from './resonators.js'

const { PI, min, max, sin, exp, round, sqrt } = Math
const tau = 2 * PI
const clamp = (a, x, b) => max(a, min(x, b))
const smooth = x => x >= 1 ? 1 : x <= 0 ? 0 : x * x * (3 - 2 * x)

// Reflections from the valley walls split into a diffuse, darker tail.
// Keep the floor out of it so drum strokes and warning sounds read clearly.
function valley(ctx, output) {
  const sr = ctx.sampleRate, r = makeRng(8751)
  const impulse = ctx.createBuffer(2, round(sr * 1.98), sr)
  const loss = exp(-3.67 / sr), absorption = 1 - exp(-tau * 4100 / sr)
  for (let side = 0; side < 2; side++) {
    const a = impulse.getChannelData(side)
    let air = 0, level = .421 * sqrt(6 * 3.67 / sr)
    for (let i = round(sr * .034); i < a.length; i++) {
      air += absorption * (r.signed() - air)
      a[i] = level * air
      level *= loss
    }
    for (const [time, level] of [[.017, .088], [.025, -.064], [.043, .052], [.071, .04], [.098, -.031]]) {
      a[round(sr * (time + r.signed() * .003))] += level
    }
  }
  const room = ctx.createConvolver(), send = ctx.createBiquadFilter()
  room.normalize = false
  room.buffer = impulse
  send.type = 'highpass'
  send.frequency.value = 149
  send.connect(room)
  room.connect(output)
  return send
}

// Rate is deliberately independent of the key. A player's vibrato stays
// at the same speed after an octave leap and held notes can breathe freely.
function curve(param, at, length, sample) {
  const steps = clamp(12, round(length * 104), 1024)
  const values = new Float32Array(steps + 1)
  for (let i = 0; i <= steps; i++) values[i] = sample(length * i / steps, i / steps)
  param.setValueCurveAtTime(values, at, length)
}

function wind() {
  const a = new Float32Array(rate), r = makeRng(3435)
  for (let i = 0; i < a.length; i++) a[i] = r.signed()
  return a
}

// The same mouthpiece or bow passes between registers. Only the short
// pressure curves and the slight intonation of the players change per note.
function sustain(id, pitch, length, strength, r, source, buffer, driftCents=0) {
  const reed = id === 'reed', bow = id === 'bow', veil = id === 'veil'
  const f = hz(pitch), key = bow ? clamp(36, round(pitch / 3) * 3, 81) : round(pitch / 2) * 2
  const attack = min(length * .29, (reed ? .124 : bow ? .159 : veil ? .82 : .32) * r.range(.83, 1.15))
  const release = min(length * .34, reed ? .214 : bow ? .32 : veil ? .88 : .49)
  const phase = r() * tau, breath = r.range(.71, 1.15), time = r.range(.68, 1.05)
  const edge = bow || reed
  const vibrato = (reed ? 13 : bow ? 19 : veil ? 8 : 3) * r.range(.78, 1.12)
  const scoop = edge ? r.range(10, reed ? 41 : 32) : 0
  const end = reed ? r.range(4, 17) : 0
  const touch = clamp(.22, strength * 8.6, 1)
  const pressure = (t, x, delay = 0) => smooth(t / attack) * smooth((length - t - delay) / release)
    * (.76 + .19 * sin(PI * x) + .051 * sin(phase + 6.4 * t * breath))

  function line(desk, loud, shift, delay, ratio = 1) {
    const tab = buffer(id + ':' + key + '/' + desk, () => cycle(id, key, desk))
    const position = r() * tab.duration
    const vibratoRate = tau * (edge ? r.range(4.66, 5.63) : r.range(.18, .44))
    const hand = r() * tau, drift = r.range(1.6, 3.5)
    const wobble = t => sin(t * vibratoRate + hand + .65 * sin(drift * t))
    const period = edge ? periodOf(key) / rate : tab.duration
    const [sound, volume, at, span] = source(tab, f * period * ratio, delay, true, position)
    curve(sound.detune, at, span, t => shift - scoop * exp(-24 * t) - end * exp((t - span) * 18)
      + vibrato * wobble(t) * smooth((t - attack * .23) / (edge ? .37 : .76))
      + driftCents * (-4 + 43 * sin(PI*t/span)**3)
      + 3.2 * sin(t * drift + phase) + (edge ? .92 : 0) * r.signed())
    curve(volume, at, span, (t, x) => {
      let shape = desk ? .69 + .31 * sin(hand + 4.4 * t * time) : .96 + .04 * wobble(t)
      if (bow) shape *= 1 + .12 * wobble(t) + .044 * r.signed()
      if (veil && ratio !== 1) shape *= sin(PI * x) * (1 + .31 * sin(phase + 2.7 * t))
      return loud * pressure(t, x, delay) * shape
    })
  }

  if (reed) {
    line(0, .97, r.signed() * 1.3, 0)
  } else if (bow) {
    line(0, .52, -6, 0)
    line(1, .53, 6, attack * .12)
    line(0, .32, -2, attack * .30)
    line(1, .30, 9, attack * .54)
  } else if (veil) {
    line(0, .52, -3.1, 0)
    line(1, .43, 4.9, attack * .19)
    line(2, .32, -1, attack * .48, 2.006)
    line(2, .24, 2, attack * .27, 2.992)
    line(2, .12, -5, attack * .62, 5.017)
  } else {
    line(0, .76, 0, 0)
    line(1, .237, -6.4, attack * .22)
  }

  if (edge || veil) {
    const [, volume, at, span, tone] = source(buffer('air', wind), r.range(.88, 1.14), 0, true, r(), true)
    curve(tone.frequency, at, span, t => (reed ? 2130 : 1710) + 1430 * exp(-17 * t) + 240 * sin(phase + 7 * t))
    curve(volume, at, span, (t, x) => {
      const chiff = smooth(t / .014) * exp(-22 * t) * smooth((span - t) / release)
      return (reed ? .115 : bow ? .08 : .072) * (pressure(t, x) + (veil ? 0 : 2.5) * chiff) * breath
    })
  }
  const cutoff = reed ? 1810 + 2550 * touch : bow ? 2780 + 2240 * touch : veil ? 4120 : 920
  return (t, x) => cutoff * (.62 + .36 * pressure(t, x) + .19 * sin(phase + 3.8 * t * time))
}

function pluck(id, pitch, strength, length, r, source, buffer, stroke) {
  const lute = id === 'lute', drum = id === 'drum', seeds = id === 'seed'
  const key = lute ? round(pitch / 4) * 4 : drum ? round(pitch / 5) * 5 : seeds ? 62 : id === 'hoof' ? 52 : 88
  const tab = buffer(id + ':' + key + '/' + stroke, () => strike(id, key, stroke))
  const speed = lute ? hz(pitch) * periodOf(key) / rate : 2 ** ((pitch - key) / 12)
  const touch = clamp(.22, strength * 9, 1)
  function hit(delay, balance, shift) {
    const [sound, volume, at, span] = source(tab, speed, delay)
    const bend = lute ? r.range(4, 13) : drum ? r.range(144, 223) : id === 'hoof' ? 238 : 0
    sound.detune.setValueAtTime(shift + bend, at)
    if (bend) sound.detune.setTargetAtTime(shift, at, drum ? .034 : .011)
    const fade = min(span * .32, lute ? .159 : .053)
    volume.setValueAtTime(balance, at)
    volume.setValueAtTime(balance, at + span - fade)
    volume.linearRampToValueAtTime(0, at + span)
  }
  if (lute) {
    const warm = clamp(.69, 1 - (pitch - 60) * .016, 1)
    const split = (max(1, round(hz(pitch) * r.range(.003, .007))) - .15) / hz(pitch)
    hit(0, .74 * warm, -1.5)
    hit(min(length * .18, split), .36 * warm, r.range(3.4, 7.8))
  } else hit(0, 1, r.signed() * (seeds ? 99 : 17))
  const cutoff = lute ? 2510 + 2870 * touch : drum ? 3610 + 3110 * touch : 9750
  return lute ? t => cutoff * (.61 + .46 * exp(-7 * t)) : cutoff
}

export function orchestra(ctx, output) {
  const room = valley(ctx, output), musicBus = ctx.createGain()
  musicBus.connect(output)
  musicBus.connect(room)
  const slots = new Map(), bank = new Map()
  function bus(pan = 0, air = true, music = false) {
    const d = round(clamp(-1, pan, 1) * 12), key = d + (music ? 50 : air ? 25 : 0)
    if (!slots.has(key)) {
      const tap = ctx.createStereoPanner()
      tap.pan.value = d / 12
      tap.connect(music ? musicBus : output)
      if (!music && air) tap.connect(room)
      slots.set(key, tap)
    }
    return slots.get(key)
  }
  function buffer(key, render) {
    if (!bank.has(key)) {
      const a = render()
      const b = ctx.createBuffer(1, a.length, rate)
      b.copyToChannel(a, 0)
      bank.set(key, b)
    }
    return bank.get(key)
  }

  const counters = [new Map(), new Map()]
  function player(music) {
    // Separate streams keep footsteps from changing a soloist's performance.
    const counts = counters[Number(music)]
    return (id, n, midi, gain, length = 1, pan = 0, expression=null) => {
      if (gain <= 0 || length <= 0) return
      const pitch = clamp(24, midi, 96)
      if(id==='reed'&&pitch>76)gain*=1-.26*smooth((pitch-76)/8)
      const count = expression?.articulation??((counts.get(id) || 0) + 1)
      if(expression?.articulation==null)counts.set(id, count)
      const r = makeRng(hashString(id) ^ (count * 0x9e3779b1) ^ round(pitch * 100))
      const stroke = count % (id === 'seed' ? 6 : 3)+(id==='lute'&&expression?.bright?3:0)
      const note = ctx.createGain(), color = ctx.createBiquadFilter(), sources = []
      color.Q.value = -.7
      color.connect(note)
      note.gain.value = gain
      note.connect(bus(pan, id !== 'drum' && id !== 'seed', music))
      function source(b, speed, delay, loop = false, offset = 0, air = false) {
        const s = ctx.createBufferSource(), level = ctx.createGain()
        s.buffer = b
        s.loop = loop
        s.playbackRate.value = speed
        let tone
        if (air) {
          tone = ctx.createBiquadFilter()
          tone.type = 'bandpass'
          tone.Q.value = .84
          s.connect(tone)
          tone.connect(level)
        } else s.connect(level)
        level.connect(color)
        sources.push({ s, delay, offset })
        return [s, level.gain, n + delay, length - delay, tone]
      }
      const held = id === 'bow' || id === 'reed' || id === 'deep' || id === 'veil'
      const cutoff = held ? sustain(id, pitch, length, gain, r, source, buffer, expression?.crossing)
        : pluck(id, pitch, gain, length, r, source, buffer, stroke)
      if (typeof cutoff === 'number') color.frequency.value = min(cutoff, ctx.sampleRate * .47)
      else curve(color.frequency, n, length, cutoff)
      let left = sources.length
      for (const { s, delay, offset } of sources) {
        s.onended = () => {
          if (--left === 0) note.disconnect()
        }
        s.start(n + delay, offset)
        s.stop(n + length + .001)
      }
      // A transition can overtake another transition or an unsounded note.
      // Preserve an earlier ramp up to the instant where the new one takes over.
      let end = n + length, fading = end, from = gain
      function fade(time = ctx.currentTime, seconds = .12) {
        if (time >= end || !left) return
        const stop = min(end, time + max(.005, seconds))
        if (time <= n) {
          note.gain.cancelScheduledValues(0)
          note.gain.value = 0
          from = 0
        } else {
          note.gain.cancelScheduledValues(time)
          if (time > fading) {
            from *= (end - time) / (end - fading)
            note.gain.linearRampToValueAtTime(from, time)
          } else note.gain.setValueAtTime(from, time)
          note.gain.linearRampToValueAtTime(0, stop)
        }
        for (const { s } of sources) s.stop(stop)
        fading = time
        end = stop
      }
      return { fade, stop: time => fade(time, .005) }
    }
  }
  function reset() {
    for (const counts of counters) counts.clear()
  }
  return { play: player(false), bus, music: player(true), musicBus, reset }
}
