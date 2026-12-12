// The listener is the traveller's feet. Nothing here depends on the camera,
// device clock or order of requests for terrain. One pool of excitations
// serves the whole valley, including the sky above it and the void below.
import { hashString, makeRng, noise1 } from '../vendor/rng.js'

const { PI, abs, cos, sin, exp, floor, round, min, max, hypot } = Math
const rate = 20000, tau = PI * 2
const clamp = x => min(1, max(0, x))
const pan = x => min(.88, max(-.88, x / 171))
const reach = (p, s, radius) => p ? clamp(1 - hypot(p.x - s.x, (p.y - s.y) / .78) / radius) : 0

// A drop traps a pocket of air. Its short ringing rises as the air escapes.
// Add it through the seam of the stream so the entire decay survives.
function bubble(a, start, f, amplitude, loss, lift = 0) {
  const decay = exp(-loss / rate), n = round(6.5 * rate / loss)
  // A damped resonator with a gliding coefficient. Only the endpoints
  // need trigonometry, even in the dense spray at the foot of the falls.
  const step = tau * f / rate, q = decay * decay
  let p = 2 * decay * cos(step), index = start % a.length
  const change = (2 * decay * cos(step * (1 + lift)) - p) / n
  let prev = 0, y = amplitude * sin(step)
  for (let i = 0; i < n; i++) {
    a[index] += y
    if (++index === a.length) index = 0
    const next = p * y - q * prev
    prev = y
    y = next
    p += change
  }
}

function current(a, r) {
  // A shoal of small bubbles surrounds each of the larger, lower voices.
  // Their starting pitch follows the inverse of their diameter in mm.
  for (let i = 0; i < 183; i++) {
    const start = r.int(0, a.length - 1), size = r.range(3.3, 10.4)
    const energy = r.range(.11, .43)
    for (let j = 0; j < 5; j++) {
      const f = 6520 / (j ? r.range(1.3, 6.2) : size)
      bubble(a, start + r.int(0, 1300), f, j ? energy * .67 : energy, 214 + f * .103, r.range(.11, .72))
    }
  }
}

// Little sounds come and go. None of them keeps time for the score.
const lengths = { air: 3.71, water: 2.97, drop: .89, cedar: .45, leaf: .83, rock: .88 }

function texture(id, variant) {
  const a = new Float32Array(round(lengths[id] * rate))
  const r = makeRng(hashString(id) ^ (5221 + variant * 173))
  if (id === 'air') {
    for (let i = 0; i < a.length; i++) a[i] = r.signed()
  } else if (id === 'water') current(a, r)
  else if (id === 'drop') {
    bubble(a, 0, 637, .48, 152, .3)
    bubble(a, 123, r.range(940, 1570), .78, 83, .85)
    for (let i = 0; i < 16; i++) bubble(a, r.int(12, 741), r.range(1410, 4370), .16, 236, .57)
    // Unequally spaced reflections in the chamber, darkening each pass.
    for (const lag of [582, 869, 1201, 1913]) {
      let wall = 0
      for (let i = lag; i < a.length; i++) {
        wall += .68 * (a[i - lag] - wall)
        a[i] += .39 * wall
      }
    }
  } else if (id === 'leaf') {
    // A gust catches one small branch, then flutters out at its tips.
    for (let i = 0; i < 290; i++) {
      const x = r(), start = floor(x * (a.length - 430)), force = r() * sin(PI * x)
      let last = 0
      for (let j = 0; j < 393; j++) {
        const y = last + .54 * (r.signed() - last)
        a[start + j] += y * force * (1 - j / 393)
        last = y
      }
    }
  } else {
    const tree = id === 'cedar'
    const base = tree ? r.range(144, 214) : r.range(71, 94)
    for (let i = 0; i < (tree ? 1 : 10); i++) {
      const t = i ? r() : 0, start = round(t * .43 * rate)
      const f = i ? base * r.range(1.2, 4) : base
      const v = i ? .57 * (1 - t) : .85
      for (const h of [1, 1.68, 3.47, 5.73, 9.64]) {
        bubble(a, start, h * f, v / (1 + h * .23), (tree ? 22 : 12) + h * 6)
      }
    }
  }
  if (id !== 'air') {
    let peak = 0
    for (let i = 0; i < a.length; i++) peak = max(peak, abs(a[i]))
    for (let i = 0; i < a.length; i++) a[i] /= peak
  }
  return a
}

// Follow the nearer arm around islands. A waterfall can pull the source
// upriver even when the local bank is on the other side of the traveller.
function banks(world, s, ground) {
  const row = world?.waterAt?.(s.y)
  if (!row) return { water: 0, fall: 0, side: 0 }
  let dx = row.x - s.x
  if (row.bar) {
    // At the crown of an island both arms are equally near. Interpolate
    // between them so a one-pixel step cannot throw the stream across us.
    const balance = min(1, max(-1, dx / max(16, row.bar * .52)))
    dx -= balance * (row.half + row.bar) * .5
  }
  let fall = 0, toward = 0
  for (const p of world.cascades || []) {
    const volume = reach(p, s, 221) * (.61 + p.height / 81)
    if (volume <= fall) continue
    toward = pan(p.x - s.x)
    fall = volume
  }
  return { water: clamp(1 - ground.river / 174), fall, side: pan(dx) * (1 - fall) + toward * fall }
}

// Mirror the gaze and blink in precipice.js. Pressure builds before the
// lid shuts, collapses at closure and no longer returns after the pact.
function gaze(e, s) {
  if (!e || s.hunt?.run?.attuned?.has(e.id)) return 0
  const notice = clamp((344 - hypot(e.x - s.x, e.y - s.y)) / 229)
  const blink = (s.tick / 60 + e.seed % 12) % 13.6
  const approach = clamp((blink - 5.36) / 1.72)
  const lid = clamp((7.3 - blink) / .22)
  const after = clamp(1 - abs(blink - 8.21) / .84)
  return notice * (approach * approach * lid + .34 * after * after)
}

// The material underfoot changes immediately at a crossing. Its song is
// allowed to finish a bar. Court and ledge coordinates are local to them.
export function habitat(world, s, region) {
  const court = s.hunt?.court
  if (court) return { kind: court.species || region || court.key, water: court.key === 'grove' ? .54 : 0, fall: court.key === 'grove' ? .8 : 0, side: 0 }
  if (s.ford?.ledge) return { kind: 'sky', water: 0, fall: 0, side: 0 }
  const ground = world?.sample?.(s.x, s.y) || {}
  const open = region === 'dawn' || region === 'river' ? region : 'forest'
  const kind = ground.influence > .46 ? ground.district : ground.grotto > .53 ? 'grotto'
    : ground.ridge > .58 ? 'ridge' : world?.sample ? open : region || 'forest'
  const e = world?.expeditions?.find(p => p.kind === kind)
  const site = { kind, ...banks(world, s, ground), shade: ground.shade, e }
  if (kind === 'abyss') {
    site.eye = gaze(e, s)
    if (e) site.side = pan(e.x + e.dir * (144 + e.seed % 16) - s.x)
  } else if (kind === 'salt' || kind === 'bower' || kind === 'basalt') {
    for (const p of world?.landmarks || []) {
      const match = kind === 'salt' ? p.formation === 'skull' : kind === 'bower' ? p.ancient : p.formation === 'basalt'
      if (!match) continue
      const v = reach(p, s, 320)
      if (p.falls) site.fall = max(site.fall, .71 * v)
      if (v > (site.proximity || 0)) {
        site.proximity = v
        site.side = pan(p.x - s.x)
      }
    }
  }
  return site
}

export function landscape(ctx, fxBus) {
  const bank = new Map(), live = new Set(), echoes = new Map()
  let output, details, left, right, hollow, spray, stream, far
  let last = -1, x, y, seed, place, next, salt, suppressed
  function voice(id, variant, speed, p, loop, target) {
    const key = id + variant
    if (!bank.has(key)) {
      const data = texture(id, variant), b = ctx.createBuffer(1, data.length, rate)
      b.copyToChannel(data, 0)
      bank.set(key, b)
    }
    const sound = ctx.createBufferSource(), level = ctx.createGain(), stereo = ctx.createStereoPanner()
    sound.buffer = bank.get(key)
    sound.loop = loop
    sound.playbackRate.value = speed
    stereo.pan.value = p
    level.gain.value = 0
    level.connect(stereo)
    stereo.connect(target)
    live.add(sound)
    sound.onended = () => { stereo.disconnect(); live.delete(sound); echoes.delete(sound) }
    return { sound, stereo, level }
  }
  function layer(id, speed, offset, q, now) {
    const { sound, stereo, level } = voice(id, 0, speed, 0, true, output)
    const tone = ctx.createBiquadFilter()
    tone.type = id === 'water' ? 'lowpass' : 'bandpass'
    tone.Q.value = q
    sound.connect(tone)
    tone.connect(level)
    sound.start(now, offset)
    let frequency, pan, amplitude, releasing = false
    return (time, gain, f, p, rise = .23, width = q, passing = false) => {
      if (width !== q) {
        tone.Q.setTargetAtTime(width, time, rise)
        q = width
      }
      if (frequency !== f) tone.frequency.setTargetAtTime(f, time, rise)
      if (pan !== p) stereo.pan.setTargetAtTime(p, time, rise)
      // If the map opens mid-blink or mid-flight, the passing pressure
      // should dissipate without waiting for the next simulation tick.
      if (releasing) level.gain.cancelScheduledValues(time)
      if (releasing || amplitude !== gain) level.gain.setTargetAtTime(gain, time, rise)
      if (passing) level.gain.setTargetAtTime(0, time + .21, .13)
      releasing = passing
      frequency = f
      pan = p
      amplitude = gain
    }
  }
  function build(world, now) {
    seed = world?.seed
    salt = hashString('weather/' + seed)
    output = ctx.createGain()
    output.connect(fxBus)
    const r = makeRng(salt)
    left = layer('air', .84, 1.6 + .43 * r(), .87, now)
    right = layer('air', .94, .51 + .41 * r(), .8, now)
    hollow = layer('air', .72, 2.91 + .38 * r(), 2.75, now)
    spray = layer('air', 1.09, 2.2 + .52 * r(), .68, now)
    stream = layer('water', r.range(.89, .98), r(), -1, now)
    far = layer('water', r.range(.63, .71), 1.37 + r(), -1, now)
  }
  function dismiss(now) {
    if (!details) return
    details.gain.setTargetAtTime(0, now, .015)
    for (const [sound, start] of echoes) {
      sound.stop(start > now ? now : now + .109)
      live.delete(sound)
    }
    echoes.clear()
    details = null
  }
  function detail(id, r, now, site) {
    if (!details) {
      details = ctx.createGain()
      details.connect(output)
    }
    const v = r.int(0, 3), speed = r.range(.81, 1.15)
    const side = site.side || r.signed() * .7
    function play(delay, p, gain, pitch = 1) {
      const { sound, level } = voice(id, v, speed * pitch, p, false, details)
      sound.connect(level)
      level.gain.value = gain
      sound.start(now + delay)
      echoes.set(sound, now + delay)
    }
    if (id === 'drop') {
      const p = r.range(-.7, .7)
      play(0, p, .062)
      play(.083, -.72 * p, .018, .958)
      if (r.chance(.43)) play(r.range(.29, .52), p * .8, .019, 1.39)
    } else if (id === 'cedar') {
      play(0, side, .061 * site.proximity)
      play(.119, side * .8, .016 * site.proximity, 1.19)
      if (site.attuned) play(.82, -side, .042 * site.proximity, 1.21)
    } else if (id === 'rock') {
      play(0, side, .073 * site.proximity)
      play(.261, -side, .017 * site.proximity, .79)
    } else play(0, r.range(-.83, .83), .016)
  }
  function tick(world, s, now, { quiet, near, shadow = 0, region }) {
    if (output && (world?.seed !== seed || s.tick < last)) reset(now)
    if (!output) build(world, now)
    const combat = s.hunt?.combat || s.hunt?.court
    const hush = quiet ? .045 : combat ? .29 : 1
    if (last >= 0 && s.tick - last < (shadow > 0 || place === 'abyss' ? 3 : 8)
      && suppressed === hush && abs(s.x - x) + abs(s.y - y) < 24) return
    last = s.tick
    x = s.x
    y = s.y
    suppressed = hush
    const site = habitat(world, s, region)
    const { kind, water, fall, side, shade = .4, eye = 0, proximity = 0 } = site
    const t = s.tick / 60
    const sky = kind === 'sky', cave = kind === 'grotto' || kind === 'silk'
    const cliff = kind === 'basalt' || kind === 'ridge' || kind === 'citadel' || kind === 'saint' || kind === 'vesper'
    const sea = kind === 'salt', dark = kind === 'abyss'
    const wind = t * .237 + s.x / 384 + s.y / 694
    const breeze = noise1(wind, salt), gust = breeze * .71 + .29 * noise1(wind * 2.4, salt + 1)
    const roll = .5 + .5 * sin(1.04 * t + 1.91 * noise1(t * .17, salt + 2))
    const air = hush * (dark ? .39 : cave ? .36 : sky ? 1.61 : cliff ? 1.27 : .79 + .21 * shade)
    const tone = dark ? 128 : cave ? 222 : cliff ? 275 : sky ? 360 : 494
    left(now, air * (.004 + .026 * gust), tone * (.56 + gust), -.76)
    right(now, air * (.004 + .024 * noise1(wind - .28, salt)), tone * (.7 + .61 * gust), .73)

    const gap = (cliff || sky) ? clamp((gust - .16) * 1.47) * (.62 + .38 * roll) : 0
    const pressure = dark ? .014 + .67 * eye : sea ? .28 * roll * proximity : cave ? .032 : .24 * gap
    const opening = dark ? 66 + 64 * eye : sea ? 134 + 74 * roll : cave ? 119 : sky ? 443 + 264 * gap : 163 + 217 * gap
    const wing = (s.ford?.start ?? s.x) + 412 - (824 * ((s.ford?.phase ?? 155) / 60 - .35)) / 4.5 - s.x
    const direction = dark ? side * .42 : sea ? side : .52 * sin(.62 * t) + .33 * side * proximity
    hollow(now, hush * pressure + .57 * shadow * shadow, shadow ? 97 : opening,
      shadow ? pan(wing) : direction, shadow || dark ? .063 : .291,
      shadow || dark ? 2 : cave ? 2.75 : 6.3, shadow > 0 || eye > 0)
    const flow = hush * (1 - .89 * shadow * shadow) * (dark || sky ? 0 : cave ? .037 : sea ? .056 + roll * .064 : max(near ? .28 : 0, water))
    const wash = sea ? .002 + .034 * roll * roll : .008 * flow + .014 * fall
    spray(now, wash * hush, sea ? 891 + 780 * roll : 1040 + 920 * fall, sea ? -.39 * side : side * .58)
    stream(now, flow * (.022 + .021 * gust), 760 + flow * 2790, min(.92, side + .24))
    far(now, flow * (.021 + .019 * noise1(wind + 1, salt)), 963 + flow * 1410, max(-.92, side - .38))

    if (place !== kind || hush < 1) dismiss(now)
    if (place !== kind) {
      place = kind
      next = s.tick + makeRng(salt ^ hashString(kind) ^ s.tick).int(83, 217)
    }
    if (s.tick < next) return
    const r = makeRng(salt ^ hashString(kind) ^ next)
    next = s.tick + (cave ? r.int(192, 443) : r.int(342, 815))
    if (hush !== 1) return
    site.attuned = s.hunt?.run?.attuned?.has(site.e?.id)
    if (cave) detail('drop', r, now, site)
    else if (kind === 'bower' && proximity) detail('cedar', r, now, site)
    else if (kind === 'basalt' && proximity) detail('rock', r, now, site)
    else if (kind === 'forest' || kind === 'dawn') detail('leaf', r, now, site)
  }
  function reset(now = ctx.currentTime) {
    if (!output) return
    output.gain.setTargetAtTime(0, now, .018)
    for (const sound of live) sound.stop(now + .125)
    live.clear()
    echoes.clear()
    output = place = details = null
    left = right = hollow = spray = stream = far = null
    last = -1
  }
  function close() {
    reset()
    bank.clear()
  }
  return { tick, reset, close }
}
