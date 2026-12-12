// From the supplied Missing Hour study. The small masks describe individual
// articulated parts, assembled at runtime from pose, blink and facing.
import { Brush } from './brush.js'

// A sun drake. The crown dips on the catch stroke, then the tail catches up.
const color = {
  i: 0x191e36,
  n: 0x334662,
  t: 0x177378,
  j: 0x31c0b4,
  a: 0x90f7dd,
  d: 0x779da9,
  s: 0xb9d9ce,
  c: 0xf9edcb,
  w: 0xfffff2,
  b: 0x995043,
  o: 0xe89437,
  g: 0xffca54,
  y: 0xffee91,
  r: 0xf69c75,
}

const head = [
  '.ii....i........',
  '.igi...igii.....',
  '..iyo...iygi....',
  'i..igowwwwwi....',
  'iajiowwwwwwwi...',
  '.ijacwwwciicci..',
  'ittscwwwiwiwci..',
  '.iajsccciiiwwcii',
  '..itsccrctjccwci',
  '..njsccccccniiii',
  '.itjdsscccrrcsi.',
  '.ijndsdsissssi..',
  '..i..idciiiii...',
]
const body = [
  '...ij.i....i...',
  '..iajijiiiwci..',
  '..itawwwwwwsi..',
  '.ijtcwwwwccci..',
  '.iajscccgccsi..',
  '.itdsccsyscsi..',
  'inddssdcgssdi..',
  'iiddssdssddnii.',
  '..inddndniiggi.',
  '..igginni..ii..',
  '...ii..........',
]
const tail = [
  [
    '...i..........',
    '..igi.........',
    '.iygi.........',
    '.iogi.........',
    '..isdi.....ii.',
    '...icdiiiijsi.',
    '...iwwccswcdii',
    '....issccsdni.',
    '.....innnni...',
  ],
  [
    '..i............',
    '.igi...........',
    'iyggi......ij..',
    '.iowi...iijsi..',
    '..icdiiiwwcdni.',
    '...iwwcccddni..',
    '....idsddnni...',
    '.....innni.....',
  ],
  [
    '...........ij..',
    '....i....ijwi..',
    '...igi.iwwcdi..',
    '..iygiiccsdni..',
    '...iocwsdnni...',
    '....issni......',
    '.....ini.......',
  ],
]
const wings = [
  [
    'ii...........',
    'iwwii........',
    '.icywii......',
    '.igccwwi.....',
    '..ioycwwi....',
    '..isoycwwi...',
    '.isdgoycwi...',
    '.iniisgcwwi..',
    '.....ndgcwi..',
    '.....isocwci.',
    '....indiicci.',
    '....ii...ini.',
  ],
  [
    'iiii.........',
    '.iwwwiii.....',
    '..igcccwwii..',
    '..iyggccwwi..',
    '..iooyggcwwi.',
    '.inniiiygcwi.',
    '......isoccii',
    '.....inninnd.',
    '.....i....ii.',
  ],
  [
    '....iiiiii...',
    '..iiwwwwwcii.',
    '.iwwwccggcci.',
    'iwccgggoysi..',
    'igggoniidi...',
    'innnii..in...',
    'i............',
  ],
  [
    '.........ii..',
    '.......iiwci.',
    '.....iiwwcci.',
    '....iwccgogi.',
    '....iwcggoi..',
    '....iwcgoii..',
    '...iwcgoidi..',
    '...iwgoi..i..',
    '...igoi......',
    '..iyi........',
    '..ii.........',
  ],
]
const poses = [
  [0, -11],
  [1, -8],
  [2, -4],
  [3, -2],
  [3, -2],
  [2, -4],
  [1, -8],
  [0, -11],
  [0, -11],
]
const cels = new Map()
export function hatchling(t, dir = 1) {
  const n = Math.floor(t * 16) % poses.length,
    [wing, top] = poses[n]
  const blink = t % 3.8 > 3.65,
    left = dir < 0
  const key = n + (left ? 10 : 0) + (blink ? 20 : 0)
  if (cels.has(key)) return cels.get(key)
  const p = new Brush(36, 32, 18, 16)
  const stamp = (x, y, art, far = false) => {
    art.forEach((row, j) => {
      for (let k = 0; k < row.length; k++) {
        const a = row[k]
        if (a === '.') continue
        const shade = far ? { w: 's', c: 'd', s: 'n', g: 'o', y: 'g', o: 'b' }[a] || a : a
        p.ink(color[shade], 'coat', 0, -0.3, 1).dot((x + k) * (left ? -1 : 1), y + j)
      }
    })
  }
  stamp(-3, top - 2, wings[wing], true)
  const step = [0, 0, 0, 0, 1, 1, 2, 2, 1][n]
  stamp(-16, [-4, -2, 0][step], tail[step])
  stamp(-8, -3, body)
  stamp(1, -3, ['ccci', 'wsci', 'sssi', 'ssdi', 'dni.'])
  stamp(
    0,
    -10 + (n === 2 || n === 3 ? 1 : 0),
    blink
      ? head.map((s, j) =>
          j === 5 ? s.replace('ii', 'cc') : j === 6 ? s.replace('iwi', 'ccc') : j === 8 ? s.replace('tj', 'cc') : s
        )
      : head
  )
  stamp(-12, top, wings[wing])
  cels.set(key, p)
  return p
}
