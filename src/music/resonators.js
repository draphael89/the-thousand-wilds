// Small pressure waveforms, all made in memory. A struck mode loses energy
// each trip. Sustained voices supply a continuous loop to the performer.
import { hashString, makeRng } from '../vendor/rng.js'

const { PI, sin, cos, sqrt, exp, abs, min, max, round } = Math
const tau = 2 * PI
export const rate = 24000
export const hz = pitch => 440 * 2 ** ((pitch - 69) / 12)

// One damped mode. Advance by the second order recurrence to avoid doing
// trigonometry per audio sample. Loss is in nepers per second.
function ring(a, f, strength, loss, phase = 0, offset = 0, sr = rate) {
  const w = tau * f / sr, r = exp(-loss / sr)
  const p = 2 * r * cos(w), q = r * r
  const end = loss ? min(a.length, offset + round(6.9 * sr / loss)) : a.length
  let prev = strength * sin(phase - w) / r, y = strength * sin(phase)
  for (let i = offset; i < end; i++) {
    a[i] += y
    const next = p * y - q * prev
    prev = y
    y = next
  }
}

function level(a, limit, rms = Infinity) {
  let peak = 0, sum = 0
  for (let i = 0; i < a.length; i++) {
    peak = max(peak, abs(a[i]))
    sum += a[i] * a[i]
  }
  const scale = min(limit / peak, rms * sqrt(a.length / sum))
  for (let i = 0; i < a.length; i++) a[i] *= scale
  return a
}

const peakAt = (f, center, width) => 1 / (1 + ((f - center) / width) ** 2)

// A round-backed lute. The positive and negative parts of the initial
// bridge force depend on where the player pulled the string. The two have
// equal area, so circulating it won't build up a low-frequency offset.
const bowl = [
  [132, 38, 1.33], [201, 44, 1.16], [365, 72, .78], [518, 58, .61], [782, 106, .94],
  [1240, 274, .69], [1850, 389, .43], [2780, 571, .61], [3830, 682, .38],
]

function course(a, f, stroke, r) {
  const n = round(rate / f)
  // When the old aqueduct rings, pluck closer to the bridge. Preserve
  // the wooden bowl and move the hand rather than boosting every treble.
  const bright=stroke>=3
  const fingers=bright?[.151,.116,.19]:[.186,.146,.227]
  const place = round(n * (fingers[stroke%3] + .011 * r.signed()))
  const force = new Float32Array(1760)
  let finger = 0, bridge = 0
  for (let i = 0; i < force.length; i++) {
    const release = i < n ? (i < place ? 1 : 0) - place / n + r.signed() * .055 : 0
    finger += (bright?.66:.46) * (release - finger)
    bridge += (bright?.54:.35) * (finger - bridge)
    force[i] = bridge
  }
  // Commuted synthesis. Color the short excitation with the bowl once,
  // then circulate it. High partials lose more with every trip.
  radiate(a, force, bowl)
  const loss = exp(-1.67 / f), h = min(.36, 31 / f)
  for (let i = n; i < a.length; i++) {
    const j = i - n
    const sides = (j === 0 ? 0 : a[j - 1]) + a[j + 1]
    a[i] += loss * ((1 - 2 * h) * a[j] + h * sides)
  }
  contact(a, r, .26, 107)
}

// A soft contact excites a broad band, with its own much shorter lifetime.
function contact(a, r, amount, loss) {
  const decay = exp(-loss / rate)
  let skin = 0, wood = 0
  for (let i = 0; i < min(a.length, 6 * rate / loss); i++) {
    skin += .52 * (r.signed() - skin)
    wood += .077 * (skin - wood)
    a[i] += amount * (skin - wood)
    amount *= decay
  }
}

function skin(a, f, stroke, r) {
  // A short centre thump, then the air-loaded modes near 1, 1.5, 2 and
  // 2.5. The higher drums are smaller and played closer to the rim.
  const low = f < 92, edge = (low ? .16 : f < 133 ? .31 : .58) + [.03, .23, .12][stroke]
  const decay = low ? .84 : 1.23
  ring(a, f * .77, .59 - edge * .58, 19)
  ring(a, f, 1 - .29 * edge, low ? 3.56 : 7, .17)
  ring(a, f * 1.498, .33 + .39 * edge, low ? 4.62 : 8.73, .13)
  ring(a, f * 2.032, .49 - .31 * edge, 7.6 * decay, -.4)
  ring(a, f * 2.496, .23 + .09 * edge, 10, .37)
  ring(a, f * 3.047, .12 + .16 * edge, 13, .68)
  ring(a, f * 3.596, .26 * edge, 14, -.35)
  ring(a, f * 4.568, .16 * edge, 16, .78)
  // The lower head answers slightly flat, just behind the rim and shell.
  const gap = low ? r.int(397, 492) : r.int(183, 274)
  ring(a, f * .93, .48, 6 * decay, -.2, gap)
  ring(a, f * 1.89, .22, 8.3 * decay, .14, gap)
  ring(a, f * 3.14, .13, 14, .24, gap)
  ring(a, low ? 199 : 334, .31, 29, .35, 114)
  ring(a, low ? 431 : 624, .23, 33, -.51, 71)
  ring(a, low ? 806 : 1488, .11 + edge * .18, 61)
  let head = 0, frame = 0, energy = 1.57 * (.59 + .65 * edge)
  for (let i = 0; i < 5900; i++) {
    head += .21 * (r.signed() - head)
    frame += .018 * (head - frame)
    energy *= .99908
    a[i] += energy * (head - frame)
  }
  contact(a, r, .33 + edge * .65, 76)
  for (let i = 0; i < a.length; i++) a[i] /= 1 + (low ? .7 : .61) * abs(a[i])
}

function seeds(a, r) {
  // A moving handful of seedpods makes many discrete impacts. Most strike
  // on the downstroke. A few roll back into the shell on the return.
  for (let j = 0; j < 221; j++) {
    const t = j < 182 ? r() * r() * .094 : .069 + r() * .073
    const offset = round(t * rate), force = min(1, t * 120) * (1 - t * 5.8) * r.range(.14, 1)
    ring(a, r.range(3200, 6120), force, 995, 0, offset)
    ring(a, r.range(5510, 8650), .81 * force, 850, 0, offset)
    ring(a, r.range(1190, 1970), .09 * force, 580, 0, offset)
  }
}

function hoof(a, f, r) {
  // Two edges of a split hoof land a few milliseconds apart.
  ring(a, f, .93, 27)
  ring(a, f * 2.37, .54, 39)
  ring(a, f * 3.75, .34, 56)
  ring(a, f * 6.12, .25, 72)
  const gap = r.int(119, 243)
  ring(a, f * 2.83, .51, 51, 0, gap)
  ring(a, f * 5.72, .28, 84, 0, gap)
  contact(a, r, .95, 66)
}

function call(a, f, r) {
  const drift = r.range(.8, 1.35), upper = r.signed() * .09
  let p = 0
  for (let i = 0; i < a.length; i++) {
    const t = i / a.length, swell = sin(PI * t)
    p += tau * f / rate * (1 - .22 * cos(5.6 * t) + upper * t + .043 * sin(29 * t * drift))
    a[i] = swell * swell * (sin(p) + .12 * sin(2 * p) + .034 * sin(3 * p) + .019 * r.signed())
  }
}

const lengths = { lute: 2.76, drum: .95, seed: .17, hoof: .32, flock: .198 }

export function strike(id, pitch, stroke) {
  const a = new Float32Array(round(rate * lengths[id]))
  const r = makeRng(hashString(id) ^ (pitch * 31 + stroke))
  const f = hz(pitch)
  if (id === 'lute') course(a, f, stroke, r)
  if (id === 'drum') skin(a, f, stroke, r)
  if (id === 'seed') seeds(a, r)
  if (id === 'hoof') hoof(a, f, r)
  if (id === 'flock') call(a, f, r)
  // Remove the small bias left by the finger noise and seed impacts.
  if (id === 'lute' || id === 'seed') {
    let bias = 0
    for (let i = 0; i < a.length; i++) {
      bias += .003 * (a[i] - bias)
      a[i] -= bias
    }
  }
  const touch = id === 'lute' ? 47 : 11
  for (let i = 0; i < touch; i++) a[i] *= i / touch
  for (let i = 1; i <= 512; i++) a[a.length - i] *= (i - 1) / 512
  return level(a, 1)
}

// Air, plates and bridge. Each tuple is centre frequency, bandwidth and
// strength. Larger instruments resonate lower. Slight differences between
// partners keep the section from behaving like a single loud string.
const plates = [
  [277, 56, 1.2], [437, 38, .78], [553, 95, .62], [703, 133, .66], [1130, 91, .56],
  [1495, 81, .37], [2280, 287, .92], [2920, 510, 1.86], [3390, 412, .63], [4440, 571, .36],
]

function radiate(out, wave, modes, size = 1, loop = false) {
  const n = min(out.length, wave.length)
  // Difference across two samples drives the bandpass resonances.
  let u = loop ? wave[n - 2] : 0, v = loop ? wave[n - 1] : 0
  for (let i = 0; i < n; i++) {
    const current = wave[i]
    out[i] = .54 * current
    wave[i] -= u
    u = v
    v = current
  }
  for (const [center, width, power] of modes) {
    const r = exp(-PI * width / rate), p = 2 * r * cos(tau * center * size / rate)
    const q = r * r, gain = power * (1 - r)
    let u = 0, v = 0
    // Prime the body with the last 51 ms so looping never restrikes it.
    for (let i = loop ? -1216 : 0; i < n; i++) {
      const y = p * u - q * v + wave[i < 0 ? n + i : i]
      v = u
      u = y
      if (i >= 0) out[i] += y * gain
    }
  }
}

export const periodOf = key => round(rate / hz(key))

// Join at an integer number of trips before exciting the soundboard.
function splice(wave, n) {
  const fade = wave.length - n
  for (let i = 0; i < fade; i++) wave[i] += (wave[n + i] - wave[i]) * (.5 + .5 * cos(PI * i / fade))
}

// Two returning waves meet at the hair. While their combined speed is
// close to the bow's, the string sticks. As the mismatch grows it slips.
// Compute a short steady stroke once, then vary the hand in real time.
function bowed(key, desk) {
  const f = hz(key), r = makeRng(key * 117 + desk * 192)
  const period = periodOf(key), n = period * round(.33 * f)
  const fade = period * round(.063 * f), wave = new Float32Array(n + fade)
  const bridge = new Float32Array(round(period * (desk ? .146 : .105)))
  const neck = new Float32Array(period - bridge.length)
  let j = 0, k = 0, previous = 0, pressure = 0, top = 0, dc = 0
  for (let i = -42 * period; i < wave.length; i++) {
    const arriving = bridge[j]
    const fromBridge = -.941 * arriving - .048 * previous, fromNeck = -.997 * neck[k]
    pressure += .008 * (r.signed() - pressure)
    const speed = .109 * (1 + .32 * pressure + .022 * r.signed())
    const delta = speed - fromBridge - fromNeck
    const friction = .74 + abs(delta) * 3.2
    const drive = delta * min(.999, 1 / (friction * friction * friction * friction))
    bridge[j] = fromNeck + drive
    neck[k] = fromBridge + drive
    if (++j === bridge.length) j = 0
    if (++k === neck.length) k = 0
    previous = arriving
    top += .56 * (arriving - top)
    dc += .004 * (top - dc)
    if (i >= 0) wave[i] = top - dc
  }
  splice(wave, n)
  const size = (key < 47 ? .68 : key < 59 ? .86 : 1.06) * (desk ? 1.12 : .96)
  const out = new Float32Array(n)
  radiate(out, wave, plates, size, true)
  return level(out, 1.18, .49)
}

// Irregular airflow perturbs both the pitch and the strengths of the
// first few pipe resonances. The slow pressure follows the same breath.
function pipe(key) {
  const period = periodOf(key), n = round(.37 * hz(key)) * period
  const a = new Float32Array(n + 4 * period), r = makeRng(key * 881)
  let air = 0, pressure = 0, flutter = 0
  for (let i = 0; i < a.length; i++) {
    air += .23 * (r.signed() - air)
    pressure += .008 * (air - pressure)
    flutter += .028 * (pressure - flutter)
    const phase = tau * i / period + .059 * air + .51 * pressure
    const x = sin(phase), y = cos(phase)
    const h2 = 2 * x * y, h3 = 3 * x - 4 * x * x * x
    const h4 = 2 * h2 * (y * y - x * x), h5 = h3 * (2 - 4 * x * x) - x
    const bore = x + .21 * h2 + .18 * h3 + .058 * h4 + .068 * h5
    const edge = (.76 * pressure + .071 * air) * (h2 - h3 + 1.6 * h4)
    a[i] = (1 + .69 * flutter) * bore + edge + .093 * air
  }
  splice(a, n)
  return level(a.subarray(0, n), 1.18, .482)
}

function color(id, f, h, desk) {
  if (id === 'deep') {
    // A low gut string and a distant throaty vowel sharing a fundamental.
    if (!desk) return (1 + .32 * peakAt(f, 194, 76)) / (h ** 1.49 * (1 + (f / 565) ** 2))
    return (.06 + peakAt(f, 370, 107) + .47 * peakAt(f, 782, 106)
      + .22 * peakAt(f, 1470, 213)) / h ** .81
  }
  // The missing hour. In the high air one voice holds a near-pure tone
  // while its shadow moves among the upper resonances of a human vowel.
  if (!desk) return [0, 1, .141, .055, .018][h] || 0
  if (desk === 2) return h === 1 ? 1 : 0
  return (.26 + peakAt(f, 730, 177) + .61 * peakAt(f, 1280, 92) + .41 * peakAt(f, 3230, 221)) / h ** .97
}

export function cycle(id, pitch, desk) {
  if (id === 'bow') return bowed(pitch, desk)
  if (id === 'reed') return pipe(pitch)
  const a = new Float32Array(512), f = hz(pitch)
  const r = makeRng(hashString(id) ^ (pitch * 53 + desk))
  for (let h = 1; h < 124 && h * f < 7900; h++) {
    const amplitude = color(id, h * f, h, desk)
    if (amplitude) ring(a, h, amplitude, 0, r.signed() * (h === 1 ? .12 : 1.45), 0, a.length)
  }
  return level(a, 1.18, .49)
}
