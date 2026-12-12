// Packed pairs of RGBA8 surfaces. Empty pixels have material zero.
export const MAT = Object.freeze({
  grass: 1,
  leaf: 2,
  bark: 3,
  petal: 4,
  gold: 5,
  glow: 6,
  moss: 7,
  stone: 8,
  road: 9,
  water: 10,
  foam: 11,
  silk: 12,
  coat: 13,
  soil: 14,
  crystal: 15,
  shade: 16,
  beast: 17,
  magic: 18,
  distance: 19,
})
export function colorWord(c, m) {
  return (c >>> 16) | (c & 65280) | ((c & 255) << 16) | (m << 24)
}
const byte = (v) => Math.min(255, Math.max(0, Math.round(v)))
export function formWord(nx, ny, ao, emission) {
  return byte(128 + nx * 127) | (byte(128 + ny * 127) << 8) | (byte(ao * 255) << 16) | (byte(emission * 255) << 24)
}
const round = Math.round
export class Brush {
  constructor(w, h, ax = 0, ay = 0) {
    this.w = w
    this.h = h
    this.ax = ax
    this.ay = ay
    this.color = new Uint32Array(w * h)
    this.form = new Uint32Array(w * h)
    this.ink(0)
  }
  // Store only the occupied rectangle. Retain the contact anchor and
  // the parity of the first row used by the two-pixel shadow projection.
  cropped() {
    let left = this.w,
      right = 0,
      top = this.h,
      bottom = 0
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (!this.color[y * this.w + x]) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    if (left > right) return this
    top &= ~1
    const b = new Brush(right - left + 1, bottom - top + 1, this.ax - left, this.ay - top)
    for (let j = 0; j < b.h; j++) {
      const i = (j + top) * this.w + left
      b.color.set(this.color.subarray(i, i + b.w), j * b.w)
      b.form.set(this.form.subarray(i, i + b.w), j * b.w)
    }
    return b
  }
  ink(c, m = 'leaf', nx = 0, ny = -0.5, ao = 1, e = 0) {
    this.c = colorWord(c, MAT[m])
    this.f = formWord(nx, ny, ao, e)
    return this
  }
  dot(x, y) {
    x = round(x) + this.ax
    y = round(y) + this.ay
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return
    const i = x + y * this.w
    this.color[i] = this.c
    this.form[i] = this.f
  }
  rect(x, y, w, h) {
    x = round(x) + this.ax
    y = round(y) + this.ay
    const end = Math.min(this.h, y + round(h)),
      right = Math.min(this.w, x + round(w))
    x = Math.max(0, x)
    if (right <= x) return
    let r = Math.max(0, y) * this.w
    const stop = end * this.w
    // A narrow facet may be hundreds of rows high. Avoid two TypedArray
    // calls per row. Keep fill's integer conversion for fractional anchors.
    if (right - x <= 16 && Number.isInteger(right) && Number.isInteger(x) && Number.isInteger(y)) {
      for (; r < stop; r += this.w) {
        for (let i = r + x; i < r + right; i++) {
          this.color[i] = this.c
          this.form[i] = this.f
        }
      }
      return
    }
    for (; r < stop; r += this.w) {
      this.color.fill(this.c, r + x, r + right)
      this.form.fill(this.f, r + x, r + right)
    }
  }
  line(x, y, X, Y, w = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))))
    const d = Math.floor(w / 2)
    for (let i = 0; i <= n; i++) {
      const u = x + ((X - x) * i) / n,
        v = y + ((Y - y) * i) / n
      if (w < 1.5) this.dot(u, v)
      else this.rect(u - d, v - d, w, w)
    }
  }
  oval(x, y, rx, ry) {
    ry = Math.max(0.5, ry)
    for (let j = Math.ceil(-ry); j <= ry; j++) {
      const r = round(rx * Math.sqrt(1 - (j / ry) ** 2))
      this.rect(x - r, y + j, r * 2 + 1, 1)
    }
  }
  poly(pts) {
    let top = Infinity,
      bottom = -Infinity
    for (const [, y] of pts) {
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
    for (let y = Math.ceil(top); y <= bottom; y++) {
      const xs = []
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [a, b] = pts[j],
          [c, d] = pts[i]
        if (b > y !== d > y) xs.push(round(a + ((c - a) * (y - b)) / (d - b)))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length - 1; i += 2) this.rect(xs[i], y, xs[i + 1] - xs[i] + 1, 1)
    }
  }
}
