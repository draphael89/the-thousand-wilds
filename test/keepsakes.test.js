import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Brush, MAT } from '../src/brush.js'
import { keepsake } from '../src/art/keepsakes.js'
import { gifts } from '../src/play/gifts.js'

const subjects = [...Object.keys(gifts), 'down', 'ending']
const signature = data => createHash('sha256').update(data).digest('hex')

test('every gift, returned hour and ending has a distinct journal silhouette', () => {
  const shapes = new Set()
  for (const id of subjects) {
    const p = keepsake(id)
    assert(p instanceof Brush)
    assert.deepEqual([p.w, p.h, p.ax, p.ay], [48, 48, 0, 0], id)
    assert(p.color instanceof Uint32Array)
    assert.equal(p.color.length, 48 * 48)
    assert(p.color.some(Boolean), id)
    const shape = signature(Uint8Array.from(p.color, Boolean))
    assert(!shapes.has(shape), id)
    shapes.add(shape)
  }
})

test('each illumination keeps a clear margin and exact magic ink throughout its three-second loop', () => {
  for (const id of subjects) {
    const frame = keepsake(id)
    const first = signature(frame.color)
    const seen = new Set()
    for (let tick = 0; tick < 180; tick += 6) {
      const p = keepsake(id, tick)
      assert.equal(p, keepsake(id, tick + 5), id)
      seen.add(signature(p.color))
      for (let i = 0; i < p.color.length; i++) {
        const c = p.color[i]
        if (!c) {
          assert.equal(p.form[i], 0, id)
          continue
        }
        const x = i % 48, y = Math.floor(i / 48)
        assert(x >= 2 && x < 46 && y >= 2 && y < 46, id)
        assert.equal(c >>> 24, MAT.magic, id)
        assert(p.form[i], id)
      }
    }
    assert(seen.size > 1, id)
    assert.equal(signature(frame.color), first, id)
    assert.equal(signature(keepsake(id, 180).color), first, id)
    assert.equal(signature(keepsake(id, -6).color), signature(keepsake(id, 174).color), id)
  }
})

test('unrecognised journal entries stay transparent', () => {
  for (const key of ['unknown', 'constructor', '__proto__', undefined]) {
    assert.equal(keepsake(key).color.some(Boolean), false)
  }
})
