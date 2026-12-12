// node tools/keepsakes.mjs <gallery folder> [flame dew ...] [--loop]
// Only the optional GIF proof needs ffmpeg. No images ship.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { keepsake } from '../src/art/keepsakes.js'
import { gifts } from '../src/play/gifts.js'

const [out, ...args] = process.argv.slice(2)
if (!out) throw Error('Supply an output folder')
const ids = args.filter(arg => arg !== '--loop')
const all = [...Object.keys(gifts), 'down', 'ending']
for (const id of ids) if (!all.includes(id)) throw Error('Unknown keepsake ' + id)
mkdirSync(out, { recursive: true })

function sheet(rows, zoom, tick = 0) {
  const cols = Math.max(...rows.map(row => row.items.length))
  const png = new PNG({ width: 48 * cols * zoom, height: 48 * rows.length * zoom })
  for (const [j, { items, bg = 0x102229, mode, stride = 0 }] of rows.entries()) {
    const margin = (cols - items.length) * 24
    const cells = items.map((id, i) => keepsake(id, tick + i * stride))
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48 * cols; x++) {
      const u = x - margin
      const c = cells[Math.floor(u / 48)]?.color[y * 48 + u % 48]
      let r = c ? c & 255 : bg >> 16
      let g = c ? c >> 8 & 255 : bg >> 8 & 255
      let b = c ? c >> 16 & 255 : bg & 255
      if (mode === 'silhouette' && c) r = g = b = 22
      if (mode === 'value') r = g = b = Math.round(.21 * r + .72 * g + .07 * b)
      for (let dy = 0; dy < zoom; dy++) for (let dx = 0; dx < zoom; dx++) {
        const offset = (((j * 48 + y) * zoom + dy) * png.width + x * zoom + dx) * 4
        png.data[offset] = r
        png.data[offset + 1] = g
        png.data[offset + 2] = b
        png.data[offset + 3] = 255
      }
    }
  }
  return png
}

const items = ids.length ? ids : all
const rows = []
const cols = Math.min(items.length, 6)
for (let i = 0; i < items.length; i += cols) rows.push({ items: items.slice(i, i + cols) })
const save = (name, png) => writeFileSync(join(out, name + '.png'), PNG.sync.write(png))
save('Illuminations', sheet(rows, cols <= 4 ? 7 : 4))
save('Journal', sheet([
  { items }, { items, bg: 0x23413f }, { items, bg: 0xc7b47c },
  { items, mode: 'value' }, { items, mode: 'silhouette', bg: 0xd9d7c9 },
], 1))
save('Cels', sheet(items.map(id => ({ items: Array(10).fill(id), stride: 18 })), 2))

if (args.includes('--loop')) {
  // Encode at the same cadence as the dialogue. Upscale once after
  // assembling the whole frame and keep the palette identical throughout.
  const frames = Array.from({ length: 30 }, (_, i) => sheet(rows, 1, i * 6).data)
  const filter = 'scale=iw*3:ih*3:flags=neighbor,split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none'
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba', '-framerate', '10',
    '-video_size', cols * 48 + 'x' + rows.length * 48, '-i', 'pipe:0', '-filter_complex', filter,
    '-loop', '0', join(out, 'Keepsakes.gif'),
  ], { input: Buffer.concat(frames) })
}
