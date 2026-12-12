import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cycle, periodOf, rate, strike } from '../src/music/resonators.js'

function measure(a, start = 0, stop = a.length) {
  let peak = 0, power = 0, dc = 0, slope = 0, largest = 0
  for (let i = start; i < stop; i++) {
    const step = i > start ? a[i] - a[i - 1] : 0
    peak = Math.max(peak, Math.abs(a[i]))
    largest = Math.max(largest, Math.abs(step))
    power += a[i] ** 2
    slope += step ** 2
    dc += a[i]
  }
  const rms = Math.sqrt(power / (stop - start))
  return { peak, rms, largest, brightness: slope / power, bias: Math.abs(dc) / (stop - start) / rms }
}

function correlation(a, offset) {
  let cross = 0, first = 0, second = 0
  for (let i = offset; i < a.length; i++) {
    cross += a[i] * a[i - offset]
    first += a[i - offset] ** 2
    second += a[i] ** 2
  }
  return cross / Math.sqrt(first * second)
}

test('strikes start and end at rest, and successive strokes have distinct fingerprints', () => {
  for (const [id, key] of [['lute', 56], ['drum', 40], ['seed', 62], ['flock', 88], ['hoof', 52]]) {
    const first = strike(id, key, 0)
    for (let i = 1; i < (id === 'seed' ? 6 : 3); i++) {
      const a = strike(id, key, i)
      assert.notDeepEqual(a, first, id)
      const { peak, rms, bias } = measure(a)
      assert.ok(peak <= 1 && rms > .03 && bias < .04, id)
      assert.ok(a[0] === 0 && a.at(-1) === 0, id)
    }
    assert.deepEqual(strike(id, key, 0), first, id)
  }
})

test('lute courses stay tuned while the high partials die before the body', () => {
  for (let key = 44; key <= 96; key += 4) for (let i = 0; i < 3; i++) {
    const a = strike('lute', key, i)
    const onset = measure(a, .006 * rate, .056 * rate)
    const tail = measure(a, .23 * rate, .28 * rate)
    assert.ok(onset.rms > tail.rms && onset.brightness > tail.brightness, String(key))
    assert.ok(correlation(a.subarray(.1 * rate, .24 * rate), periodOf(key)) > .98, String(key))
    assert.ok(measure(a).bias < .005, String(key))
  }
})

test('sustained keys loop by whole periods without a spurious edge or register jump', () => {
  for (const [id, lo, hi, step, count] of [
    ['bow', 36, 81, 3, 2], ['reed', 56, 86, 2, 1], ['deep', 24, 52, 2, 2], ['veil', 38, 86, 2, 3],
  ]) {
    for (let key = lo; key <= hi; key += step) for (let desk = 0; desk < count; desk++) {
      const a = cycle(id, key, desk)
      const what = [id, key, desk].join(' ')
      const { peak, rms, bias, largest } = measure(a)
      assert.ok(peak <= 1.181 && rms > .18 && bias < .01, what)
      assert.ok(Math.abs(a[0] - a.at(-1)) < largest * 1.12, what)
      if (id === 'bow' || id === 'reed') {
        const period = periodOf(key)
        assert.equal(a.length % period, 0, what)
        assert.ok(correlation(a, period) > .97, what)
        assert.ok(correlation(a, Math.round(period / 2)) < .8, what)
      }
    }
  }
})
